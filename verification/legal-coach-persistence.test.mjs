import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const code=read('professional/practice-session.js');
const marker="  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();";
assert.ok(code.includes(marker),'test-only state hook must match source');
const hook="  window.__test={nextPhase,load,loadToday,restorePreviewSelection,rememberPreviewSelection,newSession,legalCoachFeedbackKey,persist,getState:()=>({store,session,practicingRepeat,selectedPracticeDate,canSave}),select:(record,repeat=false)=>{session=record;practicingRepeat=repeat;selectedPracticeDate=record.date;}};";
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem(k,v){if(this.fail)throw Error('quota');data.set(k,String(v));},removeItem:k=>data.delete(k),fail:false}};
const date='2026-11-27',token='2026-11-27T01:00:00.000Z',qid='synthetic',KEY='probation-study30-v251:v1';
class Clock extends Date{constructor(...args){super(...(args.length?args:['2026-12-02T02:00:00.000Z']));}static now(){return Date.parse('2026-12-02T02:00:00.000Z')}}
function fixture(){
 const local=storage(),tab=storage();
 function mount(search='?aiLegalCoach=mock'){
   const w={location:{search},Study30QuestionSources:{all:[{id:qid,subject:'刑法',body:'完全虛構題目'}]}};
   const document={getElementById:()=>({textContent:'',hidden:true}),readyState:'loading',addEventListener(){}};
   const env=vm.createContext({window:w,document,localStorage:local,sessionStorage:tab,structuredClone,Date:Clock});
   vm.runInContext(read('professional/structure-coach-model.js'),env);
   vm.runInContext(read('professional/legal-coach-model.js'),env);
   vm.runInContext(code.replace(marker,hook),env);
   return {t:w.__test,app:w.Study30App,M:w.Study30LegalCoachModel,S:w.Study30StructureCoachModel};
 }
 const a=mount(),coach={...a.S.empty(),facts:'虛構事實',coreQuestion:'虛構爭點'};
 const record={date,createdAt:token,questionId:qid,mode:'30',practiceMode:'structure',phase:0,remaining:300,elapsed:0,notes:[],finished:false,structureCoach:coach};
 local.setItem(KEY,JSON.stringify({version:1,sessions:{[date]:record}}));
 a.t.load();a.t.loadToday();a.t.select(a.t.getState().store.sessions[date]);a.t.rememberPreviewSelection();
 return {a,coach,local,tab,mount};
}
const context=x=>x.M.getLegalCoachContext(x.app),key=x=>x.t.legalCoachFeedbackKey(context(x)),draft=x=>JSON.stringify(context(x).coach),fb=x=>x.M.mockFeedback(context(x));
const save=x=>x.app.saveLegalCoachFeedback(key(x),fb(x),draft(x));
function reload(f,search){const b=f.mount(search);b.t.load();b.t.loadToday();return b}
function addRepeats(f){
 const original=f.a.t.getState().session;
 const first=f.a.t.newSession(date,'30',original);original.repeatAttempts=[first];first.structureCoach=f.coach;
 const second=f.a.t.newSession(date,'30',original);original.repeatAttempts.push(second);second.structureCoach=f.coach;
 return {original,first,second};
}
test('save persists feedback without changing timer',()=>{const f=fixture();assert.equal(save(f.a),true);assert.equal(JSON.parse(f.local.getItem(KEY)).sessions[date].remaining,300);assert.ok(f.a.app.readLegalCoachFeedback())});
test('wrong attempt key rejected',()=>{const {a}=fixture();assert.equal(a.app.saveLegalCoachFeedback('wrong',fb(a),draft(a)),false)});
test('stale draft rejected',()=>{const {a}=fixture();assert.equal(a.app.saveLegalCoachFeedback(key(a),fb(a),'wrong'),false)});
test('historical session restored after reload',()=>{const f=fixture();assert.ok(save(f.a));const b=reload(f);assert.ok(b.t.restorePreviewSelection());assert.equal(context(b).date,date);assert.ok(b.app.readLegalCoachFeedback())});
test('same-millisecond attempts receive distinct tokens',()=>{const {first,second}=addRepeats(fixture());assert.notEqual(first.createdAt,second.createdAt)});
test('repeat never reads original feedback',()=>{const f=fixture();assert.ok(save(f.a));const {first}=addRepeats(f);f.a.t.select(first,true);assert.equal(f.a.app.readLegalCoachFeedback(),null)});
test('repeat writes only its own feedback',()=>{const f=fixture();const {first,original}=addRepeats(f);f.a.t.select(first,true);assert.ok(save(f.a));assert.ok(first.legalCoachFeedback);assert.equal(original.legalCoachFeedback,undefined)});
test('repeat restored after reload',()=>{const f=fixture();const {first}=addRepeats(f);f.a.t.select(first,true);assert.ok(save(f.a));f.a.t.rememberPreviewSelection();const b=reload(f);assert.ok(b.t.restorePreviewSelection());assert.ok(b.t.getState().practicingRepeat);assert.equal(context(b).sessionToken,first.createdAt);assert.ok(b.app.readLegalCoachFeedback())});
test('second repeat does not read first repeat feedback',()=>{const f=fixture();const {first,second}=addRepeats(f);f.a.t.select(first,true);assert.ok(save(f.a));f.a.t.select(second,true);assert.equal(f.a.app.readLegalCoachFeedback(),null)});
test('quota error rolls back in-memory feedback and timestamp',()=>{const f=fixture(),s=f.a.t.getState().session,old=s.updatedAt;f.local.fail=true;assert.equal(save(f.a),false);assert.equal(s.legalCoachFeedback,undefined);assert.equal(s.updatedAt,old)});
test('normal mode does not restore preview selection',()=>{const f=fixture(),b=reload(f,'');assert.equal(b.t.restorePreviewSelection(),false)});
test('ambiguous repeat identity fails closed',()=>{const f=fixture(),{original,first}=addRepeats(f);f.a.t.select(first,true);assert.ok(save(f.a));f.a.t.rememberPreviewSelection();original.repeatAttempts.push({...first});f.a.t.persist();const b=reload(f);assert.equal(b.t.restorePreviewSelection(),false)});

