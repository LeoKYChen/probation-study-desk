/* QA-only launcher: never shipped by the production builder. */
(function(root){
 'use strict';
 const KEY='probation-study30-v251:v1',SELECT='probation-study30:legal-coach-preview-selection:v1',TAG='legal-coach-qa-v1',Q='115-刑法-1',DATES=['2026-11-13','2026-11-20','2026-11-27'];
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 function plan(raw,now,questions){
  let store;
  try{store=raw===null?{version:1,sessions:{}}:JSON.parse(raw)}catch{throw Error('本機紀錄無法讀取，未變更資料。')}
  if(!obj(store)||store.version!==1||!obj(store.sessions))throw Error('本機紀錄格式不符，未變更資料。');
  if(!Array.isArray(questions)||!questions.some(q=>q.id===Q&&q.subject==='刑法'&&q.body))throw Error('找不到驗收題目。');
  const existing=DATES.map(d=>store.sessions[d]).find(s=>s?.qaFixture===TAG&&s.questionId===Q&&DATES.includes(s.date)&&typeof s.createdAt==='string'&&!s.finished&&s.mode==='30'&&s.practiceMode==='structure'&&Number.isInteger(s.phase)&&s.phase>=0&&s.phase<=3);
  if(existing)return {store,changed:false,selection:{date:existing.date,createdAt:existing.createdAt,questionId:Q,repeat:false}};
  const date=DATES.find(d=>!Object.hasOwn(store.sessions,d));
  if(!date)throw Error('三個預留日期皆有紀錄；為避免覆蓋，請使用既有進度管理重練。');
  const stamp=now.toISOString();
  const record={date,mode:'30',practiceMode:'structure',questionId:Q,commonQuestionId:null,phase:0,remaining:300,elapsed:0,notes:[],rating:null,finished:false,createdAt:stamp,updatedAt:stamp,qaFixture:TAG};
  return {store:{...store,sessions:{...store.sessions,[date]:record}},changed:true,selection:{date,createdAt:stamp,questionId:Q,repeat:false}};
 }
 const api={plan};if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 const status=document.getElementById('status'),start=document.getElementById('start');
 if(root.location.protocol!=='https:'||root.location.hostname!=='legal-coach-byok-pr182.probation-study30-test.pages.dev'){status.textContent='僅在指定的獨立 HTTPS 測試站提供此入口。';return;}
 start.disabled=false;status.textContent='可開始，原本已存在的日期紀錄不會被覆蓋。';
 start.addEventListener('click',()=>{
  start.disabled=true;
  let oldSelection=null,wroteSelection=false;
  try{
   const raw=localStorage.getItem(KEY),result=plan(raw,new Date(),root.QUESTION_BANK);
   oldSelection=sessionStorage.getItem(SELECT);
   sessionStorage.setItem(SELECT,JSON.stringify(result.selection));wroteSelection=true;
   if(localStorage.getItem(KEY)!==raw)throw Error('其他分頁已更新紀錄，請重新操作。');
   if(result.changed)localStorage.setItem(KEY,JSON.stringify(result.store));
   root.location.assign('./?aiLegalCoach=mock');
  }catch(e){
   if(wroteSelection)try{if(oldSelection===null)sessionStorage.removeItem(SELECT);else sessionStorage.setItem(SELECT,oldSelection)}catch{}
   status.textContent='未能開啟測試案例。'+(e instanceof Error&&/紀錄|題目|日期|分頁/.test(e.message)?e.message:'請確認瀏覽器可保存資料。');start.disabled=false;
  }
 });
})(typeof window!=='undefined'?window:globalThis);
