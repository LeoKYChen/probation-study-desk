'use strict';
/* T01–T02 isolated browser smoke test. Requires playwright browsers; no external AI calls. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(process.argv[2]||'.');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8',
  '.json':'application/json;charset=utf-8','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{
  try{
    let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(pathname.startsWith('/probation-study-desk/'))pathname=pathname.slice('/probation-study-desk'.length);
    const target=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
    if(!target.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    fs.readFile(target,(err,data)=>{
      res.writeHead(err?404:200,{'content-type':mime[path.extname(target)]||'application/octet-stream','cache-control':'no-store'});
      res.end(err?'not found':data);
    });
  }catch{res.writeHead(400).end('bad request');}
});
async function exercise(engine,base){
  if(!fs.existsSync(engine.executablePath()))
    throw Error('Missing Playwright '+engine.name()+' browser. Install the matching browser before running this test.');
  const browser=await engine.launch({headless:true});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Taipei',locale:'zh-TW',serviceWorkers:'block'});
    const page=await context.newPage(),errors=[],posts=[];
    page.on('pageerror',error=>errors.push(String(error)));
    page.on('request',request=>{if(request.method()==='POST')posts.push(request.url());});
    await page.clock.install({time:new Date('2026-11-13T08:00:00+08:00')});
    await page.goto(base+'professional/',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.Study30App?.structureCoachContext&&window.Study30LegalCoachModel?.getLegalCoachContext);
    assert.equal(await page.locator('#aiLegalCoachPrototype').count(),0,'feature flag off by default');
    await page.goto(base+'professional/?aiLegalCoach=mock',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.Study30App?.structureCoachContext&&window.Study30LegalCoachModel?.getLegalCoachContext);
    assert.equal(await page.locator('#aiLegalCoachPrototype').isVisible(),true,'mock available on legal structure day');
    assert.equal(await page.locator('#aiLegalCoachTry').isDisabled(),true,'blank draft cannot request feedback');
    assert.match(await page.locator('#aiLegalCoachPrototype').innerText(),/沒有連接 AI/);
    const daily=await page.evaluate(()=>Study30LegalCoachModel.getLegalCoachContext(Study30App));
    assert.equal(daily.subject,'刑法');
    assert(daily.questionId&&daily.questionBody,'read-only seam includes actual daily question');
    await page.locator('#essayPracticeSubject').selectOption('心理學');
    const stillDaily=await page.evaluate(()=>Study30LegalCoachModel.getLegalCoachContext(Study30App));
    assert.equal(stillDaily.questionId,daily.questionId,'free-subject editor must not change AI daily question');
    await page.locator('#essayPracticeSubject').selectOption('today');
    await page.locator('#coach-facts').fill('完全虛構的甲乙事件，相關行為仍待釐清');
    assert.equal(await page.locator('#aiLegalCoachTry').isDisabled(),true);
    await page.locator('#coach-coreQuestion').fill('甲的行為是否符合題目所問之法律要件？');
    assert.equal(await page.locator('#aiLegalCoachTry').isEnabled(),true);
    await page.locator('#aiLegalCoachTry').click();
    await page.locator('#aiLegalCoachFeedback').getByText('固定示範回饋（非真正 AI 分析）').waitFor();
    assert.equal(await page.locator('#aiLegalCoachFeedback ol li').count(),2);
    await page.locator('#aiLegalCoachCopy').click();
    const copied=await page.locator('#aiLegalCoachStatus').innerText();
    assert.match(copied,/已複製|手動複製/);
    await page.locator('#coach-prerequisites').fill('需要確認實體法規範及其他前提');
    await page.locator('#nextPhase').click();
    assert.equal((await page.evaluate(()=>Study30LegalCoachModel.getLegalCoachContext(Study30App))).phase,1);
    assert.equal(await page.locator('#aiLegalCoachTry').isDisabled(),true);
    await page.locator('#coach-title-0').fill('一、適用前提');
    await page.locator('#coach-question-0').fill('先確認適用範圍？');
    await page.locator('#coach-title-1').fill('二、實體要件');
    await page.locator('#coach-question-1').fill('行為事實如何涵攝？');
    await page.locator('#aiLegalCoachTry').click();
    await page.locator('#aiLegalCoachFeedback').getByText(/檢查各段要回答的問題/).waitFor();
    await page.locator('#nextPhase').click();
    assert.equal((await page.evaluate(()=>Study30LegalCoachModel.getLegalCoachContext(Study30App))).phase,2);
    assert.equal(await page.locator('#aiLegalCoachTry').isDisabled(),true);
    await page.locator('#coach-issue').fill('甲的行為有無符合相關要件');
    await page.locator('#coach-rule').fill('先提出可能的法律規範，具體條號待查');
    await page.locator('#coach-application').fill('需將甲的行為逐一對照要件');
    assert.equal(await page.locator('#aiLegalCoachTry').isEnabled(),true,'hint can precede written conclusion');
    await page.locator('#aiLegalCoachTry').click();
    await page.locator('#aiLegalCoachFeedback').getByText(/檢查你寫下的規範/).waitFor();
    await page.locator('#coach-conclusion').fill('仍需依法定要件判斷');
    await page.locator('#nextPhase').click();
    assert.equal((await page.evaluate(()=>Study30LegalCoachModel.getLegalCoachContext(Study30App))).phase,3);
    assert.equal(await page.locator('#aiLegalCoachTry').isDisabled(),true);
    await page.locator('#coach-weakness').fill('我缺少規範要件與題目事實的對應');
    await page.locator('#aiLegalCoachTry').click();
    await page.locator('#aiLegalCoachFeedback').getByText(/把你已發現的結構弱點/).waitFor();
    const store=await page.evaluate(()=>JSON.parse(localStorage.getItem('probation-study30-v251:v1')));
    assert.equal('aiLegalCoachV1'in store.sessions['2026-11-13'],false,'T02 must not persist AI output');
    assert.equal('aiReviewTexts'in store.sessions['2026-11-13'],false,'existing AI review remains untouched');
    assert.deepEqual(posts,[],'mock should never make POST requests');
    for(const width of [320,390]){
      await page.setViewportSize({width,height:844});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+2),false,
        'no horizontal overflow at '+width);
    }
    await page.clock.setSystemTime(new Date('2026-11-11T08:00:00+08:00'));
    await page.reload();
    await page.waitForFunction(()=>window.Study30App?.structureCoachContext&&window.Study30LegalCoachModel?.getLegalCoachContext);
    await page.locator('#practiceStructure').click();
    assert.equal(await page.locator('#structureCoachPanel').isVisible(),true,'original theory coach still works');
    assert.equal(await page.locator('#aiLegalCoachPrototype').count(),0,'AI legal mock hidden on criminology day');
    assert.deepEqual(errors,[],'no page errors');
    console.log('PASS '+engine.name()+' '+base+' AI legal mock flag, 4 phases, subject isolation, offline-only');
    await context.close();
  }finally{await browser.close();}
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const origin='http://127.0.0.1:'+server.address().port;
    for(const engine of [chromium,webkit])for(const prefix of ['/','/probation-study-desk/'])
      await exercise(engine,origin+prefix);
  }finally{server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;server.close();});
