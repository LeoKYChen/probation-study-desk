'use strict';
// Synthetic HTTPS-only browser acceptance. All external HTTP traffic is intercepted.
// Never use real keys, user data, or production storage.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),DAY='2026-11-13',KEY='probation-study30-v251:v1',TOKEN='synthetic-browser-test-key';
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json;charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff':'font/woff','.webmanifest':'application/manifest+json'};
const server=https.createServer({key:fs.readFileSync(process.env.LEGAL_COACH_TEST_TLS_KEY),cert:fs.readFileSync(process.env.LEGAL_COACH_TEST_TLS_CERT)},(req,res)=>{
 try{
  const p=decodeURIComponent(new URL(req.url,'https://localhost').pathname);
  const f=path.resolve(root,'.'+p+(p.endsWith('/')?'index.html':''));
  if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(f,(err,data)=>{res.writeHead(err?404:200,{'content-type':mime[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});res.end(err?'not found':data)});
 }catch{res.writeHead(400).end();}
});
const answer={summary:'請核對具體事實',issueMap:[{title:'甲的行為',anchor:'甲製作資料',coverage:'covered',question:'哪一個事實支持你的推論？',nextAction:'核對事實'},{title:'乙的行為',anchor:'乙交付花瓶',coverage:'missing',question:'你會怎麼描述乙的行為？',nextAction:'簡述當時的情境'},{title:'後續結果',anchor:'花瓶後來碎裂',coverage:'unlinked',question:'碎裂這項事實還需要回答什麼？',nextAction:'寫成一個問句'}],uncertainties:[],sources:[]};
async function exercise(engine,origin){
 const browser=await engine.launch({headless:true});
 try{
  const ctx=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:'block',viewport:{width:390,height:844},locale:'zh-TW',timezoneId:'Asia/Taipei',acceptDownloads:true});
  let calls=0,starterCalls=0,lists=0,external=0;
  const cors={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};
  await ctx.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin===origin){if(u.pathname.endsWith('/legal-coach-laws.json'))return route.fulfill({status:404,body:'not found'});return route.continue();}
   if(u.origin!=='https://api.openai.com'){external++;return route.abort();}
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
   assert.equal(req.headers().authorization,'Bearer '+TOKEN);
   if(u.pathname==='/v1/models'&&req.method()==='GET'){lists++;return route.fulfill({json:{data:[{id:'synthetic-model'}]},headers:cors});}
   assert.equal(u.pathname,'/v1/responses');assert.equal(req.method(),'POST');
   const data=req.postDataJSON();assert.equal(data.model,'synthetic-model');assert.ok(!JSON.stringify(data).includes(TOKEN));
   if(data.input.includes('起步追問 v1')){
    starterCalls++;assert.equal(data.max_output_tokens,8192);assert.ok(data.input.includes('"previous":{}'));
    const question=data.input.includes('"subject":"犯罪學"')?'題目要你先比較什麼？':'題目先要你回答誰？';
    return route.fulfill({headers:cors,json:{status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({question})}]}]}});
   }
   calls++;
   assert.equal(data.max_output_tokens,16384);assert.equal(data.store,false);assert.ok(data.input.includes('虛構'));assert.ok(data.input.includes('先呈現整張爭點地圖'));assert.ok(data.input.includes('每個相互獨立的問題應單列'));assert.ok(!JSON.stringify(data).includes(TOKEN));
   return route.fulfill({headers:cors,json:{status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(answer)}]}]}});
  });
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.clock.setFixedTime(new Date('2026-11-13T08:00:00+08:00'));
  await page.goto(origin+'/professional/?aiLegalCoach=mock',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.Study30App?.saveLegalCoachFeedback&&window.Study30LegalCoachBYOKUI);
  async function starter(p,expected){
   const g=p.locator('.coach-starter');
   await g.getByText('我卡住了',{exact:true}).click();
   await g.getByText('用 AI 問我一題（選用）',{exact:true}).click();
   const ap=g.locator('.legal-coach-byok');
   await ap.getByLabel('起步 API Key',{exact:true}).fill(TOKEN);
   await ap.getByLabel('起步模型 ID',{exact:true}).fill('synthetic-model');
   const ask=ap.getByRole('button',{name:'請 AI 問我一題',exact:true}),opt=ap.getByRole('checkbox');
   assert.equal(await p.locator('#coach-facts').inputValue(),'','no draft required');
   assert.equal(await ask.isDisabled(),true);
   const previous=starterCalls;
   await opt.check();
   assert.equal(starterCalls,previous,'consent alone never calls API');
   await ask.click();
   await ap.getByText(expected,{exact:true}).waitFor();
   assert.equal(starterCalls,previous+1);
   assert.equal(await opt.isChecked(),false);
   assert.equal(await p.locator('#coach-facts').inputValue(),'','AI did not insert answer');
  }
  await starter(page,'題目先要你回答誰？');

  await page.locator('#aiLegalCoachPrototype > summary').click();
  await page.locator('#legalCoachByok > summary').click();
  const panel=page.locator('#legalCoachByok'),key=panel.locator('input[type=password]'),model=panel.locator('input[list]'),limit=panel.locator('input[type=number]'),consent=panel.locator('input[type=checkbox]');
  const generate=panel.getByRole('button',{name:'取得 AI 教練追問',exact:true});
  assert.equal(await limit.inputValue(),'8192');
  assert.equal(await generate.isDisabled(),true);assert.equal(calls,0);
  await page.locator('#coach-facts').fill('完全虛構事實：甲乙事件。');
  await page.locator('#coach-coreQuestion').fill('是否符合構成要件？');
  await key.fill(TOKEN);
  await panel.getByRole('button',{name:'測試連線／取得模型',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#legalCoachByokModels option[value="synthetic-model"]'));
  assert.equal(lists,1);assert.equal(calls,0);
  await model.fill('synthetic-model');await limit.fill('16384');
  await consent.check();assert.equal(await generate.isEnabled(),true);
  await page.locator('#coach-facts').fill('完全虛構事實：甲乙事件，修正。');
  assert.equal(await consent.isChecked(),false,'edit revokes consent');
  assert.equal(await generate.isDisabled(),true);
  await consent.check();await generate.click();
  await page.waitForFunction(()=>document.querySelector('#aiLegalCoachFeedback')?.textContent.includes('請核對具體事實'));
  const shown=page.locator('#aiLegalCoachFeedback');
  assert.equal(await shown.getByRole('heading',{name:'全題爭點地圖',exact:true}).count(),1);
  assert.equal(await shown.locator('ol > li').count(),3);
  assert.equal(await shown.getByText(answer.issueMap[0].question,{exact:true}).count(),1);
  assert.equal(await shown.getByText(answer.issueMap[1].question,{exact:true}).count(),0);
  await shown.getByRole('textbox',{name:'我的回答'}).fill('第一點回答');
  await shown.getByRole('button',{name:'保存並到下一點',exact:true}).click();
  assert.equal(await shown.getByText(answer.issueMap[1].question,{exact:true}).count(),1);
  await shown.getByRole('textbox',{name:'我的回答'}).fill('第二點回答');
  await shown.getByRole('button',{name:'保存這一點',exact:true}).click();
  const third=shown.getByRole('button',{name:/後續結果/});
  await third.click();
  assert.equal(await shown.getByText(answer.issueMap[2].question,{exact:true}).count(),1);
  await shown.getByRole('button',{name:/甲的行為/}).click();
  assert.equal(await shown.getByRole('textbox',{name:'我的回答'}).inputValue(),'第一點回答');
  assert.equal(calls,1,'answering or switching points never calls the provider');
  assert.equal(await consent.isChecked(),false);
  const record=await page.evaluate(([k,d])=>JSON.parse(localStorage.getItem(k)).sessions[d],[KEY,DAY]);
  const saved=Object.values(record.legalCoachFeedback)[0];
  assert.equal(saved.feedback.status,'byok');assert.equal(saved.feedback.promptVersion,'byok-v3');assert.deepEqual(saved.issueReplies,['第一點回答','第二點回答','']);assert.equal(saved.feedback.modelVersion,'synthetic-model');assert.equal(record.phase,0);assert.equal(record.structureCoach.facts,'完全虛構事實：甲乙事件，修正。');
  const stored=await page.evaluate(()=>JSON.stringify({local:{...localStorage},session:{...sessionStorage}}));assert.ok(!stored.includes(TOKEN));
  for(const width of [320,375,390,768]){
   await page.setViewportSize({width,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),'horizontal overflow '+width);
  }
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.Study30App?.readLegalCoachFeedback);
  assert.equal(await page.locator('#legalCoachByok input[type=password]').inputValue(),'','key cleared on reload');
  assert.equal(await page.evaluate(()=>Study30App.readLegalCoachFeedback()?.feedback.status),'byok');
  assert.deepEqual(await page.evaluate(()=>Study30App.readLegalCoachFeedback()?.issueReplies),['第一點回答','第二點回答','']);
  assert.equal(calls,1,'reload cannot generate');
  const theory=await ctx.newPage();theory.on('pageerror',e=>errors.push(String(e)));
  await theory.clock.setFixedTime(new Date('2026-11-11T08:00:00+08:00'));
  await theory.goto(origin+'/professional/?aiLegalCoach=mock',{waitUntil:'domcontentloaded'});
  await theory.waitForFunction(()=>window.Study30App?.structureCoachContext);
  await theory.locator('#practiceStructure').click();
  assert.equal(await theory.locator('#legalCoachByok').count(),0,'theory cannot use the law map');
  await starter(theory,'題目要你先比較什麼？');
  assert.equal(starterCalls,2);assert.equal(calls,1);
  assert.deepEqual(errors,[],'browser errors');console.log('PASS '+engine.name()+' HTTPS BYOK consent, model lookup, token limit, persistence, reload, mobile widths (external AI mocked)');
  await ctx.close();
 }finally{await browser.close();}
}
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));try{const origin='https://127.0.0.1:'+server.address().port;for(const engine of [chromium,webkit])await exercise(engine,origin);}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
