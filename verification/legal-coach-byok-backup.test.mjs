import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const KEY='probation-study30-v251:v1',DATE='2026-11-27',CREATED='2026-11-27T01:00:00Z';
function fixture(){
 const window={},document={readyState:'loading',addEventListener(){}};
 const env={window,document};
 for(const p of ['professional/structure-coach-model.js','professional/legal-coach-model.js','professional/legal-coach-byok-flow.js','professional/backup-import.js','backup/unified-core.js'])vm.runInNewContext(read(p),env);
 const M=window.Study30LegalCoachModel,S=window.Study30StructureCoachModel,F=window.Study30LegalCoachBYOKFlow,U=window.PSDUnifiedBackup,P=window.Study30BackupImport;
 const ctx={date:DATE,sessionToken:CREATED,questionId:'fictional-q1',subject:'刑法',phase:0,mode:'30',practiceMode:'structure',active:true,finished:false,questionBody:'完全虛構題目',coach:{...S.empty(),facts:'虛構事實',coreQuestion:'是否符合要件？'}};
 const feedback=F.parseFeedback(JSON.stringify({summary:'檢查事實',issueMap:[{title:'事實基礎',anchor:'虛構事實',coverage:'missing',question:'哪一項事實支持你的主張？',nextAction:'核對事實'}],uncertainties:[],sources:[]}),{ctx,provider:'openai',model:'synthetic-model'});
 const record=(createdAt,coach=ctx.coach)=>({date:DATE,createdAt,questionId:ctx.questionId,mode:'30',practiceMode:'structure',phase:0,elapsed:10,remaining:290,notes:[],finished:false,structureCoach:coach,legalCoachFeedback:{[JSON.stringify([DATE,createdAt,ctx.questionId,0])]:{feedback,draftSnapshot:JSON.stringify(coach),savedAt:CREATED}}});
 const original=record(CREATED);original.repeatAttempts=[record('2026-11-27T02:00:00Z')];
 const data={version:1,sessions:{[DATE]:original}};
 const storage=seed=>{const map=new Map(Object.entries(seed||{}));return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};};
 return {U,P,M,ctx,feedback,data,storage};
}
test('module JSON preserves BYOK feedback in original and repeat',()=>{const {P,data}=fixture();const result=P.parse(JSON.stringify({format:'probation-study30-v253',data}));assert.equal(JSON.stringify(result.sessions[DATE].legalCoachFeedback),JSON.stringify(data.sessions[DATE].legalCoachFeedback));assert.equal(JSON.stringify(result.sessions[DATE].repeatAttempts),JSON.stringify(data.sessions[DATE].repeatAttempts))});
test('full backup includes BYOK feedback and imports into empty device',()=>{const {U,data,storage}=fixture(),from=storage({[KEY]:JSON.stringify(data)}),to=storage();const backup=U.collect(from,'https://example.test');U.validate(backup);U.apply(to,U.plan(U.storageSnapshot(to),backup));assert.equal(to.getItem(KEY),from.getItem(KEY))});
test('same date conflicts preserve alternate AI feedback without replacing local draft',()=>{const {U,data,storage}=fixture();const local=JSON.parse(JSON.stringify(data));local.sessions[DATE].structureCoach.facts='電腦草稿';const from=storage({[KEY]:JSON.stringify(data)}),to=storage({[KEY]:JSON.stringify(local)});const backup=U.collect(from,'https://example.test'),plan=U.plan(U.storageSnapshot(to),backup);assert.equal(plan.conflicts.length,1);U.apply(to,plan);assert.equal(JSON.parse(to.getItem(KEY)).sessions[DATE].structureCoach.facts,'電腦草稿');const archive=JSON.parse(to.getItem(U.CONFLICT_KEY));assert.equal(JSON.stringify(archive.entries[0].incoming.legalCoachFeedback),JSON.stringify(data.sessions[DATE].legalCoachFeedback));assert.equal(JSON.stringify(archive.entries[0].incoming.repeatAttempts),JSON.stringify(data.sessions[DATE].repeatAttempts));assert.equal(U.plan(U.storageSnapshot(to),backup).conflicts.length,0)});
test('unrelated storage key excluded from full backup',()=>{const {U,data,storage}=fixture();const from=storage({[KEY]:JSON.stringify(data),'test-api-key':'synthetic-secret'});const backup=U.collect(from,'https://example.test');assert.equal(Object.hasOwn(backup.data,'test-api-key'),false);assert.ok(!JSON.stringify(backup).includes('synthetic-secret'))});
test('module backup rejects malformed BYOK provenance and embedded secret field',()=>{const {P,data}=fixture();const s=data.sessions[DATE],f=Object.values(s.legalCoachFeedback)[0].feedback;f.apiKey='synthetic-secret';assert.throws(()=>P.parse(JSON.stringify(data)),/教練回饋/)});
test('module backup rejects feedback copied to wrong repeat attempt',()=>{const {P,data}=fixture();const s=data.sessions[DATE];s.repeatAttempts[0].legalCoachFeedback=s.legalCoachFeedback;assert.throws(()=>P.parse(JSON.stringify(data)),/教練回饋/)});
test('older backups without legal coach feedback remain importable',()=>{const {P,U,data,storage}=fixture();delete data.sessions[DATE].legalCoachFeedback;delete data.sessions[DATE].repeatAttempts;assert.ok(P.parse(JSON.stringify(data)).sessions[DATE]);assert.ok(U.collect(storage({[KEY]:JSON.stringify(data)}),'https://example.test').data[KEY])});
test('offline manifest and isolated cache include all coach script dependencies',()=>{const manifest=JSON.parse(read('offline-manifest.json')),urls=new Set(manifest.assets.map(x=>x.url));const sw=read('professional/sw.js'),assets=JSON.parse(sw.match(/const ASSETS=(\[.*?\]);/)[1]);const html=read('professional/index.html');for(const [,file] of html.matchAll(/<script src="\.\/(legal-coach[^"]+\.js)"/g)){assert.ok(urls.has('professional/'+file),file);assert.ok(assets.includes('./'+file),file)}assert.ok(sw.includes("request.headers.has('authorization')"));assert.ok(sw.includes("url.pathname===new URL('./legal-coach-laws.json',scope).pathname"));assert.equal(assets.includes('./legal-coach-laws.json'),false)});

test('full backup rejects invalid BYOK fields before applying',()=>{const {U,data,storage}=fixture();const to=storage({[KEY]:JSON.stringify(data)});const before=to.getItem(KEY);const backup=U.collect(to,'https://example.test');const corrupt=JSON.parse(backup.data[KEY]);Object.values(corrupt.sessions[DATE].legalCoachFeedback)[0].feedback.apiKey='synthetic-secret';backup.data[KEY]=JSON.stringify(corrupt);assert.throws(()=>U.plan(U.storageSnapshot(to),backup),/教練回饋/);assert.equal(to.getItem(KEY),before)});
test('full backup rejects cross-attempt feedback',()=>{const {U,data,storage}=fixture();data.sessions[DATE].repeatAttempts[0].legalCoachFeedback=data.sessions[DATE].legalCoachFeedback;assert.throws(()=>U.collect(storage({[KEY]:JSON.stringify(data)}),'https://example.test'),/教練回饋/)});
test('full backup validates archived conflict feedback',()=>{const {U,data,storage}=fixture();const bad=JSON.parse(JSON.stringify(data.sessions[DATE]));Object.values(bad.legalCoachFeedback)[0].apiKey='synthetic-secret';const archive={schema:U.CONFLICT_KEY,entries:[{key:KEY,path:['sessions',DATE],existing:data.sessions[DATE],incoming:bad}]};assert.throws(()=>U.collect(storage({[KEY]:JSON.stringify(data),[U.CONFLICT_KEY]:JSON.stringify(archive)}),'https://example.test'),/教練回饋/)});
test('multiple text keys for same phase rejected by both backup formats',()=>{const {U,P,data,storage}=fixture();const map=data.sessions[DATE].legalCoachFeedback;const key=Object.keys(map)[0];map[JSON.stringify(JSON.parse(key),null,2)]=map[key];assert.throws(()=>P.parse(JSON.stringify(data)),/教練回饋/);assert.throws(()=>U.collect(storage({[KEY]:JSON.stringify(data)}),'https://example.test'),/教練回饋/)});
test('legacy static feedback still imports through both paths',()=>{const {P,U,M,ctx,data,storage}=fixture();for(const record of [data.sessions[DATE],...data.sessions[DATE].repeatAttempts])for(const row of Object.values(record.legalCoachFeedback))row.feedback=M.mockFeedback(ctx);assert.ok(P.parse(JSON.stringify(data)).sessions[DATE]);assert.ok(U.collect(storage({[KEY]:JSON.stringify(data)}),'https://example.test').data[KEY])});

test('issue replies round-trip and mismatched replies are rejected',()=>{
 const {P,U,data,storage}=fixture();const row=Object.values(data.sessions[DATE].legalCoachFeedback)[0];row.issueReplies=['已回答第一點。'];
 const result=P.parse(JSON.stringify(data));assert.equal(Object.values(result.sessions[DATE].legalCoachFeedback)[0].issueReplies[0],'已回答第一點。');
 assert.ok(U.collect(storage({[KEY]:JSON.stringify(data)}),'https://example.test').data[KEY]);
 row.issueReplies.push('多餘的第二點');
 assert.throws(()=>P.parse(JSON.stringify(data)),/教練回饋/);
 assert.throws(()=>U.collect(storage({[KEY]:JSON.stringify(data)}),'https://example.test'),/教練回饋/);
});
