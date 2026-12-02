/* T06 transport-neutral client. No endpoint, credentials or automatic transmission. */
(function(root){
 'use strict';
 async function build(ctx,{consent,requestId,cryptoImpl=root.crypto}={}){
   const M=root.Study30LegalCoachModel,S=root.Study30StructureCoachModel;
   if(consent!==true||!M?.readyForHint(ctx)||!cryptoImpl?.subtle)throw Error('request_not_ready');
   const draft=S.normalize(ctx.coach);
   const hash=await cryptoImpl.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(draft)));
   const draftHash='sha256:'+Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
   const r={schemaVersion:'legal-coach-request/v1',requestId:requestId||cryptoImpl.randomUUID(),intent:M.INTENTS[ctx.phase],
     context:{date:ctx.date,sessionToken:ctx.sessionToken,questionId:ctx.questionId,subject:ctx.subject,mode:'30',practiceMode:'structure',phase:ctx.phase},
     question:{body:ctx.questionBody,sourceUrl:ctx.questionSource||'',year:ctx.questionYear??null},draft,draftHash,consent:{accepted:true,noticeVersion:'v1'}};
   if(!M.validRequest(r)||new TextEncoder().encode(JSON.stringify(r)).byteLength>24000)throw Error('invalid_request');
   return r;
 }
 function matches(response,request,current){
   const S=root.Study30StructureCoachModel;
   if(!response||response.ok!==true||response.legalReview!=='unverified'||!['snapshot_available','snapshot_unavailable'].includes(response.sourceStatus)||!response.feedback||!request||!current||!S)return false;
   return response.requestId===request.requestId&&response.draftHash===request.draftHash&&response.phase===request.context.phase&&
     ['date','sessionToken','questionId','subject','phase','practiceMode'].every(k=>current[k]===request.context[k])&&String(current.mode)===request.context.mode&&current.active===true&&current.finished===false&&current.questionBody===request.question.body&&JSON.stringify(S.normalize(current.coach))===JSON.stringify(request.draft);
 }
 root.Study30LegalCoachClient={build,matches};
})(typeof window!=='undefined'?window:globalThis);
