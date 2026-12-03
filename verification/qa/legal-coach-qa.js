/* QA-only launcher: never shipped by the production builder. */
(function(root){
 'use strict';
 const KEY='probation-study30-v251:v1',SELECT='probation-study30:legal-coach-preview-selection:v1';
 const fixtures={law:{subject:'刑法',tag:'legal-coach-qa-v1',question:'115-刑法-1',dates:['2026-11-13','2026-11-20','2026-11-27']},theory:{subject:'犯罪學',tag:'study30-theory-qa-v1',question:'115-犯罪學-1',dates:['2026-11-11','2026-11-18','2026-11-25']}};
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 function plan(raw,now,questions,kind='law'){
  if(kind!=='law'&&kind!=='theory')throw Error('找不到驗收題目。');
  const {tag:TAG,question:Q,subject,dates:DATES}=fixtures[kind];
  let store;
  try{store=raw===null?{version:1,sessions:{}}:JSON.parse(raw)}catch{throw Error('本機紀錄無法讀取，未變更資料。')}
  if(!obj(store)||store.version!==1||!obj(store.sessions))throw Error('本機紀錄格式不符，未變更資料。');
  if(!Array.isArray(questions)||!questions.some(q=>q.id===Q&&q.subject===subject&&q.body))throw Error('找不到驗收題目。');
  const existing=DATES.map(d=>store.sessions[d]).find(s=>s?.qaFixture===TAG&&s.questionId===Q&&DATES.includes(s.date)&&typeof s.createdAt==='string'&&!s.finished&&s.mode==='30'&&s.practiceMode==='structure'&&Number.isInteger(s.phase)&&s.phase>=0&&s.phase<=3);
  if(existing)return {store,changed:false,selection:{date:existing.date,createdAt:existing.createdAt,questionId:Q,repeat:false}};
  const date=DATES.find(d=>!Object.hasOwn(store.sessions,d));
  if(!date)throw Error('三個預留日期皆有紀錄；為避免覆蓋，請使用既有進度管理重練。');
  const stamp=now.toISOString();
  const record={date,mode:'30',practiceMode:'structure',questionId:Q,commonQuestionId:null,phase:0,remaining:300,elapsed:0,notes:[],rating:null,finished:false,createdAt:stamp,updatedAt:stamp,qaFixture:TAG};
  return {store:{...store,sessions:{...store.sessions,[date]:record}},changed:true,selection:{date,createdAt:stamp,questionId:Q,repeat:false}};
 }
 const api={plan};if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 const status=document.getElementById('status'),starts=[['law',document.getElementById('start')],['theory',document.getElementById('startTheory')]];
 if(root.location.protocol!=='https:'||root.location.hostname!=='legal-coach-byok-pr182.probation-study30-test.pages.dev'){status.textContent='僅在指定的獨立 HTTPS 測試站提供此入口。';return;}
 status.textContent='可開始，原本已存在的日期紀錄不會被覆蓋。';
 for(const [kind,start] of starts){
 start.disabled=false;
 start.addEventListener('click',()=>{
  for(const [,b] of starts)b.disabled=true;
  let oldSelection=null,wroteSelection=false;
  try{
   const raw=localStorage.getItem(KEY),result=plan(raw,new Date(),root.QUESTION_BANK,kind);
   oldSelection=sessionStorage.getItem(SELECT);
   sessionStorage.setItem(SELECT,JSON.stringify(result.selection));wroteSelection=true;
   if(localStorage.getItem(KEY)!==raw)throw Error('其他分頁已更新紀錄，請重新操作。');
   if(result.changed)localStorage.setItem(KEY,JSON.stringify(result.store));
   root.location.assign('./?aiLegalCoach=mock');
  }catch(e){
   if(wroteSelection)try{if(oldSelection===null)sessionStorage.removeItem(SELECT);else sessionStorage.setItem(SELECT,oldSelection)}catch{}
   status.textContent='未能開啟測試案例。'+(e instanceof Error&&/紀錄|題目|日期|分頁/.test(e.message)?e.message:'請確認瀏覽器可保存資料。');for(const [,b] of starts)b.disabled=false;
  }
 });
 }
})(typeof window!=='undefined'?window:globalThis);
