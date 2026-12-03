/* Opt-in coach demo: local mock feedback; T04 reads only a same-origin public law snapshot. */
(()=>{
  'use strict';
  const Model=window.Study30LegalCoachModel;
  const previewEnabled=new URLSearchParams(window.location.search).get('aiLegalCoach')==='mock';
  const $=id=>document.getElementById(id);
  let key='',lawIndex=null,lawLoading=false;
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const context=()=>Model?.getLegalCoachContext(window.Study30App);
  const sessionKey=ctx=>[ctx.date,ctx.sessionToken,ctx.questionId,ctx.phase,ctx.mode,ctx.practiceMode].join('|');
  const draftKey=ctx=>JSON.stringify(ctx?.coach||null);
  function updateAvailability(){
    const panel=$('aiLegalCoachPrototype'),ctx=context();
    if(!panel)return;
    const storageOK=ctx?.storageAvailable!==false;
    const ready=Model.readyForHint(ctx);
    const lawButton=$('aiLegalCoachCheckSources'),nextButton=$('aiLegalCoachNext');
    if(lawButton)lawButton.disabled=!storageOK||lawLoading;
    if(nextButton)nextButton.disabled=!storageOK;
    for(const id of ['aiLegalCoachTry','aiLegalCoachCopy']){
      const button=$(id);
      if(button)button.disabled=!ready;
    }
    const status=$('aiLegalCoachStatus');
    const saved=window.Study30App?.readLegalCoachFeedback();
    const mockButton=$('aiLegalCoachTry');
    if(mockButton&&saved?.issueReplies?.some(t=>t.trim()))mockButton.disabled=true;
    const stale=$('aiLegalCoachStale');
    if(stale)stale.hidden=!saved||(storageOK&&saved.draftSnapshot===draftKey(ctx));
    const manual=$('aiLegalCoachManualCopy');
    if(manual&&(!storageOK||manual.dataset.draft!==draftKey(ctx))){manual.hidden=true;manual.value='';delete manual.dataset.draft;}
    const sources=$('aiLegalCoachSources');
    if(sources?.dataset.draft&&(!storageOK||sources.dataset.draft!==draftKey(ctx))){sources.replaceChildren(node('p','草稿已變更，請重新查核法條。'));delete sources.dataset.draft;}
    if(!storageOK&&status)status.textContent='草稿目前無法保存；請先複製內容並備份，暫停教練與下一階段。';
    else if(!ready&&status)status.textContent='請先自行寫下本階段基本內容，才會開放固定示範追問。';
    window.Study30LegalCoachBYOKUI?.update();
  }
  async function checkSources(){
    const ctx=context(),area=$('aiLegalCoachSources');
    if(!Model.eligible(ctx)||ctx.storageAvailable===false||!area||lawLoading)return;
    const expectedSession=sessionKey(ctx),expectedDraft=draftKey(ctx);
    const button=$('aiLegalCoachCheckSources');
    lawLoading=true;button.disabled=true;
    area.replaceChildren(node('p','正在讀取法規資料…'));
    try{
      if(!lawIndex){
        const res=await fetch('./legal-coach-laws.json',{credentials:'same-origin',cache:'no-cache',signal:AbortSignal.timeout(12000)});
        if(!res.ok)throw Error('snapshot unavailable');
        lawIndex=window.Study30LegalLawIndex.create(await res.json());
      }
      const latest=context();
      if(!area.isConnected||!Model.eligible(latest)||latest.storageAvailable===false||sessionKey(latest)!==expectedSession||draftKey(latest)!==expectedDraft){
        if(area.isConnected)area.replaceChildren(node('p','草稿或階段已變更，請重新查核。'));
        return;
      }
      const result=lawIndex.references(ctx.questionBody+'\n'+JSON.stringify(ctx.coach));
      area.replaceChildren(node('p','僅比對題目及草稿中明示的條號；不代表引用內容、法律見解或個案適用性正確。','muted tiny'));
      if(!result.articles.length&&!result.unresolved.length)area.append(node('p','未辨識到完整法名及條號。'));
      for(const a of result.articles){
        const details=node('details');
        details.append(node('summary',a.law+'第'+a.article+'條｜快照收錄'));
        const link=node('a','全國法規資料庫');link.href=a.url;link.target='_blank';link.rel='noopener noreferrer';
        details.append(node('p',a.text),node('p','資料更新：'+a.officialUpdateDate+'；適用時點待查證。','muted tiny'),link);
        if(a.effectiveNote)details.append(node('p',a.effectiveNote,'muted tiny'));
        area.append(details);
      }
      for(const a of result.unresolved)area.append(node('p',a.law+'第'+a.article+'條：快照查無，待查證。'));
      area.dataset.draft=expectedDraft;
    }catch{
      if(area.isConnected)area.replaceChildren(node('p','法規快照尚未提供或驗證失敗。所有法源均待查證；不影響草稿及計時。'));
    }finally{
      lawLoading=false;
      updateAvailability();
    }
  }
  function renderIssueMap(area,response){
    const map=response.issueMap, app=window.Study30App, ctx=context(),saved=app.readLegalCoachFeedback();
    const mapKey=JSON.stringify([ctx.date,ctx.sessionToken,ctx.questionId,ctx.phase]);
    const replies=saved?.issueReplies?.slice()??map.map(()=>'');
    let active=replies.findIndex(t=>!t.trim());if(active<0)active=0;
    const coverage={covered:'原稿已處理',missing:'原稿待補',unlinked:'原稿未連到問題'};
    const list=node('ol',undefined,'legal-coach-map'),detail=node('section',undefined,'legal-coach-point');
    const progress=node('p'),notice=node('p','');
    notice.setAttribute('role','status');
    const button=(text,fn)=>{const b=node('button',text,'secondary');b.type='button';b.addEventListener('click',fn);return b;};
    let box;
    function save(show=true){
      if(box.value!==replies[active]){
        if(!app.saveLegalCoachIssueReply(mapKey,saved?.savedAt,active,box.value)){notice.textContent='未能保存。請先複製這段作答，避免遺失。';return false;}
        replies[active]=box.value;
      }
      if(show)notice.textContent='已保存至本機練習紀錄。';
      update();updateAvailability();return true;
    }
    function select(index,focus=true){
      if(box&&!save(false))return;
      active=index;notice.textContent='';
      const point=map[index];
      detail.replaceChildren(node('h5','第 '+(index+1)+' 點｜'+point.title),node('p',point.question),node('p','下一步：'+point.nextAction));
      box=node('textarea');box.rows=4;box.maxLength=2000;box.value=replies[index];
      const label=node('label','我的回答');label.append(box);
      box.addEventListener('change',()=>save(false));
      const keep=button('保存這一點',()=>save());
      detail.append(label,keep);
      if(index+1<map.length)detail.append(button('保存並到下一點',()=>select(index+1)));
      detail.append(notice);update();
      if(focus)box.focus();
    }
    const controls=map.map((point,index)=>{
      const item=node('li'),pick=button('',()=>select(index));
      item.append(pick,node('p',point.anchor));list.append(item);return pick;
    });
    function update(){
      progress.textContent='已回答 '+replies.filter(t=>t.trim()).length+'／'+map.length+' 點';
      controls.forEach((pick,index)=>{
        pick.textContent=map[index].title+'｜'+coverage[map[index].coverage]+'｜'+(replies[index].trim()?'已回答':'未回答');
        if(index===active)pick.setAttribute('aria-current','step');else pick.removeAttribute('aria-current');
      });
    }
    area.append(node('h5','全題爭點地圖'),node('p',response.summary),progress,list,
      node('p','點任一爭點逐點回答。回答留在本機，不會自動交給 AI。為避免覆蓋，已有回答時不重新生成本階段地圖；可清空並保存各點回答後再生成。','muted tiny'),detail);
    select(active,false);
  }
  function showFeedback(response){
    const area=$('aiLegalCoachFeedback');
    if(!area)return;
    area.replaceChildren();
    area.append(node('strong',response.status==='byok'?'AI 回饋｜'+response.provider+' · '+response.modelVersion:'固定示範回饋（非真正 AI 分析）'));
    if(response.status==='byok')area.append(node('p','AI 法律見解未經實質查證；'+(response.sourceStatus==='snapshot_available'?'所列引用為當次快照比對結果，仍應核對現行法及適用時點。':'未取得法規快照，僅供結構引導。'),'muted tiny'));
    if(response.promptVersion==='byok-v3')renderIssueMap(area,response);
    else {
    if(response.promptVersion==='byok-v2')area.append(node('h5','全題爭點盤點'));
    area.append(node('p',response.summary));
    const issues=node('ul');
    response.issues.forEach(issue=>issues.append(node('li',issue.observation)));
    area.append(node('h5','結構自查提示'),issues);
    const questions=node('ol');
    response.questions.forEach(question=>questions.append(node('li',question)));
    area.append(node('h5',response.questions.length===1?'本輪只追問一題':'值得自己回答的兩個追問'),questions,node('p','下一步：'+response.nextAction));
    }
    area.append(node('p',response.uncertainties.join(' '),'muted tiny'));
    if(response.status==='byok'&&response.sources.length){
      const sources=node('details');sources.append(node('summary','當次保存的法條引用'));
      for(const source of response.sources){const a=node('a',source.law+' 第'+source.article+'條');a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';sources.append(a,node('p',source.quote),node('p','快照日期：'+source.officialUpdateDate+'；適用性待查證。','muted tiny'));}
      area.append(sources);
    }
    area.hidden=false;
  }
  function tryExample(){
    const ctx=context(),status=$('aiLegalCoachStatus');
    if(!Model.readyForHint(ctx)||!status)return;
    const expectedSession=sessionKey(ctx),expectedDraft=draftKey(ctx);
    const button=$('aiLegalCoachTry');
    button.disabled=true;
    status.textContent='正在整理固定示範追問（完全在本機執行）…';
    Promise.resolve().then(()=>{
      const latest=context();
      if(!status.isConnected||!Model.readyForHint(latest)||sessionKey(latest)!==expectedSession||draftKey(latest)!==expectedDraft){
        if(status.isConnected)status.textContent='草稿或練習已變更；請重新檢查目前內容。';
        return;
      }
      const response=Model.mockFeedback(ctx);
      if(!Model.validFeedback(response))throw Error('示範回饋格式無效');
      showFeedback(response);
      const saved=window.Study30App?.saveLegalCoachFeedback(JSON.stringify([ctx.date,ctx.sessionToken,ctx.questionId,ctx.phase]),response,expectedDraft);
      status.textContent=saved?'固定示範回饋已保存於本次練習。':'已顯示固定示範回饋，但未能保存。';
    }).catch(()=>{
      if(status.isConnected)status.textContent='無法呈現示範回饋；原有草稿與計時不受影響。';
    }).finally(updateAvailability);
  }
  async function copyPrompt(){
    const ctx=context(),status=$('aiLegalCoachStatus');
    if(!Model.readyForHint(ctx)||!status)return;
    const prompt=Model.copyPrompt(ctx);
    const expectedSession=sessionKey(ctx),expectedDraft=draftKey(ctx);
    const stillCurrent=()=>{
      const current=context();
      return Model.readyForHint(current)&&sessionKey(current)===expectedSession&&draftKey(current)===expectedDraft;
    };
    try{
      if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');
      await navigator.clipboard.writeText(prompt);
      if(status.isConnected&&stillCurrent())status.textContent='引導提示詞已複製；請自行決定是否貼到外部 AI，勿含真實個案資料。';
    }catch{
      if(!stillCurrent())return;
      const fallback=$('aiLegalCoachManualCopy');
      if(fallback){fallback.value=prompt;fallback.dataset.draft=expectedDraft;fallback.hidden=false;fallback.focus();fallback.select();}
      if(status.isConnected)status.textContent='瀏覽器無法自動複製；已顯示可手動複製的提示詞。';
    }
  }
  function build(ctx){
    const panel=node('details',undefined,'ai-legal-coach-prototype');
    panel.id='aiLegalCoachPrototype';panel.setAttribute('aria-labelledby','aiLegalCoachHeading');
    const label=node('p','僅限測試分支｜手動、固定示範或自備 API','muted tiny');
    const heading=node('h4','AI 法學三段論教練｜模擬追問');heading.id='aiLegalCoachHeading';
    const desc=node('p','先寫自己的答案，再看固定的結構追問。固定示範不連接 AI；自備 API 功能須另行設定並同意傳送。本機法條查核不會上傳草稿。每階段只保留最近一次回饋。','muted');
    const actions=node('div',undefined,'ai-legal-coach-actions');
    const tryButton=node('button','顯示模擬追問','secondary');
    tryButton.id='aiLegalCoachTry';tryButton.type='button';tryButton.addEventListener('click',tryExample);
    const copyButton=node('button','複製外部 AI 追問提示詞','secondary');
    copyButton.id='aiLegalCoachCopy';copyButton.type='button';copyButton.addEventListener('click',copyPrompt);
    actions.append(tryButton,copyButton);
    const status=node('p','請先自行寫下本階段基本內容，才會開放固定示範追問。','muted tiny');
    status.id='aiLegalCoachStatus';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const feedback=node('div',undefined,'ai-legal-coach-feedback');feedback.id='aiLegalCoachFeedback';feedback.hidden=true;
    const stale=node('p','草稿已修改，或舊回饋缺少草稿版本資訊；請重新取得回饋。','muted tiny');
    stale.id='aiLegalCoachStale';stale.hidden=true;stale.setAttribute('role','status');
    const lawButton=node('button','查核題目與草稿的法條','secondary');
    lawButton.id='aiLegalCoachCheckSources';lawButton.type='button';lawButton.disabled=lawLoading;
    lawButton.addEventListener('click',checkSources);
    const sources=node('div');sources.id='aiLegalCoachSources';sources.setAttribute('aria-live','polite');
    const manual=node('textarea');manual.id='aiLegalCoachManualCopy';manual.readOnly=true;manual.rows=5;manual.hidden=true;
    manual.setAttribute('aria-label','手動複製的 AI 追問提示詞');
    const warning=node('p','提醒：如果自行將提示詞貼到外部服務，內容可能會傳送給該服務。切勿貼入真實少年個案、未公開卷證或個資。','muted tiny');
    const summary=node('summary','AI 法學三段論教練（選用）');
    panel.append(summary,label,heading,desc,actions,status,stale,feedback,lawButton,sources,manual,warning);
    return panel;
  }
  function render(){
    const host=$('structureCoachPanel'),ctx=context();
    if(!host||!previewEnabled||!Model)return;
    if(!Model.eligible(ctx)){
      $('aiLegalCoachPrototype')?.remove();$('aiLegalCoachNext')?.remove();key='';window.Study30LegalCoachBYOKUI?.update();return;
    }
    const next=sessionKey(ctx);
    if(next===key&&host.contains($('aiLegalCoachPrototype'))&&host.contains($('aiLegalCoachNext'))){updateAvailability();return;}
    key=next;
    const panel=build(ctx);
    host.querySelector('#aiLegalCoachPrototype')?.remove();
    host.querySelector('#aiLegalCoachNext')?.remove();
    host.insertBefore(panel,host.querySelector('#coachSaveStatus'));
    window.Study30LegalCoachBYOKUI?.mount(panel,response=>{showFeedback(response);updateAvailability();});
    const nextButton=node('button',ctx.phase===3?'完成今日練習':'下一階段','primary');
    nextButton.id='aiLegalCoachNext';nextButton.type='button';
    nextButton.style.cssText='display:block;width:100%;min-height:48px;margin:12px 0';
    nextButton.addEventListener('click',()=>{
      const original=$('nextPhase');
      if(!original||original.disabled||context()?.storageAvailable===false)return;
      const before=context();original.click();
      const after=context();
      if(after&&before&&sessionKey(after)!==sessionKey(before))host.scrollIntoView({block:'start'});
      else if($('notice')&&!$('notice').hidden)$('notice').scrollIntoView({block:'nearest'});
    });
    host.append(nextButton);
    const saved=window.Study30App?.readLegalCoachFeedback();
    if(saved){showFeedback(saved.feedback);$('aiLegalCoachStatus').textContent='已載入本階段先前保存的'+(saved.feedback.status==='byok'?'AI':'固定示範')+'回饋；請核對是否仍適用於目前草稿。';}
    updateAvailability();
  }
  function start(){
    if(!previewEnabled||!Model)return;
    const host=$('structureCoachPanel');
    if(!host)return;
    host.addEventListener('input',()=>queueMicrotask(updateAvailability));
    host.addEventListener('change',()=>queueMicrotask(updateAvailability));
    host.addEventListener('click',event=>{
      // The existing outline-card editor replaces the entire host during reordering.
      // Remount the demo without changing its original event handlers.
      if(event.target.closest?.('button[data-coach-action]'))queueMicrotask(render);
    });
    window.addEventListener('study30:render',render);
    render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);
  else start();
})();
