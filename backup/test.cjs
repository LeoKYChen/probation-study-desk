// No external dependencies. Tests use synthetic data only, never actual user records.
'use strict';
const assert=require('node:assert/strict');
// The root package uses ESM; the browser-compatible wrapper exposes a global there.
const loaded=require('./unified-core.js');
const core=loaded.collect?loaded:globalThis.PSDUnifiedBackup;
const key='probation-study30-v251:v1',essay='psd-common-subjects-v1',en='psd-staresto-link-coach-v06',old='psd-staresto-daily-v04';
function mock(seed={},opts={}){
 const map=new Map(Object.entries(seed)),writes=[];
 return {map,writes,getItem(k){if(opts.readFail)throw Error('read denied');return map.has(k)?map.get(k):null},
 setItem(k,v){if(opts.failKey===k)throw Error('quota denied');map.set(k,String(v));writes.push(k)},
 removeItem(k){if(opts.removeFailKey===k)throw Error('remove denied');map.delete(k)}};
}
const stringify=JSON.stringify;
function env(s){return{format:core.FORMAT,schemaVersion:1,exportedAt:'2026-10-17T00:00:00.000Z',sourceOrigin:'https://other-origin.test',data:s}}
function sessions(x){return stringify({version:1,sessions:x})}
function common(drafts){return stringify({schema:essay,drafts,english:{},englishHistory:{},dailySelections:{},externalPractice:{}})}
function english(completed){return stringify({schema:en,days:{},completed,excluded:{},wordDays:{},wordProgress:{},customWords:{}})}
function v04(days){return stringify({schema:'psd-staresto-v04',days,progress:{},cards:{},completedDays:{}})}
function legalReadOnly(){
 const s=mock({[key]:sessions({'2026-10-01':{date:'2026-10-01',essayDrafts:{a:{fullAnswer:'原答案'}}}})});
 const oldValue=s.map.get(key);
 const backup=core.collect(s,'https://local.test');
 assert.equal(backup.sourceOrigin,'https://local.test');
 assert.equal(JSON.stringify(core.validate(JSON.parse(JSON.stringify(backup)))),JSON.stringify(backup));
 assert.equal(s.writes.length,0);assert.equal(s.map.get(key),oldValue);
 assert.throws(()=>core.validate(env({[key]:'not-json'})),/JSON/);
 assert.throws(()=>core.validate({...backup,data:{unapproved:'{}'}}),/未支援/);
 assert.throws(()=>core.validate({...backup,format:'wrong'}),/完整學習紀錄/);
 assert.throws(()=>core.validate(env({[key]:'{"version":1,"sessions":{"__proto__":{"polluted":true}}}'})),/不安全/);
}
function mergeAcrossDevices(){
 const a=mock({[key]:sessions({'2026-10-17':{date:'2026-10-17',essayDrafts:{a:{fullAnswer:'Mac'}},unknown:{ok:true}}}),
 [essay]:common({'full:12':{text:'作文初稿',versions:[{text:'A',date:'2026-10-15'}]}}),
 [en]:english({'lesson-1':{at:'2026-10-14',correct:3}}),
 [old]:v04({'2026-09-30':{plan:{}}}),
 'jj-read':stringify(['a']), 'jj-font':'18'});
 const b=env({[key]:sessions({
  '2026-10-17':{date:'2026-10-17',essayDrafts:{a:{fullAnswer:'iPhone'}}},
  '2026-10-18':{date:'2026-10-18',essayDrafts:{b:{fullAnswer:'手機另一題'}}}
 }),[essay]:common({'full:12':{text:'作文手機改寫'},'full:13':{text:'新作文'}}),
 [en]:english({'lesson-1':{at:'2026-10-16',correct:5},'lesson-2':{at:'2026-10-16',correct:4}}),
 [old]:v04({'2026-10-16':{plan:{}}}),'jj-read':stringify(['a','b']),
 'probation-study-desk-v24':stringify({'question-1':{issue:'新考古題'}}),
 'psd-home-exam-countdown-v1':stringify({date:'2027-08-01',name:'考試'})});
 const before=a.map.get(key),plan=core.plan(core.storageSnapshot(a),b);
 assert.equal(plan.stats.find(x=>x.key===key).added,1);
 assert.equal(plan.stats.find(x=>x.key===essay).added,1);
 assert.equal(plan.conflicts.length,3);
 assert.equal(a.writes.length,0,'dry-run must never write');
 const touched=core.apply(a,plan);assert(touched>0);
 let data=JSON.parse(a.map.get(key));
 assert.equal(data.sessions['2026-10-17'].essayDrafts.a.fullAnswer,'Mac');
 assert.deepEqual(data.sessions['2026-10-17'].unknown,{ok:true});
 assert.equal(data.sessions['2026-10-18'].essayDrafts.b.fullAnswer,'手機另一題');
 const drafts=JSON.parse(a.map.get(essay)).drafts;
 assert.equal(drafts['full:12'].text,'作文初稿');
 assert.equal(drafts['full:13'].text,'新作文');
 const alternate=JSON.parse(a.map.get(core.CONFLICT_KEY)).entries;
 assert(alternate.some(x=>x.key===key&&x.incoming.essayDrafts.a.fullAnswer==='iPhone'));
 assert(alternate.some(x=>x.key===essay&&x.incoming.text==='作文手機改寫'));
 assert(alternate.some(x=>x.key===en));
 assert.deepEqual(JSON.parse(a.map.get('jj-read')),['a','b']);
 assert.equal(a.map.get('jj-font'),'18');
 assert.equal(JSON.parse(a.map.get(en)).completed['lesson-2'].correct,4);
 assert.equal(JSON.parse(a.map.get(old)).days['2026-10-16']!==undefined,true);
 assert.equal(core.collect(a,'https://current.test').data[core.CONFLICT_KEY],a.map.get(core.CONFLICT_KEY));
 const repeated=core.plan(core.storageSnapshot(a),b);
 assert.equal(repeated.archiveCount,alternate.length,'same versions should not create duplicates');
 assert.equal(repeated.changes[core.CONFLICT_KEY],undefined);
 assert.equal(before!==a.map.get(key),true);
}
function recoverSelectedRatingsWithoutLosingDesktopAnswers(){
 const desktop=mock({[key]:sessions({
  '2026-11-09':{date:'2026-11-09',questionId:'Q-psych',rating:null,updatedAt:'2026-11-09T02:00:00Z',essayDrafts:{keep:{fullAnswer:'電腦草稿'}}},
  '2026-11-10':{date:'2026-11-10',questionId:'Q-counsel',rating:null,updatedAt:'2026-11-10T06:00:00Z'},
  '2026-11-20':{date:'2026-11-20',questionId:'Q-law',rating:null,notes:[],essayDrafts:{keep:{fullAnswer:'電腦新答案'}}}
 })});
 const phone=env({[key]:sessions({
  '2026-11-09':{date:'2026-11-09',questionId:'Q-psych',rating:'review',ratingUpdatedAt:'2026-11-09T15:00:00Z'},
  '2026-11-10':{date:'2026-11-10',questionId:'Q-counsel',rating:'review',ratingUpdatedAt:'2026-11-10T05:00:00Z'},
  '2026-11-20':{date:'2026-11-20',questionId:'Q-law',rating:'partial',ratingUpdatedAt:'2026-11-20T08:00:00Z',notes:['手機補充']}
 })});
 core.apply(desktop,core.plan(core.storageSnapshot(desktop),phone));
 const before=core.storageSnapshot(desktop);
 const candidates=core.ratingRecoveryCandidates(before);
 assert.equal(candidates.length,3,'mobile ratings should remain selectable from conflict archive');
 assert.deepEqual(candidates.map(x=>x.date),['2026-11-20','2026-11-10','2026-11-09']);
 const duplicateArchive=JSON.parse(before[core.CONFLICT_KEY]);
 duplicateArchive.entries.push(JSON.parse(JSON.stringify(duplicateArchive.entries[0])));
 assert.equal(core.ratingRecoveryCandidates({...before,[core.CONFLICT_KEY]:JSON.stringify(duplicateArchive)}).length,3,'duplicate archived versions should appear once');
 assert.equal(desktop.writes.length>0,true);
 const action=core.planRatingRecovery(before,candidates.map(x=>x.index));
 assert.equal(action.recovered,3);
 assert.deepEqual(core.storageSnapshot(desktop),before,'preview must never write');
 assert.equal(Object.keys(action.changes).length,1,'only daily sessions may change');
 core.apply(desktop,action);
 const after=JSON.parse(desktop.getItem(key)).sessions;
 assert.deepEqual(['review','review','partial'],['2026-11-09','2026-11-10','2026-11-20'].map(d=>after[d].rating));
 assert.equal(after['2026-11-09'].essayDrafts.keep.fullAnswer,'電腦草稿');
 assert.equal(after['2026-11-10'].updatedAt,'2026-11-10T06:00:00Z','newer desktop session metadata remains');
 assert.equal(after['2026-11-20'].essayDrafts.keep.fullAnswer,'電腦新答案');
 assert.deepEqual(after['2026-11-20'].notes,['手機補充']);
 assert.equal(core.ratingRecoveryCandidates(core.storageSnapshot(desktop)).length,0,'repeated recovery must not change ratings');
 assert.deepEqual(desktop.getItem(core.CONFLICT_KEY),before[core.CONFLICT_KEY],'source conflicts retained for audit');
 assert.throws(()=>core.apply(desktop,action),/預覽後已有更新/,'stale recoveries must fail');
 assert.throws(()=>core.planRatingRecovery(before,[999999]),/找不到|選取/);
 const mismatched=mock({[key]:sessions({'2026-11-09':{date:'2026-11-09',questionId:'different',rating:null}}),[core.CONFLICT_KEY]:before[core.CONFLICT_KEY]});
 assert.equal(core.ratingRecoveryCandidates(core.storageSnapshot(mismatched)).length,0,'different questions must not be merged');
}
function rollback(){
 const a=mock({'jj-read':stringify(['old'])}, {failKey:'jj-read'});
 const b=env({'jj-bookmarks':stringify(['new']), 'jj-read':stringify(['changed'])});
 const snapshot=core.storageSnapshot(a);
 const plan=core.plan(snapshot,b);
 assert.throws(()=>core.apply(a,plan),/恢復|保留/);
 assert.deepEqual(core.storageSnapshot(a),snapshot,'must roll back successfully written earlier keys');
}
function stalePrevention(){
 const a=mock({[key]:sessions({})});
 const plan=core.plan(core.storageSnapshot(a),env({[key]:sessions({'2026-10-17':{date:'2026-10-17'}})}));
 a.setItem('jj-read',stringify(['other-tab']));
 assert.throws(()=>core.apply(a,plan),/預覽後已有更新/);
 assert.equal(JSON.parse(a.getItem(key)).sessions['2026-10-17'],undefined);
}
function corruptAndPrototype(){
 const bad=JSON.stringify({schema:essay,drafts:{'__proto__':{evil:true}},english:{}});
 assert.throws(()=>core.validate(env({[essay]:bad})),/不安全/);
 const tooBig='x'.repeat(20*1024*1024+1);
 assert.throws(()=>core.validate(env({[essay]:tooBig})),/異常|20MB/);
 assert.throws(()=>core.collect(mock({[key]:'{'}),'x'),/JSON/);
}
legalReadOnly();mergeAcrossDevices();recoverSelectedRatingsWithoutLosingDesktopAnswers();rollback();stalePrevention();
assert.throws(()=>core.validate(env({'psd-common-subjects-v1':'{"schema":"psd-common-subjects-v1","drafts":{"__proto__":{"evil":true}},"english":{}}'})),/格式|不安全/);
assert.throws(()=>core.validate(env({[essay]:'{' })),/JSON/);
assert.throws(()=>core.collect(mock({[key]:'{' }),'x'),/JSON/);
assert.equal(core.modules.length,21); // 加入申論評分參考自評、失分回想卡、考點回想、理論卡與今日題組輪次紀錄
console.log('PASS unified JSON backup core: read-only export, schema validation, cross-device merge, alternate versions, idempotency, staleness guard, rollback');

