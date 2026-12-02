import {createHash,timingSafeEqual} from 'node:crypto';
const sha=s=>createHash('sha256').update(s,'utf8').digest('hex');
// Single-owner preview credential, NOT an account/password system.
// Use a cryptographically random 32-byte token, store only its SHA-256 on the server.
export function createOwnerAuthenticator({tokenHash}={}){
 if(typeof tokenHash!=='string'||!/^[a-f0-9]{64}$/.test(tokenHash))throw TypeError('owner digest missing');
 return async request=>{
  const m=/^Bearer ([a-f0-9]{64})$/.exec(request?.headers?.get('authorization')||'');
  if(!m)return null;
  const actual=Buffer.from(sha(m[1]),'hex'),expected=Buffer.from(tokenHash,'hex');
  return timingSafeEqual(actual,expected)?{id:'preview-owner'}:null;
 };
}
// All three checks and writes happen atomically in the durable store.
// Lifetime total is deliberately not expired; changing limits does not reset usage.
// Never refund failed or timed-out provider attempts: cost may already have incurred.
export const RESERVE_SCRIPT=`
if redis.call('EXISTS',KEYS[3]) == 1 then return 0 end
local daily=tonumber(redis.call('GET',KEYS[1]) or '0')
local total=tonumber(redis.call('GET',KEYS[2]) or '0')
if daily >= tonumber(ARGV[1]) or total >= tonumber(ARGV[2]) then return 0 end
redis.call('INCR',KEYS[1])
redis.call('EXPIRE',KEYS[1],259200)
redis.call('INCR',KEYS[2])
redis.call('SET',KEYS[3],'1','EX',2592000)
return 1
`;
export function createDurableReserve({url,token,namespace,dailyLimit,totalLimit,fetchImpl=globalThis.fetch,now=()=>new Date()}={}){
 const u=new URL(url);
 if(u.protocol!=='https:'||!u.hostname.endsWith('.upstash.io')||u.pathname!=='/'||u.search||u.hash||u.username||u.password||u.port)throw TypeError('invalid durable store');
 if(typeof token!=='string'||!token.trim()||!/^[-a-zA-Z0-9:]{1,80}$/.test(namespace||'')||!Number.isSafeInteger(dailyLimit)||!Number.isSafeInteger(totalLimit)||dailyLimit<1||totalLimit<dailyLimit||totalLimit>10000)throw TypeError('invalid quota configuration');
 return async ({userId,requestId})=>{
  if(userId!=='preview-owner'||typeof requestId!=='string'||!requestId||requestId.length>100)throw Error('invalid reservation');
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(now());
  const prefix='legal-coach:'+namespace+':{owner}:';
  const response=await fetchImpl(u.href,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(['EVAL',RESERVE_SCRIPT,'3',prefix+'day:'+date,prefix+'total',prefix+'request:'+sha(requestId),String(dailyLimit),String(totalLimit)]),signal:AbortSignal.timeout(4000)});
  if(!response.ok)throw Error('quota unavailable');
  const body=await response.json();
  if(body.error||![0,1].includes(body.result))throw Error('quota invalid response');
  return {allowed:body.result===1};
 };
}
