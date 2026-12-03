/* BYOK preview transport. Credentials are passed per call, never stored or logged. */
(function(root){
 'use strict';
 const SERVICES=Object.freeze({openai:'https://api.openai.com/v1',gemini:'https://generativelanguage.googleapis.com/v1beta',claude:'https://api.anthropic.com/v1'});
 const DEFAULT_LIMIT=8192,MAX_LIMIT=16384,MIN_LIMIT=1024;
 const fail=code=>{throw Error(code)};
 const modelId=s=>typeof s==='string'&&/^[a-zA-Z0-9._:-]{1,160}$/.test(s);
 function config(c,needModel=true){
   if(!c||!Object.hasOwn(SERVICES,c.service)||typeof c.key!=='string'||!c.key.trim()||c.key.length>4096||/[\r\n]/.test(c.key))fail('invalid_key');
   const model=String(c.model||'').replace(/^models\//,'');
   if(needModel&&(!modelId(model)||model.includes(c.key.trim())))fail('invalid_model');
   const limit=c.limit??DEFAULT_LIMIT;
   if(!Number.isInteger(limit)||limit<MIN_LIMIT||limit>MAX_LIMIT)fail('invalid_limit');
   return {service:c.service,key:c.key.trim(),model,limit};
 }
 function headers(c){
   const common={'Content-Type':'application/json'};
   if(c.service==='openai')return {...common,Authorization:'Bearer '+c.key};
   if(c.service==='gemini')return {...common,'x-goog-api-key':c.key};
   return {...common,'x-api-key':c.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'};
 }
 async function request(c,path,body,{fetchImpl=root.fetch,signal}={}){
   signal?.throwIfAborted();
   const r=await fetchImpl(SERVICES[c.service]+path,{method:body?'POST':'GET',headers:headers(c),...(body?{body:JSON.stringify(body)}:{}),credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal});
   if(!r.ok)fail('http_'+r.status);
   if(!r.body)fail('invalid_response');
   const reader=r.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let text='',size=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2*1024*1024){await reader.cancel().catch(()=>{});fail('response_too_large');}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();return JSON.parse(text);}
   finally{reader.releaseLock();}
 }
 async function listModels(input,opts){
   const c=config(input,false),ids=new Set();let page='',pages=0;
   do{
     const param=page?(c.service==='gemini'?'&pageToken=':'&after_id=')+encodeURIComponent(page):'';
     const path=c.service==='gemini'?'/models?pageSize=100'+param:c.service==='claude'?'/models?limit=100'+param:'/models';
     const data=await request(c,path,null,opts);
     const rows=c.service==='gemini'?data.models:data.data;
     if(!Array.isArray(rows))fail('invalid_models');
     for(const m of rows){
       if(c.service==='gemini'&&!m.supportedGenerationMethods?.includes('generateContent'))continue;
       const id=String(c.service==='gemini'?m.name||'':m.id||'').replace(/^models\//,'');
       if(modelId(id)&&!id.includes(c.key))ids.add(id);
     }
     page=c.service==='gemini'?data.nextPageToken||'':c.service==='claude'&&data.has_more?data.last_id||'':'';
   }while(page&&++pages<5);
   return [...ids].sort();
 }
 async function generate(input,prompt,opts){
   const c=config(input);
   if(typeof prompt!=='string'||!prompt.trim()||new TextEncoder().encode(prompt).length>96000)fail('invalid_prompt');
   if(prompt.includes(c.key))fail('credential_in_prompt');
   let d,text;
   if(c.service==='openai'){
     d=await request(c,'/responses',{model:c.model,input:prompt,max_output_tokens:c.limit,store:false},opts);
     if(d.status!=='completed'||d.output?.some(x=>x.type==='message'&&x.content?.some(y=>y.type==='refusal')))fail('incomplete_response');
     text=(d.output||[]).filter(x=>x.type==='message').flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
   }else if(c.service==='gemini'){
     d=await request(c,'/models/'+encodeURIComponent(c.model)+':generateContent',{contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:c.limit,responseMimeType:'application/json'}},opts);
     if(d.candidates?.[0]?.finishReason!=='STOP')fail('incomplete_response');
     text=(d.candidates[0].content?.parts||[]).filter(x=>!x.thought).map(x=>x.text||'').join('\n');
   }else{
     d=await request(c,'/messages',{model:c.model,max_tokens:c.limit,messages:[{role:'user',content:prompt}]},opts);
     if(!['end_turn','stop_sequence'].includes(d.stop_reason))fail('incomplete_response');
     text=(d.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('\n');
   }
   if(!text?.trim()||new TextEncoder().encode(text).length>96000)fail('invalid_output');
   if(text.includes(c.key))fail('credential_in_output');
   return text.trim();
 }
 root.Study30LegalCoachBYOK=Object.freeze({DEFAULT_LIMIT,MAX_LIMIT,MIN_LIMIT,listModels,generate});
})(typeof window!=='undefined'?window:globalThis);
