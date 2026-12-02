// Candidate Vercel AI Gateway adapter. No model selection, key creation or live calls here.
const fieldNames=['facts','coreQuestion','prerequisites','outline','paragraph.issue','paragraph.rule','paragraph.application','paragraph.conclusion','weakness','nextGoal'];
const string={type:'string'};
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const array=items=>({type:'array',items});
const schema=object({summary:string,issues:array(object({targetField:{type:'string',enum:fieldNames},observation:string})),questions:array(string),nextAction:string,uncertainties:array(string),sources:array(object({law:string,article:string,quote:string}))});
async function boundedJSON(response){
 if(!response.ok||!response.body)throw Error('provider rejected');
 const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let text='',bytes=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;
  if(bytes>64000){await reader.cancel().catch(()=>{});throw Error('provider output too large')}
  text+=decoder.decode(value,{stream:true});
 }text+=decoder.decode();return JSON.parse(text);
 }finally{reader.releaseLock()}
}
export function createGatewayInvoker({token,model,fetchImpl=globalThis.fetch}={}){
 if(typeof token!=='string'||!token.trim()||typeof model!=='string'||!/^[-a-z0-9_.]+\/[-a-zA-Z0-9_.]+$/.test(model))throw TypeError('gateway credentials/model not configured');
 return async ({system,input,signal,maxOutputTokens})=>{
  if(typeof system!=='string'||typeof input!=='string'||Buffer.byteLength(system+input,'utf8')>64000||!Number.isInteger(maxOutputTokens)||maxOutputTokens<1||maxOutputTokens>1800)throw Error('invalid generation bounds');
  signal?.throwIfAborted();
  const result=await boundedJSON(await fetchImpl('https://ai-gateway.vercel.sh/v1/chat/completions',{
   method:'POST',redirect:'error',signal,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:JSON.stringify({model,messages:[{role:'system',content:system},{role:'user',content:input}],stream:false,max_tokens:maxOutputTokens,response_format:{type:'json_schema',json_schema:{name:'legal_coach_feedback',strict:true,schema}}})
  }));
  const choice=result?.choices?.[0];
  if(result?.choices?.length!==1||choice.finish_reason!=='stop'||choice.message?.refusal||typeof choice.message?.content!=='string')throw Error('incomplete provider response');
  return choice.message.content;
 };
}
