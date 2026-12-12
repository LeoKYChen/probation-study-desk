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

// 科目與每一單元：預設七科、舊紀錄換算、設定、排程、順延、完成與撤銷、進度計算
{ const ids=st=>plain(SP.subjectsOf(st).map(x=>x.id)), by=(st,id)=>SP.subjectsOf(st).find(x=>x.id===id), TODAY='2026-12-12';
  assert.deepEqual(ids(empty),['criminal','procedure','psychology','security','criminology','counseling','juvenile'],'the seven subjects, in the order asked for');
  const psy0=by(empty,'psychology'); assert.equal(psy0.kind,'lecture'); assert.equal(psy0.units.length,34); assert.equal(psy0.hours,3); assert.equal(psy0.goal,'2027-02-28'); assert.deepEqual(plain(SP.subjectsOf(empty).filter(x=>x.id!=='psychology').map(x=>x.units.length)),[0,0,0,0,0,0],'chapter counts are left for the user to fill in');
  assert.deepEqual(plain(SP.pack(empty)),{},'the defaults are not written until something is saved');
  // 舊紀錄（心理學堂數、每週打勾、整科讀完）換算成單元
  let old=SP.bumpPsych(SP.bumpPsych(empty,'2026-11-18',1),'2026-12-02',1); old=SP.setRead(SP.setRead(old,'2026-11-18','criminal',true),'2026-12-02','criminal',true); old=SP.setReread(old,'counseling',true);
  assert.deepEqual(plain(by(old,'psychology').units.map(u=>u.x).filter(Boolean)),['2026-11-16','2026-11-30']); assert.deepEqual(plain(by(old,'criminal').units.map(u=>u.x)),['2026-11-16','2026-11-30','','']);
  assert.equal(by(old,'counseling').units.length,3); assert(by(old,'counseling').units.every(u=>u.x),'a finished subject becomes all-done units'); assert.equal(by(old,'procedure').units.length,0);
  assert.deepEqual(plain(SP.pack(old)).subjects,undefined,'still not written');
  // 設定與儲存；有科目資料後，堂數與讀完旗標由它算出
  let st=SP.setUnitCount(empty,'procedure',8); assert.equal(by(st,'procedure').units.length,8); assert.equal(plain(SP.pack(st)).subjects.list.length,7); assert.equal(by(st,'psychology').units.length,34,'the other defaults are saved with it');
  assert.equal(SP.setUnitCount(st,'procedure',201),st); assert.equal(SP.setUnitCount(st,'nope',3),st); assert.equal(SP.setUnitCount(st,'procedure',8),st,'same count changes nothing');
  st=SP.updateSubject(st,'procedure',{name:' 刑事訴訟法 ',hours:1.5,goal:'2027-01-31',kind:'lecture'}); let pr=by(st,'procedure'); assert.deepEqual(plain([pr.name,pr.hours,pr.goal,pr.kind]),['刑事訴訟法',1.5,'2027-01-31','lecture']);
  st=SP.updateSubject(st,'procedure',{name:'  ',hours:-3,goal:'bad',kind:'x'}); pr=by(st,'procedure'); assert.deepEqual(plain([pr.name,pr.hours,pr.goal,pr.kind]),['刑事訴訟法',1.5,'2027-01-31','lecture'],'bad values are ignored'); assert.equal(by(SP.updateSubject(st,'procedure',{goal:''}),'procedure').goal,'');
  // 排程：從開始日起，只排所選星期、每天幾個；已上的不動
  let sc=SP.autoSchedule(st,'psychology',{start:'2026-12-12',days:[6,0],perDay:1}); const ds=by(sc,'psychology').units.map(u=>u.d); assert.deepEqual(plain(ds.slice(0,5)),['2026-12-12','2026-12-13','2026-12-19','2026-12-20','2026-12-26']); assert.equal(ds[33],'2027-04-04');
  sc=SP.autoSchedule(st,'psychology',{start:'2026-12-14',days:[6,0],perDay:2}); assert.deepEqual(plain(by(sc,'psychology').units.slice(0,5).map(u=>u.d)),['2026-12-19','2026-12-19','2026-12-20','2026-12-20','2026-12-26'],'a start on a weekday waits for the next chosen day');
  assert.equal(SP.autoSchedule(st,'psychology',{start:'2026-12-12',days:[],perDay:1}),st); assert.equal(SP.autoSchedule(st,'psychology',{start:'bad',days:[6],perDay:1}),st); assert.equal(SP.autoSchedule(st,'psychology',{start:'2026-12-12',days:[6],perDay:0}),st);
  let dn=SP.doneUnit(sc,'psychology',0,'2026-12-19'); dn=SP.autoSchedule(dn,'psychology',{start:'2026-12-21',days:[1],perDay:1}); assert.equal(by(dn,'psychology').units[0].d,'2026-12-19','done units keep their date'); assert.equal(by(dn,'psychology').units[1].d,'2026-12-21');
  // 順延：只動還沒上、有日期的；第 from 個起
  let sh=SP.shiftUnits(sc,'psychology',2,7); assert.deepEqual(plain(by(sh,'psychology').units.slice(0,4).map(u=>u.d)),['2026-12-19','2026-12-19','2026-12-27','2026-12-27']); assert.equal(SP.shiftUnits(sc,'psychology',0,0),sc); assert.equal(SP.shiftUnits(sc,'psychology',0,400),sc); assert.equal(SP.shiftUnits(st,'psychology',0,7),st,'nothing scheduled, nothing to move');
  sh=SP.shiftUnits(SP.doneUnit(sc,'psychology',0,'2026-12-19'),'psychology',0,7); assert.equal(by(sh,'psychology').units[0].d,'2026-12-19','a finished unit does not move'); assert.equal(by(sh,'psychology').units[1].d,'2026-12-26');
  assert.deepEqual(plain(SP.unitsOn(sc,'2026-12-19').map(x=>[x.id,x.i,x.done])),[['psychology',0,false],['psychology',1,false]]);
  // 完成與撤銷；堂數、每週紀錄、讀完旗標跟著算出
  let c=empty; for(let i=0;i<3;i++) c=SP.completeNext(c,'psychology','2026-12-0'+(i+1)); assert.equal(c.psych,3); assert.deepEqual(plain(c.weeks['2026-11-30']),{psych:3,read:{}}); assert.equal(SP.cpDate(c,0),'2026-12-13');
  assert.deepEqual(plain(SP.unitsOn(c,'2026-12-02').map(x=>[x.i,x.done])),[[1,true]]); c=SP.undoLast(c,'psychology'); assert.equal(c.psych,2); assert.equal(by(c,'psychology').units[2].x,''); assert.equal(SP.undoLast(SP.normalize(null),'psychology').psych,0,'nothing to undo');
  assert.equal(SP.completeNext(SP.setUnitCount(empty,'security',1),'security','2026-12-05').psych,0); let rd=SP.setUnitCount(empty,'criminal',2); rd=SP.completeNext(SP.completeNext(rd,'criminal','2026-12-01'),'criminal','2026-12-02'); assert.equal(rd.reread.criminal,true); assert.equal(rd.frac.criminal,1); assert.deepEqual(plain(rd.weeks['2026-11-30'].read),{criminal:true});
  assert.equal(SP.setUnitCount(rd,'criminal',1),rd,'cannot remove a finished unit'); assert.equal(by(SP.setUnitCount(rd,'criminal',3),'criminal').units.length,3); assert.equal(SP.setUnitCount(SP.setUnitCount(empty,'criminal',5),'criminal',2).subj.find(x=>x.id==='criminal').units.length,2,'unfinished trailing units can be removed');
  let un=SP.undoUnit(rd,'criminal',1); assert.equal(un.reread.criminal,undefined); assert.equal(un.frac.criminal,0.5);
  // 新增與刪除科目
  let ad=SP.addSubject(empty,' 民法 ','lecture'); assert.deepEqual(plain(by(ad,'c1')),{id:'c1',name:'民法',kind:'lecture',hours:3,goal:'',units:[]}); ad=SP.addSubject(ad,'行政法','handout'); assert.equal(ids(ad).slice(-2).join(),'c1,c2'); assert.equal(SP.addSubject(empty,'  ','lecture'),empty);
  let rm=SP.removeSubject(ad,'c1'); assert.equal(ids(rm).includes('c1'),false); assert.equal(SP.addSubject(rm,'刑事政策','handout').subj.pop().id,'c1','a freed id is reused'); assert.equal(SP.removeSubject(ad,'nope'),ad); assert.equal(SP.removeSubject(SP.normalize({subjects:{list:[]}}),'x').subj.length,0);
  assert.deepEqual(plain(ids(SP.normalize({subjects:{list:[]}}))),[],'deleting everything is allowed and stays that way');
  // 存檔來回；壞資料被濾掉；舊欄位被覆蓋成算出的值
  let full=SP.updateSubject(SP.autoSchedule(SP.completeNext(st,'psychology','2026-12-01'),'psychology',{start:'2026-12-12',days:[6],perDay:1}),'psychology',{goal:'2027-03-31'}); const pk=plain(SP.pack(full)); assert.deepEqual(plain(SP.pack(SP.normalize(pk))),pk,'round trip'); for(const v of Object.values(pk)) assert(v&&typeof v==='object'&&!Array.isArray(v),'records only');
  assert.equal(pk['lecture:psych'].n,1); assert.equal(pk.subjects.list.find(x=>x.id==='psychology').units[0].x,'2026-12-01'); assert.deepEqual(pk.subjects.list.find(x=>x.id==='psychology').units[1],{d:'2026-12-12'});
  const bad=SP.normalize({'lecture:psych':{n:30},subjects:{list:[{id:'ok',name:'好',kind:'zzz',hours:99,goal:'x',units:[{d:'2026-02-30',x:'2026-12-01',h:-1,n:5},'junk',{}]},{id:'Bad Id',name:'x'},{id:'ok',name:'dup'},{id:'noname',name:' '},7]}});
  assert.deepEqual(plain(bad.subj),[{id:'ok',name:'好',kind:'handout',hours:1,goal:'',units:[{d:'',x:'2026-12-01',h:0,n:''},{d:'',x:'',h:0,n:''},{d:'',x:'',h:0,n:''}]}]); assert.equal(bad.psych,0,'stored subjects replace the old lesson count');
  // 進度計算
  const P=(st2,id,day)=>SP.subjectStats(by(st2,id),day||TODAY);
  let g=P(empty,'criminal'); assert.equal(g.status,'unset'); assert.equal(g.total,0);
  g=P(empty,'psychology','2026-11-18'); assert.deepEqual(plain([g.total,g.left,g.leftH,g.pace,g.finish,g.status,g.need,g.daysLeft]),[34,34,102,0,null,'stalled',2.4,102]);
  g=P(sc,'psychology'); assert.deepEqual(plain([g.finish,g.basis,g.status,g.lateWeeks,g.next,g.lastSched]),['2027-02-13','schedule','ok',0,'2026-12-19','2027-02-13'],'with a schedule but no recent lessons, the last scheduled date is the estimate');
  const seed=SP.normalize({'lecture:psych':{n:4},'week:2026-12-07':{psych:2,read:{}},'week:2026-11-30':{psych:2,read:{}}}); g=P(seed,'psychology'); assert.deepEqual(plain([g.done,g.left,g.leftH,g.week,g.pace,g.finish,g.basis,g.status,g.lateWeeks,g.need]),[4,30,90,2,1.3,'2027-05-19','pace','late',12,2.7]);
  g=P(SP.updateSubject(seed,'psychology',{goal:''}),'psychology'); assert.equal(g.status,'nogoal'); assert.equal(g.need,null);
  g=P((()=>{ let x=empty; for(let i=0;i<34;i++) x=SP.completeNext(x,'psychology','2026-11-18'); return x; })(),'psychology'); assert.equal(g.status,'done'); assert.equal(g.pct,100);
  assert.equal(P(seed,'psychology','2027-03-02').status,'overdue');
  const hrs=SP.setUnit(SP.setUnitCount(empty,'criminal',2),'criminal',0,{h:2.5}); g=P(hrs,'criminal'); assert.equal(g.leftH,3.5,'a unit can have its own hours'); assert.equal(SP.setUnit(hrs,'criminal',9,{h:1}),hrs);
  const ov=SP.overall(seed,TODAY); assert.deepEqual(plain([ov.subjects,ov.total,ov.done,ov.left,ov.doneH,ov.leftH,ov.totalH,ov.pct,ov.week,ov.weekH,ov.goal,ov.daysLeft,ov.finish,ov.status]),[1,34,4,30,12,90,102,12,2,4,'2027-02-28',78,'2027-05-19','late']);
  const ov2=SP.overall(SP.setUnitCount(seed,'criminal',4),TODAY); assert.deepEqual(plain([ov2.subjects,ov2.totalH,ov2.leftH]),[2,106,94]); assert.equal(SP.overall(empty,TODAY).status,'stalled','the default psychology course has no recent lessons'); assert.equal(SP.overall(SP.normalize({subjects:{list:[]}}),TODAY).status,'unset');
  // 檢核點沿用算出的堂數與讀完旗標
  let ten=empty; for(let i=0;i<10;i++) ten=SP.completeNext(ten,'psychology','2026-12-0'+(i%9+1)); assert.equal(SP.checkpoints({state:ten,today:D,RD,questions:Q,roundState:rs,study30,scoreStore})[0].items[0].ok,true);
  let few=SP.setUnitCount(empty,'psychology',2); few=SP.completeNext(SP.completeNext(few,'psychology','2026-12-01'),'psychology','2026-12-02'); const cp2=SP.checkpoints({state:few,today:D,RD,questions:Q,roundState:rs,study30,scoreStore})[2].items[0]; assert.equal(cp2.ok,true,'the course length is whatever the subject says'); assert(cp2.label.includes('2 堂')); assert.equal(SP.summary(few,D).psychTotal,2);
  let third=SP.setUnitCount(SP.setUnitCount(SP.setUnitCount(SP.setUnitCount(empty,'criminal',3),'procedure',3),'criminology',3),'counseling',3); for(const id of ['criminal','procedure','criminology','counseling']) third=SP.completeNext(third,id,'2026-12-01');
  assert.equal(SP.checkpoints({state:third,today:D,RD,questions:Q,roundState:rs,study30,scoreStore})[1].items[1].ok,true,'one third of every handout subject'); assert.equal(SP.checkpoints({state:SP.setUnitCount(empty,'criminal',3),today:D,RD,questions:Q,roundState:rs,study30,scoreStore})[1].items[1].ok,false); }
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
for(const id of new Set((code.match(/\$\('([^']+)'\)/g)||[]).map(x=>x.slice(3,-2)))) assert(html.includes('id="'+id+'"')||['pl-add-name','pl-add-kind'].includes(id),'script uses #'+id+' which the page has (or builds itself)');
assert(html.includes('id="plan-root"')); for(const t of ['today','progress','plan']) assert(html.includes('id="pl-tab-'+t+'"')&&html.includes('id="pl-panel-'+t+'"'),'tab and panel '+t); const order=['data.js','rounds.js','plan.js'].map(f=>html.indexOf('src="'+f+'"')); assert(order.every((x,i)=>x>0&&(i===0||x>order[i-1])),'scripts load in dependency order');
assert(read('law-scoring/index.html').includes('href="plan.html"')&&read('law-scoring/rounds.html').includes('href="plan.html"'),'entry links'); assert(read('law-scoring/app.js').includes("'plan.js'"),'today list loads plan.js');
const manifest=new Set(JSON.parse(read('offline-manifest.json')).assets.map(a=>a.url)),sw=read('sw.js');
for(const f of ['law-scoring/plan.html','law-scoring/plan.js','law-scoring/plan.css']){ assert(manifest.has(f),'offline manifest has '+f); assert(sw.includes("'"+f+"'"),'service worker fetches '+f+' network-first'); }
assert(read('backup/unified-core.js').includes("key:'"+SP.KEY+"'")&&read('backup/app.js').includes("'"+SP.KEY+"'"),'manual plan records are in the full backup');
const freeze=JSON.parse(read('docs/stability-freeze-policy.json')).criticalPaths; for(const f of ['law-scoring/plan.html','law-scoring/plan.js']) assert(!freeze.includes(f));
console.log('PASS law-scoring plan: phases, manual records, weekly numbers, checkpoints, wiring');
