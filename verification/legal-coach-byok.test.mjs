import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
function setup(){
 const window={},env={window,TextEncoder,TextDecoder};
 for(const name of ['structure-coach-model','legal-coach-model','legal-coach-law-index','legal-coach-byok','legal-coach-byok-flow'])vm.runInNewContext(read('professional/'+name+'.js'),env);
 const S=window.Study30StructureCoachModel,M=window.Study30LegalCoachModel,B=window.Study30LegalCoachBYOK,F=window.Study30LegalCoachBYOKFlow,L=window.Study30LegalLawIndex;
 const ctx={date:'2026-11-27',sessionToken:'synthetic',questionId:'q1',questionBody:'虛構題目：刑法第1條',subject:'刑法',phase:0,active:true,finished:false,mode:'30',practiceMode:'structure',coach:{...S.empty(),facts:'虛構事實',coreQuestion:'構成要件是否具備？'}};
 const feedback={summary:'請檢查事實與要件',issueMap:[{title:'事實基礎',anchor:'虛構事實',coverage:'covered',question:'哪個事實支持你的推論？',nextAction:'核對事實'}],uncertainties:[],sources:[]};
 const snapshot={schemaVersion:'legal-coach-laws/v1',source:'https://law.moj.gov.tw/api/Ch/Law/JSON',scope:'current-consolidated-only',officialUpdateDate:'2026-12-02',retrievedAt:'2026-12-02T00:00:00Z',laws:['中華民國刑法','刑事訴訟法','少年事件處理法','保安處分執行法'].map((name,i)=>({name,url:'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=TEST'+i,articles:[{number:'第1條',text:'完全虛構測試條文。'},{number:'第2條',text:'另一虛構條文。'}]}))};
 const index=L.create(snapshot);
 return {S,M,B,F,ctx,feedback,index};
}
const cfg={service:'openai',key:'synthetic-secret',model:'test-model'};
const json=x=>Response.json(x);
const completed={status:'completed',output:[{type:'message',content:[{type:'output_text',text:'{}'}]}]};
test('BYOK default and max token limits',()=>{const {B}=setup();assert.equal(B.DEFAULT_LIMIT,8192);assert.equal(B.MAX_LIMIT,16384);assert.equal(B.MIN_LIMIT,1024)});
test('OpenAI default tokens, nonstored response, fixed endpoint, secret header only',async()=>{const {B}=setup();const value=await B.generate(cfg,'虛構題',{fetchImpl:async(url,opts)=>{assert.equal(url,'https://api.openai.com/v1/responses');assert.equal(opts.headers.Authorization,'Bearer synthetic-secret');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');const b=JSON.parse(opts.body);assert.equal(b.max_output_tokens,8192);assert.equal(b.store,false);assert.ok(!opts.body.includes(cfg.key));return json(completed)}});assert.equal(value,'{}')});
test('Gemini max tokens, header-only key and thought exclusion',async()=>{const {B}=setup();const s=await B.generate({...cfg,service:'gemini',limit:16384},'題目',{fetchImpl:async(url,opts)=>{assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent');assert.equal(opts.headers['x-goog-api-key'],cfg.key);assert.equal(JSON.parse(opts.body).generationConfig.maxOutputTokens,16384);assert.ok(!url.includes(cfg.key));return json({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'hidden'},{text:'{}'}]}}]})}});assert.equal(s,'{}')});
test('Claude custom upper limit',async()=>{const {B}=setup();assert.equal(await B.generate({...cfg,service:'claude',limit:12288},'題目',{fetchImpl:async(url,opts)=>{assert.equal(url,'https://api.anthropic.com/v1/messages');assert.equal(opts.headers['x-api-key'],cfg.key);assert.equal(JSON.parse(opts.body).max_tokens,12288);return json({stop_reason:'end_turn',content:[{type:'text',text:'{}'}]})}}),'{}')});
test('invalid limits do not reach network',async()=>{const {B}=setup();for(const limit of [0,1023,16385,8192.5,NaN])await assert.rejects(B.generate({...cfg,limit},'題目',{fetchImpl:()=>assert.fail()}),/invalid_limit/)});
test('invalid provider or model does not reach network',async()=>{const {B}=setup();await assert.rejects(B.generate({...cfg,service:'other'},'題目',{fetchImpl:()=>assert.fail()}));await assert.rejects(B.generate({...cfg,model:'../bad'},'題目',{fetchImpl:()=>assert.fail()}))});
test('model discovery only GET without draft or generation',async()=>{const {B}=setup();const list=await B.listModels({...cfg,model:''},{fetchImpl:async(url,opts)=>{assert.equal(url,'https://api.openai.com/v1/models');assert.equal(opts.method,'GET');assert.equal(opts.body,undefined);return json({data:[{id:'model-a'},{id:'model-a'},{id:'../bad'}]})}});assert.equal(JSON.stringify(list),'["model-a"]')});
test('Gemini model discovery filters unsupported text models',async()=>{const {B}=setup();const list=await B.listModels({...cfg,service:'gemini'},{fetchImpl:async()=>json({models:[{name:'models/good',supportedGenerationMethods:['generateContent']},{name:'models/embed',supportedGenerationMethods:['embedContent']}]})});assert.equal(JSON.stringify(list),'["good"]')});
test('truncated and refused generations are rejected',async()=>{const {B}=setup();for(const d of [{status:'incomplete'},{...completed,output:[{type:'message',content:[{type:'refusal'}]}]}])await assert.rejects(B.generate(cfg,'題目',{fetchImpl:async()=>json(d)}),/incomplete_response/);await assert.rejects(B.generate({...cfg,service:'gemini'},'題目',{fetchImpl:async()=>json({candidates:[{finishReason:'MAX_TOKENS'}]})}),/incomplete_response/);await assert.rejects(B.generate({...cfg,service:'claude'},'題目',{fetchImpl:async()=>json({stop_reason:'max_tokens'})}),/incomplete_response/)});
test('provider error does not retry or reveal body',async()=>{const {B}=setup();let calls=0;await assert.rejects(B.generate(cfg,'題目',{fetchImpl:async()=>{calls++;return new Response('synthetic-secret',{status:429})}}),/^Error: http_429$/);assert.equal(calls,1)});
test('oversized prompt does not reach network',async()=>{const {B}=setup();await assert.rejects(B.generate(cfg,'中'.repeat(32001),{fetchImpl:()=>assert.fail()}),/invalid_prompt/)});
test('stage prompt excludes credentials and marks sources missing',()=>{const {F,ctx}=setup();const p=F.buildPrompt(ctx);assert.match(p,/sources 必須為空陣列/);assert.match(p,/虛構事實/);assert.ok(!p.includes(cfg.key))});
test('live feedback contract retains model and uncertainty, no credential',()=>{const {F,M,ctx,feedback}=setup();const f=F.parseFeedback(JSON.stringify(feedback),{ctx,provider:'openai',model:'test-model'});assert.equal(f.status,'byok');assert.equal(f.legalReview,'unverified');assert.equal(f.sourceStatus,'snapshot_unavailable');assert.equal(M.validFeedback(f),true);assert.ok(!JSON.stringify(f).includes(cfg.key));assert.equal(M.validFeedback({...f,apiKey:cfg.key}),false)});
test('no snapshot cannot accept citations',()=>{const {F,ctx,feedback}=setup();assert.throws(()=>F.parseFeedback(JSON.stringify({...feedback,sources:[{law:'刑法',article:'1',quote:'虛構'}]}),{ctx,provider:'openai',model:'test-model'}),/unverified_citation/)});
test('exact quote in allowed article accepted, unrelated or invented quote rejected',()=>{const {F,ctx,feedback,index}=setup();const options={ctx,provider:'gemini',model:'test-model',index,articles:[index.lookup('刑法','1')]};const parse=s=>F.parseFeedback(JSON.stringify({...feedback,sources:[s]}),options);const f=parse({law:'刑法',article:'1',quote:'虛構測試條文'});assert.equal(f.sources[0].applicability,'unverified');assert.throws(()=>parse({law:'刑法',article:'2',quote:'另一虛構條文'}),/unverified_citation/);assert.throws(()=>parse({law:'刑法',article:'1',quote:'不存在的原文'}),/unverified_citation/)});
test('flower-vase map covers all separate branches and allows one question per item',()=>{
 const {F,M,ctx,feedback}=setup();
 ctx.questionBody='甲用科技工具生成 A 委託他維護花瓶的資料；乙承攬清潔，半信半疑仍交付花瓶。A 藏起真品，交付的是膺品。後車追撞，花瓶碎裂。試問甲、乙的行為如何論處？';
 ctx.coach.facts='甲製作資料；甲取得花瓶；後車追撞後花瓶碎裂。';
 const prompt=F.buildPrompt(ctx);
 for(const expected of [/所有有辨識依據的主要問題/,/人物、獨立行為或事件階段/,/未寫到但題幹支持/,/半信半疑仍交付花瓶/,/不得新增草稿未主張/])assert.match(prompt,expected);
 const fixture=[
   ['甲製作資料','甲用科技工具生成資料','covered','你要先交代這份資料的哪項特徵？','補寫資料的特徵。'],
   ['甲取得花瓶','乙依甲指示交付','covered','你怎麼說明甲取得花瓶的方式？','寫下甲取得花瓶的過程。'],
   ['乙交付','乙半信半疑仍交付','missing','就乙自己的行為，你要回答什麼問題？','寫一句只針對乙的爭點。'],
   ['花瓶真偽','屋內的是膺品','missing','這項落差會影響你前文哪段論證？','標出受影響的段落。'],
   ['花瓶碎裂','後車追撞後花瓶碎裂','unlinked','你會把碎裂改寫成什麼問題？','寫下待判斷的問題。']
 ];
 const issueMap=fixture.map(([title,anchor,coverage,question,nextAction])=>({title,anchor,coverage,question,nextAction}));
 const data={...feedback,issueMap};
 const options={ctx,provider:'gemini',model:'gemini-4-hydrogen'};
 const parse=x=>F.parseFeedback(JSON.stringify(x),options);
 const answer=parse(data);
 assert.equal(answer.promptVersion,'byok-v3');
 assert.equal(answer.issueMap.length,5);
 assert.equal(M.validIssueReplies(['甲一','甲二','乙','','碎裂'],issueMap),true);
 assert.equal(M.validIssueReplies(['錯誤的資料長度'],issueMap),false);
 for(const invalid of [[],[issueMap[0],issueMap[0]],[{...issueMap[0],coverage:'other'}],[{...issueMap[0],question:'甲怎麼寫？乙又怎麼寫？'}]])assert.throws(()=>parse({...data,issueMap:invalid}),/invalid_feedback/);
 assert.throws(()=>parse({...data,score:100}),/invalid_feedback/);
 const {issueMap:_,...old}=answer;
 assert.equal(M.validFeedback({...old,promptVersion:'byok-v2'}),true);
 assert.equal(M.validFeedback({...old,promptVersion:'byok-v1',questions:['甲怎麼寫？','乙怎麼寫？']}),true);
});
test('mock mode remains valid and real mode rejects malformed provenance',()=>{const {F,M,ctx,feedback}=setup();assert.equal(M.validFeedback(M.mockFeedback(ctx)),true);const f=F.parseFeedback(JSON.stringify(feedback),{ctx,provider:'claude',model:'test-model'});assert.equal(M.validFeedback({...f,provider:'unknown'}),false)});

test('current API key in prompt is blocked before network',async()=>{const {B}=setup();await assert.rejects(B.generate(cfg,'題目 '+cfg.key,{fetchImpl:()=>assert.fail()}),/credential_in_prompt/)});
test('current API key echoed by provider is blocked before feedback',async()=>{const {B}=setup();await assert.rejects(B.generate(cfg,'虛構題',{fetchImpl:async()=>json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:cfg.key}]}]})}),/credential_in_output/)});

test('AI starter accepts empty law and theory drafts and limits sent responses to prior steps',()=>{
 const {F,S,ctx}=setup();
 ctx.coach=S.empty();
 const law=F.buildStarterPrompt(ctx,0);assert.match(law,/不知道|完全沒有草稿/);assert.match(law,/不要揭露罪名/);
 for(const subject of ['犯罪學','心理學','諮商與輔導']){
  const t={...ctx,subject,coach:{...ctx.coach,facts:'前一步回覆',coreQuestion:'目前這一步',prerequisites:'不應送出的筆記'}};
  assert.match(F.buildStarterPrompt(t,0),/不要套用法條/);
  assert.ok(!F.buildStarterPrompt(t,0).includes('前一步回覆'));
  const second=F.buildStarterPrompt(t,1);assert.match(second,/前一步回覆/);assert.ok(!second.includes('目前這一步')&&!second.includes('不應送出的筆記'));
  const third=F.buildStarterPrompt(t,2);assert.match(third,/目前這一步/);assert.ok(!third.includes('不應送出的筆記'));
 }
 assert.throws(()=>F.buildStarterPrompt({...ctx,phase:1},0),/request_not_ready/);
 assert.throws(()=>F.buildStarterPrompt({...ctx,subject:'國文'},0),/request_not_ready/);
 assert.equal(F.parseStarterQuestion('{"question":"題目要你先回答什麼？"}'),'題目要你先回答什麼？');
 for(const v of [{question:'這是答案。'},{question:'問甲？又問乙？'},{question:'問甲？',answer:'答案'},{question:'字'.repeat(100)+'？'}])assert.throws(()=>F.parseStarterQuestion(JSON.stringify(v)),/invalid_feedback/);
});