const promptKey='psd-ai-custom-rules-v1';
const prompts=entries=>JSON.stringify({format:'probation-ai-prompt-settings',schemaVersion:1,entries});
const rule={mode:'full',subject:'心理學',text:'先引導訂正'};
const promptStorage=mock({[promptKey]:prompts([rule])});
const promptBundle=env({[promptKey]:prompts([{...rule,text:'保留差異'}, {mode:'direction',subject:'',text:'不要評分'}])});
const promptPlan=core.plan(core.storageSnapshot(promptStorage),promptBundle);
assert.equal(promptPlan.conflicts.length,1);core.apply(promptStorage,promptPlan);
assert.equal(JSON.parse(promptStorage.getItem(promptKey)).entries.length,2);
assert.equal(JSON.parse(promptStorage.getItem(promptKey)).entries[0].text,rule.text);
assert.equal(core.collect(promptStorage,'https://test').data[promptKey],promptStorage.getItem(promptKey));
assert.throws(()=>core.validate(env({[promptKey]:prompts([rule,rule])})),/重複/);
console.log('PASS custom AI rules: complete backup, merge distinct scopes, retain conflicting versions');

function clearOnlyLearningProgress(){
 const lectureKey='psd-lecture-planner-v1',countdown='psd-home-exam-countdown-v1',promptKey='psd-ai-custom-rules-v1';
 const lecture={schema:1,settings:{weekdayMinutes:60,weekendMinutes:240,reserveMinutes:30},
  courses:[{id:'a',name:'心理學',subject:'心理學'}],
  lessons:[{id:'a_1',courseId:'a',title:'第1堂',durationMinutes:120,watchedMinutes:45}],plan:{previous:'test'}};
 const words={schema:en,days:{Monday:{done:true}},completed:{'test':true},excluded:{'skip':true},wordDays:{today:5},wordProgress:{card:1},customWords:{keep:'自訂單字'}};
 const custom=JSON.stringify({format:'probation-ai-prompt-settings',schemaVersion:1,entries:[{mode:'full',subject:'',text:'保留'}]});
 const initial={
  [key]:sessions({'2026-10-23':{date:'2026-10-23',notes:['進度'],elapsed:10}}),
  'probation-study-desk-v3':JSON.stringify({'Q-1':{text:'作答'}}),
  'probation-study-desk-v2':JSON.stringify({'Q-old':{text:'舊答案'}}),
  'probation-study-desk-v24':JSON.stringify({'Q-other':{text:'內容'}}),
  'probation-daily-github:records:v1':JSON.stringify({'daily':{text:'每天答案'}}),
  [essay]:common({'draft':{text:'作文'}}),
  [en]:JSON.stringify(words),
  [lectureKey]:JSON.stringify(lecture),
  'jj-read':JSON.stringify(['post']),
  [core.CONFLICT_KEY]:JSON.stringify({schema:core.CONFLICT_KEY,entries:[]}),
  [promptKey]:custom,
  [countdown]:JSON.stringify({date:'2027-08-01'}),
  'jj-font':'18',
  'unrelated-site-key':'keep-untouched'
 };
 const storage=mock(initial),original=core.collect(storage,'https://original.example');
 const preview=core.previewClear(storage);
 assert.equal(storage.writes.length,0,'preview must not write');
 assert(preview.items.some(x=>x.key===lectureKey));
 assert(preview.items.some(x=>x.key===core.CONFLICT_KEY));
 const count=core.applyClear(storage,preview);
 assert.equal(count,preview.items.length);
 for(const k of [key,'probation-study-desk-v3','probation-study-desk-v2','probation-study-desk-v24','probation-daily-github:records:v1','jj-read',core.CONFLICT_KEY])
  assert.equal(storage.getItem(k),null,k+' should be absent');
 const keptLecture=JSON.parse(storage.getItem(lectureKey));
 assert.equal(keptLecture.lessons[0].watchedMinutes,0);
 assert.equal(keptLecture.plan,null);
 assert.deepEqual(keptLecture.courses,lecture.courses);
 assert.deepEqual(keptLecture.settings,lecture.settings);
 const keptWords=JSON.parse(storage.getItem(en));
 assert.deepEqual(keptWords.customWords,words.customWords);
 assert.deepEqual(keptWords.excluded,words.excluded);
 assert.deepEqual(keptWords.days,{});
 assert.equal(JSON.parse(storage.getItem(essay)).drafts.draft,undefined);
 assert.equal(storage.getItem(promptKey),custom);
 assert.equal(storage.getItem(countdown),initial[countdown]);
 assert.equal(storage.getItem('jj-font'),'18');
 assert.equal(storage.getItem('unrelated-site-key'),'keep-untouched');
 const restored=core.plan(core.storageSnapshot(storage),original);
 core.apply(storage,restored);
 assert.equal(JSON.parse(storage.getItem(key)).sessions['2026-10-23'].elapsed,10);
 assert.equal(JSON.parse(storage.getItem('probation-study-desk-v3'))['Q-1'].text,'作答');
 assert.equal(JSON.parse(storage.getItem(en)).completed.test,true);
}
function clearRejectsStaleAndRollsBack(){
 const s=mock({'probation-study-desk-v24':JSON.stringify({one:{x:1}}),'jj-read':JSON.stringify(['a'])});
 const plan=core.previewClear(s);
 s.setItem('jj-read',JSON.stringify(['new']));
 assert.throws(()=>core.applyClear(s,plan),/資料已變更/);
 assert(s.getItem('probation-study-desk-v24')!==null);
 const broken=mock({'probation-study-desk-v24':JSON.stringify({one:{x:1}}),'jj-read':JSON.stringify(['a'])},{removeFailKey:'jj-read'});
 const baseline=core.storageSnapshot(broken);
 assert.throws(()=>core.applyClear(broken,core.previewClear(broken)),/恢復|備份/);
 assert.deepEqual(core.storageSnapshot(broken),baseline);
 const empty=mock({});
 assert.equal(core.previewClear(empty).items.length,0);
 assert.equal(core.applyClear(empty,core.previewClear(empty)),0);
}
clearOnlyLearningProgress();clearRejectsStaleAndRollsBack();
console.log('PASS safe local clearing: explicit scope, preserved settings, backup restoration, stale guard and rollback');

