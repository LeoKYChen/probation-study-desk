import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const commonjs={exports:{}};
runInNewContext(readFileSync(new URL('./qa/legal-coach-qa.js',import.meta.url),'utf8'),{module:commonjs});
// Normalize objects returned from the isolated realm for strict deep equality.
const plan=(...args)=>JSON.parse(JSON.stringify(commonjs.exports.plan(...args)));
const now=new Date('2026-12-02T00:00:00Z'),questions=[{id:'115-刑法-1',subject:'刑法',body:'虛構測試題'}];
test('new QA record selected without touching actual date',()=>{const p=plan(null,now,questions);assert.equal(p.changed,true);assert.deepEqual(Object.keys(p.store.sessions),['2026-11-13']);assert.equal(p.selection.date,'2026-11-13');assert.equal(p.store.sessions[p.selection.date].elapsed,0);assert.equal(p.store.sessions[p.selection.date].practiceMode,'structure');assert.equal(p.store.sessions[p.selection.date].questionId,'115-刑法-1')});
test('resume only marked unfinished QA fixture',()=>{const p=plan(null,now,questions);p.store.sessions[p.selection.date].notes=['測試草稿'];const next=plan(JSON.stringify(p.store),now,questions);assert.equal(next.changed,false);assert.deepEqual(next.store,p.store);assert.deepEqual(next.selection,p.selection)});
test('existing dates and completed fixtures untouched',()=>{const s={version:1,sessions:{'2026-11-13':{notes:['原稿']},'2026-11-20':{qaFixture:'legal-coach-qa-v1',finished:true}},unknown:{keep:1}};const p=plan(JSON.stringify(s),now,questions);assert.equal(p.selection.date,'2026-11-27');assert.deepEqual(p.store.sessions['2026-11-13'],s.sessions['2026-11-13']);assert.deepEqual(p.store.sessions['2026-11-20'],s.sessions['2026-11-20']);assert.deepEqual(p.store.unknown,s.unknown)});
test('all occupied dates, invalid backups or missing question rejected',()=>{assert.throws(()=>plan(JSON.stringify({version:1,sessions:{'2026-11-13':{},'2026-11-20':{},'2026-11-27':{}}}),now,questions),/預留日期/);assert.throws(()=>plan('{',now,questions),/無法讀取/);assert.throws(()=>plan(null,now,[]),/找不到驗收題目/)});

test('criminology gets its own dated fixture without touching the law record',()=>{
  const bank=[...questions,{id:'115-犯罪學-1',subject:'犯罪學',body:'虛構學理測試題'}];
  const law=plan(null,now,bank);
  const theory=plan(JSON.stringify(law.store),now,bank,'theory');
  assert.equal(theory.selection.date,'2026-11-11');assert.equal(theory.selection.questionId,'115-犯罪學-1');
  assert.equal(theory.store.sessions[theory.selection.date].practiceMode,'structure');
  assert.deepEqual(theory.store.sessions[law.selection.date],law.store.sessions[law.selection.date]);
  const repeat=plan(JSON.stringify(theory.store),now,bank,'theory');
  assert.equal(repeat.changed,false);assert.deepEqual(repeat.selection,theory.selection);
  assert.throws(()=>plan(null,now,questions,'theory'),/找不到驗收題目/);
});
