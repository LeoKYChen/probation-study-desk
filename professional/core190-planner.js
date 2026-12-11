/* Read-only core bank selection: old dates/IDs are never rewritten. */
(function(root){root.Study30Core190=(function coreModel(){
 const subjects=["心理學","諮商與輔導","犯罪學","少年事件處理法","刑法","刑事訴訟法與保安處分執行法"];
 const norm=s=>String(s||"").replace(/[（(].*?[）)]/g,"").trim();
 const group=q=>{const n=norm(q?.subjectGroup||q?.subject);return ["刑事訴訟法","保安處分執行法"].includes(n)?subjects[5]:n;};
 const core=bank=>[...new Map(bank.filter(q=>Number(q.year)>=108&&Number(q.year)<=115&&(q.examType==="觀護人"||q.examTypes?.includes("觀護人"))&&subjects.includes(group(q))).map(q=>[q.id,q])).values()];
 const days=(a,b)=>Math.floor((Date.parse(a+"T00:00:00Z")-Date.parse(b+"T00:00:00Z"))/86400000);
 const activeDraft=d=>!!(d&&(String(d.fullAnswer||"").trim()||(Array.isArray(d.outline)&&d.outline.some(x=>String(x||"").trim()))));
 const records=(sessions,date)=>Object.entries(sessions||{}).filter(([d])=>d<=date&&/^\d{4}-\d{2}-\d{2}$/.test(d)).sort(([a],[b])=>a.localeCompare(b)).flatMap(([d,s])=>[s,...(Array.isArray(s?.repeatAttempts)?s.repeatAttempts:[])].filter(Boolean).map(x=>({date:d,record:x})));
 function model(bank,sessions,date,review,exam="2027-08-14",coachActive=()=>false){
  const questions=core(bank),index=new Map(questions.map(q=>[q.id,q])),seen=new Map(),latest=new Map(),events=[],today=new Set();
  for(const {date:d,record:s} of records(sessions,date)){
   const ids=new Set();
   if(s.questionId&&(s.elapsed>0||s.phase>0||s.finished||s.rating||(Array.isArray(s.notes)&&s.notes.some(n=>String(n||"").trim()))||coachActive(s.structureCoach)))ids.add(s.questionId);
   for(const [id,draft] of Object.entries(s.essayDrafts||{}))if(activeDraft(draft))ids.add(id);
   for(const id of Object.keys(s.essayAssessments||{}))ids.add(id);
   for(const v of Object.values(s.practiceRatings||{}))if(v?.questionId&&["mastered","partial","review"].includes(v.rating))ids.add(v.questionId);
   for(const id of ids){if(!index.has(id))continue;const first=!seen.has(id);seen.set(id,d);latest.set(id,d);if(d===date)today.add(id);events.push({id,date:d,first});}
  }
  const allRatings=(review?.all||[]).filter(x=>index.has(x.id));
  const due=(review?.due||[]).filter(x=>index.has(x.id));
  const weeks=Math.max(1,Math.ceil(days(exam,date)/7));
  const stats=subjects.map(subject=>{
   const list=questions.filter(q=>group(q)===subject),fresh=list.filter(q=>!seen.has(q.id)),last=list.map(q=>latest.get(q.id)).filter(Boolean).sort().at(-1);
   const overdue=due.filter(q=>group(index.get(q.id))===subject).length, mastered=allRatings.filter(q=>q.rating==="mastered"&&group(index.get(q.id))===subject).length;
   const remaining=fresh.length,ratio=remaining/Math.max(1,list.length),gap=last?Math.max(0,days(date,last)):28;
   const score=40*ratio+25*Math.min(1,gap/14)+20*Math.min(1,overdue/Math.max(1,list.length/4))+15*Math.min(1,remaining/weeks);
   return {subject,total:list.length,seen:list.length-remaining,remaining,mastered,last:last||null,overdue,score};
  });
  return {questions,index,seen,latest,events,today,stats,due,total:questions.length,covered:seen.size,mastered:allRatings.filter(x=>x.rating==="mastered").length,weeks,exam};
 }
 function select(m,date,hash){
  if(m.total!==190)return null;
  const available=m.questions.filter(q=>!m.today.has(q.id));
  const fresh=available.filter(q=>!m.seen.has(q.id));
  const due=m.due.filter(row=>!m.today.has(row.id)&&m.index.has(row.id));
  const last=m.events.slice(-4),reviewNow=due.length>0&&(!fresh.length||(last.length>=4&&last.every(e=>e.first)));
  if(reviewNow){const row=due[0],q=m.index.get(row.id);return {q,subject:group(q),kind:"review",reason:"間隔複習到期；最近已累積新題，優先鞏固。"};}
  if(fresh.length){
   const candidates=m.stats.filter(s=>fresh.some(q=>group(q)===s.subject)).sort((a,b)=>b.score-a.score||a.seen/Math.max(1,a.total)-b.seen/Math.max(1,b.total)||hash(date+":"+a.subject)-hash(date+":"+b.subject));
   const s=candidates[0],list=fresh.filter(q=>group(q)===s.subject).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
   const q=list[hash(date+":"+s.subject+":"+m.covered)%list.length];return {q,subject:s.subject,kind:"new",reason:`核心新題｜${s.subject}已接觸 ${s.seen}/${s.total} 題；${s.last?"上次練習 "+s.last:"尚無練習紀錄"}。`};
  }
  const q=available.sort((a,b)=>String(m.latest.get(a.id)||"").localeCompare(String(m.latest.get(b.id)||""))||String(a.id).localeCompare(String(b.id)))[0];
  return q?{q,subject:group(q),kind:"review",reason:"核心新題已覆蓋，安排較久未練習的觀護人原題。"}:null;
 }
 return {subjects,group,core,records,model,select};
})();})(window);