function explicitRestoreOfConsolidatedBackup(){
 const lecture='psd-lecture-planner-v1',lesson={id:'a_1',courseId:'a',title:'第1堂',durationMinutes:180,watchedMinutes:0};
 const localLecture={schema:1,settings:{},courses:[{id:'a',name:'心理學',subject:'心理學',teacher:''}],lessons:[lesson],activities:[],plan:null};
 const remoteLecture={...localLecture,courses:[{...localLecture.courses[0],teacher:'講師'}],lessons:[{...lesson,watchedMinutes:150}],activities:[{id:'activity-1',lessonId:'a_1',completedMinutes:150}],plan:{days:[]}};
 const desktop=mock({[lecture]:stringify(localLecture),[key]:sessions({'2026-12-19':{questionId:'local'},'2026-12-18':{questionId:'local-only'}}),'jj-font':'18','unrelated-key':'untouched'});
 const backup=env({[lecture]:stringify(remoteLecture),[key]:sessions({'2026-12-19':{questionId:'merged'}})});
 const before=core.storageSnapshot(desktop);
 const defaultPlan=core.plan(before,backup);
 assert.equal(JSON.parse(defaultPlan.changes[lecture]||before[lecture]).lessons[0].watchedMinutes,0,'default must still protect same lesson');
 const result=core.planRestore(before,backup);
 assert.equal(result.mode,'restore');
 assert.equal(result.stats.find(x=>x.key===lecture).status,'replace');
 assert.match(result.stats.find(x=>x.key===lecture).detail,/0 分鐘 → .*150 分鐘/);
 assert.equal(desktop.writes.length,0,'preview must not write');
 core.apply(desktop,result);
 assert.deepEqual(JSON.parse(desktop.getItem(lecture)),remoteLecture,'progress, activities and plan restore together');
 assert.deepEqual(JSON.parse(desktop.getItem(key)),JSON.parse(backup.data[key]),'explicit replacement adopts the included module exactly');
 assert.equal(desktop.getItem('jj-font'),'18','omitted module is preserved');
 assert.equal(desktop.getItem('unrelated-key'),'untouched');
 assert(JSON.parse(desktop.getItem(core.CONFLICT_KEY)).entries.some(e=>e.key===key&&e.existing.questionId==='local'));
 assert.deepEqual(Object.keys(core.planRestore(core.storageSnapshot(desktop),backup).changes),[],'repeating restore is idempotent');
 assert.throws(()=>core.apply(desktop,result),/預覽後已有更新/);
 const broken=mock(before,{failKey:lecture}); // daily module writes before lecture; roll back on quota error.
 assert.throws(()=>core.apply(broken,core.planRestore(before,backup)),/恢復|保留/);
 assert.deepEqual(core.storageSnapshot(broken),before);
 const reordered=mock({'lawScoring.v2':stringify({Q:{answer:'same',checks:{a:true,b:false}}})});
 const ordered=env({'lawScoring.v2':stringify({Q:{checks:{b:false,a:true},answer:'same'}})});
 assert.equal(core.plan(core.storageSnapshot(reordered),ordered).conflicts.length,0,'object property order is not a conflict');
}
explicitRestoreOfConsolidatedBackup();
console.log('PASS explicit consolidated restore: coherent lecture state, omitted modules preserved, preview, alternate versions, rollback, idempotency, semantic equality');

