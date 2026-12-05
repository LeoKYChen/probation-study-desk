'use strict';
// 核心350瀏覽器檢查：七科頁籤與按需載入、S/A/B 篩選、展開內容、歷屆題連結、只讀進度、不寫入儲存空間、入口連結與各寬度無水平捲動。
// 需要 Playwright；只使用測試用的瀏覽器設定檔。用法：node verification/law-scoring-core350-browser.cjs [截圖資料夾]
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),shots=process.argv[2]||'';
const types={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'text/javascript;charset=utf-8','.json':'application/json;charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const requested=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const candidate=path.resolve(root,'.'+requested,requested.endsWith('/')?'index.html':'');
 if(!candidate.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 fs.readFile(candidate,(err,bytes)=>{if(err){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':types[path.extname(candidate)]||'application/octet-stream','cache-control':'no-store'}).end(bytes);});
});
const WIDTHS=[320,360,375,390,414,430,600,768,1024,1280,1440];
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/law-scoring/';
 const launch={headless:true}; if(process.env.CHROME_PATH)launch.executablePath=process.env.CHROME_PATH;
 const browser=await chromium.launch(launch), errors=[]; let page, ctx;
 const fresh=async(w,h)=>{ if(ctx) await ctx.close(); ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,locale:'zh-TW',timezoneId:'Asia/Taipei',hasTouch:true,serviceWorkers:'block'}); page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(String(e.stack||e).split('\n').slice(0,3).join(' @ '))); page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());}); };
 const shot=async n=>{ if(shots){ fs.mkdirSync(shots,{recursive:true}); await page.screenshot({path:path.join(shots,n+'.png'),fullPage:true}); } };
 const noOverflow=async l=>{ const r=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})); assert(r.sw<=r.cw,l+': overflow '+r.sw+'>'+r.cw); };
 const open=async()=>{ await page.goto(base+'core350.html',{waitUntil:'load'}); await page.locator('#c350-body').waitFor(); await page.locator('#c350-list>li').first().waitFor(); };
 try{
  await fresh(390,844); await open();
  assert.equal(await page.locator('#c350-tabs button').count(),7);
  assert((await page.locator('#c350-intro').innerText()).includes('學習使用版'));
  assert((await page.locator('#c350-count').innerText()).includes('顯示 50／50'));
  assert.equal(await page.locator('#c350-list>li').count(),50);
  // 只載入目前這一科
  assert.equal(await page.evaluate(()=>Object.keys(window.LawScoringCore350.subjects).join()),'cr');
  await page.locator('#c350-tabs button').nth(1).click(); await page.locator('#c350-list>li').first().waitFor();
  assert.equal(await page.evaluate(()=>Object.keys(window.LawScoringCore350.subjects).sort().join()),'cr,jj');
  assert((await page.locator('#c350-list>li .c350-id').first().innerText()).startsWith('JJ-'));
  // 等級篩選
  await page.locator('#c350-levels button[data-lv="S"]').click(); assert.equal(await page.locator('#c350-list>li').count(),33);
  assert.equal(await page.locator('#c350-list .c350-badge.lv-A').count(),0);
  await page.locator('#c350-levels button[data-lv=""]').click(); assert.equal(await page.locator('#c350-list>li').count(),50);
  // 展開：來源連結指向題庫
  const first=page.locator('#c350-list>li').first(); await first.locator('summary').click();
  assert((await first.innerText()).includes('核心設問')&&(await first.innerText()).includes('歷屆來源'));
  const a=first.locator('.c350-links a').first(); assert((await a.getAttribute('href')).startsWith('index.html#'));
  await shot('01-expanded');
  // 只讀進度：寫入今日題組紀錄後，進度與「只看沒練過」反映，但頁面不寫任何儲存
  const id=decodeURIComponent((await a.getAttribute('href')).slice('index.html#'.length));
  await page.evaluate(i=>localStorage.setItem('lawScoring.rounds.v1',JSON.stringify({items:{[i]:{done:[{d:'2026-12-01',r:1,s:'good'}]}}})),id);
  const before=await page.evaluate(()=>JSON.stringify(Object.assign({},localStorage)));
  await open(); await page.locator('#c350-tabs button').nth(1).click(); await page.locator('#c350-list>li').first().waitFor();
  assert((await page.locator('#c350-list>li').first().innerText()).includes('・已練過')||(await page.locator('#c350-list>li').first().locator('summary').innerText()).includes('觀護人歷屆題 1／'));
  await page.locator('#c350-unseen').check(); const n=await page.locator('#c350-list>li').count(); assert(n<=50&&n>=1);
  assert.equal(await page.evaluate(()=>JSON.stringify(Object.assign({},localStorage))),before,'page never writes storage');
  // CL 重複子題合併
  await page.locator('#c350-unseen').uncheck(); await page.locator('#c350-tabs button').nth(2).click(); await page.locator('#c350-list>li').first().waitFor();
  const cl46=page.locator('#c350-CL-046'); await cl46.locator('summary').click(); assert((await cl46.innerText()).includes('內容邊界待確認')); assert((await cl46.innerText()).includes('CL-046A、CL-046B'),'merged ids');
  // 科目與等級按鈕大小一致（同一列等寬、整體高度相同）
  { const ws=await page.locator('#c350-tabs button').evaluateAll(b=>b.map(x=>Math.round(x.getBoundingClientRect().width))); assert.equal(new Set(ws).size,1,'tab widths '+ws);
    const ls=await page.locator('#c350-levels button').evaluateAll(b=>b.map(x=>Math.round(x.getBoundingClientRect().width))); assert.equal(new Set(ls).size,1,'level widths '+ls); }
  // 入口
  await page.goto(base,{waitUntil:'load'}); assert.equal(await page.locator('.rounds-entry a[href="core350.html"]').count(),1);
  await page.goto(base+'rounds.html',{waitUntil:'load'}); assert.equal(await page.locator('.cm-links a[href="core350.html"]').count(),1);
  // 各寬度
  for(const w of WIDTHS){ await fresh(w,w<600?740:900); await open(); await page.locator('#c350-list>li').first().locator('summary').click(); await noOverflow('w'+w);
    for(const b of await page.locator('#c350-tabs button,#c350-levels button,.c350-check,.c350-card>summary').all()){ const bb=await b.boundingBox(); assert(bb.height>=44,'touch height at '+w); }
    if(w===320||w===1280) await shot('w'+w); }
  assert.deepEqual(errors,[]);
  console.log('PASS law-scoring core350 browser: tabs, lazy load, filters, links, read-only progress, entries, widths');
 } finally { await browser.close(); server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
