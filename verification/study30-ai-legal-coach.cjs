'use strict';
// T01–T02: contract and static-mock behavior, with no model API or browser storage.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const ctx={window:{}};
vm.runInNewContext(read('professional/structure-coach-model.js'),ctx);
vm.runInNewContext(read('professional/legal-coach-model.js'),ctx);
const Model=ctx.window.Study30LegalCoachModel;
const base={
  date:'2026-11-13',sessionToken:'2026-11-13T08:00:00.000Z',
  questionId:'fictional-exam-001',questionBody:'完全虛構的觀護人法律申論題',
  questionSource:'',questionYear:115,subject:'刑法',
  active:true,finished:false,practiceMode:'structure',mode:'30',phase:0,
  coach:ctx.window.Study30StructureCoachModel.empty()
};
assert.equal(Model.eligible(base),true);
const composed=Model.getLegalCoachContext({structureCoachContext:()=>base,
  currentDailyQuestion:()=>({id:'fictional-exam-001',body:'每日法律題目',sourceUrl:'https://example.test/source',year:115})});
assert.equal(composed.questionId,base.questionId);
assert.equal(composed.questionBody,'每日法律題目');
assert.equal(composed.questionSource,'https://example.test/source');
assert.equal(composed.questionYear,115);
assert.equal(Model.readyForHint(base),false,'cannot hint before independent work');
const phase0={...base,coach:{...base.coach,facts:'先整理題目重要事實',coreQuestion:'本題要解決的法律問題'}};
assert.equal(Model.readyForHint(phase0),true,'phase 0 requires facts and core issue');
for(const subject of ['心理學','諮商與輔導','犯罪學']){
  assert.equal(Model.eligible({...phase0,subject}),false,'theory coach remains unaffected: '+subject);
}
for(const changes of [{active:false},{finished:true},{mode:'10'},{practiceMode:'normal'},
  {questionId:''},{questionBody:''},{sessionToken:null},{phase:4}]){
  assert.equal(Model.eligible({...phase0,...changes}),false,JSON.stringify(changes));
}
const phase1={...phase0,phase:1};
assert.equal(Model.readyForHint(phase1),false,'untouched outline cards do not unlock hints');
const outline=[{title:'一、構成要件',question:'要件是否具備？',role:'premise'},
  {title:'二、具體涵攝',question:'各事實如何對應要件？',role:'issue'}];
assert.equal(Model.readyForHint({...phase1,coach:{...phase1.coach,outline}}),true);
const phase2={...phase1,phase:2,coach:{...phase1.coach,paragraph:{
  issue:'爭點',rule:'規範待查',application:'初步連結事實',conclusion:'',combined:''}}};
assert.equal(Model.readyForHint(phase2),true,'phase 2 permits hint before conclusion is complete');
const phase3={...phase2,phase:3,coach:{...phase2.coach,weakness:'我沒有連結事實與要件'}};
assert.equal(Model.readyForHint(phase3),true,'phase 3 starts from learner reflection');
const futureRequest={schemaVersion:'legal-coach-request/v1',requestId:'synthetic-001',
  intent:'check_reasoning',context:{date:base.date,sessionToken:base.sessionToken,
    questionId:base.questionId,subject:'刑法',mode:'30',practiceMode:'structure',phase:2},
  question:{body:base.questionBody,sourceUrl:'',year:115},draft:phase2.coach,
  draftHash:'sha256:'+'a'.repeat(64),consent:{accepted:true,noticeVersion:'v1'}};
assert.equal(Model.validRequest(futureRequest),true,'future HTTP request contract accepts consented, bounded daily draft');
assert.equal(Model.validRequest({...futureRequest,consent:{accepted:false,noticeVersion:'v1'}}),false);
assert.equal(Model.validRequest({...futureRequest,draftHash:'demo-hash'}),false);
assert.equal(Model.validRequest({...futureRequest,intent:'reflect_revision'}),false);
assert.equal(Model.validRequest({...futureRequest,question:{...futureRequest.question,body:'X'.repeat(10001)}}),false);
for(const phase of [phase0,{...phase1,coach:{...phase1.coach,outline}},phase2,phase3]){
  const response=Model.mockFeedback(phase);
  assert.equal(Model.validFeedback(response),true,'phase '+phase.phase+' static response is valid');
  assert.equal(response.status,'mock','never claim an AI provider returned the fixture');
  assert.equal(response.phase,phase.phase);
  assert.equal(response.sources.length,0,'mock never fabricates authorities');
  assert(response.questions.length>=1&&response.questions.length<=2);
  assert(response.issues.length<=2);
  assert(!('score'in response)&&!('fullAnswer'in response));
}
assert.equal(Model.mockFeedback(base),null,'blank draft has no example feedback');
const sample=Model.mockFeedback(phase2);
assert.equal(Model.validFeedback({...sample,questions:['1','2','3']}),false);
assert.equal(Model.validFeedback({...sample,status:'ok'}),false,'only labelled static mock is supported by prototype');
assert.equal(Model.validFeedback({...sample,sources:[{citation:'刑法第9999條'}]}),false);
const copy=Model.copyPrompt(phase2);
assert.match(copy,/僅以追問/);
assert.match(copy,/初步連結事實/);
assert.match(copy,/不得編造法條/);
const html=read('professional/index.html');
assert(html.includes('legal-coach-model.js')&&html.includes('legal-coach-ui.js'));
assert(html.indexOf('practice-session.js')<html.indexOf('legal-coach-ui.js'));
assert(html.includes('legal-coach.css'));
const ui=read('professional/legal-coach-ui.js');
assert(ui.includes("get('aiLegalCoach')==='mock'"),'prototype must be explicitly gated');
assert(ui.includes("area.append(node('h5','結構自查提示'),issues)"),
  'structure observations must appear under their own heading, not under the questions heading');
assert(ui.includes("node('h5',response.questions.length===1?'本輪只追問一題':'值得自己回答的兩個追問'),questions"),
  'the questions heading must reflect the actual number, including older feedback and mock samples');
assert.equal([...ui.matchAll(/\bfetch\s*\(/g)].length,1,'only public snapshot read allowed');
assert(ui.includes("fetch('./legal-coach-laws.json',{credentials:'same-origin',cache:'no-cache',signal:AbortSignal.timeout(12000)})"),'fixed same-origin public snapshot URL; no draft or body');
assert(!/\b(?:XMLHttpRequest|sendBeacon|WebSocket)\s*\(/.test(ui),'no alternate network transport');
assert(html.indexOf('legal-coach-law-index.js')<html.indexOf('legal-coach-ui.js'));
assert(ui.includes('所有法源均待查證'),'missing snapshot must not be treated as verified');
assert(!ui.includes('localStorage.')&&!ui.includes('saveStructureCoach('),'mock must never save or rewrite a study answer');
const session=read('professional/practice-session.js');
assert(session.includes('currentDailyQuestion,structureCoachContext,saveStructureCoach'),
  'read-only composition relies on existing public daily-question APIs');
for(const file of ['professional/legal-coach-model.js','professional/legal-coach-ui.js',
  'professional/structure-coach.js','professional/practice-session.js']){
  const check=spawnSync(process.execPath,['--check',path.join(root,file)],{encoding:'utf8'});
  assert.equal(check.status,0,file+' invalid JavaScript: '+check.stderr);
}
console.log('PASS study30 AI legal coach: guarded static demo, stage eligibility, contract and script order');