function mergeDistinctDailyQuestions(){
 const d='2026-12-19';
 const record=(questionId,answer,createdAt)=>({date:d,mode:'30',questionId,commonQuestionId:null,phase:0,remaining:300,elapsed:0,notes:[],rating:null,finished:false,createdAt,updatedAt:createdAt,essayDrafts:{[questionId]:{fullAnswer:answer}}});
 const a=record('juvenile-Q1','手機草稿','2026-12-19T02:00:00Z');
 const b=record('procedure-Q4','平板草稿','2026-12-19T03:00:00Z');
 const c=record('criminal-Q2','追加題草稿','2026-12-19T04:00:00Z');
 const unpack=s=>JSON.parse(s.getItem(key)).sessions[d];
 for(const [first,second] of [[a,{...b,repeatAttempts:[c]}],[b,a]]){
  const storage=mock({[key]:sessions({[d]:first})});
  const bundle=env({[key]:sessions({[d]:second})});
  const preview=core.plan(core.storageSnapshot(storage),bundle);
  assert.equal(storage.writes.length,0);
  assert.equal(preview.stats.find(x=>x.key===key).added,second.repeatAttempts?2:1);
  assert.equal(preview.conflicts.length,0);
  core.apply(storage,preview);
  const day=unpack(storage);
  assert.deepEqual(Object.keys(day.essayDrafts),[first.questionId]);
  assert.equal(day.repeatAttempts[0].questionId,second.questionId);
  assert.equal(day.repeatAttempts[0].essayDrafts[second.questionId].fullAnswer,second.essayDrafts[second.questionId].fullAnswer);
  assert.equal(day.repeatAttempts[0].importedAdditional,true);
  assert.equal(day.repeatAttempts[0].repeatAttempts,undefined);
  if(second.repeatAttempts)assert.equal(day.repeatAttempts[1].questionId,c.questionId);
  assert.deepEqual(Object.keys(core.plan(core.storageSnapshot(storage),bundle).changes),[],'repeat import may not duplicate attempts');
  // A same-question conflicting draft is never overwritten or counted twice.
  const changed={...second,essayDrafts:{[second.questionId]:{fullAnswer:'另一稿'}}};
  const conflictPlan=core.plan(core.storageSnapshot(storage),env({[key]:sessions({[d]:changed})}));
  assert.equal(conflictPlan.conflicts.length,1);
  assert.equal(conflictPlan.changes[key],undefined);
 }
 // Passing an already consolidated day back to the first device must not duplicate A.
 const tablet=mock({[key]:sessions({[d]:b})});
 core.apply(tablet,core.plan(core.storageSnapshot(tablet),env({[key]:sessions({[d]:a})})));
 const phone=mock({[key]:sessions({[d]:a})});
 core.apply(phone,core.plan(core.storageSnapshot(phone),core.collect(tablet,'https://tablet.test')));
 assert.equal(unpack(phone).repeatAttempts.length,1);
 assert.equal(unpack(phone).repeatAttempts[0].questionId,b.questionId);
 // Explicit replacement still uses the full archive instead of silently losing a distinct local question.
 const backup=env({[key]:sessions({[d]:b})});
 const before=mock({[key]:sessions({[d]:a})});
 const replace=core.planRestore(core.storageSnapshot(before),backup);
 assert.equal(replace.conflicts.length,1);
 core.apply(before,replace);
 assert.equal(unpack(before).questionId,b.questionId);
 assert.equal(unpack(before).repeatAttempts,undefined);
 // Nonconforming incoming records are archived, never added as unusable attempts.
 const malformed=mock({[key]:sessions({[d]:a})});
 const invalid=core.plan(core.storageSnapshot(malformed),env({[key]:sessions({[d]:{...b,mode:'invalid'}})}));
 assert.equal(invalid.conflicts.length,1);
 assert.equal(invalid.changes[key],undefined);
}
mergeDistinctDailyQuestions();
console.log('PASS cross-device same-day different questions: independent drafts, both directions, nested attempts, deduplication, same-question conflicts and explicit restore');
