// Run with NODE_PATH pointing to Playwright. Synthetic fixtures only.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.json':'application/json;charset=utf-8','.css':'text/css;charset=utf-8'};
const server=http.createServer((req,res)=>{
 let rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,''),abs;
 if(rel.endsWith('/')||!rel)rel+='index.html';
 abs=path.resolve(root,rel);
 if(!abs.startsWith(root+path.sep)){res.writeHead(403).end();return}
 fs.readFile(abs,(error,data)=>{
  if(error){res.writeHead(404).end('missing');return}
  res.writeHead(200,{'content-type':mime[path.extname(abs)]||'application/octet-stream'}).end(data);
 });
});
const json=JSON.stringify;
const key='probation-study30-v251:v1',common='psd-common-subjects-v1',archive='psd-unified-backup-conflicts-v1';
const first={version:1,sessions:{'2026-10-17':{date:'2026-10-17',notes:['Mac記錄'],essayDrafts:{Q1:{fullAnswer:'Mac原答案'}}}}};
const newer={version:1,sessions:{'2026-10-17':{date:'2026-10-17',notes:['iPhone更新'],essayDrafts:{Q1:{fullAnswer:'iPhone不同答案'}}},'2026-10-18':{date:'2026-10-18',notes:['手機新增'],essayDrafts:{Q2:{fullAnswer:'新增題目'}}}}};
async function takeDownload(page,click){
 const event=page.waitForEvent('download');await click();
 const dl=await event,dir=fs.mkdtempSync('/tmp/backup-e2e-'),file=path.join(dir,'saved.json');
 await dl.saveAs(file);
 return JSON.parse(fs.readFileSync(file,'utf8'));
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port, browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
 try{
  // Reproduce a clean learner profile that only visited two daily questions.
  const emptyCtx=await browser.newContext({viewport:{width:390,height:844},locale:'zh-TW'});
  const untouched=await emptyCtx.newPage();
  await untouched.goto(base+'/backup/');
  const emptySessions={version:1,sessions:{
   '2026-10-17':{date:'2026-10-17',mode:'30',questionId:'synthetic-Q1',phase:0,remaining:300,elapsed:0,notes:[],rating:null,finished:false},
   '2026-10-16':{date:'2026-10-16',mode:'30',questionId:'synthetic-Q2',phase:0,remaining:300,elapsed:0,notes:[],rating:null,finished:false}
  }};
  await untouched.evaluate(input=>{
   localStorage.setItem(input.key,JSON.stringify(input.sessions));
   localStorage.setItem('probation-study-desk-v24','{}');
   localStorage.setItem('probation-study-desk-v2',JSON.stringify({'old-Q1':{issue:'歷史答案'}}));
  },{key,sessions:emptySessions});
  await untouched.reload();
  const emptySummary=await untouched.locator('#summary').innerText();
  assert.match(emptySummary,/已儲存的學習／閱讀紀錄：0 筆/);
  assert.doesNotMatch(emptySummary,/尚未開始的工作階段：2 筆/);
  assert.doesNotMatch(await untouched.locator('#modules').innerText(),/空白儲存區|舊版考古題/);
  const mobileLayout=await untouched.evaluate(()=>{
   const controls=['#export','#refresh','label[for="importFile"]','#downloadConflicts'];
   const boxes=controls.map(q=>{const b=document.querySelector(q).getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height};});
   return {boxes,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  assert.equal(mobileLayout.overflow<=1,true,'backup mobile must not overflow viewport');
  assert(mobileLayout.boxes.every(b=>Math.abs(b.x-mobileLayout.boxes[0].x)<=1&&Math.abs(b.width-mobileLayout.boxes[0].width)<=1&&b.height>=50),'backup mobile buttons must align with the same width and touch height');
  const zeroBundle=await takeDownload(untouched,()=>untouched.locator('#export').click());
  assert.deepEqual(JSON.parse(zeroBundle.data[key]),emptySessions,'export must preserve empty sessions unchanged');
  assert.equal(zeroBundle.data['probation-study-desk-v24'],'{}','an empty record map must be kept in backup');
  assert.equal(JSON.parse(zeroBundle.data['probation-study-desk-v2'])['old-Q1'].issue,'歷史答案','hidden legacy records must still be backed up');
  // Only after explicit backup, confirmations and typed word does a reset become available.
  await untouched.evaluate(()=>localStorage.setItem('jj-font','18'));
  await untouched.reload();
  assert.equal(await untouched.locator('#clearLearning').isDisabled(),true);
  await takeDownload(untouched,()=>untouched.locator('#clearBackupBefore').click());
  await untouched.locator('#clearBackupConfirmed').check();
  await untouched.locator('#clearTabsConfirmed').check();
  await untouched.locator('#clearTyped').fill('清除');
  assert.equal(await untouched.locator('#clearLearning').isEnabled(),true);
  untouched.on('dialog',dialog=>dialog.accept());
  await untouched.locator('#clearLearning').click();
  const cleared=await untouched.evaluate(k=>({old:localStorage.getItem(k),legacy:localStorage.getItem('probation-study-desk-v24'),font:localStorage.getItem('jj-font')}),key);
  assert.equal(cleared.old,null);
  assert.equal(cleared.legacy,null);
  assert.equal(cleared.font,'18');
  assert.match(await untouched.locator('#message').innerText(),/已清除/);
  assert.equal(await untouched.locator('#clearLearning').isDisabled(),true);
  await emptyCtx.close();
  const a=await browser.newContext({viewport:{width:390,height:844},locale:'zh-TW'});
  const page=await a.newPage();
  await page.goto(base+'/backup/');
  await page.evaluate(args=>{localStorage.setItem(args.key,JSON.stringify(args.first));localStorage.setItem(args.common,JSON.stringify({schema:args.common,drafts:{'full:12':{text:'一篇作文'}},english:{}}));}, {key,first,common});
  await page.reload();await page.locator('#export').waitFor();
  assert.match(await page.locator('#summary').innerText(),/已儲存的學習／閱讀紀錄：2 筆/);
  const bundle=await takeDownload(page,()=>page.locator('#export').click());
  assert.equal(bundle.format,'psd-unified-learning-backup');
  assert.equal(JSON.parse(bundle.data[key]).sessions['2026-10-17'].essayDrafts.Q1.fullAnswer,'Mac原答案');
  const b=await browser.newContext({viewport:{width:390,height:844},locale:'zh-TW'});
  const phone=await b.newPage();await phone.goto(base+'/backup/');
  await phone.locator('#importFile').setInputFiles({name:'study.json',mimeType:'application/json',buffer:Buffer.from(json(bundle))});
  await phone.locator('#preview').waitFor({state:'visible'});
  assert.match(await phone.locator('#previewTable').innerText(),/專業科目每日30分鐘/);
  await takeDownload(phone,()=>phone.locator('#backupBefore').click());
  await phone.locator('#confirmSafe').check();await phone.locator('#confirmTabs').check();
  phone.on('dialog',dialog=>dialog.accept());
  await phone.locator('#restore').click();
  assert.match(await phone.locator('#message').innerText(),/完成匯入/);
  let restored=await phone.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  assert.equal(restored.sessions['2026-10-17'].essayDrafts.Q1.fullAnswer,'Mac原答案');
  await phone.reload();await phone.locator('#export').waitFor();
  // Re-import another phone after the same day was edited; never overwrite Mac.
  const conflicting={...bundle,data:{...bundle.data,[key]:json(newer)}};
  await phone.locator('#importFile').setInputFiles({name:'phone.json',mimeType:'application/json',buffer:Buffer.from(json(conflicting))});
  await phone.locator('#preview').waitFor({state:'visible'});
  assert.match(await phone.locator('#conflicts').innerText(),/1 筆/);
  await takeDownload(phone,()=>phone.locator('#backupBefore').click());
  await phone.locator('#confirmSafe').check();await phone.locator('#confirmTabs').check();await phone.locator('#restore').click();
  restored=await phone.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  assert.equal(restored.sessions['2026-10-17'].essayDrafts.Q1.fullAnswer,'Mac原答案');
  assert.equal(restored.sessions['2026-10-18'].essayDrafts.Q2.fullAnswer,'新增題目');
  const alts=await phone.evaluate(k=>JSON.parse(localStorage.getItem(k)),archive);
  assert.equal(alts.entries[0].incoming.essayDrafts.Q1.fullAnswer,'iPhone不同答案');
  const exportedConflicts=await takeDownload(phone,()=>phone.locator('#downloadConflicts').click());
  assert.equal(exportedConflicts.entries.length,1);
  await phone.reload();
  assert.match(await phone.locator('#summary').innerText(),/已儲存的學習／閱讀紀錄：3 筆/);
  const safeExport=await takeDownload(phone,()=>phone.locator('#clearBackupBefore').click());
  assert(safeExport.data[key],'clear backup must contain saved answers');
  await phone.locator('#clearBackupConfirmed').check();
  await phone.locator('#clearTabsConfirmed').check();
  await phone.locator('#clearTyped').fill('清除');
  await phone.locator('#clearLearning').click();
  assert.equal(await phone.evaluate(k=>localStorage.getItem(k),key),null);
  assert.equal(await phone.evaluate(k=>localStorage.getItem(k),archive),null);
  assert.match(await phone.locator('#message').innerText(),/已清除/);
  // A previously imported mobile rating can be recovered without losing desktop answers.
  const recoveryCtx=await browser.newContext({viewport:{width:390,height:844},locale:'zh-TW'});
  const recovery=await recoveryCtx.newPage();await recovery.goto(base+'/backup/');
  const desktopSessions={version:1,sessions:{
   '2026-11-09':{date:'2026-11-09',questionId:'Q-psych',rating:null,essayDrafts:{Q1:{fullAnswer:'保留電腦答案'}}},
   '2026-11-10':{date:'2026-11-10',questionId:'Q-counsel',rating:null,updatedAt:'2026-11-10T06:00:00Z'},
   '2026-11-20':{date:'2026-11-20',questionId:'Q-law',rating:null,notes:[]}
  }};
  const mobileSessions={version:1,sessions:{
   '2026-11-09':{date:'2026-11-09',questionId:'Q-psych',rating:'review',ratingUpdatedAt:'2026-11-09T15:00:00Z'},
   '2026-11-10':{date:'2026-11-10',questionId:'Q-counsel',rating:'review',ratingUpdatedAt:'2026-11-10T05:00:00Z'},
   '2026-11-20':{date:'2026-11-20',questionId:'Q-law',rating:'partial',notes:['手機留下的筆記']}
  }};
  await recovery.evaluate(args=>localStorage.setItem(args.key,JSON.stringify(args.sessions)),{key,sessions:desktopSessions});
  await recovery.reload();
  await recovery.locator('#importFile').setInputFiles({name:'mobile.json',mimeType:'application/json',buffer:Buffer.from(json({format:'psd-unified-learning-backup',schemaVersion:1,exportedAt:'2026-12-01T07:00:00Z',sourceOrigin:'https://mobile.test',data:{[key]:json(mobileSessions)}}))});
  await recovery.locator('#preview').waitFor({state:'visible'});
  await takeDownload(recovery,()=>recovery.locator('#backupBefore').click());
  await recovery.locator('#confirmSafe').check();await recovery.locator('#confirmTabs').check();
  recovery.on('dialog',dialog=>dialog.accept());
  await recovery.locator('#restore').click();
  await recovery.reload();
  assert.match(await recovery.locator('#ratingRecoverySummary').innerText(),/3 筆/);
  assert.equal(await recovery.locator('#recoverRatings').isDisabled(),true,'recovery needs backup and selection');
  await recovery.locator('#ratingRecoveryList input').first().check();
  await recovery.locator('#ratingRecoveryList input').nth(1).check();
  await recovery.locator('#ratingRecoveryList input').nth(2).check();
  await takeDownload(recovery,()=>recovery.locator('#ratingBackupBefore').click());
  await recovery.locator('#ratingBackupConfirmed').check();await recovery.locator('#ratingTabsConfirmed').check();
  await recovery.locator('#recoverRatings').click();
  assert.match(await recovery.locator('#message').innerText(),/已復原 3 筆/);
  const recovered=await recovery.evaluate(k=>JSON.parse(localStorage.getItem(k)).sessions,key);
  assert.equal(recovered['2026-11-09'].rating,'review');
  assert.equal(recovered['2026-11-10'].rating,'review');
  assert.equal(recovered['2026-11-20'].rating,'partial');
  assert.equal(recovered['2026-11-09'].essayDrafts.Q1.fullAnswer,'保留電腦答案');
  assert.equal(recovered['2026-11-10'].updatedAt,'2026-11-10T06:00:00Z');
  assert.deepEqual(recovered['2026-11-20'].notes,['手機留下的筆記']);
  await recovery.reload();
  assert.match(await recovery.locator('#ratingRecoverySummary').innerText(),/沒有尚待復原/);
  assert.equal(await recovery.locator('#recoverRatings').isDisabled(),true);
  await recoveryCtx.close();
  // Explicit authoritative restore is opt-in and requires a fresh protection backup.
  const restoreCtx=await browser.newContext({viewport:{width:390,height:844},locale:'zh-TW'});
  const restorePage=await restoreCtx.newPage();await restorePage.goto(base+'/backup/');
  const lectureKey='psd-lecture-planner-v1';
  const course={id:'c',name:'心理學',subject:'心理學'};
  const lesson={id:'c_1',courseId:'c',title:'第1堂',durationMinutes:180,watchedMinutes:0};
  const localLecture={schema:1,settings:{},courses:[course],lessons:[lesson],activities:[],plan:null};
  const remoteLecture={...localLecture,lessons:[{...lesson,watchedMinutes:180}],activities:[{id:'p',lessonId:'c_1',completedMinutes:180}]};
  await restorePage.evaluate(({lectureKey,localLecture})=>{localStorage.setItem(lectureKey,JSON.stringify(localLecture));localStorage.setItem('jj-font','18');},{lectureKey,localLecture});
  await restorePage.reload();
  const repair={...bundle,data:{[lectureKey]:json(remoteLecture)}};
  await restorePage.locator('#importFile').setInputFiles({name:'repair.json',mimeType:'application/json',buffer:Buffer.from(json(repair))});
  await restorePage.locator('#preview').waitFor({state:'visible'});
  assert.equal(await restorePage.locator('#importMode').inputValue(),'merge');
  await restorePage.locator('#importMode').selectOption('restore');
  assert.match(await restorePage.locator('#previewTable').innerText(),/0\/1 堂完成.*1\/1 堂完成/);
  assert.equal(await restorePage.locator('#restoreWarning').isVisible(),true);
  assert.deepEqual(await restorePage.evaluate(k=>JSON.parse(localStorage.getItem(k)),lectureKey),localLecture);
  await restorePage.locator('#confirmSafe').check();await restorePage.locator('#confirmTabs').check();
  assert.equal(await restorePage.locator('#restore').isDisabled(),true,'actual backup download must be requested first');
  await takeDownload(restorePage,()=>restorePage.locator('#backupBefore').click());
  assert.equal(await restorePage.locator('#restore').isEnabled(),true);
  await restorePage.locator('#importMode').selectOption('merge');
  await restorePage.locator('#importMode').selectOption('restore');
  assert.equal(await restorePage.locator('#restore').isDisabled(),true,'changing mode invalidates confirmations');
  await takeDownload(restorePage,()=>restorePage.locator('#backupBefore').click());
  await restorePage.locator('#confirmSafe').check();await restorePage.locator('#confirmTabs').check();
  restorePage.on('dialog',dialog=>dialog.accept());
  await restorePage.locator('#restore').click();
  assert.match(await restorePage.locator('#message').innerText(),/完成匯入/);
  assert.deepEqual(await restorePage.evaluate(k=>JSON.parse(localStorage.getItem(k)),lectureKey),remoteLecture);
  assert.equal(await restorePage.evaluate(()=>localStorage.getItem('jj-font')),'18');
  await restoreCtx.close();
  console.log('PASS browser: mobile backup/import, selective rating recovery, legacy hidden, confirmed clearing and conflict preservation');
  await a.close();await b.close();
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
