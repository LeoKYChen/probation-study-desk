import {MAX_REQUEST_BYTES} from './request-guard.mjs';
// Web-standard HTTP entry, compatible with a Node 22 server or a serverless wrapper.
// No endpoint is registered here. Host must supply server-owned auth and durable quota.
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
function reply(status,code,extra={}){return new Response(JSON.stringify({ok:false,code}),{status,headers:{...headers,...extra}})}
export function createHttpHandler({service,origin,enabled=false}={}){
 if(typeof service!=='function'||typeof origin!=='string'||new URL(origin).origin!==origin||!origin.startsWith('https://'))throw TypeError('invalid deployment config');
 return async function handle(request){
  if(!enabled)return reply(503,'coach_disabled');
  if(request.method!=='POST')return reply(405,'method_not_allowed',{'Allow':'POST'});
  if(request.headers.get('origin')!==origin)return reply(403,'origin_denied');
  const type=request.headers.get('content-type')||'';
  if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(type))return reply(415,'invalid_content_type');
  const length=request.headers.get('content-length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_REQUEST_BYTES))return reply(413,'payload_size');
  const reader=request.body?.getReader();
  if(!reader)return reply(400,'invalid_json');
  const decoder=new TextDecoder('utf-8',{fatal:true});let raw='',total=0;
  try{
   while(true){const {done,value}=await reader.read();if(done)break;
    total+=value.byteLength;
    if(total>MAX_REQUEST_BYTES){await reader.cancel().catch(()=>{});return reply(413,'payload_size')}
    raw+=decoder.decode(value,{stream:true});
   }
   raw+=decoder.decode();
  }catch{return reply(400,'invalid_body')}finally{reader.releaseLock();}
  try{
   // Request headers are passed only to the injected authenticator; never to the model.
   const result=await service({raw,authContext:request});
   if(![200,400,401,403,413,429,502,503].includes(result?.status)||!result.body)return reply(500,'internal_error');
   return new Response(JSON.stringify(result.body),{status:result.status,headers});
  }catch{return reply(500,'internal_error')}
 };
}
