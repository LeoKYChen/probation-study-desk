'use strict';
// 讀書計畫瀏覽器檢查：階段與倒數、本週清單的自動數字、心理學加減、四科打勾、檢核點狀態、重新整理後保留、其他紀錄不動，以及各寬度不產生頁面層級的水平捲動。
// 需要 Playwright；只使用測試用的瀏覽器設定檔，不碰任何真實學習紀錄。用法：node verification/law-scoring-plan-browser.cjs [截圖資料夾]
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),shots=process.argv[2]||'';
const types={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'text/javascript;charset=utf-8','.json':'application/json;charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff':'font/woff','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const requested=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const candidate=path.resolve(root,'.'+requested,requested.endsWith('/')?'index.html':'');
 if(!candidate.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 fs.readFile(candidate,(err,bytes)=>{if(err){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':types[path.extname(candidate)]||'application/octet-stream','cache-control':'no-store'}).end(bytes);});
});
const WIDTHS=[320,360,375,390,414,430,600,768,1024,1280,1440];
const vis=(page,sel)=>page.locator(sel).isVisible();
const text=(page,sel)=>page.locator(sel).innerText();
const store=(page,key)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
async function noOverflow(page,label){
 const r=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
 assert(r.sw<=r.cw,label+': page-level horizontal overflow '+r.sw+' > '+r.cw);
}
const KEY='lawScoring.plan.v1';
const at=iso=>new Date(iso+'T09:00:00+08:00');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/law-scoring/';
 const launch={headless:true}; if(process.env.CHROME_PATH)launch.executablePath=process.env.CHROME_PATH;
 const browser=await chromium.launch(launch);
 try{
  const errors=[]; let page;
  const fresh=async(width,height)=>{ const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,locale:'zh-TW',timezoneId:'Asia/Taipei',hasTouch:true,serviceWorkers:'block'}); const pg=await ctx.newPage();
    pg.on('pageerror',e=>errors.push(pg.url()+' '+String(e.stack||e).split('\n').slice(0,3).join(' @ '))); pg.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());}); if(page) await page.context().close(); page=pg; };
  const shot=async name=>{ if(shots){ fs.mkdirSync(shots,{recursive:true}); await page.screenshot({path:path.join(shots,name+'.png'),fullPage:true}); } };
  const open=async day=>{ await page.clock.setFixedTime(at(day)); await page.goto(base+'plan.html',{waitUntil:'load'}); await page.locator('#pl-body').waitFor(); };
  const chips=()=>page.locator('#pl-chips .rd-chip').allInnerTexts();
  const go=async t=>{ await page.locator('#pl-tab-'+t).click(); assert.equal(await page.locator('#pl-panel-'+t).isVisible(),true,t+' panel shown'); assert.equal(await page.locator('[role=tabpanel]:visible').count(),1,'only one panel shown'); };
  await fresh(390,844);

  // 空白瀏覽器、第一週：打底期、考試日期用估計值、五個檢核點都還在進行中
  await open('2026-11-18');
  assert.equal(await text(page,'#pl-phase'),'打底期・第 1 週'); let c=await chips(); assert(c.includes('距離考試 269 天')&&c.includes('下個檢核點 12/13（25 天後）')&&c.includes('本週 11/16–11/22'),c.join('|'));
  assert((await text(page,'#pl-exam-note')).includes('還沒設定')); assert.equal(await page.locator('#pl-cps .pl-cp').count(),5); assert.equal(await page.locator('#pl-cps .pl-cp.is-todo').count(),5);
  let week=await text(page,'#pl-week'); assert(week.includes('本週 0／30 題')&&week.includes('本週 0／7 題')&&week.includes('本週 0 題（目標 1 題）')&&week.includes('心理學')&&week.includes('共 0／34 堂'),week); assert(!week.includes('刑法'),'subjects without a total are not listed');
  assert(await page.locator('#pl-undo-psychology').isDisabled()); assert(await page.locator('#pl-next-criminal').isDisabled(),'no total set, nothing to complete'); assert.equal(await page.locator('#pl-phases details[open] summary').innerText(),'打底期（11/16–2/28）・現在'); assert.equal(await store(page,KEY),null);
  await noOverflow(page,'empty'); await shot('01-empty');
  // 進度分頁：心理學完成一堂與撤銷；焦點留在按鈕上；舊的紀錄格式照樣寫出
  await go('progress'); await page.locator('#pl-next-psychology').click(); await page.locator('#pl-next-psychology').click(); await page.locator('#pl-next-psychology').click();
  let pk=await store(page,KEY); assert.equal(pk['lecture:psych'].n,3); assert.deepEqual(pk['week:2026-11-16'],{psych:3,read:{}}); assert.equal(pk.subjects.list.length,7,'saving writes the seven subjects'); assert.equal(pk.subjects.list.find(x=>x.id==='psychology').units.filter(u=>u.x==='2026-11-18').length,3);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'pl-next-psychology'); assert((await text(page,'#pl-pg-status')).includes('第 3 堂'));
  await page.locator('#pl-undo-psychology').click(); pk=await store(page,KEY); assert.equal(pk['lecture:psych'].n,2); assert.deepEqual(pk['week:2026-11-16'],{psych:2,read:{}});
  // 講義科目先設章數，再完成；整科做完就算讀完
  await page.locator('#pl-mg-criminal > summary').click(); await page.locator('#pl-f-criminal-count').fill('4'); await page.locator('#pl-f-criminal-save').click(); assert((await text(page,'#pl-pg-status')).includes('已儲存'));
  await page.locator('#pl-next-criminal').click(); await page.locator('#pl-mg-counseling > summary').click(); await page.locator('#pl-f-counseling-count').fill('3'); await page.locator('#pl-f-counseling-save').click(); for(let i=0;i<3;i++) await page.locator('#pl-next-counseling').click();
  let s=await store(page,KEY); assert.deepEqual(s['week:2026-11-16'],{psych:2,read:{criminal:true,counseling:true}}); assert.deepEqual(s['done:reread'],{counseling:true}); assert(await page.locator('#pl-next-counseling').isDisabled(),'nothing left to complete');
  await page.locator('#pl-mg-psychology > summary').click(); await page.locator('#pl-f-psychology-count').fill('1'); await page.locator('#pl-f-psychology-save').click(); assert((await text(page,'#pl-pg-status')).includes('不能小於已完成')); assert.equal((await store(page,KEY)).subjects.list.find(x=>x.id==='psychology').units.length,34,'refused, nothing saved'); await page.locator('#pl-mg-psychology > summary').click(); await go('today');
  // 自動數字：今日題組、模擬題、完整寫題（其他頁面的紀錄只讀）
  await page.evaluate(()=>{ const RD=window.LawScoringRounds, Q=window.LawScoringData.questions; let st=RD.normalize(null); for(const x of RD.slots(Q).slice(0,7)) st=RD.record(st,x.id,'good','2026-11-17',1); st=RD.record(st,'mock:m1','good','2026-11-17',1); localStorage.setItem(RD.KEY,JSON.stringify(RD.pack(st)));
    localStorage.setItem('probation-study30-v251:v1',JSON.stringify({version:1,sessions:{'2026-11-16':{questionId:'a',finished:true},'2026-11-17':{questionId:'b',rating:'review'}}})); localStorage.setItem('lawScoring.v2',JSON.stringify({q1:{history:[{d:'2026-11-18',score:70}]}})); });
  const before=await page.evaluate(()=>['lawScoring.rounds.v1','probation-study30-v251:v1','lawScoring.v2'].map(k=>localStorage.getItem(k)));
  await page.reload({waitUntil:'load'}); await page.locator('#pl-body').waitFor(); week=await text(page,'#pl-week');
  assert(week.includes('本週 7／30 題')&&week.includes('本週 1／7 題')&&week.includes('本週 3 題（目標 1 題）')&&week.includes('心理學')&&week.includes('共 2／34 堂')&&week.includes('共 1／4 章')&&week.includes('共 3／3 章'),week);
  await go('progress'); await page.locator('#pl-next-psychology').click(); await go('plan'); await page.locator('#pl-paper-juvenile').check(); await go('today');
  assert.deepEqual(await page.evaluate(()=>['lawScoring.rounds.v1','probation-study30-v251:v1','lawScoring.v2'].map(k=>localStorage.getItem(k))),before,'other pages\' records are untouched'); await shot('02-filled');
  // 下一週：本週數字歸零，累計保留
  await open('2026-11-24'); assert.equal(await text(page,'#pl-phase'),'打底期・第 2 週'); week=await text(page,'#pl-week'); assert(week.includes('共 3／34 堂')&&week.includes('本週完成 0 堂')&&week.includes('本週 0 題（目標 1 題）'),week);
  assert(!week.includes('落後')&&week.includes('（每天 5 題）'),week); assert.equal(await page.locator('#pl-week li.is-late').count(),0);
  await page.evaluate(()=>{ const RD=window.LawScoringRounds; localStorage.setItem(RD.KEY,JSON.stringify(RD.pack(RD.setPerDay(RD.read(),[2,10,15,20,30])))); }); await page.reload({waitUntil:'load'}); await page.locator('#pl-body').waitFor();
  week=await text(page,'#pl-week'); assert(week.includes('（每天 2 題）')&&week.includes('照這個題數會超過考期'),week); assert.equal(await page.locator('#pl-week li.is-late').count(),1);
  await page.evaluate(()=>{ const RD=window.LawScoringRounds; localStorage.setItem(RD.KEY,JSON.stringify(RD.pack(RD.setPerDay(RD.read(),RD.ROUNDS.map(r=>r.perDay))))); });
  // 檢核點改日期與恢復
  await go('plan'); const cp0=page.locator('#pl-cps .pl-cp').first(); await cp0.locator('.pl-cp-edit summary').click(); await page.locator('#pl-cp-date-0').fill('2026-12-27'); await page.locator('#pl-cp-save-0').click();
  assert((await text(page,'#pl-cp-status')).includes('12/27')); assert.deepEqual((await page.evaluate(()=>JSON.parse(localStorage.getItem('lawScoring.plan.v1')))).checkpoints,{0:'2026-12-27'});
  assert((await page.locator('#pl-cps .pl-cp').first().innerText()).includes('原訂 12/13，已改到 12/27')); assert(await page.locator('#pl-cps .pl-cp').first().locator('.pl-cp-edit').evaluate(d=>d.open),'stays open after saving');
  await noOverflow(page,'checkpoint edit'); await shot('02b-cp-edit');
  await open('2026-12-14'); assert.equal(await page.locator('#pl-cps .pl-cp').first().getAttribute('class'),'pl-cp is-todo','moved later, not late'); assert((await chips()).includes('下個檢核點 12/27（13 天後）'));
  await go('plan'); await page.locator('#pl-cps .pl-cp').first().locator('.pl-cp-edit summary').click(); await page.locator('#pl-cp-reset-0').click(); assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('lawScoring.plan.v1')))).checkpoints,undefined);
  // 過了第一個檢核點還不到 10 堂：標示未達到並顯示調整方式
  await open('2026-12-14'); assert.equal(await page.locator('#pl-cps .pl-cp').first().getAttribute('class'),'pl-cp is-late'); assert((await page.locator('#pl-cps .pl-cp').first().innerText()).includes('調整：假日先保心理學')); assert((await chips()).includes('下個檢核點 1/10（27 天後）')); await shot('03-late');
  // 首頁倒數有設定時用它；穩固期、衝刺期
  await page.evaluate(()=>localStorage.setItem('psd-home-exam-countdown-v1',JSON.stringify({date:'2027-08-07',name:'觀護人考試',style:'standard',accent:'mint'})));
  await open('2027-03-02'); assert.equal(await text(page,'#pl-phase'),'穩固期・第 16 週'); assert((await chips()).includes('距離考試 158 天')); assert((await text(page,'#pl-exam-note')).includes('2027-08-07')); assert((await text(page,'#pl-week')).includes('（目標 6 題）')); assert.equal(await page.locator('#pl-phases details[open] summary').innerText(),'穩固期（3/1–6/13）・現在');
  await open('2027-06-20'); assert.equal(await text(page,'#pl-phase'),'衝刺期・第 31 週'); assert.equal(await page.locator('#pl-cps .pl-cp.is-late').count(),5); assert.equal(await page.locator('#pl-paper-juvenile').isChecked(),true);
  // 全部達成
  await page.evaluate(()=>{ const SP=window.LawScoringStudyPlan; let st=SP.read(); for(let i=0;i<34;i++) st=SP.completeNext(st,'psychology','2026-11-18'); for(const id of ['criminal','procedure','criminology','counseling']){ st=SP.setUnitCount(st,id,2); st=SP.completeNext(SP.completeNext(st,id,'2026-11-18'),id,'2026-11-19'); } for(const [id] of SP.PAPERS) st=SP.setPaper(st,id,true); localStorage.setItem(SP.KEY,JSON.stringify(SP.pack(st)));
    const RD=window.LawScoringRounds, Q=window.LawScoringData.questions; let rs=RD.normalize(null); for(const q of Q) rs=RD.record(rs,q.id,'good','2026-12-01',1); localStorage.setItem(RD.KEY,JSON.stringify(RD.pack(rs)));
    const ss={version:1,sessions:{}}; for(const d of ['2027-04-26','2027-04-27','2027-04-28','2027-04-29','2027-04-30','2027-05-01']) ss.sessions[d]={finished:true}; localStorage.setItem('probation-study30-v251:v1',JSON.stringify(ss)); });
  await page.reload({waitUntil:'load'}); await page.locator('#pl-body').waitFor(); assert.equal(await page.locator('#pl-cps .pl-cp.is-done').count(),4,'four met; the rounds one would finish after the exam'); assert(await page.locator('#pl-next-psychology').isDisabled()); assert((await text(page,'#pl-verdict-psychology')).includes('全部完成'));
  // 進度分頁：舊紀錄換算、網址直達、各科卡、完成與撤銷、排程、順延、逐堂日期、新增與刪除科目、不認得的欄位保留、鍵盤切換
  await fresh(390,844); await page.clock.setFixedTime(at('2026-12-12'));
  await page.addInitScript(()=>{ if(!localStorage.getItem('lawScoring.plan.v1')) localStorage.setItem('lawScoring.plan.v1',JSON.stringify({'lecture:psych':{n:4},'week:2026-12-07':{psych:2,read:{criminal:true}},'week:2026-11-30':{psych:2,read:{criminal:true}},'log:2026-12-01':{entries:[{id:'a',hours:3}]}})); });
  await page.goto(base+'plan.html#progress',{waitUntil:'load'}); await page.locator('#pl-body').waitFor();
  assert.equal(await page.locator('#pl-panel-progress').isVisible(),true,'the hash opens the progress tab'); assert.equal(await page.locator('#pl-tab-progress').getAttribute('aria-selected'),'true'); assert.equal(await page.locator('[role=tabpanel]:visible').count(),1);
  assert.equal(await store(page,KEY).then(x=>x.subjects),undefined,'viewing writes nothing');
  let ov=await text(page,'#pl-overview'); assert(ov.includes('13%')&&ov.includes('78 天')&&ov.includes('4/29 週四')&&ov.includes('32 個單元')&&ov.includes('本週已完成 3'),ov); assert((await text(page,'#pl-ov-verdict')).includes('晚於目標日 2/28'));
  assert.equal(await page.locator('#pl-overview svg[role=img]').getAttribute('aria-label'),'全部完成 13%'); assert.equal(await page.locator('#pl-subjects article.pl-card').count(),7); assert.equal(await page.locator('#pl-subjects [role=progressbar]').count(),7);
  const names=await page.locator('#pl-subjects article.pl-card h3').allInnerTexts(); assert.deepEqual(names,['刑法','刑事訴訟法','心理學','保安處分執行法','犯罪學','諮商與輔導','少年事件處理法'],'the seven subjects in the order asked for');
  assert((await text(page,'#pl-verdict-psychology')).includes('照最近速度預計 5/19 完成，晚 12 週')&&(await text(page,'#pl-verdict-psychology')).includes('每週需要 2.7 堂')); assert((await text(page,'#pl-card-criminal')).includes('50%')); assert((await text(page,'#pl-verdict-security')).includes('還沒設定總數'));
  await shot('03-progress'); await noOverflow(page,'progress');
  await page.locator('#pl-next-psychology').click(); pk=await store(page,KEY); assert.equal(pk['lecture:psych'].n,5); assert.equal(pk['week:2026-12-07'].psych,3); assert.deepEqual(pk['log:2026-12-01'],{entries:[{id:'a',hours:3}]},'fields from newer versions survive an edit'); assert.equal(await page.evaluate(()=>document.activeElement.id),'pl-next-psychology');
  await page.locator('#pl-undo-psychology').click(); pk=await store(page,KEY); assert.equal(pk['lecture:psych'].n,4); assert.equal(pk['week:2026-12-07'].psych,2,'undo restores the week');
  // 排程：週六、週日各 1 堂；今天（週六）排到第 5 堂，在今天分頁打勾
  await page.locator('#pl-mg-psychology > summary').click(); await page.locator('#pl-f-psychology-start').fill('2026-12-12'); await shot('03b-manage'); await noOverflow(page,'manage open'); await page.locator('#pl-f-psychology-sched').click();
  let U=(await store(page,KEY)).subjects.list.find(x=>x.id==='psychology').units; assert.equal(U[4].d,'2026-12-12'); assert.equal(U[5].d,'2026-12-13'); assert.equal(U[6].d,'2026-12-19'); assert.equal(U[0].d,undefined,'finished lessons are not rescheduled');
  assert((await text(page,'#pl-card-psychology')).includes('下一次排定 12/12 週六'));
  await go('today'); assert((await text(page,'#pl-td')).includes('心理學 第 5 堂')); assert.equal(await page.locator('#pl-td li').count(),1); await page.locator('#pl-td-psychology-4').check(); U=(await store(page,KEY)).subjects.list.find(x=>x.id==='psychology').units; assert.equal(U[4].x,'2026-12-12'); assert((await text(page,'#pl-td-status')).includes('完成：心理學 第 5 堂'));
  await page.locator('#pl-td-psychology-4').uncheck(); U=(await store(page,KEY)).subjects.list.find(x=>x.id==='psychology').units; assert.equal(U[4].x,undefined); await shot('03c-today');
  // 順延與逐堂改日期
  await go('progress'); await page.locator('#pl-f-psychology-from').fill('6'); await page.locator('#pl-f-psychology-days').fill('7'); await page.locator('#pl-f-psychology-shift').click(); U=(await store(page,KEY)).subjects.list.find(x=>x.id==='psychology').units; assert.equal(U[4].d,'2026-12-12'); assert.equal(U[5].d,'2026-12-20'); assert.equal(U[6].d,'2026-12-26');
  await page.locator('#pl-mg-psychology .pl-units summary').click(); await page.locator('#pl-u-psychology-6-d').fill('2027-01-01'); U=(await store(page,KEY)).subjects.list.find(x=>x.id==='psychology').units; assert.equal(U[6].d,'2027-01-01'); assert.equal(await page.locator('#pl-mg-psychology').evaluate(d=>d.open),true,'stays open after saving');
  await page.locator('#pl-u-psychology-6-x').check(); U=(await store(page,KEY)).subjects.list.find(x=>x.id==='psychology').units; assert.equal(U[6].x,'2026-12-12'); await page.locator('#pl-u-psychology-6-x').uncheck();
  // 新增與刪除科目
  await page.locator('#pl-add-name').fill('民法'); await page.locator('#pl-add-kind').selectOption('lecture'); await page.locator('#pl-add-go').click(); assert.equal(await page.locator('#pl-card-c1').count(),1); assert.equal(await page.locator('#pl-mg-c1').evaluate(d=>d.open),true,'a new subject opens its settings');
  await page.locator('#pl-f-c1-count').fill('38'); await page.locator('#pl-f-c1-hours').fill('2.5'); await page.locator('#pl-f-c1-goal').fill('2027-02-28'); await page.locator('#pl-f-c1-save').click(); assert((await text(page,'#pl-card-c1')).includes('38'));
  assert.equal(await page.locator('#pl-f-c1-del').isDisabled(),true); await page.locator('#pl-f-c1-sure').check(); await page.locator('#pl-f-c1-del').click(); assert.equal(await page.locator('#pl-card-c1').count(),0);
  assert.equal(await page.locator('#pl-add-name').inputValue(),''); await page.locator('#pl-add-go').click(); assert((await text(page,'#pl-pg-status')).includes('請輸入科目名稱'));
  await page.locator('#pl-tab-progress').focus(); await page.keyboard.press('ArrowRight'); assert.equal(await page.locator('#pl-panel-plan').isVisible(),true); assert(page.url().endsWith('#plan')); assert.equal(await page.evaluate(()=>document.activeElement.id),'pl-tab-plan');
  await page.keyboard.press('ArrowRight'); assert.equal(await page.locator('#pl-panel-today').isVisible(),true,'wraps around'); await page.keyboard.press('Home'); assert.equal(await page.evaluate(()=>document.activeElement.id),'pl-tab-today');
  // 新使用者：沒有排程也沒有進度，只告訴每週需要幾堂；今天沒有排定
  await fresh(390,844); await open('2026-11-18'); assert((await text(page,'#pl-td-note')).includes('今天沒有排定')); await go('progress'); assert((await text(page,'#pl-verdict-psychology')).includes('沒有排程')&&(await text(page,'#pl-verdict-psychology')).includes('每週需要 2.4 堂')); assert((await text(page,'#pl-overview')).includes('0%'));
  // 起算日前
  await fresh(390,844); await open('2026-11-15'); assert.equal(await text(page,'#pl-phase'),'打底期・11/16 開始');
  // 各寬度
  for(const wd of WIDTHS){ await fresh(wd,wd<600?740:900); await open('2026-11-18'); await go('progress'); await page.locator('#pl-next-psychology').click(); await go('today'); await noOverflow(page,'today '+wd); await go('progress'); await page.locator('#pl-mg-psychology > summary').click(); await page.locator('#pl-mg-psychology .pl-units summary').click(); await noOverflow(page,'progress '+wd); await go('plan'); await page.locator('.cm-settings summary').click(); await page.evaluate(()=>document.querySelectorAll('#pl-phases details').forEach(d=>{d.open=true;})); await noOverflow(page,'plan '+wd);
    for(const t of ['today','progress','plan']){ await go(t); for(const b of await page.locator('.pl-tabs button, .pl-step button, .pl-check:visible, .pl-manage button:visible, .pl-manage input:visible:not([type=checkbox]), .pl-manage select:visible').all()){ const bb=await b.boundingBox(); if(bb) assert(bb.height>=44,'touch target height at '+wd+' in '+t); } } if(wd===320||wd===1280) await shot('w'+wd); }
  // 申論評分參考：入口與今日清單
  await fresh(390,844); await page.clock.setFixedTime(at('2026-11-18')); await page.goto(base,{waitUntil:'load'}); assert.equal(await page.locator('.rounds-entry a').nth(1).getAttribute('href'),'plan.html'); await page.locator('#today summary').click();
  await page.waitForFunction(()=>document.querySelectorAll('#today-list li').length>=6); const first=await page.locator('#today-list li').first().innerText(); assert(first.includes('讀書計畫：打底期第 1 週・心理學 0／34 堂・下個檢核點 12/13'),first); await noOverflow(page,'index');
  assert.deepEqual(errors,[]);
  console.log('PASS law-scoring plan browser: phases, weekly numbers, manual records, checkpoints, other records untouched, widths');
 } finally { await browser.close(); server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
