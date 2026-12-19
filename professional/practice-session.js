/* v2.5.3 Stage 2: retain v2.5.1 storage key, preserve existing session records. */
(() => {
  'use strict';
  const KEY = 'probation-study30-v251:v1';
  const $ = id => document.getElementById(id);
  const DAY_NAMES = ['日','一','二','三','四','五','六'];
  const SUBJECTS = {1:'心理學',2:'諮商與輔導',3:'犯罪學',4:'少年事件處理法',5:'刑法'};
  const ESSAY_SUBJECTS = ['心理學','諮商與輔導','犯罪學','少年事件處理法','刑法','刑事訴訟法','保安處分執行法'];
  const BANK = Array.isArray(window.Study30QuestionSources?.all) ? window.Study30QuestionSources.all : [];
  const Review = window.Study30Review;
  const Core = window.Study30Core190;
  const usesCore=iso=>iso>='2026-12-11'; // Preserve pre-rollout weekday records and history.
  const two = n => String(n).padStart(2,'0');
  const isoTaipei = (date = new Date()) => {
    const p = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
    const field = type => p.find(x=>x.type===type).value;
    return `${field('year')}-${field('month')}-${field('day')}`;
  };
  const dayNumber = iso => new Date(iso+'T12:00:00+08:00').getUTCDay();
  const weekNumber = iso => Math.floor((Date.parse(iso+'T00:00:00Z')-Date.UTC(2026,9,12)) / (7*86400000));
  const dayIndex = iso => Math.floor(Date.parse(iso+'T00:00:00Z')/86400000);
  const subjectFor = iso => {
    const dow = dayNumber(iso);
    if(dow===0)return {day:dow,label:'綜合複習＋共同科目',target:'複習',sunday:true};
    if(dow===6){const alt=weekNumber(iso)%2===0?'刑事訴訟法':'保安處分執行法';return {day:dow,label:'刑事訴訟法與保安處分執行法',target:alt,sunday:false};}
    return {day:dow,label:SUBJECTS[dow],target:SUBJECTS[dow],sunday:false};
  };
  const normalSubject = s=>String(s||'').replace(/[（(].*?[）)]/g,'').trim();
  const hash = text => {let n=2166136261;for(const c of text){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;};
  const examIsProbation = q => String(q.examType||'').includes('觀護人') || (Array.isArray(q.examTypes)&&q.examTypes.includes('觀護人'));
  const candidateSubject = (q,target) => {
    // Cross-subject official papers retain their original subject, yet can be practiced in either mapped exam subject.
    const names=[q.subject,q.subjectGroup,...(Array.isArray(q.mappedSubjects)?q.mappedSubjects:[])].map(normalSubject);
    return names.some(name => name===target || (name==='刑事訴訟法與保安處分執行法'&&['刑事訴訟法','保安處分執行法'].includes(target)));
  };
  const pool = target => BANK.filter(q=>candidateSubject(q,target));
  const commonPool = () => BANK.filter(q=>/法學知識|英文|國文/.test(String(q.subject||'')));
  const pick = (list,seed) => list.length ? list[hash(seed)%list.length] : null;
  const recordSubject=(iso,record)=>record?.coreSubject?{day:dayNumber(iso),label:record.coreSubject,target:record.coreSubject,sunday:false}:subjectFor(iso);
  const isLawDate=(iso,record)=>['少年事件處理法','刑法','刑事訴訟法','保安處分執行法','刑事訴訟法與保安處分執行法'].includes(recordSubject(iso,record).target);
  // Monday–Saturday: both legal and theory subjects need essay-structure practice.
  // Sunday is a distinct two-part review task and retains its existing flow.
  const structureEligible=(iso,record)=>!recordSubject(iso,record).sunday;
  const structureActive=s=>s?.practiceMode==='structure'&&String(s.mode)==='30'&&structureEligible(s.date,s);
  const durations=(iso,mode,practiceMode='normal',record=null)=>
    practiceMode==='structure'&&String(mode)==='30'&&structureEligible(iso,record)?[5,7,13,5]:
    recordSubject(iso,record).sunday?(String(mode)==='5'?[3,2]:String(mode)==='10'?[6,4]:String(mode)==='15'?[10,5]:[20,10]):
    (String(mode)==='5'?[1,2,1,1]:String(mode)==='10'?[2,5,2,1]:String(mode)==='15'?[3,7,4,1]:[5,15,8,2]);
  const phaseTitles=(iso,mode='30',practiceMode='normal',record=null)=>
    practiceMode==='structure'&&String(mode)==='30'&&structureEligible(iso,record)?
    ['問題與素材辨識','申論骨架建構',isLawDate(iso,record)?'法律論證練習':'學理與案例論述','結構自評與訂正']:
    recordSubject(iso,record).sunday?['錯題重答與複習','共同科目']:
    ['主動回想','理解與解題','申論架構','錯誤整理'];
  const sessionDurations=s=>durations(s.date,s.mode,s.practiceMode,s);
  const blank = () => ({version:1,sessions:{}});
  let store=blank(),session=null,running=false,lastTickMs=0,canSave=true,selectedPracticeDate=null,practicingRepeat=false;
  const say = message=>{$('notice').textContent=message;$('notice').hidden=false;};
  function load(){try{const raw=localStorage.getItem(KEY);if(raw){const parsed=JSON.parse(raw);if(parsed?.version===1&&parsed.sessions&&typeof parsed.sessions==='object'&&!Array.isArray(parsed.sessions))store=parsed;else throw Error('版本不符');}}catch(e){canSave=false;say('無法讀取30分鐘紀錄，未覆寫原資料。本次可練習，但離開前務必匯出備份。');}}
  function persist(){if(!canSave)return false;try{localStorage.setItem(KEY,JSON.stringify(store));return true;}catch(e){canSave=false;say('目前瀏覽器無法保存30分鐘紀錄。請使用「匯出本模組紀錄 JSON」備份。');return false;}}
  const priorRecords = () => Object.entries(store.sessions).sort(([a],[b])=>b.localeCompare(a));
  function newestRatingById(){const result=new Map();for(const [date,s] of priorRecords()){if(s?.questionId&&!result.has(s.questionId)&&s.rating)result.set(s.questionId,{rating:s.rating,date});}return result;}
  function reviewCandidate(target,iso){const ratings=newestRatingById();const eligible=pool(target).filter(q=>{const r=ratings.get(q.id);return r?.rating==='review'&&dayIndex(iso)-dayIndex(r.date)>=3;});return eligible.sort((a,b)=>dayIndex(ratings.get(a.id).date)-dayIndex(ratings.get(b.id).date))[0]||null;}
  function chooseQuestion(iso){const sub=subjectFor(iso);if(sub.sunday){const prior=priorRecords().filter(([d,s])=>d<iso&&s?.questionId);const rated=prior.filter(([d,s])=>s.rating==='review');const due=Review?.chooseDue(store.sessions,BANK,iso,null,true);const from=due||(rated[0]||prior[0])?.[1]?.questionId;return BANK.find(q=>q.id===from)||pick(pool('心理學'),iso+':sunday');}
    // 2026-11-15：平日先出還沒練過的觀護人考古題，不重複；該科觀護人題都練過後，才回到原本的到期複習與依日期抽題。
    const fresh=freshProbation(sub.target,iso);if(fresh)return fresh;
    const due=Review?.chooseDue(store.sessions,BANK,iso,sub.target,false);
    return BANK.find(q=>q.id===due)||reviewCandidate(sub.target,iso)||pick(pool(sub.target),iso+':'+sub.target);
  }
  // 「練過」只算有計時、草稿或自評的日期；只是打開頁面而自動排到的題不算，之後還會再出。
  function freshProbation(target,iso){
    const used=new Set(Object.entries(store.sessions).filter(([date,s])=>date!==iso&&s?.questionId&&hasSessionProgress(s)).map(([,s])=>s.questionId));
    return pick(pool(target).filter(q=>examIsProbation(q)&&!used.has(q.id)),iso+':probation:'+target);
  }
  function coreModel(iso){return Core?.model(BANK,store.sessions,iso,Review?.model(store.sessions,BANK,iso),examDate(),x=>window.Study30StructureCoachModel?.hasActivity(x)===true);}
  function examDate(){try{const v=JSON.parse(localStorage.getItem('psd-home-exam-countdown-v1')||'null');const candidate=typeof v==='string'?v:v?.date||v?.examDate;if(/^\d{4}-\d{2}-\d{2}$/.test(candidate||'')&&Number.isFinite(Date.parse(candidate+'T00:00:00Z')))return candidate;}catch{}return '2027-08-14';}
  function newSession(iso,mode='30',original=null){
    const adaptive=usesCore(iso),chosen=!original&&adaptive&&Core?Core.select(coreModel(iso),iso,hash):null;
    const metadata=original?.coreSubject?{coreSubject:original.coreSubject,coreReason:original.coreReason,selectionKind:original.selectionKind}:original?{}:adaptive?{coreSubject:chosen?.subject||'核心題庫尚無可選題目',coreReason:chosen?.reason||'須完整載入190題核心題庫；不改抽相關類科。',selectionKind:chosen?.kind||'unavailable'}:{};
    const questionId=original?original.questionId:adaptive?chosen?.q.id:chooseQuestion(iso)?.id;
    const commonQuestionId=original?original.commonQuestionId:pick(commonPool(),iso+':common')?.id;
    // Existing date records without practiceMode stay in the original workflow.
    const practiceMode=original?(original.practiceMode==='structure'&&String(mode)==='30'?'structure':'normal'):
      (!adaptive&&iso>='2026-11-11'&&String(mode)==='30'&&[5,6].includes(subjectFor(iso).day)&&isLawDate(iso)?'structure':'normal');
    return {date:iso,mode,practiceMode,...metadata,questionId:questionId||null,commonQuestionId:commonQuestionId||null,
      phase:0,remaining:durations(iso,mode,practiceMode,metadata)[0]*60,elapsed:0,notes:[],rating:null,finished:false,
      createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
  }
  function loadToday(){const today=isoTaipei();session=store.sessions[today];
    if(!session){session=newSession(today);store.sessions[today]=session;persist();}
    else if(usesCore(today)&&Core&&!hasSessionProgress(session)&&Object.keys(session).every(k=>['date','mode','practiceMode','questionId','commonQuestionId','phase','remaining','elapsed','notes','rating','finished','createdAt','updatedAt','coreSubject','coreReason','selectionKind'].includes(k))&&(!session.coreSubject||session.selectionKind==='unavailable')){const next=newSession(today,session.mode);if(next.questionId){store.sessions[today]=session=next;persist();}}
    const active=repeatAttempts(session).filter(a=>a.additionalCore).at(-1);if(active){session=active;practicingRepeat=true;}else practicingRepeat=false;
    selectedPracticeDate=null;return today;}
  function selectWeekPractice(iso){
    const today=isoTaipei(),start=dayIndex(today)-((dayNumber(today)+6)%7),index=dayIndex(iso);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||!Number.isFinite(index)||index<start||index>dayIndex(today)){say('只能補練本週已過日期。');return;}
    pause();
    if(iso===today){loadToday();render();$('todayHeading').scrollIntoView({block:'start',behavior:'smooth'});return;}
    if(!store.sessions[iso]){
      const created=newSession(iso),subject=subjectFor(iso);
      // Use a date-seeded past-paper question rather than future rating data.
      const target=subject.sunday?'心理學':subject.target;
      const fallback=usesCore(iso)?null:(subject.sunday?null:freshProbation(target,iso))||pick(pool(target),iso+':'+(subject.sunday?'sunday':target));
      created.questionId=fallback?.id||created.questionId;
      store.sessions[iso]=created;persist();
    }
    showPractice(store.sessions[iso]);
  }
  function showPractice(record,repeat=false){
    const iso=record.date,today=isoTaipei();
    selectedPracticeDate=iso===today&&(!repeat||record.additionalCore)?null:iso;
    practicingRepeat=repeat;
    session=record;
    render();
    if(repeat)say('已開啟 '+iso+(record.importedAdditional?' 的跨裝置匯入題。':' 的獨立重練。')+'原本的完成紀錄與作答會保留。');
    else if(iso!==today)say('已切換至 '+iso+' 的練習。這一天的作答、草稿及自評會獨立保存。');
    else $('notice').hidden=true;
    $('todayHeading').scrollIntoView({block:'start',behavior:'smooth'});
  }
  function repeatAttempts(record){
    if(!Array.isArray(record?.repeatAttempts))return [];
    return record.repeatAttempts.filter(attempt=>attempt?.date===record.date&&
      ['5','10','15','30'].includes(attempt.mode)&&Array.isArray(attempt.notes)&&
      Number.isInteger(attempt.phase)&&attempt.phase>=0&&attempt.phase<sessionDurations(attempt).length&&
      Number.isFinite(attempt.elapsed)&&attempt.elapsed>=0&&Number.isFinite(attempt.remaining)&&attempt.remaining>=0);
  }
  function openHistoryPractice(iso){
    if(typeof iso!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(iso)||iso>isoTaipei())return;
    const original=store.sessions[iso];
    if(original?.date!==iso||!hasSessionProgress(original))return;
    pause();
    const attempts=repeatAttempts(original);
    const latest=attempts.at(-1);
    // Resume a current unfinished mode-switch attempt even when the original
    // dated session itself was left unfinished.
    if(latest&&!latest.finished){showPractice(latest,true);return;}
    if(!original.finished){showPractice(original);return;}
    const attempt=newSession(iso,['5','10','15','30'].includes(String(original.mode))?String(original.mode):'30',original);
    const previous=original.repeatAttempts;
    original.repeatAttempts=[...(Array.isArray(previous)?previous:[]),attempt];
    if(!persist()){
      if(previous===undefined)delete original.repeatAttempts;
      else original.repeatAttempts=previous;
      say('無法儲存重練紀錄，原本的作答仍保留。');
      return;
    }
    showPractice(attempt,true);
  }
  function openStoredAttempt(iso,index){const original=store.sessions[iso],record=index===-1?original:repeatAttempts(original)[index];if(record?.date===iso){pause();showPractice(record,index!==-1);}}
  function nextCoreQuestion(){
    if(!Core||!usesCore(session.date)||session.date!==isoTaipei()||(!session.finished&&!session.rating)||!hasProgress()||!canSave)return;
    pause();const original=store.sessions[session.date];const pending=repeatAttempts(original).filter(a=>a.additionalCore&&!a.finished&&!a.rating).at(-1);
    if(pending&&pending!==session){showPractice(pending,true);return;}
    const next=newSession(session.date,session.mode);if(!next.questionId){say('目前沒有可安排的新核心題；原有紀錄不變。');return;}
    next.additionalCore=true;const before=original.repeatAttempts;original.repeatAttempts=[...(Array.isArray(before)?before:[]),next];
    if(!persist()){if(before===undefined)delete original.repeatAttempts;else original.repeatAttempts=before;say('無法保存下一題，原紀錄不變。');return;}
    showPractice(next,true);say('已安排另一道核心題；前一題的作答、計時和自評均保留。');
  }
  const currentQuestion=()=>BANK.find(q=>q.id===(recordSubject(session.date,session).sunday&&session.phase===1?session.commonQuestionId:session.questionId));
  // Essay practice is separate from the day's timed task, ratings and review queue.
  const essaySelectedSubject=()=>ESSAY_SUBJECTS.includes(session?.essayPracticeSubject)?session.essayPracticeSubject:'today';
  function essayQuestion(){
    const selected=essaySelectedSubject();
    if(selected==='today')return currentQuestion();
    const requested=session.essayReviewTargetId;
    if(requested&&!String(requested).startsWith('manual:')){const q=BANK.find(item=>item.id===requested);if(q&&candidateSubject(q,selected))return q;}
    if(requested&&String(requested).startsWith('manual:'))return null;
    return pick(pool(selected),`${session.date}:subject-essay:${selected}`);
  }
  function setEssaySubject(value){
    if(value!=='today'&&!ESSAY_SUBJECTS.includes(value))return;
    if(essaySelectedSubject()===value)return;
    // Do not mutate the day's actual questionId, notes, rating or timer.
    session.essayReviewTargetId=null;
    session.essayPracticeSubject=value;
    session.updatedAt=new Date().toISOString();
    persist();renderEssaySelection();
    window.dispatchEvent(new CustomEvent('study30:render'));
  }
  function renderEssaySelection(){
    const choice=essaySelectedSubject(),select=$('essayPracticeSubject');
    select.value=choice;renderPracticeRating();
    $('essaySubjectNotice').textContent=choice==='today'?'跟隨今日題目；不更動原有每日練習流程。':`正在練習「${choice}」。草稿和自評按題目分開保存，不更動上方每日任務。`;
  }
  const practiceKey=ctx=>ctx.subject+':'+ctx.questionId;
  function renderPracticeRating(){
    const box=$('practiceSelfCheck');if(!box)return;
    const ctx=essayContext();box.hidden=essaySelectedSubject()==='today'||!ctx;
    if(!ctx)return;
    const saved=session.practiceRatings?.[practiceKey(ctx)];
    $('practiceRatingSubject').textContent=ctx.subject+'｜本題自評';
    box.querySelectorAll('[data-practice-rating]').forEach(button=>{
      const chosen=saved?.rating===button.dataset.practiceRating;
      button.classList.toggle('selected',chosen);button.setAttribute('aria-pressed',String(chosen));
    });
    $('practiceErrorBox').hidden=!['partial','review'].includes(saved?.rating);
    $('practiceErrorCause').value=saved?.errorCause||'';
  }
  function savePracticeRating(rating,cause){
    const ctx=essayContext();if(!ctx||essaySelectedSubject()==='today'||!canSave)return;
    if(!['mastered','partial','review'].includes(rating))return;
    if(!session.practiceRatings||typeof session.practiceRatings!=='object'||Array.isArray(session.practiceRatings))session.practiceRatings={};
    const key=practiceKey(ctx),previous=session.practiceRatings[key];
    session.practiceRatings[key]={...previous,questionId:ctx.questionId,subject:ctx.subject,rating,
      errorCause:cause===undefined?(previous?.errorCause||''):cause,updatedAt:new Date().toISOString()};
    session.updatedAt=new Date().toISOString();persist();renderPracticeRating();renderStats();renderReviewPanel();renderControls();
    window.dispatchEvent(new CustomEvent('study30:render'));
  }
  function saveEssayManualQuestion(id,text){
    const ctx=essayContext();
    if(!ctx||ctx.questionId!==id||!ctx.manual||!canSave||typeof text!=='string'||text.length>10000)return false;
    if(!session.essayCustomPrompts||typeof session.essayCustomPrompts!=='object'||Array.isArray(session.essayCustomPrompts))session.essayCustomPrompts={};
    session.essayCustomPrompts[id]=text;
    session.updatedAt=new Date().toISOString();persist();
    return canSave;
  }
  const hasEssayProgress=session=>Object.values(session?.essayDrafts||{}).some(d => !!(d && (String(d.fullAnswer||'').trim() || (Array.isArray(d.outline) && d.outline.some(x=>String(x||'').trim())))));
  const hasCoachProgress=record=>window.Study30StructureCoachModel?.hasActivity(record?.structureCoach)===true;
  function hasSessionProgress(record){
    if(!record)return false;
    return record.elapsed>0||record.phase>0||!!record.finished||!!record.rating||!!record.errorCause||
      (Array.isArray(record.notes)&&record.notes.some(note=>String(note||'').trim()))||
      hasEssayProgress(record)||hasCoachProgress(record)||Object.keys(record.essayAssessments||{}).length>0||
      Object.keys(record.practiceRatings||{}).length>0;
  }
  const hasProgress=()=>hasSessionProgress(session);
  const currentTotal=()=>sessionDurations(session).length;
  function updateAnswer(){session.notes[session.phase]=$('answer').value;session.updatedAt=new Date().toISOString();persist();$('answerStatus').textContent='已保存於目前瀏覽器';renderControls();renderCoreProgress();}
  function setPracticeMode(value){
    if(!['normal','structure'].includes(value)||(session.practiceMode||'normal')===value)return;
    if(value==='structure'&&!structureEligible(session.date,session)){
      say('本筆舊紀錄是錯題複習與共同科目綜合日，請選擇週一至週六使用申論結構教練。');return;
    }
    pause();
    if(hasProgress()){
      // Switching an already-started session must NEVER discard its original
      // elapsed time, answers, rating, or its structure-coach drafts.
      const original=store.sessions[session.date];
      if(!original){say('找不到原日期紀錄，為保護作答資料，已取消切換。');return;}
      const attempt=newSession(session.date,value==='structure'?'30':session.mode,session);if(session.additionalCore)attempt.additionalCore=true;
      attempt.practiceMode=value;
      attempt.remaining=sessionDurations(attempt)[0]*60;
      const before=original.repeatAttempts;
      original.repeatAttempts=[...(Array.isArray(before)?before:[]),attempt];
      if(!persist()){
        if(before===undefined)delete original.repeatAttempts;
        else original.repeatAttempts=before;
        say('無法保存新的獨立練習，原答案未改動。請先備份本模組紀錄。');return;
      }
      showPractice(attempt,true);
      say('已為 '+session.date+' 建立獨立的'+(value==='structure'?'申論結構教練':'一般考古題')+'練習；原有答案、計時與完成狀態均保留。');
      return;
    }
    if(value==='structure')session.mode='30';
    session.practiceMode=value;session.phase=0;session.phaseTimeUsed=0;
    session.remaining=sessionDurations(session)[0]*60;
    session.updatedAt=new Date().toISOString();persist();render();
    say(value==='structure'?'已切換申論結構教練，請先辨識題目問題及相關素材。':'已切換原有一般考古題流程。');
  }
  function setMode(mode){
    if(!['30','15','10','5'].includes(mode)||session.mode===mode)return;
    if(mode!=='30'&&structureActive(session)&&hasProgress()){
      say('結構教練為30分鐘模式。已有練習紀錄時請勿改用短時模式，避免階段混用；可從月曆重練。');return;
    }
    pause();
    const spent=Number.isFinite(session.phaseTimeUsed)?session.phaseTimeUsed:
      Math.max(0,sessionDurations(session)[session.phase]*60-session.remaining);
    if(mode!=='30'&&session.practiceMode==='structure')session.practiceMode='normal';
    session.mode=mode;session.phaseTimeUsed=spent;
    session.remaining=session.finished?0:Math.max(0,durations(session.date,mode,session.practiceMode,session)[session.phase]*60-spent);
    session.updatedAt=new Date().toISOString();persist();render();
    say(session.finished?'已切換訓練時間；本日完成紀錄保留。':session.remaining===0?
      '已切換並暫停計時；這一步已達所選時間，請按「完成此步驟」。':'已切換並暫停計時；已用時間、草稿與自評均已保留。');
  }

  function tick(){if(!running)return;const now=Date.now();const delta=Math.floor((now-lastTickMs)/1000);if(delta<=0)return;lastTickMs+=delta*1000;const spent=Math.min(delta,session.remaining);session.remaining-=spent;session.elapsed+=spent;if(Number.isFinite(session.phaseTimeUsed))session.phaseTimeUsed+=spent;session.updatedAt=new Date().toISOString();persist();$('timer').textContent=`${two(Math.floor(session.remaining/60))}:${two(session.remaining%60)}`;if(session.remaining===0){pause();say('這一段時間到了。先完成當前作答，再按「完成此步驟」前進。');}renderStats();}
  function pause(){tickIfNeeded();running=false;renderControls();}
  function tickIfNeeded(){if(!running)return;const now=Date.now(),delta=Math.floor((now-lastTickMs)/1000);if(delta>0){lastTickMs+=delta*1000;const used=Math.min(delta,session.remaining);session.remaining-=used;session.elapsed+=used;if(Number.isFinite(session.phaseTimeUsed))session.phaseTimeUsed+=used;persist();}}
  function toggleTimer(){if(session.finished||(!session.questionId&&session.coreSubject))return;if(running){pause();render();return;}if(session.remaining===0){say('本步驟時間已到，請按「完成此步驟」。');return;}running=true;lastTickMs=Date.now();$('notice').hidden=true;renderControls();}
  function nextPhase(){if(session.finished||(!session.questionId&&session.coreSubject))return;
    if(structureActive(session)&&!window.Study30StructureCoachModel?.readyForPhase(session.phase,session.structureCoach)){
      say('尚未完成本階段：'+(window.Study30StructureCoachModel?.promptForPhase?.[session.phase]||'請補齊本段內容。'));return;
    }
    pause();
    // A daily phase belongs to today's question, not to the optional free-subject
    // essay picker. Restore the editor location without discarding any other
    // subject's per-question draft saved in session.essayDrafts.
    const returnedToToday=essaySelectedSubject()!=='today';
    if(returnedToToday){
      session.essayPracticeSubject='today';
      session.essayReviewTargetId=null;
    }
    session.notes[session.phase]=$('answer').value;
    const previousRemaining=session.remaining,isFinal=session.phase>=currentTotal()-1;
    if(isFinal){session.finished=true;session.completedAt=new Date().toISOString();session.remaining=0;}
    else{session.phase+=1;session.phaseTimeUsed=0;session.remaining=sessionDurations(session)[session.phase]*60;}
    session.skippedSeconds=(session.skippedSeconds||0)+previousRemaining;
    session.updatedAt=new Date().toISOString();persist();render();
    if(isFinal)say('今日已自行標記完成，實際計時請看累計專注時間。記得選擇本題自評。');
    else if(returnedToToday)say('已自動切回「跟隨今日練習題」。其他科目的申論草稿仍保留，可隨時切回自由練習查看。');
  }
  function setRating(value){if(session.coreSubject&&!session.questionId)return;if(['mastered','partial','review'].includes(value)){session.rating=value;session.ratingUpdatedAt=new Date().toISOString();session.updatedAt=new Date().toISOString();persist();renderStats();renderRatings();renderReviewPanel();renderControls();}}
  function setErrorCause(value){if(!session||!['','概念不熟','爭點辨識','案例涵攝','申論架構','法條或資料待查證','其他'].includes(value))return;session.errorCause=value;session.ratingUpdatedAt=new Date().toISOString();session.updatedAt=new Date().toISOString();persist();renderReviewPanel();}
  function renderErrorPanel(){const show=!!session&&['partial','review'].includes(session.rating);$('errorBox').hidden=!show;$('errorCause').value=session?.errorCause||'';}
  function questionHeading(q){return q?`${q.year||'歷年'}年｜${q.subject||''}｜第${q.questionNo||'?'}題`:'';}
  function renderQuestion(){const sub=recordSubject(session.date,session),q=currentQuestion(),isCommon=sub.sunday&&session.phase===1;
    $('subjectLabel').textContent=isCommon?'普通科目':q?(q.examTypes?.join('／')||q.examType||'歷屆試題'):sub.sunday?'週日錯題複習':'原站考古題';
    $('workTitle').textContent=q?questionHeading(q):(isCommon?'共同科目自主練習':'這一科暫無可對應的題目');
    $('questionText').textContent=q?.body|| (isCommon?'請前往考選部官方歷屆試題，選擇「法學知識與英文」一題練習，並自行記錄不熟悉的概念。':'原題庫沒有找到可直接對應的題目。請使用下方完整考古題入口選題。');
    const official=(q?.sourceUrl||'');$('originalSource').href=official&&/^https:\/\//.test(official)?official:'https://leokychen.github.io/probation-study-desk/v2.5/';$('originalSource').textContent=official?'考選部題源 ↗':'開啟原題庫 ↗';
    const titles=phaseTitles(session.date,session.mode,session.practiceMode,session),phase=session.phase;
    $('promptTitle').textContent=titles[phase];
    let prompt='';
    if(sub.sunday){prompt=phase===0?'不看答案，重寫近期最不熟悉題目的核心爭點與分析，再檢查錯誤。':'完成一題共同科目練習，記下不熟悉的英文單字或法學概念；不另設每日英語提醒。';}
    else if(structureActive(session)){
      prompt=(isLawDate(session.date,session)?[
        '先分開記錄題目已知事實、核心法律問題及必要前提，不急著援引法條。',
        '自行安排至少兩個論證區塊，確認先後及主從關係。',
        '針對一個爭點，寫出規範、要件、具體涵攝與小結。',
        '檢查是否跳躍、重複、偏題或規範涵攝脫節，留下改善目標。'
      ]:[
        '先整理題目中的現象、案例或觀察，再用一句話寫出核心學理問題。',
        '安排至少兩個論述區塊，例如概念／理論、作用機制、理論比較或案例應用。',
        '選擇一個核心概念，解釋理論、作用機制、具體案例與小結。',
        '檢查是否只堆砌名詞、缺少機制或案例連結，留下改善目標。'
      ])[phase];}
    else{prompt=[`在不看資料的情況下，寫出與「${sub.target}」相關的2至3個核心觀念、定義或法條。`,`閱讀本題題幹並嘗試作答。分辨題目要求、主要爭點與易混淆概念。`,`在本階段時間內列出國考申論架構：一、定義／規範；二、主要爭點；三、分析或涵攝；四、結論。`,`記下今天最容易犯的1至2個錯誤，以及下次要回想的問題。`][phase];}
    $('promptText').textContent=prompt;
    $('answer').value=session.notes[phase]||'';$('answer').disabled=!!session.finished;
    const ref=[];if(q?.points?.length)ref.push('【考點要求】\n'+q.points.join('\n'));if(q?.direction?.length)ref.push('【練習方向】\n'+q.direction.join('\n'));
    $('referenceContent').textContent=ref.length?ref.join('\n\n'):'本題尚無已核對的參考方向，請以教材及可靠來源核對。';$('referencePanel').open=false;
  }
  function renderRatings(){$('selfCheck').querySelector('strong').textContent='今日任務自評｜'+(BANK.find(q=>q.id===session.questionId)?.subject||recordSubject(session.date,session).target);document.querySelectorAll('[data-rating]').forEach(b=>{const chosen=session.rating===b.dataset.rating;b.classList.toggle('selected',chosen);b.setAttribute('aria-pressed',String(chosen));});renderErrorPanel();}
  function renderPracticeMode(){
    const eligible=structureEligible(session.date,session),active=structureActive(session),progress=hasProgress();
    $('practiceNormal').setAttribute('aria-pressed',String(!active));
    $('practiceStructure').setAttribute('aria-pressed',String(active));
    // Never make the mode unreachable just because the user is studying
    // psychology, counseling, criminology, or already started a different mode.
    $('practiceStructure').disabled=!eligible;
    $('practiceNormal').disabled=false;
    $('practiceModeHint').textContent=!eligible?'週日保留原有錯題與共同科目雙階段練習。':
      progress?'本次已有練習紀錄；點選另一種模式會建立獨立重練，原答案不覆蓋。':
      session.mode==='10'?'選擇結構教練會改為30分鐘，原本10分鐘快速版仍保留。':
      '核心題目可切換申論結構教練；法律科練規範涵攝，學理科練理論、機制及案例。';
  }
  function renderControls(){const phaseTitlesNow=phaseTitles(session.date,session.mode,session.practiceMode,session);$('sessionStatus').textContent=session.finished?'已標記完成':running?'計時中':session.elapsed>0||session.phase>0?'已暫停':'尚未開始';$('phaseLabel').textContent=phaseTitlesNow[session.phase]||'今日完成';$('timer').textContent=`${two(Math.floor(session.remaining/60))}:${two(session.remaining%60)}`;$('toggleTimer').textContent=running?'暫停計時':'開始／繼續';$('toggleTimer').disabled=!!session.finished||!!session.coreSubject&&!session.questionId;$('nextPhase').textContent=session.phase===currentTotal()-1?'標記今日完成':'完成此步驟';$('nextPhase').disabled=!!session.finished||!!session.coreSubject&&!session.questionId;for(const mode of ['30','15','10','5']){if(!$('mode'+mode))continue;$('mode'+mode).setAttribute('aria-pressed',String(session.mode===mode));$('mode'+mode).disabled=false;}renderPracticeMode();if($('nextCoreQuestion')){$('nextCoreQuestion').hidden=!Core||!usesCore(session.date)||session.date!==isoTaipei();$('nextCoreQuestion').disabled=!canSave||(!session.finished&&!session.rating)||!hasProgress()||!session.questionId;}}
  function renderCoreProgress(){const host=$('core190Progress');if(!host)return;if(!Core){host.textContent='核心選題程式尚未載入，請連線更新；不自動抽取其他類科。';return;}const m=coreModel(isoTaipei());host.replaceChildren();const add=(tag,t)=>{const el=document.createElement(tag);el.textContent=t;host.append(el);return el;};add('strong',`核心題庫已接觸 ${m.covered}/190 題｜自評能自行說明 ${m.mastered} 題`);if(m.total!==190){add('p','核心題庫未完整載入，暫停自動配題。');return;}add('p',`尚未接觸 ${190-m.covered} 題；距參考考試日 ${m.exam} 約 ${m.weeks} 週，平均每週新題 ${((190-m.covered)/m.weeks).toFixed(1)} 題。`);for(const row of m.stats){const p=add('p',`${row.subject} ${row.seen}/${row.total}｜自評能自行說明 ${row.mastered}｜到期 ${row.overdue}`);p.className='tiny';}add('p','接觸率按題號去重；自評不是獨立申論能力證明。休息日不新增欠題。');}
  function renderStats(){const today=isoTaipei(),w=weekNumber(today);let done=0,elapsed=0;const byId=new Map();for(const [day,s] of Object.entries(store.sessions)){if(weekNumber(day)===w&&(s.finished||repeatAttempts(s).some(a=>a.finished)))done+=1;elapsed+=Number(s.elapsed||0)+repeatAttempts(s).reduce((n,a)=>n+Number(a.elapsed||0),0);if(s.questionId&&s.rating){const current=byId.get(s.questionId);if(!current||day>current.date)byId.set(s.questionId,{date:day,rating:s.rating});}}
    $('weeklyCount').textContent=`${done} / 7`;$('minuteCount').textContent=`${Math.floor(elapsed/60)} 分`;$('reviewCount').textContent=`${Review?Review.model(store.sessions,BANK,today).due.length:[...byId.values()].filter(x=>x.rating==='review').length} 題`;
    renderCoreProgress();
    const weekStart=dayIndex(today)-((dayNumber(today)+6)%7);$('historyContent').replaceChildren();for(let i=0;i<7;i++){const d=new Date((weekStart+i)*86400000).toISOString().slice(0,10),s=store.sessions[d],attempts=repeatAttempts(s),completed=!!s?.finished||attempts.some(a=>a.finished),seconds=Number(s?.elapsed||0)+attempts.reduce((n,a)=>n+Number(a.elapsed||0),0),cell=document.createElement('button');cell.type='button';cell.className='day-cell'+(d===today?' today':'')+(completed?' finished':'')+(session?.date===d?' selected':'');cell.disabled=d>today;cell.setAttribute('aria-pressed',String(session?.date===d));cell.setAttribute('aria-label',d+' '+(completed?'已完成':d>today?'尚未到來':'可進入練習'));cell.addEventListener('click',()=>selectWeekPractice(d));const strong=document.createElement('strong');strong.textContent='週'+'一二三四五六日'[i];const rest=document.createElement('span');rest.textContent=completed?'完成':seconds?`${Math.floor(seconds/60)}分`:'—';cell.append(strong,rest);$('historyContent').append(cell);} $('returnToday').hidden=session?.date===today&&(!practicingRepeat||session.additionalCore); $('weekPracticeHint').textContent=session?.date===today?'點選本週已過日期，可補做或接續該日練習；未到日期不可提前作答。':'目前補練 '+session.date+'：進度、草稿及自評均按當天保存。';
  }
  function render(){const iso=isoTaipei();if(!selectedPracticeDate&&iso!==session.date){pause();loadToday();}const sub=recordSubject(session.date,session);$('todayDate').textContent=`${session.date}｜星期${DAY_NAMES[sub.day]}${session.importedAdditional?'｜跨裝置匯入題':session.additionalCore?'｜追加練習':practicingRepeat?'｜重練':''}`;$('todayHeading').textContent=sub.label;$('todayDescription').textContent=session.coreSubject?(session.coreReason||'觀護人核心題庫｜動態選題'):sub.sunday?'錯題複習20分鐘＋共同科目10分鐘（快速版各6／4分鐘）':sub.day===6?`本週主攻：${sub.target}；下週交替。`:'今天只讀這一科，題目依科目從本模組考古題選題池選出（含相關類科）。';
    $('phases').replaceChildren();const lengths=sessionDurations(session),names=phaseTitles(session.date,session.mode,session.practiceMode,session);for(let i=0;i<names.length;i++){const li=document.createElement('li');li.className=i<session.phase?'done':i===session.phase?'active':'';li.setAttribute('aria-current',i===session.phase?'step':'false');const label=document.createElement('strong');label.textContent=names[i];const minutes=document.createElement('span');minutes.textContent=`${lengths[i]}分鐘`;li.append(label,minutes);$('phases').append(li);}
    renderControls();renderQuestion();renderRatings();renderStats();renderReviewPanel();renderEssaySelection();window.dispatchEvent(new CustomEvent('study30:render'));}
  function renderReviewPanel(){
    if(!Review)return;
    const model=Review.model(store.sessions,BANK,isoTaipei());
    $('dueCount').textContent=model.due.length+' 題';
    $('assessedCount').textContent=model.all.length+' 題';
    const mastered=model.all.filter(r=>r.rating==='mastered').length;
    $('masteryRate').textContent=model.all.length?Math.round(mastered*100/model.all.length)+'%':'—';
    const make=(tag,text,className)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;};
    const makeList=(id,list,empty,includeAction)=>{
      const host=$(id);host.replaceChildren();
      if(!list.length){host.append(make('p',empty,'empty-insight'));return;}
      for(const r of list.slice(0,8)){
        const card=make('div',undefined,'review-item');
        const head=make('div',undefined,'review-item-head');
        head.append(make('strong',r.subject+'｜'+r.topic),make('span',r.daysUntil<0?`逾期${-r.daysUntil}天`:r.daysUntil===0?'今天到期':`${r.daysUntil}天後`,'review-date'));
        card.append(head,make('p',r.rating==='review'?'上次自評：需要再複習':r.rating==='partial'?'上次自評：還不完整':'上次自評：能自行說明','muted tiny'));
        if(r.cause)card.append(make('p','補強原因：'+r.cause,'muted tiny'));
        if(includeAction){const b=make('button',session.questionId===r.id?'已安排為今日題目':'安排為今日題目','review-pick');b.type='button';b.disabled=hasProgress()||session.questionId===r.id;b.title=hasProgress()?'今日已開始或已自評，請先完成本日訓練':'不增加每天練習時間';b.addEventListener('click',()=>scheduleToday(r.id));card.append(b);}
        host.append(card);
      }
      if(list.length>8)host.append(make('p',`另有 ${list.length-8} 題，優先顯示最早到期者。`,'tiny muted'));
    };
    makeList('dueList',model.due,'目前沒有到期題。完成今日自評後，系統會安排下一次複習。',true);
    makeList('upcomingList',model.upcoming,'目前沒有已安排的未來複習題。',false);
    const subjectHost=$('subjectInsights');subjectHost.replaceChildren();
    if(!model.subjects.length)subjectHost.append(make('p','尚無自評資料，完成一題後會顯示。','empty-insight'));
    for(const s of model.subjects){
      const row=make('div',undefined,'insight-row'),label=make('span',s.label),count=make('strong',`掌握 ${s.mastered}/${s.studied} 題`);
      row.append(label,count);const meter=make('div',undefined,'meter'),fill=make('div');fill.style.width=(s.mastered/s.studied*100)+'%';meter.append(fill);row.append(meter,make('small',`待補強 ${s.partial+s.review} 題 · 到期 ${s.overdue} 題`));subjectHost.append(row);
    }
    const topicHost=$('topicInsights');topicHost.replaceChildren();
    const low=model.topics.filter(s=>s.review+s.partial>0);
    if(!low.length)topicHost.append(make('p','目前沒有標記為待補強的考點。','empty-insight'));
    for(const t of low.slice(0,6)){
      const row=make('div',undefined,'topic-row');row.append(make('strong',t.label),make('span',t.subject+' · 需補強 '+(t.review+t.partial)+' 題'));topicHost.append(row);
    }
  }
  function scheduleToday(id){
    if(practicingRepeat&&!session.additionalCore){say('重練會保留原題，請返回今天後再安排其他題目。');return;}
    if(hasProgress()){say('今天已有計時、草稿或自評，為避免覆寫紀錄，不能更換題目。');return;}
    const candidate=BANK.find(q=>q.id===id);
    if(!candidate)return;
    pause();
    session.questionId=id;
    if(session.coreSubject&&Core){session.coreSubject=Core.group(candidate);session.coreReason='手動安排到期複習題；不列入自動選題範圍。';session.selectionKind='manual';}
    session.notes=[];session.rating=null;session.errorCause='';session.essayDrafts={};session.essayAssessments={};session.phase=0;
    session.remaining=sessionDurations(session)[0]*60;
    session.recommendedManually=true;session.updatedAt=new Date().toISOString();persist();render();
    say('已將「'+Review.topic(candidate)+'」安排為今天的訓練題目。');
    document.getElementById('todayHeading').scrollIntoView({block:'start',behavior:'smooth'});
  }
  function exportData(){const backup={format:'probation-study30-v252',version:1,exportedAt:new Date().toISOString(),data:store};const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`study30-backup-${isoTaipei()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
  function openClearRecords(){if(selectedPracticeDate){say('補練其他日期時不能清除紀錄，請先返回今天。');return;}
    pause();
    const dialog=$('clearRecordsDialog');
    $('clearRecordsForm').reset();
    $('clearConfirmation').value='';
    $('confirmClearRecords').disabled=true;
    dialog.showModal();
  }
  function clearRecords(event){
    event.preventDefault();
    if($('clearConfirmation').value.trim()!=='清除')return;
    const scope=document.querySelector('input[name="clearScope"]:checked')?.value;
    if(scope!=='today'&&scope!=='all')return;
    // Final irreversible-action confirmation, after the user has typed the phrase.
    const message=scope==='all'?'確定要刪除「每日30分鐘」全部日期的學習紀錄嗎？此操作無法復原。':'確定要重設今天的計時、作答及自評嗎？此操作無法復原。';
    if(!window.confirm(message))return;
    pause();
    try{
      if(scope==='all'){
        // Deleting only our namespaced key avoids changing any existing v2.5 data.
        localStorage.removeItem(KEY);
        store=blank();
      }else{
        const next={...store,sessions:{...store.sessions}};
        delete next.sessions[isoTaipei()];
        localStorage.setItem(KEY,JSON.stringify(next));
        store=next;
      }
    }catch(error){
      say('清除失敗：瀏覽器無法修改本機儲存空間，原本的紀錄仍保留。');
      $('clearRecordsDialog').close();
      return;
    }
    canSave=true;
    session=null;
    running=false;
    loadToday();
    render();
    $('clearRecordsDialog').close();
    say(scope==='all'?'已清除每日30分鐘模組的全部紀錄；今日任務重新開始。':'今天的學習紀錄已清除，可以重新開始。');
  }
  function start(){load();loadToday();
    $('nextCoreQuestion')?.addEventListener('click',nextCoreQuestion);for(const mode of ['5','15'])$('mode'+mode)?.addEventListener('click',()=>setMode(mode));
    document.querySelectorAll('[data-practice-rating]').forEach(button=>button.addEventListener('click',()=>savePracticeRating(button.dataset.practiceRating)));
    $('practiceErrorCause').addEventListener('change',event=>{
      const ctx=essayContext(),saved=session.practiceRatings?.[practiceKey(ctx)];
      if(saved)savePracticeRating(saved.rating,event.target.value);
    });if(!BANK.length)say('未能載入正式 v2.5 考古題。請確認網路連線與原站題庫是否正常；測試站需連線讀取既有題庫。');$('essayPracticeSubject').addEventListener('change',e=>setEssaySubject(e.target.value));$('practiceNormal').addEventListener('click',()=>setPracticeMode('normal'));$('practiceStructure').addEventListener('click',()=>setPracticeMode('structure'));$('mode30').addEventListener('click',()=>setMode('30'));$('mode10').addEventListener('click',()=>setMode('10'));$('toggleTimer').addEventListener('click',toggleTimer);$('nextPhase').addEventListener('click',nextPhase);$('answer').addEventListener('input',updateAnswer);document.querySelectorAll('[data-rating]').forEach(b=>b.addEventListener('click',()=>setRating(b.dataset.rating)));$('export').addEventListener('click',exportData);$('errorCause').addEventListener('change',e=>setErrorCause(e.target.value));$('openClearRecords').addEventListener('click',openClearRecords);$('returnToday').addEventListener('click',()=>selectWeekPractice(isoTaipei()));$('cancelClearRecords').addEventListener('click',()=>$('clearRecordsDialog').close());$('backupBeforeClear').addEventListener('click',exportData);$('clearConfirmation').addEventListener('input',()=>$('confirmClearRecords').disabled=$('clearConfirmation').value.trim()!=='清除');$('clearRecordsForm').addEventListener('submit',clearRecords);document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){pause();render();}});window.addEventListener('pagehide',()=>{if(running)pause();});window.setInterval(()=>{tick();if(session&&!selectedPracticeDate&&isoTaipei()!==session.date&&!running)render();},250);render();}
  // v2.5.3 essay drafts stay within the existing session object, so JSON backup and
  // "clear today/all" cover them without creating a second storage key.
  function essayContext(){
    if(!session)return null;
    const selected=essaySelectedSubject(),q=essayQuestion();
    const id=q?.id||(session.essayReviewTargetId?.startsWith('manual:')?session.essayReviewTargetId:selected==='today'?`unassigned:${session.date}:${session.phase}`:`manual:${session.date}:${selected}`);
    const raw=session.essayDrafts?.[id];
    const draft=raw&&typeof raw==='object'?{
      template:raw.template==='law'||raw.template==='theory'?raw.template:null,
      outline:Array.isArray(raw.outline)?raw.outline.slice(0,4).map(x=>String(x||'')):['','','',''],
      fullAnswer:String(raw.fullAnswer||''),updatedAt:raw.updatedAt||null
    }:{template:null,outline:['','','',''],fullAnswer:'',updatedAt:null};
    return {date:session.date,sessionToken:session.createdAt||null,questionId:id,
      questionHeading:q?questionHeading(q):selected==='today'?'今日自主練習':`${selected}｜自選申論題`,
      questionBody:String(q?.body||''),questionSource:/^https:\/\//.test(String(q?.sourceUrl||''))?q.sourceUrl:'',
      subject:selected==='today'?(q?.subject||recordSubject(session.date,session).target):selected,
      manual:!q,customPrompt:String(session.essayCustomPrompts?.[id]||Object.values(store.sessions).find(s=>typeof s?.essayCustomPrompts?.[id]==='string')?.essayCustomPrompts?.[id]||''),
      finished:!!session.finished,mode:session.mode,phase:session.phase,draft};
  }
  function saveEssay(id,data){
    const current=essayContext();
    if(!current||current.questionId!==id||!canSave)return false;
    if(!data||!['law','theory'].includes(data.template)||!Array.isArray(data.outline)||data.outline.length!==4||!data.outline.every(x=>typeof x==='string')||typeof data.fullAnswer!=='string')return false;
    // Bound the maximum amount written to browser storage; do not truncate silently.
    if(data.fullAnswer.length>120000||data.outline.some(x=>x.length>30000))return false;
    if(!session.essayDrafts||typeof session.essayDrafts!=='object'||Array.isArray(session.essayDrafts))session.essayDrafts={};
    session.essayDrafts[id]={template:data.template,outline:data.outline.slice(),fullAnswer:data.fullAnswer,updatedAt:new Date().toISOString()};
    session.updatedAt=new Date().toISOString();
    persist();renderControls();renderCoreProgress();
    return canSave;
  }
  // Rubric records are stored under the same day's study30 session.
  // This preserves all historical JSON backup behaviour and keeps v2.5 untouched.
  function essayAssessmentContext(){
    const ctx=essayContext();
    if(!ctx)return null;
    const raw=session.essayAssessments?.[ctx.questionId];
    const assessment=raw&&typeof raw==='object'&&!Array.isArray(raw)?structuredClone(raw):null;
    return {...ctx,assessment};
  }
  function saveEssayAssessment(id,data){
    const ctx=essayContext(),type=window.Study30Rubric?.subjectType(ctx?.subject);
    if(!ctx||ctx.questionId!==id||!canSave||!window.Study30Rubric?.validate(type,data))return false;
    if(!session.essayAssessments||typeof session.essayAssessments!=='object'||Array.isArray(session.essayAssessments))session.essayAssessments={};
    session.essayAssessments[id]={
      version:1,rubric:type,subject:ctx.subject,questionHeading:ctx.questionHeading,scores:{...data.scores},issues:data.issues.slice(),nextStep:data.nextStep,
      assessedAt:new Date().toISOString(),draftUpdatedAt:ctx.draft?.updatedAt||null
    };
    session.updatedAt=new Date().toISOString();
    persist();renderControls();renderCoreProgress();
    return canSave;
  }
  function structureCoachContext(){
    if(!session)return null;
    const Model=window.Study30StructureCoachModel;
    return {date:session.date,sessionToken:session.createdAt||null,mode:String(session.mode),
      practiceMode:session.practiceMode||'normal',phase:session.phase,active:structureActive(session),finished:!!session.finished,
      subject:recordSubject(session.date,session).target,coach:Model?Model.normalize(session.structureCoach):null};
  }
  function saveStructureCoach(data){
    const Model=window.Study30StructureCoachModel;
    if(!session||session.finished||!structureActive(session)||!canSave||!Model?.valid(data))return false;
    const previous=session.structureCoach,oldTime=session.updatedAt;
    session.structureCoach=Model.normalize(data);session.updatedAt=new Date().toISOString();
    if(!persist()){session.structureCoach=previous;session.updatedAt=oldTime;return false;}
    renderControls();renderCoreProgress();return true;
  }
  function getEssayReviewData(){const today=isoTaipei();return {sessions:structuredClone(store.sessions),bank:BANK,today,todaySubject:recordSubject(today,session?.date===today?session:store.sessions[today]).target};}
 function openEssayReview(id,subject){
   if(!ESSAY_SUBJECTS.includes(subject)||typeof id!=='string'||id.length>300)return false;
   const valid=Object.values(store.sessions).some(s=>[s,...repeatAttempts(s)].some(a=>a?.essayAssessments&&Object.prototype.hasOwnProperty.call(a.essayAssessments,id)));
   if(!valid)return false;
   const q=BANK.find(q=>q.id===id);
   if(q&&!candidateSubject(q,subject))return false;
   if(!q&&(!id.startsWith('manual:')||!id.endsWith(':'+subject)))return false;
   session.essayPracticeSubject=subject;
   session.essayReviewTargetId=id;
   session.updatedAt=new Date().toISOString();persist();renderEssaySelection();
   window.dispatchEvent(new CustomEvent('study30:render'));
   return true;
 }
 function prepareBackupRestore(){pause();}
 function saveAiReview(id,text) {
  if(!session||typeof id!=='string'||!id||id.length>300||typeof text!=='string'||text.length>120000)throw Error('AI評語格式或長度不符');
  if(!canSave)throw Error('本機儲存不可用');
  const prev=session.aiReviewTexts, prevTime=session.updatedAt;
  session.aiReviewTexts={...(prev||{}),[id]:text};
  session.updatedAt=new Date().toISOString();
  try { localStorage.setItem(KEY,JSON.stringify(store)); }
  catch(e){session.aiReviewTexts=prev;session.updatedAt=prevTime;throw e;}
}
function readAiReview(id) {
  if(!session||typeof id!=='string'||!id)return '';
  if(Object.prototype.hasOwnProperty.call(session.aiReviewTexts||{},id))return String(session.aiReviewTexts[id]||'');
  for(const [,day] of Object.entries(store.sessions).sort((a,b)=>b[0].localeCompare(a[0])))for(const rec of [...repeatAttempts(day).reverse(),day])
    if(rec?.aiReviewTexts&&Object.prototype.hasOwnProperty.call(rec.aiReviewTexts,id))return String(rec.aiReviewTexts[id]||'');
  return '';
}
// External answer URLs follow the same per-question/per-date backup storage as AI reviews.
function validAnswerLink(url){
  if(!url)return true;
  try {
    const parsed=new URL(url);
    return (parsed.protocol==='https:'||parsed.protocol==='http:')&&!!parsed.hostname&&!parsed.username&&!parsed.password;
  } catch {return false;}
}
function saveAnswerLink(id,raw){
  if(!session||typeof id!=='string'||!id||id.length>300||typeof raw!=='string'||raw.length>2048||!canSave)throw Error('作答連結無法儲存');
  const url=raw.trim();
  if(!validAnswerLink(url))throw Error('請貼上完整的 http:// 或 https:// 網址');
  if(essayContext()?.questionId!==id)throw Error('題目已切換，請重新貼上連結');
  const prev=session.answerLinks,prevTime=session.updatedAt;
  session.answerLinks={...(prev||{}),[id]:url};
  session.updatedAt=new Date().toISOString();
  try {localStorage.setItem(KEY,JSON.stringify(store));}
  catch(e){session.answerLinks=prev;session.updatedAt=prevTime;throw e;}
  return true;
}
function readAnswerLink(id){
  if(!session||typeof id!=='string'||!id)return '';
  const records=[session,...Object.values(store.sessions||{}).sort((a,b)=>String(b?.date||'').localeCompare(String(a?.date||''))).flatMap(day=>[...repeatAttempts(day).reverse(),day])];
  for(const rec of records){
    if(rec?.answerLinks&&Object.prototype.hasOwnProperty.call(rec.answerLinks,id)){
      const value=rec.answerLinks[id];
      return typeof value==='string'&&validAnswerLink(value)?value:'';
    }
  }
  return '';
}
function currentDailyQuestion(){return currentQuestion();}
window.Study30App={hasSessionProgress,openHistoryPractice,openStoredAttempt,repeatAttempts,essayContext,saveEssay,saveEssayManualQuestion,essayAssessmentContext,saveEssayAssessment,getEssayReviewData,openEssayReview,prepareBackupRestore,saveAiReview,readAiReview,saveAnswerLink,readAnswerLink,currentDailyQuestion,structureCoachContext,saveStructureCoach};
  window.Study30Planner={isoTaipei,subjectFor,durations,normalSubject,candidateSubject,hash};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
