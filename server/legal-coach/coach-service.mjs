import {validateRequest,validateSources} from './request-guard.mjs';
// Transport-neutral service. All dependencies must be server-owned.
const fail=(status,code)=>({status,body:{ok:false,code}});
const validText=(x,max)=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const fields=['facts','coreQuestion','prerequisites','outline','paragraph.issue','paragraph.rule','paragraph.application','paragraph.conclusion','weakness','nextGoal'];
export function createCoachService({authenticate,validateDraft,reserve,loadIndex,generate,timeoutMs=15000}={}){
  for(const fn of [authenticate,validateDraft,reserve,loadIndex,generate])if(typeof fn!=='function')throw new TypeError('Missing server dependency');
  if(!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>30000)throw new TypeError('Invalid timeout');
  return async function handle({raw,authContext}={}){
    let identity;
    try{identity=await authenticate(authContext);}catch{return fail(401,'unauthorized');}
    if(!validText(identity?.id,200))return fail(401,'unauthorized');
    const checked=validateRequest(raw,{authorized:true,validateDraft});
    if(!checked.ok)return fail(checked.code==='payload_size'?413:400,checked.code);
    const r=checked.request;
    let ticket;
    try{ticket=await reserve({userId:identity.id,requestId:r.requestId});}catch{return fail(503,'budget_unavailable');}
    if(ticket?.allowed!==true)return fail(429,'limit_reached');
    let index,articles=[];
    try{
      index=await loadIndex();
      if(index){const refs=index.references(r.question.body+'\n'+JSON.stringify(r.draft));articles=refs.articles.slice(0,12);}
    }catch{return fail(503,'law_snapshot_invalid');}
    const allowedIds=new Set(articles.map(a=>a.id));
    const signal=AbortSignal.timeout(timeoutMs);
    let answer,timer;
    try{
      answer=await Promise.race([
        Promise.resolve().then(()=>generate({intent:r.intent,phase:r.context.phase,subject:r.context.subject,question:r.question.body,draft:r.draft,articles:articles.map(a=>({id:a.id,law:a.law,article:a.article,text:a.text})),signal})),
        new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),timeoutMs);})
      ]);
    }catch{return fail(502,'provider_unavailable');}finally{clearTimeout(timer);}
    if(!exact(answer,['summary','issues','questions','nextAction','uncertainties','sources'])||!validText(answer.summary,250)||!validText(answer.nextAction,300)||!Array.isArray(answer.issues)||answer.issues.length>2||!answer.issues.every(i=>exact(i,['targetField','observation'])&&fields.includes(i.targetField)&&validText(i.observation,500))||!Array.isArray(answer.questions)||answer.questions.length<1||answer.questions.length>2||!answer.questions.every(q=>validText(q,300))||!Array.isArray(answer.uncertainties)||answer.uncertainties.length>3||!answer.uncertainties.every(u=>validText(u,300))||!Array.isArray(answer.sources))return fail(502,'invalid_feedback');
    let sources=[];
    if(answer.sources.length){
      const verified=validateSources(answer.sources,index,allowedIds);
      if(!verified.ok)return fail(502,'unverified_citation');
      sources=verified.sources;
    }
    return {status:200,body:{ok:true,requestId:r.requestId,draftHash:r.draftHash,phase:r.context.phase,feedback:{...answer,sources},legalReview:'unverified',sourceStatus:index?'snapshot_available':'snapshot_unavailable'}};
  };
}
