/* Manual local-to-Google-Drive workflow: JSON is never uploaded by this page. */
(function(){
 'use strict';
 const core=window.PSDUnifiedBackup;
 const $=id=>document.getElementById(id);
 let incoming=null,plan=null,clearPlan=null,clearBackupRequested=false,importBackupRequested=false;
 let ratingBaseline=null,ratingCandidates=[],ratingBackupRequested=false;
 const stamp=()=>new Date().toISOString().replaceAll(':','-').replaceAll('.','-');
 const tell=(msg,error=false)=>{const n=$('message');n.textContent=msg;n.dataset.error=error?'1':'0';};
 function download(data,name){
  const raw=JSON.stringify(data,null,2),blob=new Blob([raw],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob),anchor=document.createElement('a');
  anchor.href=url;anchor.download=name;document.body.appendChild(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),3500);
 }
 function current(){return core.storageSnapshot(localStorage);}
 // Read-only presentation counts. Never strip or rewrite blank sessions from JSON.
 function meaningfulSession(s){
  if(!s||typeof s!=='object'||Array.isArray(s))return false;
  if(s.finished===true||Number(s.elapsed)>0||Number(s.skippedSeconds)>0||Number(s.phase)>0||
     (s.rating!==null&&s.rating!==undefined&&s.rating!=='')||
     (typeof s.errorCause==='string'&&s.errorCause.trim()))return true;
  if(Array.isArray(s.notes)&&s.notes.some(x=>typeof x==='string'&&x.trim()))return true;
  const drafts=s.essayDrafts;
  if(drafts&&typeof drafts==='object'){
   for(const draft of Object.values(drafts)){
    if(!draft||typeof draft!=='object')continue;
    if(typeof draft.fullAnswer==='string'&&draft.fullAnswer.trim())return true;
    if(Array.isArray(draft.outline)&&draft.outline.some(x=>typeof x==='string'&&x.trim()))return true;
   }
  }
  for(const key of ['essayCustomPrompts','aiReviewTexts']){
   const items=s[key];
   if(items&&typeof items==='object'&&Object.values(items).some(x=>typeof x==='string'&&x.trim()))return true;
  }
  if(s.essayAssessments&&typeof s.essayAssessments==='object'&&Object.values(s.essayAssessments).some(x=>x&&typeof x==='object'&&Object.keys(x).length))return true;
  return false;
 }
 // The list shows only current, non-empty learning activity. Legacy keys stay in the actual JSON backup.
 const visibleKeys=new Set([
  'probation-study30-v251:v1','probation-study-desk-v24','probation-study-desk-v3',
  'probation-daily-github:records:v1','daily-reading-test:saved',
  'psd-common-subjects-v1','psd-staresto-link-coach-v06',
  'jj-bookmarks','jj-read','psd-lecture-planner-v1','lawScoring.v2','lawScoring.recall.v1','lawScoring.topicRecall.v1','lawScoring.theoryCards.v1','lawScoring.rounds.v1','lawScoring.plan.v1'
 ]);
 function explain(storage){
  let progressCount=0;
  const rows=[];
  for(const m of core.modules){
   if(!visibleKeys.has(m.key))continue;
   const raw=storage[m.key];
   if(raw===undefined)continue;
   const val=core.parseValue(m.key,raw);
   let count=0,pending=0,status='';
   if(m.kind==='prompts'){
    count=val.entries.length;
    status=count+' 組自訂批改提示詞';
   }else if(m.kind==='sessions'){
    const sessions=Object.values(val.sessions).filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).flatMap(day=>[day,...(Array.isArray(day.repeatAttempts)?day.repeatAttempts:[])]);
    count=sessions.filter(meaningfulSession).length;
    pending=sessions.length-count;
    status=count+' 筆已開始／有作答紀錄'+(pending?'；'+pending+' 筆尚未開始的工作階段':'');
   }else if(m.kind==='records'){
    count=Object.keys(val).length;
    status=count+' 筆已儲存紀錄';
   }else if(m.kind==='common'){
    const drafts=Object.keys(val.drafts||{}).length;
    const english=Object.keys(val.english||{}).length;
    count=drafts+english;
    status=drafts+' 筆作文草稿、'+english+' 項英文資料';
   }else if(m.kind==='english'){
    count=Object.keys(val.completed||{}).length+Object.keys(val.wordProgress||{}).length;
    status=count+' 項已儲存練習';
   }else if(m.kind==='lectures'){
    count=val.lessons.filter(x=>x.watchedMinutes>0).length;
    status=val.courses.length+' 門函授課程、'+val.lessons.length+' 堂（已有觀看進度 '+count+' 堂）';
   }else if(m.kind==='list'){
    count=val.length;
    status=count+' 筆收藏／閱讀紀錄';
   }
   if(count===0&&!(m.kind==='lectures'&&val.courses.length))continue;
   if(m.kind!=='prompts')progressCount+=count;
   rows.push({name:m.name,status});
  }
  $('modules').replaceChildren();
  for(const row of rows){
   const li=document.createElement('li');
   li.textContent=row.name+'：'+row.status;
   $('modules').append(li);
  }
  $('summary').textContent='已儲存的學習／閱讀紀錄：'+progressCount+' 筆／項。'+
   (!rows.length?' 目前沒有已開始的學習紀錄。':'')+
   ' 只顯示有實際學習內容或已建立的函授課程；完整 JSON 仍保留舊版資料、設定與尚未開始的工作階段。';
 }
 function updateClearReady(){
  $('clearLearning').disabled=!clearPlan||!clearPlan.items.length||!clearBackupRequested||
   !$('clearBackupConfirmed').checked||!$('clearTabsConfirmed').checked||
   $('clearTyped').value.trim()!=='清除';
 }
 function refreshClear(){
  clearBackupRequested=false;
  $('clearBackupConfirmed').checked=false;
  $('clearTabsConfirmed').checked=false;
  $('clearTyped').value='';
  try{
   clearPlan=core.previewClear(localStorage);
   $('clearSummary').textContent=clearPlan.items.length
    ?'本裝置目前有 '+clearPlan.items.length+' 個可清除的學習紀錄區（可能包含空白初始化資料）。'
    :'本裝置目前沒有需要清除的學習紀錄。';
   $('clearBackupBefore').disabled=!clearPlan.items.length;
  }catch(e){
   clearPlan=null;
   $('clearSummary').textContent='無法檢查可清除項目：'+e.message;
   $('clearBackupBefore').disabled=true;
   tell('請先檢查或另行備份無法辨識的學習資料；已阻止清除。',true);
  }
  updateClearReady();
 }
 const ratingLabel=rating=>({mastered:'能自行說明',partial:'還不完整',review:'需要再複習'})[rating]||'尚未自評';
 const selectedRatings=()=>Array.from($('ratingRecoveryList').querySelectorAll('input:checked'),x=>Number(x.value));
 function updateRatingReady(){
  $('recoverRatings').disabled=!ratingBaseline||!selectedRatings().length||!ratingBackupRequested||
   !$('ratingBackupConfirmed').checked||!$('ratingTabsConfirmed').checked;
 }
 function refreshRatingRecovery(){
  ratingBaseline=null;ratingCandidates=[];ratingBackupRequested=false;
  $('ratingBackupConfirmed').checked=false;$('ratingTabsConfirmed').checked=false;
  $('ratingRecoveryList').replaceChildren();
  try{
   ratingBaseline=current();ratingCandidates=core.ratingRecoveryCandidates(ratingBaseline);
   $('ratingRecoverySummary').textContent=ratingCandidates.length
    ?'找到 '+ratingCandidates.length+' 筆可自行選擇復原的每日自評衝突版本。'
    :'目前沒有尚待復原的每日自評衝突版本。';
   for(const candidate of ratingCandidates){
    const label=document.createElement('label');label.className='recovery-option';
    const input=document.createElement('input');input.type='checkbox';input.value=String(candidate.index);
    input.addEventListener('change',updateRatingReady);
    const body=document.createElement('span'),heading=document.createElement('strong'),details=document.createElement('small');
    heading.textContent=candidate.date+'｜'+candidate.questionId;
    details.textContent='本機：'+ratingLabel(candidate.currentRating)+' → 備份：'+ratingLabel(candidate.backupRating)+
     (candidate.additionalNotes?'；另可補回 '+candidate.additionalNotes+' 則筆記':'');
    body.append(heading,details);label.append(input,body);$('ratingRecoveryList').append(label);
   }
   $('ratingBackupBefore').disabled=!ratingCandidates.length;
  }catch(e){
   ratingBaseline=null;$('ratingBackupBefore').disabled=true;
   $('ratingRecoverySummary').textContent='無法檢查衝突版本：'+e.message+'。現有紀錄未修改。';
  }
  updateRatingReady();
 }
 // localStorage (~5 MB, counted in UTF-16) is shared by every page on this origin, including the dual-AI workbench.
 const STORAGE_LIMIT=5*1024*1024;
 function showUsage(){
  const box=$('storageUsage');
  try{
   const items=[];let total=0;
   for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),size=(k.length+(localStorage.getItem(k)||'').length)*2;total+=size;items.push([k,size]);}
   const mb=n=>(n/1048576).toFixed(n<104858?2:1)+' MB',share=Math.round(total/STORAGE_LIMIT*100);
   const top=items.sort((a,b)=>b[1]-a[1]).slice(0,3).filter(([,size])=>size>51200).map(([k,size])=>k+'（'+mb(size)+'）');
   box.textContent='本機儲存空間（與本網址其他頁面及雙 AI 工作臺共用，上限約 5 MB）：已用約 '+mb(total)+'，約 '+share+'%。'+(top.length?'占用最多：'+top.join('、')+'。':'')+(share>=80?' 空間快滿了，作答可能存不進去；請先下載備份，再清除不需要的紀錄。':'');
   box.dataset.error=share>=80?'true':'false';
  }catch{box.textContent='無法讀取本機儲存空間用量。';}
 }
 function refresh(){
  showUsage();
  try{explain(current());$('export').disabled=false;}
  catch(e){tell('無法讀取現有紀錄：'+e.message,true);$('export').disabled=true;}
  refreshClear();
  refreshRatingRecovery();
 }
 function clearPreview(){incoming=null;plan=null;importBackupRequested=false;$('importMode').value='merge';$('preview').hidden=true;$('restore').disabled=true;$('confirmSafe').checked=false;$('confirmTabs').checked=false;$('importFile').value='';$('importFileName').textContent='尚未選取檔案';}
 function updateImportReady(){
  $('restore').disabled=!plan||!importBackupRequested||!$('confirmSafe').checked||!$('confirmTabs').checked;
 }
 function renderImportPreview(){
  plan=null;importBackupRequested=false;$('confirmSafe').checked=false;$('confirmTabs').checked=false;updateImportReady();
  if(!incoming)return;
  const restore=$('importMode').value==='restore';
  plan=restore?core.planRestore(current(),incoming):core.plan(current(),incoming);
  $('source').textContent='備份來源：'+(incoming.sourceOrigin||'未知')+'。建立時間：'+incoming.exportedAt;
  $('previewTable').replaceChildren();
  for(const row of plan.stats){
   const tr=document.createElement('tr');
   for(const val of [row.name,({'not-in-backup':'備份未含（保留）',new:'新增模組',merge:'合併',replace:'覆蓋模組',unchanged:'無變更'})[row.status],row.added,row.conflicts,row.detail||'—']){
    const td=document.createElement('td');td.textContent=String(val);tr.append(td);
   }
   $('previewTable').append(tr);
  }
  $('restoreWarning').hidden=!restore;
  $('conflicts').textContent=restore
    ?'將採用備份內容；既有衝突版本仍保存。即使有本機獨有紀錄也可能被取代，請務必核對預覽及保護備份。'
    :plan.conflicts.length?'本次發現 '+plan.conflicts.length+' 筆不同版本：同日不同題可另外新增，無法安全合併的版本另存為衝突版本。':'沒有發現新的不同版本衝突。';
  $('restore').textContent=restore?'確認採用完整備份版本':'確認安全合併還原';
  $('preview').hidden=false;updateImportReady();
  tell('檔案驗證完成，目前只是預覽，尚未寫入任何資料。');
 }
 $('importMode').addEventListener('change',()=>{
  try{renderImportPreview();}
  catch(e){plan=null;updateImportReady();tell('無法建立預覽，沒有改動任何紀錄：'+e.message,true);}
 });
 for(const id of ['confirmSafe','confirmTabs'])$(id).addEventListener('change',updateImportReady);
 $('export').addEventListener('click',()=>{
  try{const data=core.collect(localStorage,location.origin);
   download(data,'觀護人學習平台-完整紀錄-'+stamp()+'.json');
   tell('已要求下載完整 JSON。請確認檔案確實存在，再自行上傳到私人 Google Drive。');
  }catch(e){tell('備份下載失敗：'+e.message,true)}
 });
 $('importFile').addEventListener('change',async function(){
  incoming=null;plan=null;importBackupRequested=false;$('preview').hidden=true;$('importMode').value='merge';
  $('confirmSafe').checked=false;$('confirmTabs').checked=false;updateImportReady();
  const file=this.files&&this.files[0];
  $('importFileName').textContent=file?'已選擇：'+file.name:'尚未選取檔案';
  if(!file)return;
  if(file.size>20*1024*1024){tell('檔案超過20MB，沒有改動任何學習紀錄。',true);return;}
  try{
   const text=await file.text();
   if(this.files?.[0]!==file)return;
   incoming=core.validate(JSON.parse(text));renderImportPreview();
  }catch(e){incoming=null;plan=null;updateImportReady();tell('檔案未通過檢查，沒有改動任何紀錄：'+e.message,true)}
 });
 $('backupBefore').addEventListener('click',()=>{
  try{download(core.collect(localStorage,location.origin),'觀護人學習平台-匯入前保護備份-'+stamp()+'.json');
   importBackupRequested=true;updateImportReady();
   tell('已要求下載匯入前保護備份。請先確認檔案已保存到裝置。');
  }catch(e){importBackupRequested=false;updateImportReady();tell('無法備份目前紀錄，已阻止匯入：'+e.message,true)}
 });
 $('restore').addEventListener('click',()=>{
  if(!incoming||!plan||!importBackupRequested)return;
  if(!$('confirmSafe').checked||!$('confirmTabs').checked){tell('請先下載並確認保存匯入前備份，並關閉其他正在作答的分頁。',true);return;}
  const restore=plan.mode==='restore';
  if(!window.confirm(restore?'最後確認：將以此備份覆蓋檔案包含的模組；本機獨有的作答及較新進度可能被取代。請確認保護備份已保存。確定繼續？':'最後確認：匯入時新增資料（含每日30分鐘同日不同題）；同題的不同內容仍保留本機版本，另存衝突版本。確定繼續？'))return;
  try{
   // Always rebuild and validate to stop stale previews and cross-tab edits.
   const now=current();
   for(const k of new Set([...Object.keys(now),...Object.keys(plan.baseline)]))
    if(now[k]!==plan.baseline[k])throw Error('資料在預覽後已有更動，請重新選擇檔案並重新預覽。');
   const count=core.apply(localStorage,plan);
   tell('完成匯入，已更新 '+count+' 個紀錄區。請重新開啟學習頁檢查歷史資料。');
   clearPreview();refresh();
  }catch(e){tell('已停止匯入：'+e.message,true);}
 });
 $('downloadConflicts').addEventListener('click',()=>{
  try{
   const raw=localStorage.getItem(core.CONFLICT_KEY);
   if(!raw){tell('目前沒有需要另存的衝突版本。');return;}
   const data=core.parseValue(core.CONFLICT_KEY,raw);
   download(data,'觀護人學習平台-衝突版本-'+stamp()+'.json');
   tell('已要求下載衝突版本檔。此檔包含另一份答案，請妥善保存。');
  }catch(e){tell('無法匯出衝突版本：'+e.message,true)}
 });
 $('ratingBackupBefore').addEventListener('click',()=>{
  try{
   download(core.collect(localStorage,location.origin),'觀護人學習平台-自評復原前保護備份-'+stamp()+'.json');
   ratingBackupRequested=true;updateRatingReady();
   tell('已要求下載復原前完整備份。請先確認下載成功，再勾選兩項確認。');
  }catch(e){ratingBackupRequested=false;updateRatingReady();tell('無法下載保護備份：'+e.message,true);}
 });
 for(const id of ['ratingBackupConfirmed','ratingTabsConfirmed'])$(id).addEventListener('change',updateRatingReady);
 $('recoverRatings').addEventListener('click',()=>{
  if($('recoverRatings').disabled||!ratingBaseline)return;
  const selected=selectedRatings();
  if(!window.confirm('確定將所選 '+selected.length+' 筆每日自評採用備份版本？本機答案與函授進度將保留，請確認已下載保護備份。'))return;
  try{
   const now=current();
   for(const k of new Set([...Object.keys(now),...Object.keys(ratingBaseline)]))
    if(now[k]!==ratingBaseline[k])throw Error('資料在預覽後已有更新；請重新檢查衝突版本。');
   const action=core.planRatingRecovery(ratingBaseline,selected);
   core.apply(localStorage,action);
   refresh();
   tell('已復原 '+action.recovered+' 筆每日自評，其他學習資料保留。請重新開啟「每日30分鐘」確認到期題數。');
  }catch(e){refreshRatingRecovery();tell('自評復原已停止：'+e.message+'。請保留原備份並重新預覽。',true);}
 });
 $('clearBackupBefore').addEventListener('click',()=>{
  if(!clearPlan||!clearPlan.items.length)return;
  try{
   download(core.collect(localStorage,location.origin),'觀護人學習平台-清除前完整備份-'+stamp()+'.json');
   clearBackupRequested=true;
   updateClearReady();
   tell('已要求下載清除前備份。請在裝置的下載檔案中確認保存，再勾選確認框。');
  }catch(e){clearBackupRequested=false;updateClearReady();tell('無法匯出清除前備份，已阻止清除：'+e.message,true);}
 });
 for(const id of ['clearBackupConfirmed','clearTabsConfirmed','clearTyped']){
  $(id).addEventListener(id==='clearTyped'?'input':'change',updateClearReady);
 }
 $('clearLearning').addEventListener('click',()=>{
  if($('clearLearning').disabled||!clearPlan||!clearBackupRequested)return;
  if(!window.confirm('確定清除目前網址、這台裝置的學習與閱讀紀錄？操作後不能直接復原；請確認備份檔已保存。'))return;
  try{
   const count=core.applyClear(localStorage,clearPlan);
   clearPreview();
   refresh();
   tell('已清除 '+count+' 個本機學習紀錄區。設定及保留的課程資料不受影響；如需還原請使用清除前備份。');
  }catch(e){refreshClear();tell('已停止清除：'+e.message,true);}
 });
 $('refresh').addEventListener('click',refresh);
 $('importMode').disabled=typeof core.planRestore!=='function';
 refresh();
})();
