/* 讀書計畫：階段與週次、手動記錄格式、本週清單、檢核點與頁面接線檢查，不需瀏覽器。 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),w={};
const ctx={window:w,localStorage:{getItem(){return null;},setItem(){throw new Error('pure functions must not write');}}};
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
['data.js','exam-design/index.js','app.js','rounds.js','plan.js'].forEach(f=>vm.runInNewContext(read('law-scoring/'+f),ctx,{filename:f}));
const SP=w.LawScoringStudyPlan,RD=w.LawScoringRounds,Q=w.LawScoringData.questions,LS=w.LawScoring;
const plain=x=>JSON.parse(JSON.stringify(x));
const code=read('law-scoring/plan.js').replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'');
assert(!/innerHTML|insertAdjacentHTML|document\.write/.test(code),'content is built with DOM nodes only');
assert.equal((code.match(/localStorage\.setItem\(/g)||[]).length,1,'the page writes in exactly one place'); assert(/localStorage\.setItem\(KEY,/.test(code),'and only its own key');

// 階段、週次（週一到週日）、考試日期
assert.equal(SP.START,'2026-11-16'); assert.equal(SP.monday('2026-11-22'),'2026-11-16'); assert.equal(SP.monday('2026-11-16'),'2026-11-16'); assert.equal(SP.monday('2026-11-23'),'2026-11-23');
assert.equal(SP.weekNo('2026-11-16'),1); assert.equal(SP.weekNo('2026-11-22'),1); assert.equal(SP.weekNo('2026-11-23'),2); assert.equal(SP.weekNo('2027-02-28'),15); assert.equal(SP.weekNo('2026-11-15'),0);
assert.equal(SP.phaseOf('2026-11-15').n,1); assert.equal(SP.phaseOf('2027-02-28').n,1); assert.equal(SP.phaseOf('2027-03-01').n,2); assert.equal(SP.phaseOf('2027-06-13').n,2); assert.equal(SP.phaseOf('2027-06-14').n,3); assert.equal(SP.phaseOf('2027-09-01').n,3);
for(let i=1;i<SP.PHASES.length;i++) assert.equal(SP.diffDays(SP.PHASES[i].start,SP.PHASES[i-1].end),1,'phases are contiguous');
assert.deepEqual(plain(SP.examDate(null)),{date:'2027-08-14',set:false}); assert.deepEqual(plain(SP.examDate({date:'2027-08-07',name:'x'})),{date:'2027-08-07',set:true}); assert.equal(SP.examDate({date:'nope'}).set,false);
assert.deepEqual(plain(SP.CHECKPOINTS.map(c=>c.date)),['2026-12-13','2027-01-10','2027-02-28','2027-04-30','2027-06-13']);

// 手動記錄：加減堂數、打勾、格式來回
const empty=SP.normalize(null), D='2026-11-18';
let s=SP.bumpPsych(empty,D,1); s=SP.bumpPsych(s,D,1); s=SP.bumpPsych(s,'2026-11-28',1);
assert.equal(s.psych,3); assert.equal(s.weeks['2026-11-16'].psych,2); assert.equal(s.weeks['2026-11-23'].psych,1); assert.equal(empty.psych,0,'bump does not mutate');
assert.equal(SP.bumpPsych(empty,D,-1),empty,'cannot go below zero');
let down=SP.bumpPsych(s,'2026-12-02',-1); assert.equal(down.psych,2); assert.equal(down.weeks['2026-11-30'].psych,0,'a correction in a week with no lessons only lowers the total');
let full=empty; for(let i=0;i<40;i++) full=SP.bumpPsych(full,D,1); assert.equal(full.psych,34,'capped at the course length');
s=SP.setRead(s,D,'criminal',true); s=SP.setRead(s,D,'procedure',true); s=SP.setRead(s,D,'procedure',false); s=SP.setReread(s,'counseling',true); s=SP.setPaper(s,'psychology',true);
const packed=plain(SP.pack(s));
assert.deepEqual(packed,{'lecture:psych':{n:3},'done:reread':{counseling:true},'done:paper':{psychology:true},'week:2026-11-16':{psych:2,read:{criminal:true}},'week:2026-11-23':{psych:1,read:{}}});
assert.deepEqual(plain(SP.pack(SP.normalize(packed))),packed,'round trip');
for(const v of Object.values(packed)) assert(v&&typeof v==='object'&&!Array.isArray(v),'every value is a record, as the backup expects');
assert.deepEqual(plain(SP.pack(SP.normalize({'lecture:psych':{n:99},'week:bad':{psych:1},'week:2026-11-16':{psych:-2,read:{criminal:true,other:true,procedure:'yes'}},'done:reread':{x:true},junk:5}))),{'lecture:psych':{n:34},'week:2026-11-16':{read:{criminal:true}}});
assert.equal(SP.readWeeks(s,'criminal'),1); assert.equal(SP.readWeeks(s,'procedure'),0);

// 從既有紀錄讀數字
const study30={version:1,sessions:{'2026-11-16':{questionId:'a',finished:true},'2026-11-17':{questionId:'b',rating:'review'},'2026-11-18':{questionId:'c',finished:false,rating:''},'2026-11-23':{questionId:'d',finished:true}}};
const scoreStore={q1:{history:[{d:'2026-11-20',score:70},{d:'2026-11-09',score:50}]},q2:{answer:'x'},q3:{history:'bad'}};
assert.equal(SP.writesInWeek(study30,scoreStore,D),3,'two daily sessions with progress plus one saved attempt'); assert.equal(SP.writesInWeek(study30,scoreStore,'2026-11-24'),1); assert.equal(SP.writesInWeek(null,null,D),0);
const adaptive={version:1,sessions:{'2026-12-11':{coreSubject:'刑法',mode:'5',finished:true,rating:'mastered',questionId:'a',repeatAttempts:[{coreSubject:'心理學',mode:'15',finished:true,questionId:'b'},{coreSubject:'刑法',mode:'30',finished:true,questionId:'c',essayDrafts:{c:{fullAnswer:'完整答案'}}},{coreSubject:'刑法',mode:'30',finished:true,questionId:'c',essayDrafts:{c:{fullAnswer:'同日重練'}}}]}}};
assert.equal(SP.writesInWeek(adaptive,null,'2026-12-11'),1,'short practice and duplicate answers must not count as complete essays');
const slots=RD.slots(Q); let rs=RD.normalize(null); for(const x of slots.slice(0,7)) rs=RD.record(rs,x.id,'good','2026-11-17',1); rs=RD.record(rs,'mock:m1','good','2026-11-17',1); rs=RD.record(rs,slots[7].id,'good','2026-11-09',1);
const rw=SP.roundsInWeek(RD,Q,rs,D); assert.equal(rw.done,7); assert.equal(rw.mock,1); assert.equal(rw.target,30); assert.equal(rw.perDay,5); assert.equal(rw.round,1); assert.equal(rw.roundDone,8); assert.equal(SP.roundsInWeek(null,Q,null,D),null);
const env={state:s,today:D,RD,questions:Q,roundState:rs,study30,scoreStore};
const ws=SP.weekStats(env); assert.equal(ws.phase.n,1); assert.equal(ws.week,1); assert.equal(ws.monday,'2026-11-16'); assert.equal(ws.sunday,'2026-11-22');
assert.deepEqual(plain(ws.write),{done:3,target:1}); assert.deepEqual(plain(ws.psych),{week:2,total:3,of:34,target:[2,3]});
assert.deepEqual(plain(ws.read),[{id:'criminal',name:'刑法',week:true,done:false,weeks:1},{id:'procedure',name:'刑事訴訟法',week:false,done:false,weeks:0},{id:'criminology',name:'犯罪學',week:false,done:false,weeks:0},{id:'counseling',name:'諮商與輔導',week:false,done:true,weeks:0}]);
assert.equal(SP.weekStats(Object.assign({},env,{today:'2027-03-02'})).write.target,6); assert.equal(SP.weekStats(Object.assign({},env,{state:full})).psych.target,null,'no weekly lesson target once the course is finished');

// 檢核點
let cps=SP.checkpoints(env); assert.deepEqual(plain(cps.map(c=>c.status)),['todo','todo','todo','todo','todo']); assert.equal(cps[0].days,25); assert.equal(cps[0].items[0].ok,false); assert.equal(cps[0].items[1].ok,true);
cps=SP.checkpoints(Object.assign({},env,{today:'2026-12-14'})); assert.equal(cps[0].status,'late','past the date without ten lessons'); assert.equal(cps[1].status,'todo');
let good=SP.normalize(null); for(let i=0;i<34;i++) good=SP.bumpPsych(good,D,1); for(const [id] of SP.REREAD) good=SP.setReread(good,id,true); for(const [id] of SP.PAPERS) good=SP.setPaper(good,id,true);
let rsHalf=RD.normalize(null); for(const x of slots.slice(0,277)) rsHalf=RD.record(rsHalf,x.id,'good','2026-11-17',1);
cps=SP.checkpoints({state:good,today:'2026-11-18',RD,questions:Q,roundState:rsHalf,study30:{version:1,sessions:{'2026-11-16':{finished:true},'2026-11-17':{finished:true},'2026-11-18':{finished:true},'2026-11-19':{finished:true},'2026-11-20':{finished:true},'2026-11-21':{finished:true}}},scoreStore:null});
assert.deepEqual(plain(cps.map(c=>c.status)),['done','done','done','done','done'],'everything met shows as done even before the dates');
cps=SP.checkpoints({state:SP.normalize(null),today:'2027-07-01',RD,questions:Q,roundState:RD.normalize(null),study30:null,scoreStore:null}); assert.deepEqual(plain(cps.map(c=>c.status)),['late','late','late','late','late']); assert(cps.every(c=>c.fallback));
cps=SP.checkpoints({state:SP.normalize(null),today:D,RD:null,questions:Q,roundState:null,study30:null,scoreStore:null}); assert.equal(cps[0].items[1].ok,false,'no rounds data is not counted as met'); assert.equal(cps[0].items[1].detail,'讀不到');
// 四科各讀 6 週即算約三分之一
let six=SP.normalize(null); for(let i=0;i<20;i++) six=SP.bumpPsych(six,D,1); 
for(let wk=0;wk<6;wk++){ const day=['2026-11-16','2026-11-23','2026-11-30','2026-12-07','2026-12-14','2026-12-21'][wk]; for(const [id] of SP.REREAD) six=SP.setRead(six,day,id,true); }
assert.equal(SP.checkpoints(Object.assign({},env,{state:six}))[1].status,'done');

// 檢核點可以自己改日期；改回原日期或清空即恢復
{ let m=SP.setCheckpoint(SP.normalize(null),0,'2026-12-27'); assert.equal(SP.cpDate(m,0),'2026-12-27'); assert.equal(SP.cpDate(m,1),'2027-01-10');
  assert.deepEqual(plain(SP.pack(m)),{checkpoints:{0:'2026-12-27'}}); assert.equal(SP.cpDate(SP.normalize(SP.pack(m)),0),'2026-12-27','round trip');
  const c=SP.checkpoints(Object.assign({},env,{state:m,today:'2026-12-14'})); assert.equal(c[0].status,'todo','moved later, so not late yet'); assert(c[0].moved); assert.equal(c[0].original,'2026-12-13'); assert.equal(c[0].days,13);
  assert.equal(SP.summary(m,'2026-12-14').next,'2026-12-27');
  assert.deepEqual(plain(SP.pack(SP.setCheckpoint(m,0,null))),{},'reset'); assert.deepEqual(plain(SP.pack(SP.setCheckpoint(m,0,'2026-12-13'))),{},'same as original is a reset');
  assert.equal(SP.setCheckpoint(m,0,'bad'),m); assert.equal(SP.setCheckpoint(m,9,'2027-01-01'),m);
  assert.deepEqual(plain(SP.normalize({checkpoints:{0:'bad',7:'2027-01-01',1:'2027-01-24'}}).cps),{1:'2027-01-24'},'bad entries ignored');
  const kept=SP.setPaper(SP.setReread(SP.setRead(SP.bumpPsych(m,D,1),D,'criminal',true),'criminal',true),'juvenile',true); assert.equal(SP.cpDate(kept,0),'2026-12-27','other edits keep the moved date'); }
// 今日題組那一項看預計完成日，不看欠題
{ const late=SP.checkpoints(Object.assign({},env,{roundState:RD.normalize(null),today:'2026-11-23',exam:'2027-08-01'})); assert.equal(late[0].items[1].ok,false); assert(late[0].items[1].detail.startsWith('預計 8/6'));
  const ok=SP.checkpoints(Object.assign({},env,{roundState:RD.setPerDay(RD.normalize(null),[8,10,15,20,30]),today:'2026-11-23',exam:'2027-08-14'})); assert.equal(ok[0].items[1].ok,true);
  assert.equal(SP.roundsInWeek(RD,Q,RD.setPerDay(RD.normalize(null),[3,10,15,20,30]),'2026-11-23').target,18,'weekly target follows the own daily count'); }

// 進度總覽：預估完成日、各種狀態、四科預計讀完日
{ const P=(st,day)=>SP.progress({state:st,today:day});
  let g=P(empty,'2026-11-18'); assert.equal(g.pct,0); assert.deepEqual(plain(g.psych),{done:0,total:34,left:34,hours:102,week:0,goal:'2027-02-28',daysLeft:102,finish:'2027-02-22',status:'ok',lateWeeks:0,need:2.4,pace:2.5,basis:'plan'},'first week without records uses the planned pace');
  g=P(empty,'2026-12-12'); assert.equal(g.psych.status,'stalled'); assert.equal(g.psych.finish,null); assert.equal(g.psych.need,3.1,'no estimate, but the needed weekly pace is still given');
  const seed=SP.normalize({'lecture:psych':{n:4},'week:2026-12-07':{psych:2,read:{criminal:true}},'week:2026-11-30':{psych:2,read:{criminal:true}}});
  g=P(seed,'2026-12-12'); assert.equal(g.pct,12); assert.equal(g.doneH,20); assert.deepEqual(plain(g.psych),{done:4,total:34,left:30,hours:90,week:2,goal:'2027-02-28',daysLeft:78,finish:'2027-05-19',status:'late',lateWeeks:12,need:2.7,pace:1.3,basis:'actual'},'pace from the last three weeks');
  assert.deepEqual(plain(g.reread),{weeksLeft:12,finish:'2027-03-07',target:'2027-04-30',status:'ok'}); assert.deepEqual(plain(g.rereads[0]),{id:'criminal',name:'刑法',done:false,weeks:2,planWeeks:4,start:'2026-11-16',end:'2026-12-13',pct:50});
  let fast=empty; for(let i=0;i<20;i++) fast=SP.bumpPsych(fast,'2026-12-10',1); g=P(fast,'2026-12-12'); assert.equal(g.psych.status,'ok'); assert.equal(g.psych.finish,'2026-12-27');
  let all=empty; for(let i=0;i<34;i++) all=SP.bumpPsych(all,'2026-11-18',1); g=P(all,'2026-12-12'); assert.equal(g.psych.status,'done'); assert.equal(g.pct,61,'34 lessons of the 166 estimated hours');
  assert.equal(P(seed,'2027-03-02').psych.status,'overdue');
  let rr=empty; for(const [id] of SP.REREAD) rr=SP.setReread(rr,id,true); assert.equal(P(rr,'2026-12-12').reread.status,'done'); assert.equal(P(rr,'2026-12-12').pct,39);
  assert.equal(P(SP.setCheckpoint(seed,2,'2027-06-01'),'2026-12-12').psych.status,'ok','moving the checkpoint moves the goal');
  assert.equal(SP.progress({state:seed,today:'2026-12-12'},4).psych.hours,120,'hours per lesson can be changed'); assert.equal(SP.progress({state:seed,today:'2026-12-12'},0).psych.hours,90,'a bad value falls back to the default'); }
// 不認得的欄位（較新版本寫入的）在各種編輯後原樣保留；不是紀錄物件的與壞的週資料仍然丟掉
{ const raw={'lecture:psych':{n:2},'log:2026-12-01':{entries:[{id:'a',hours:3}]},settings:{hoursPerLesson:2.5},'week:bad':{psych:1},junk:5,list:[1]};
  let k=SP.normalize(raw); assert.deepEqual(plain(Object.keys(k.extra).sort()),['log:2026-12-01','settings']);
  k=SP.setCheckpoint(SP.setPaper(SP.setReread(SP.setRead(SP.bumpPsych(k,D,1),D,'criminal',true),'criminal',true),'juvenile',true),0,'2026-12-27');
  const out=plain(SP.pack(k)); assert.deepEqual(out['log:2026-12-01'],{entries:[{id:'a',hours:3}]}); assert.deepEqual(out.settings,{hoursPerLesson:2.5}); assert.equal(out['lecture:psych'].n,3); assert(!('junk' in out)&&!('list' in out)&&!('week:bad' in out));
  assert.deepEqual(plain(SP.pack(SP.normalize(out))),out,'round trip'); for(const v of Object.values(out)) assert(v&&typeof v==='object'&&!Array.isArray(v)); }

// 今日清單摘要
assert.deepEqual(plain(SP.summary(s,D)),{phase:'打底',week:1,started:true,psych:3,psychTotal:34,next:'2026-12-13'}); assert.equal(SP.summary(s,'2026-11-15').started,false); assert.equal(SP.summary(s,'2027-07-01').next,null);
{ const out=LS.todayPlan({store:{},today:D,data:w.LawScoringData,SP,planState:s}); assert.deepEqual(plain(out.plan),{phase:'打底',week:1,started:true,psych:3,psychTotal:34,next:'2026-12-13'}); assert.equal(LS.todayPlan({store:{},today:D,data:w.LawScoringData}).plan,null); }

// 頁面接線、離線清單、備份
const html=read('law-scoring/plan.html');
for(const id of new Set((code.match(/\$\('([^']+)'\)/g)||[]).map(x=>x.slice(3,-2)))) assert(html.includes('id="'+id+'"'),'script uses #'+id+' which the page has');
assert(html.includes('id="plan-root"')); for(const t of ['today','progress','plan']) assert(html.includes('id="pl-tab-'+t+'"')&&html.includes('id="pl-panel-'+t+'"'),'tab and panel '+t); const order=['data.js','rounds.js','plan.js'].map(f=>html.indexOf('src="'+f+'"')); assert(order.every((x,i)=>x>0&&(i===0||x>order[i-1])),'scripts load in dependency order');
assert(read('law-scoring/index.html').includes('href="plan.html"')&&read('law-scoring/rounds.html').includes('href="plan.html"'),'entry links'); assert(read('law-scoring/app.js').includes("'plan.js'"),'today list loads plan.js');
const manifest=new Set(JSON.parse(read('offline-manifest.json')).assets.map(a=>a.url)),sw=read('sw.js');
for(const f of ['law-scoring/plan.html','law-scoring/plan.js','law-scoring/plan.css']){ assert(manifest.has(f),'offline manifest has '+f); assert(sw.includes("'"+f+"'"),'service worker fetches '+f+' network-first'); }
assert(read('backup/unified-core.js').includes("key:'"+SP.KEY+"'")&&read('backup/app.js').includes("'"+SP.KEY+"'"),'manual plan records are in the full backup');
const freeze=JSON.parse(read('docs/stability-freeze-policy.json')).criticalPaths; for(const f of ['law-scoring/plan.html','law-scoring/plan.js']) assert(!freeze.includes(f));
console.log('PASS law-scoring plan: phases, manual records, weekly numbers, checkpoints, wiring');