test('storage failure disables coach hints and external prompt copy',()=>{const f=fixture();f.local.fail=true;assert.equal(save(f.a),false);assert.equal(context(f.a).storageAvailable,false);assert.equal(f.a.M.readyForHint(context(f.a)),false);assert.equal(f.a.M.copyPrompt(context(f.a)),'')});
test('storage failure blocks preview phase advancement',()=>{const f=fixture(),s=f.a.t.getState().session;s.structureCoach.prerequisites='已補前提';f.local.fail=true;assert.equal(save(f.a),false);f.a.t.nextPhase();assert.equal(s.phase,0);assert.equal(s.remaining,300);assert.equal(s.finished,false)});

test('per-issue replies persist only to current attempt and protect against replacement',()=>{
 const f=fixture(),{a}=f;
 const first={title:'甲',anchor:'甲的行為',coverage:'missing',question:'哪個事實需要寫入？',nextAction:'寫一句。'};
 const second={...first,title:'乙',anchor:'乙的行為'};
 const m=fb(a);
 const mapped={...m,status:'byok',promptVersion:'byok-v3',modelVersion:'synthetic-model',provider:'gemini',
   sourceStatus:'snapshot_unavailable',legalReview:'unverified',issues:[],questions:[first.question],
   nextAction:first.nextAction,issueMap:[first,second]};
 assert.ok(a.app.saveLegalCoachFeedback(key(a),mapped,draft(a)));
 const saved=a.app.readLegalCoachFeedback().savedAt;
 assert.equal(a.app.saveLegalCoachIssueReply(key(a),'wrong version',0,'回答'),false);
 assert.equal(a.app.saveLegalCoachIssueReply(key(a),saved,2,'越界回答'),false);
 assert.equal(a.app.saveLegalCoachIssueReply(key(a),saved,1,'乙的回答'),true);
 assert.equal(save(a),false,'no mock replacement of answered map');
 assert.equal(a.app.saveLegalCoachFeedback(key(a),mapped,draft(a)),false,'no regeneration replacing answers');
 const b=reload(f);assert.ok(b.t.restorePreviewSelection());
 assert.deepEqual(b.app.readLegalCoachFeedback().issueReplies,['','乙的回答']);
 const {first:repeat}=addRepeats(f);a.t.select(repeat,true);
 assert.equal(a.app.saveLegalCoachIssueReply(key(b),saved,1,'錯誤回寫'),false);
 assert.equal(a.app.readLegalCoachFeedback(),null);
});
