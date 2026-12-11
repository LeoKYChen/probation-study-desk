'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx={window:{}};vm.createContext(ctx);for(const p of ['professional/source-main-questions.js','professional/core190-planner.js'])vm.runInContext(fs.readFileSync(p,'utf8'),ctx,{filename:p});
const C=ctx.window.Study30Core190,bank=ctx.window.QUESTION_BANK,today='2026-12-11',hash=s=>{let n=2166136261;for(const c of s){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;};
const get=(s={},review={})=>C.model(bank,s,today,review);
const initial=get();assert.equal(initial.total,190);assert.equal(Array.from(initial.stats,x=>x.total).sort().join(','),'31,31,32,32,32,32');
const first=C.select(initial,today,hash);assert.equal(first.q.examType,'觀護人');
const sessions={[today]:{questionId:first.q.id,elapsed:0,notes:[]}};assert.equal(get(sessions).covered,0);
sessions[today].notes=['考點'];const next=C.select(get(sessions),today,hash);assert.notEqual(next.q.id,first.q.id);assert.equal(get(sessions).covered,1);
sessions[today].repeatAttempts=[{questionId:next.q.id,notes:['答題']}];assert.equal(get(sessions).covered,2);
assert.equal(C.select(C.model(bank.slice(0,5),{},today,{}),today,hash),null);
assert.equal(get({'2026-12-12':{questionId:first.q.id,notes:['未來']}}).covered,0);
let history={};for(let i=0;i<4;i++){const d='2026-12-0'+(i+1),m=C.model(bank,history,d,{}),p=C.select(m,d,hash);history[d]={questionId:p.q.id,notes:['考點']};}
const id=history['2026-12-01'].questionId;const rev=C.select(get(history,{due:[{id}],all:[{id,rating:'review'}]}),today,hash);assert.equal(rev.kind,'review');assert.equal(rev.q.id,id);
// The UI-only tails are excluded; exercise the real analytics models directly.
const pure={window:{},document:{readyState:'loading',addEventListener:()=>{}},localStorage:{getItem:()=>null}};vm.createContext(pure);
for(const path of ['professional/essay-rubric-core.js','professional/essay-review.js','professional/essay-analytics.js','professional/backup-import.js','professional/data-health.js']){
 const src=fs.readFileSync(path,'utf8');vm.runInContext(src,pure,{filename:path});
}
const W=pure.window,q=bank.find(x=>x.examType==='觀護人'&&x.subject==='刑事訴訟法與保安處分執行法');
const scores=Object.fromEntries(W.Study30Rubric.RULES.law.criteria.map(c=>[c.id,4]));
const entry={version:1,rubric:'law',subject:q.subject,scores,issues:[],nextStep:'',assessedAt:today+'T08:00:00Z'};
const day={date:today,mode:'5',phase:0,elapsed:0,remaining:60,notes:[],repeatAttempts:[{date:today,mode:'15',phase:0,elapsed:10,remaining:170,notes:[],questionId:q.id,essayDrafts:{[q.id]:{fullAnswer:'作答'}},essayAssessments:{[q.id]:entry}}]};
const doc={version:1,sessions:{[today]:day}};
assert.equal(W.Study30EssayReview.model(doc.sessions,bank,today,q.subject).all.length,1);
assert.equal(W.Study30EssayAnalytics.collect(doc.sessions,bank,today).length,1);
assert.equal(W.Study30BackupImport.count(doc).drafts,1);
assert.equal(W.Study30DataHealth.examine(JSON.stringify(doc)).assessments,1);
console.log('core190 planner and additive essay analytics checks passed');
