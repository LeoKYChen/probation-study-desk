import { createHash } from 'node:crypto';
const SUBJECTS = new Set(['少年事件處理法','刑法','刑事訴訟法','保安處分執行法']);
const INTENTS = ['identify_issue','review_outline','check_reasoning','reflect_revision'];
export const MAX_REQUEST_BYTES = 24000;
const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype;
const exact = (x, keys) => obj(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x,k));
const text = (x,max) => typeof x === 'string' && x.trim().length>0 && x.length<=max;
const date = x => typeof x==='string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x+'T00:00:00Z')) && new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
const fail = code => ({ok:false,code});
export function draftHash(draft){ return 'sha256:'+createHash('sha256').update(JSON.stringify(draft),'utf8').digest('hex'); }
export function validateRequest(raw, {authorized=false, validateDraft} = {}) {
  if(authorized!==true)return fail('unauthorized');
  if(typeof raw!=='string'||Buffer.byteLength(raw,'utf8')>MAX_REQUEST_BYTES)return fail('payload_size');
  let r;try{r=JSON.parse(raw);}catch{return fail('invalid_json');}
  if(!exact(r,['schemaVersion','requestId','intent','context','question','draft','draftHash','consent'])||r.schemaVersion!=='legal-coach-request/v1'||!text(r.requestId,100))return fail('invalid_request');
  if(!exact(r.consent,['accepted','noticeVersion'])||r.consent.accepted!==true||r.consent.noticeVersion!=='v1')return fail('consent_required');
  const c=r.context,q=r.question;
  if(!exact(c,['date','sessionToken','questionId','subject','mode','practiceMode','phase'])||!date(c.date)||!text(c.sessionToken,200)||!text(c.questionId,200)||!SUBJECTS.has(c.subject)||c.mode!=='30'||c.practiceMode!=='structure'||!Number.isInteger(c.phase)||c.phase<0||c.phase>3||r.intent!==INTENTS[c.phase])return fail('invalid_context');
  if(!exact(q,['body','sourceUrl','year'])||!text(q.body,10000)||typeof q.sourceUrl!=='string'||q.sourceUrl.length>2000||!(q.year===null||Number.isInteger(q.year)))return fail('invalid_question');
  if(q.sourceUrl){try{const u=new URL(q.sourceUrl);if(u.protocol!=='https:'||u.username||u.password)return fail('invalid_source_url');}catch{return fail('invalid_source_url');}}
  if(!obj(r.draft)||typeof validateDraft!=='function')return fail('draft_validator_required');
  try{if(validateDraft(r.draft,c,q)!==true)return fail('invalid_draft');}catch{return fail('invalid_draft');}
  if(r.draftHash!==draftHash(r.draft))return fail('draft_hash_mismatch');
  return {ok:true,request:r};
}
export function validateSources(sources, index, allowedIds){
  if(!Array.isArray(sources)||sources.length>8||!(allowedIds instanceof Set)||typeof index?.lookup!=='function'||typeof index?.validateCitation!=='function')return fail('invalid_sources');
  const verified=[];const seen=new Set();
  for(const s of sources){
    if(!exact(s,['law','article','quote'])||!text(s.law,100)||!text(s.article,30)||!text(s.quote,3000))return fail('invalid_citation');
    const a=index.lookup(s.law,s.article);
    if(!a||!allowedIds.has(a.id)||seen.has(a.id)||!index.validateCitation(s))return fail('unverified_citation');
    seen.add(a.id);verified.push({id:a.id,law:a.law,article:a.article,quote:s.quote,url:a.url,officialUpdateDate:a.officialUpdateDate,applicability:'unverified'});
  }
  return {ok:true,sources:verified};
}
