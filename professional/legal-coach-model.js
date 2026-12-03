/* T01–T02: offline-only AI legal coach prototype. No network, storage or generated legal conclusions. */
(function(root){
  'use strict';
  const LAW_SUBJECTS=['少年事件處理法','刑法','刑事訴訟法','保安處分執行法'];
  const INTENTS=['identify_issue','review_outline','check_reasoning','reflect_revision'];
  const FIELDS=['facts','coreQuestion','prerequisites','outline','paragraph.issue','paragraph.rule',
    'paragraph.application','paragraph.conclusion','weakness','nextGoal'];
  const filled=value=>typeof value==='string'&&value.trim().length>0;
  const ownCoach=ctx=>root.Study30StructureCoachModel?.normalize(ctx?.coach);
  // Compose existing public, read-only practice APIs. Do not change the frozen session module.
  function getLegalCoachContext(app){
    const context=app?.structureCoachContext?.(),question=app?.currentDailyQuestion?.();
    if(!context)return null;
    return {...context,questionId:question?.id||null,
      questionBody:String(question?.body||''),
      questionSource:/^https:\/\//.test(String(question?.sourceUrl||''))?question.sourceUrl:'',
      questionYear:Number.isInteger(Number(question?.year))?Number(question.year):null};
  }
  function eligible(ctx){
    return !!ctx&&ctx.active===true&&ctx.finished===false&&
      ctx.practiceMode==='structure'&&String(ctx.mode)==='30'&&LAW_SUBJECTS.includes(ctx.subject)&&
      Number.isInteger(ctx.phase)&&ctx.phase>=0&&ctx.phase<=3&&
      filled(ctx.sessionToken)&&filled(ctx.questionId)&&filled(ctx.questionBody);
  }
  function readyForHint(ctx){
    if(!eligible(ctx)||ctx.storageAvailable===false)return false;
    const draft=ownCoach(ctx);
    if(!draft)return false;
    if(ctx.phase===0)return filled(draft.facts)&&filled(draft.coreQuestion);
    if(ctx.phase===1)return draft.outline.filter(item=>filled(item.title)&&filled(item.question)).length>=2;
    if(ctx.phase===2)return ['issue','rule','application'].every(key=>filled(draft.paragraph[key]));
    return filled(draft.weakness);
  }
  // Defined now for contract tests; this prototype never builds or sends an HTTP request.
  // The future API must independently validate consent, authorization and byte limits.
  function validRequest(value){
    if(!value||value.schemaVersion!=='legal-coach-request/v1'||
      !filled(value.requestId)||value.requestId.length>100||
      !/^sha256:[0-9a-f]{64}$/.test(value.draftHash||'')||
      !value.consent||value.consent.accepted!==true||value.consent.noticeVersion!=='v1')return false;
    const c=value.context,q=value.question,d=value.draft;
    if(!c||!filled(c.date)||!/^\d{4}-\d{2}-\d{2}$/.test(c.date)||
      !filled(c.sessionToken)||!filled(c.questionId)||!LAW_SUBJECTS.includes(c.subject)||
      c.mode!=='30'||c.practiceMode!=='structure'||
      !Number.isInteger(c.phase)||c.phase<0||c.phase>3||value.intent!==INTENTS[c.phase])return false;
    if(!q||!filled(q.body)||q.body.length>10000||typeof q.sourceUrl!=='string'||
      q.sourceUrl.length>2000||(q.sourceUrl!==''&&!/^https:\/\//.test(q.sourceUrl))||
      !(q.year===null||Number.isInteger(q.year)))return false;
    if(!root.Study30StructureCoachModel?.valid(d))return false;
    try{return JSON.stringify(value).length<=24000;}
    catch{return false;}
  }
  const EXAMPLES=[
    {summary:'先確認你辨識的法律問題，是否與題目所給事實相連。',
      issues:[{targetField:'coreQuestion',type:'issue_scope',observation:'請自行檢查核心問題有沒有指向特定法律判斷。'}],
      questions:['如果刪掉其中一項事實，法律問題會改變嗎？','題幹真正要求回答的法律效果是什麼？'],
      nextAction:'以一個「是否」問句重新檢視核心問題。'},
    {summary:'檢查各段要回答的問題，避免標題只是重複同一個意思。',
      issues:[{targetField:'outline',type:'outline_sequence',observation:'請自行核對各區塊的前提、主要爭點與先後關係。'}],
      questions:['哪一段是後續論證必須先建立的前提？','兩個區塊是否回答了不同的問題？'],
      nextAction:'逐段說明「本段先解決什麼」，再確認順序。'},
    {summary:'檢查你寫下的規範，能否逐一對應題目中的具體事實。',
      issues:[{targetField:'paragraph.application',type:'missing_fact_to_element',
        observation:'請自行確認每個法律要件，都有相應的事實及推論理由。'}],
      questions:['你引用的哪一個要件，可以由題目中的哪一項事實支持？','若其中一項關鍵事實不存在，結論是否需要改變？'],
      nextAction:'補上一句「因為某具體事實，所以某要件可能成立／不成立」。'},
    {summary:'把你已發現的結構弱點，轉成下次能實際操作的改善動作。',
      issues:[{targetField:'weakness',type:'reflection_action',observation:'請確認弱點描述能對應到一次具體練習。'}],
      questions:['你下次寫到哪一步，最容易再次犯同一個錯誤？','你會採取什麼可觀察的修正動作？'],
      nextAction:'將改善目標改寫為下次作答時的一個檢查步驟。'}
  ];
  const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
  const bounded=(v,n)=>filled(v)&&v.length<=n;
  const modelId=v=>typeof v==='string'&&/^[a-zA-Z0-9._:-]{1,160}$/.test(v);
  const validFocusedQuestion=v=>bounded(v,90)&&/^[^?？\r\n]+[?？]$/.test(v.trim());
  const validIssueMap=m=>Array.isArray(m)&&m.length>=1&&m.length<=20&&
    m.every(i=>exact(i,['title','anchor','coverage','question','nextAction'])&&bounded(i.title,80)&&
      bounded(i.anchor,240)&&['covered','missing','unlinked'].includes(i.coverage)&&validFocusedQuestion(i.question)&&bounded(i.nextAction,180))&&
    new Set(m.map(i=>i.title.trim())).size===m.length;
  const validIssueReplies=(v,m)=>Array.isArray(m)&&Array.isArray(v)&&v.length===m.length&&v.every(t=>typeof t==='string'&&t.length<=2000);
  function validByokFeedback(v){
    const mapped=v?.promptVersion==='byok-v3';
    const keys=['schemaVersion','status','phase','summary','issues','questions','sources','uncertainties','nextAction','promptVersion','modelVersion','provider','sourceStatus','legalReview'];
    if(mapped)keys.push('issueMap');
    return exact(v,keys)&&
      v.schemaVersion==='legal-coach-feedback/v1'&&v.status==='byok'&&Number.isInteger(v.phase)&&v.phase>=0&&v.phase<=3&&
      ['openai','gemini','claude'].includes(v.provider)&&modelId(v.modelVersion)&&['byok-v1','byok-v2','byok-v3'].includes(v.promptVersion)&&v.legalReview==='unverified'&&
      ['snapshot_available','snapshot_unavailable'].includes(v.sourceStatus)&&bounded(v.summary,250)&&bounded(v.nextAction,300)&&
      Array.isArray(v.issues)&&v.issues.length<=2&&v.issues.every(i=>exact(i,['targetField','observation'])&&FIELDS.includes(i.targetField)&&bounded(i.observation,500))&&
      Array.isArray(v.questions)&&(v.promptVersion!=='byok-v1'
        ?v.questions.length===1&&validFocusedQuestion(v.questions[0])
        :v.questions.length>=1&&v.questions.length<=2&&v.questions.every(x=>bounded(x,300)))&&
      (!mapped||(validIssueMap(v.issueMap)&&v.issues.length===0&&v.questions[0]===v.issueMap[0].question&&v.nextAction===v.issueMap[0].nextAction))&&
      Array.isArray(v.uncertainties)&&v.uncertainties.length<=3&&v.uncertainties.every(x=>bounded(x,300))&&
      Array.isArray(v.sources)&&v.sources.length<=8&&(v.sourceStatus==='snapshot_available'||v.sources.length===0)&&
      v.sources.every(s=>exact(s,['law','article','quote','url','officialUpdateDate','applicability'])&&['中華民國刑法','刑事訴訟法','少年事件處理法','保安處分執行法'].includes(s.law)&&/^\d+(?:-\d+)?$/.test(s.article)&&bounded(s.quote,3000)&&
        /^https:\/\/law\.moj\.gov\.tw\/LawClass\/LawAll\.aspx\?pcode=[a-z0-9]+$/i.test(s.url)&&bounded(s.officialUpdateDate,100)&&s.applicability==='unverified');
  }
  function validFeedback(value){
    if(value?.status==='byok')return validByokFeedback(value);
    return exact(value,['schemaVersion','status','phase','summary','issues','questions','sources','uncertainties','nextAction','promptVersion','modelVersion'])&&value.schemaVersion==='legal-coach-feedback/v1'&&value.status==='mock'&&
      Number.isInteger(value.phase)&&value.phase>=0&&value.phase<=3&&
      typeof value.summary==='string'&&value.summary.length<=250&&
      Array.isArray(value.issues)&&value.issues.length<=2&&value.issues.every(item=>
        exact(item,['targetField','type','observation'])&&FIELDS.includes(item.targetField)&&typeof item.type==='string'&&
        typeof item.observation==='string'&&item.observation.length<=500)&&
      Array.isArray(value.questions)&&value.questions.length>=1&&value.questions.length<=2&&
      value.questions.every(item=>typeof item==='string'&&item.length<=300)&&
      Array.isArray(value.sources)&&value.sources.length===0&&
      Array.isArray(value.uncertainties)&&value.uncertainties.length<=3&&
      value.uncertainties.every(item=>typeof item==='string'&&item.length<=300)&&
      typeof value.nextAction==='string'&&value.nextAction.length<=300&&
      value.promptVersion==='demo-v1'&&value.modelVersion==='static-fixture';
  }
  // Shared import contract. Unknown learning metadata outside feedback remains untouched.
  function validStoredFeedback(session,date){
    const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
    if(!obj(session))return false;
    function record(s){
      if(!Object.hasOwn(s,'legalCoachFeedback'))return true;
      const map=s.legalCoachFeedback;
      if(!obj(map)||Object.keys(map).length>4||!filled(s.createdAt)||!filled(s.questionId)||s.date&&s.date!==date)return false;
      const phases=new Set();
      for(const [key,row] of Object.entries(map)){
        let parts;try{parts=JSON.parse(key)}catch{return false;}
        if(!Array.isArray(parts)||parts.length!==4||parts[0]!==date||parts[1]!==s.createdAt||parts[2]!==s.questionId||
          !Number.isInteger(parts[3])||parts[3]<0||parts[3]>3||phases.has(parts[3])||!obj(row)||
          !(exact(row,['feedback','savedAt'])||exact(row,['feedback','savedAt','draftSnapshot'])||exact(row,['feedback','savedAt','draftSnapshot','issueReplies']))||
          (Object.hasOwn(row,'issueReplies')&&!validIssueReplies(row.issueReplies,row.feedback?.issueMap))||
          !validFeedback(row.feedback)||row.feedback.phase!==parts[3]||
          typeof row.savedAt!=='string'||!Number.isFinite(Date.parse(row.savedAt))||
          (Object.hasOwn(row,'draftSnapshot')&&(typeof row.draftSnapshot!=='string'||row.draftSnapshot.length>96000)))return false;
        phases.add(parts[3]);
      }
      return true;
    }
    if(!record(session))return false;
    if(Array.isArray(session.repeatAttempts))for(const attempt of session.repeatAttempts){
      if(obj(attempt)&&!record(attempt))return false;
    }
    return true;
  }
  function mockFeedback(ctx){
    if(!readyForHint(ctx))return null;
    const sample=EXAMPLES[ctx.phase];
    return {
      schemaVersion:'legal-coach-feedback/v1',status:'mock',phase:ctx.phase,
      summary:sample.summary,issues:sample.issues.map(item=>({...item})),
      questions:sample.questions.slice(),sources:[],
      uncertainties:['這是固定示範文字，沒有分析草稿或查核任何法條。'],
      nextAction:sample.nextAction,promptVersion:'demo-v1',modelVersion:'static-fixture'
    };
  }
  function copyPrompt(ctx){
    if(!readyForHint(ctx))return '';
    const s=ownCoach(ctx);
    const parts=[
      `科目：${ctx.subject}`,
      `申論題目：${ctx.questionBody}`,
      `我已寫的事實：${s.facts}`,
      `我辨識的爭點：${s.coreQuestion}`,
      `我的申論骨架：${s.outline.map((item,index)=>`${index+1}. ${item.title}｜${item.question}`).join('\n')}`,
      `我寫的規範：${s.paragraph.rule}`,
      `我寫的涵攝：${s.paragraph.application}`,
      `我寫的結論：${s.paragraph.conclusion}`,
      `我的反思：${s.weakness}`
    ];
    return '你是臺灣觀護人申論的蘇格拉底式法學三段論教練。請僅以追問和指出最多兩個推理缺口來協助我，' +
      '不要代寫完整擬答、評分，也不得編造法條、裁判字號或法源。無法核對之法律主張必須標示待查證。\n\n' +
      `目前是第 ${ctx.phase+1} 階段，請根據下列考生自行撰寫的內容回饋：\n`+parts.join('\n');
  }
  root.Study30LegalCoachModel={getLegalCoachContext,eligible,readyForHint,validRequest,mockFeedback,validFeedback,validStoredFeedback,validIssueReplies,copyPrompt,LAW_SUBJECTS,INTENTS};
})(typeof window!=='undefined'?window:globalThis);
