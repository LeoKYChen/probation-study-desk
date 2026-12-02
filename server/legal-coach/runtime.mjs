import {readFile} from 'node:fs/promises';
import {createOwnerAuthenticator,createDurableReserve} from './owner-quota.mjs';
import {createGatewayInvoker} from './gateway-invoker.mjs';
import {createCoachService} from './coach-service.mjs';
import {createPromptGenerator} from './coach-prompt.mjs';
import {createHttpHandler} from './http-handler.mjs';
import {validateDraft} from './draft-contract.mjs';
import '../../professional/legal-coach-law-index.js';
const unavailable=()=>new Response(JSON.stringify({ok:false,code:'coach_disabled'}),{status:503,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const positive=s=>/^[1-9]\d*$/.test(s||'')?Number(s):NaN;
// An absent/invalid secret, model, quota or origin leaves the entire endpoint disabled.
// This factory does not log configuration, request content or provider responses.
export function createRuntime({env=process.env,fetchImpl=globalThis.fetch,readSnapshot=()=>readFile(new URL('../../professional/legal-coach-laws.json',import.meta.url),'utf8')}={}){
 if(env.LEGAL_COACH_ENABLED!=='true')return unavailable;
 try{
  const authenticate=createOwnerAuthenticator({tokenHash:env.LEGAL_COACH_OWNER_TOKEN_SHA256});
  const reserve=createDurableReserve({url:env.UPSTASH_REDIS_REST_URL,token:env.UPSTASH_REDIS_REST_TOKEN,namespace:env.LEGAL_COACH_QUOTA_NAMESPACE,dailyLimit:positive(env.LEGAL_COACH_DAILY_LIMIT),totalLimit:positive(env.LEGAL_COACH_TOTAL_LIMIT),fetchImpl});
  const invoke=createGatewayInvoker({token:env.AI_GATEWAY_API_KEY||env.VERCEL_OIDC_TOKEN,model:env.LEGAL_COACH_MODEL,fetchImpl});
  const loadIndex=async()=>{
    let raw;try{raw=await readSnapshot()}catch(e){if(e?.code==='ENOENT')return null;throw e;}
    return globalThis.Study30LegalLawIndex.create(JSON.parse(raw));
  };
  const service=createCoachService({authenticate,validateDraft,reserve,loadIndex,generate:createPromptGenerator({invoke})});
  return createHttpHandler({service,origin:env.LEGAL_COACH_ORIGIN,enabled:true});
 }catch{return unavailable;}
}
