/* T02: opt-in, static legal-reasoning coach demo. No fetch or model credentials; T03 saves mock feedback locally. */
(()=>{
  'use strict';
  const Model=window.Study30LegalCoachModel;
  const previewEnabled=new URLSearchParams(window.location.search).get('aiLegalCoach')==='mock';
  const $=id=>document.getElementById(id);
  let key='';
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
    const ready=Model.readyForHint(ctx);
    for(const id of ['aiLegalCoachTry','aiLegalCoachCopy']){
      const button=$(id);
      if(button)button.disabled=!ready;
    }
    const status=$('aiLegalCoachStatus');
    const saved=window.Study30App?.readLegalCoachFeedback();
    const stale=$('aiLegalCoachStale');
    if(stale)stale.hidden=!saved||saved.draftSnapshot===draftKey(ctx);
    if(!ready&&status)status.textContent='請先自行寫下本階段基本內容，才會開放固定示範追問。';
  }
  function showFeedback(response){
    const area=$('aiLegalCoachFeedback');
    if(!area)return;
    area.replaceChildren();
    area.append(node('strong','固定示範回饋（非真正 AI 分析）'));
    area.append(node('p',response.summary));
    const issues=node('ul');
    response.issues.forEach(issue=>issues.append(node('li',issue.observation)));
    area.append(node('h5','結構自查提示'),issues);
    const questions=node('ol');
    response.questions.forEach(question=>questions.append(node('li',question)));
    area.append(node('h5','值得自己回答的兩個追問'),questions,node('p','下一步：'+response.nextAction));
    area.append(node('p',response.uncertainties.join(' '),'muted tiny'));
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
      if(!latest||sessionKey(latest)!==expectedSession||draftKey(latest)!==expectedDraft){
        if(status.isConnected)status.textContent='草稿或練習已變更；請重新檢查目前內容。';
        return;
      }
      const response=Model.mockFeedback(ctx);
      if(!Model.validFeedback(response))throw Error('示範回饋格式無效');
      showFeedback(response);
      const saved=window.Study30App?.saveLegalCoachFeedback(JSON.stringify([ctx.date,ctx.sessionToken,ctx.questionId,ctx.phase]),response);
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
      return current&&sessionKey(current)===expectedSession&&draftKey(current)===expectedDraft;
    };
    try{
      if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');
      await navigator.clipboard.writeText(prompt);
      if(status.isConnected&&stillCurrent())status.textContent='引導提示詞已複製；請自行決定是否貼到外部 AI，勿含真實個案資料。';
    }catch{
      if(!stillCurrent())return;
      const fallback=$('aiLegalCoachManualCopy');
      if(fallback){fallback.value=prompt;fallback.hidden=false;fallback.focus();fallback.select();}
      if(status.isConnected)status.textContent='瀏覽器無法自動複製；已顯示可手動複製的提示詞。';
    }
  }
  function build(ctx){
    const panel=node('details',undefined,'ai-legal-coach-prototype');
    panel.id='aiLegalCoachPrototype';panel.setAttribute('aria-labelledby','aiLegalCoachHeading');
    const label=node('p','T01／T02｜僅限測試分支的純前端原型','muted tiny');
    const heading=node('h4','AI 法學三段論教練｜模擬追問');heading.id='aiLegalCoachHeading';
    const desc=node('p','先寫自己的答案，再看固定的結構追問。本原型沒有連接 AI、沒有查法條、沒有傳送資料；固定示範回饋可保存在本次練習。','muted');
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
    const manual=node('textarea');manual.id='aiLegalCoachManualCopy';manual.readOnly=true;manual.rows=5;manual.hidden=true;
    manual.setAttribute('aria-label','手動複製的 AI 追問提示詞');
    const warning=node('p','提醒：如果自行將提示詞貼到外部服務，內容可能會傳送給該服務。切勿貼入真實少年個案、未公開卷證或個資。','muted tiny');
    const summary=node('summary','AI 法學三段論教練（選用）');
    panel.append(summary,label,heading,desc,actions,status,stale,feedback,manual,warning);
    return panel;
  }
  function render(){
    const host=$('structureCoachPanel'),ctx=context();
    if(!host||!previewEnabled||!Model)return;
    if(!Model.eligible(ctx)){
      $('aiLegalCoachPrototype')?.remove();$('aiLegalCoachNext')?.remove();key='';return;
    }
    const next=sessionKey(ctx);
    if(next===key&&host.contains($('aiLegalCoachPrototype'))&&host.contains($('aiLegalCoachNext'))){updateAvailability();return;}
    key=next;
    const panel=build(ctx);
    host.querySelector('#aiLegalCoachPrototype')?.remove();
    host.querySelector('#aiLegalCoachNext')?.remove();
    host.insertBefore(panel,host.querySelector('#coachSaveStatus'));
    const nextButton=node('button',ctx.phase===3?'完成今日練習':'下一階段','primary');
    nextButton.id='aiLegalCoachNext';nextButton.type='button';
    nextButton.style.cssText='display:block;width:100%;min-height:48px;margin:12px 0';
    nextButton.addEventListener('click',()=>{
      const original=$('nextPhase');
      if(!original||original.disabled)return;
      const before=context();original.click();
      const after=context();
      if(after&&before&&sessionKey(after)!==sessionKey(before))host.scrollIntoView({block:'start'});
      else if($('notice')&&!$('notice').hidden)$('notice').scrollIntoView({block:'nearest'});
    });
    host.append(nextButton);
    const saved=window.Study30App?.readLegalCoachFeedback();
    if(saved){showFeedback(saved.feedback);$('aiLegalCoachStatus').textContent='已載入本階段先前保存的固定示範回饋（非目前草稿的分析）。';}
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
