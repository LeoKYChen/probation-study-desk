/* 核心350：資料與頁面邏輯檢查（不需瀏覽器）。 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const B=require('../scripts/build-core350.cjs');
const w={}, ctx={window:w,localStorage:{getItem(){return null;},setItem(){throw new Error('must not write');}}};
const run=f=>vm.runInNewContext(read(f),ctx,{filename:f});
run('law-scoring/data.js'); run('law-scoring/core350/index.js');
const meta=w.LawScoringCore350.meta;
for(const s of meta.subjects) run('law-scoring/'+s.file);
const C=w.LawScoringCore350, Q=w.LawScoringData.questions, byId=new Map(Q.map(q=>[q.id,q]));
assert.equal(meta.subjects.length,7);
const all=[]; for(const s of meta.subjects){ const l=C.subjects[s.slug]; assert.equal(l.length,50,s.code+' has 50'); for(const lv of ['S','A','B']) assert.equal(l.filter(t=>t.level===lv).length,s.counts[lv],s.code+' '+lv); all.push(...l); }
assert.equal(all.length,350); assert.equal(new Set(all.map(t=>t.id)).size,350,'unique ids');
for(const lv of ['S','A','B']) assert.equal(all.filter(t=>t.level===lv).length,{S:212,A:101,B:37}[lv]);
const kinds={D:0,R:0,O:0};
for(const t of all){ assert(t.title&&t.core,t.id+' has text'); if(t.id.startsWith('CR-')) assert(t.status,t.id+' CR has status label'); assert(!t.unresolved,t.id+' fully resolved');
  for(const l of t.links){ const q=byId.get(l.id); assert(q,'link exists '+l.id); kinds[l.kind]++; if(l.kind==='D') assert.equal(q.examType,'觀護人',l.id+' D is 觀護人'); if(l.kind==='O') assert.notEqual(q.examType,'觀護人',l.id+' O is not 觀護人'); } }
assert.equal(kinds.D,267); assert.equal(all.filter(t=>t.note).length,21);
// 重新產生的資料與已提交檔案一致（沒人手改）
const fresh=B.build().files; assert.equal(Object.keys(fresh).length,8); for(const f of Object.keys(fresh)) assert.equal(fresh[f],read('law-scoring/core350/'+f),f+' matches generator');
// 頁面邏輯
const code=read('law-scoring/core350.js').replace(/\/\*[\s\S]*?\*\//g,'');
assert(!/innerHTML|insertAdjacentHTML|document\.write|setItem|removeItem/.test(code),'DOM nodes only, no writes');
run('law-scoring/core350.js'); const P=w.LawScoringCore350Page;
assert.deepEqual(JSON.parse(JSON.stringify(P.mergeSubs([{id:'a',text:'x'},{id:'b',text:'x'},{id:'c',text:'y'}]))),[{ids:['a','b'],text:'x'},{ids:['c'],text:'y'}]);
const withSubs=all.filter(t=>t.subs&&t.subs.length); assert.equal(withSubs.length,41);
for(const t of withSubs){ const m=P.mergeSubs(t.subs); assert.equal(m.reduce((n,g)=>n+g.ids.length,0),t.subs.length); }
assert(P.mergeSubs(all.find(t=>t.id==='CL-046').subs).length<all.find(t=>t.id==='CL-046').subs.length,'duplicate directions merged');
const t1=all.find(t=>t.links.filter(l=>l.kind==='D').length>=2), ds=t1.links.filter(l=>l.kind==='D');
assert.deepEqual(JSON.parse(JSON.stringify(P.progress(t1,null,null))),{done:0,total:ds.length});
const rounds={items:{[ds[0].id]:{done:[{d:'2026-12-01',r:1,s:'ok'}]}}}, scores={[ds[1].id]:{history:[{d:'2026-12-02'}]}};
assert.equal(P.progress(t1,rounds,scores).done,Math.min(2,ds.length)); assert(P.practiced(ds[0].id,rounds,null)); assert(!P.practiced(ds[0].id,{items:{[ds[0].id]:{done:[]}}},{}));
assert(P.practiced(ds[1].id,null,scores)); assert(!P.practiced('x',[],'bad'));
const sub=C.subjects.cr; assert.equal(P.filterTopics(sub,'S',false,null,null).length,30);
const full={items:{}}; sub[0].links.filter(l=>l.kind==='D').forEach(l=>{full.items[l.id]={done:[{d:'2026-12-01'}]};});
const before=P.filterTopics(sub,'',true,null,null).length, after=P.filterTopics(sub,'',true,full,null).length;
assert.equal(before,50); assert(sub[0].links.some(l=>l.kind==='D')?after===49:after===50);
assert.equal(P.href('108-少年事件處理法-1'),'index.html#'+encodeURIComponent('108-少年事件處理法-1'));
// 接線
const html=read('law-scoring/core350.html'); assert(/core350\/index\.js/.test(html)&&/core350\.js/.test(html)&&!/<script>[\s\S]*?<\/script>/.test(html));
console.log('law-scoring-core350 ok');
