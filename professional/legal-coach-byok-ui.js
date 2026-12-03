/* Explicit opt-in BYOK UI. Keys live only in this document's memory. */
(()=>{
 'use strict';
 const B=window.Study30LegalCoachBYOK,F=window.Study30LegalCoachBYOKFlow,M=window.Study30LegalCoachModel;
 if(!B||!F||!M)return;
 const names={openai:'OpenAI',gemini:'Gemini',claude:'Claude'};
 const state={service:'openai',key:'',model:'',limit:B.DEFAULT_LIMIT,models:[]};
 let ui=null,operation=null,index=null,lastIdentity='';
 const context=()=>M.getLegalCoachContext(window.Study30App);
 const identity=c=>JSON.stringify([c?.date,c?.sessionToken,c?.questionId,c?.phase,c?.questionBody,c?.coach]);
 const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
 const button=(text,action)=>{const b=node('button',text,'secondary');b.type='button';b.addEventListener('click',action);return b;};
 const field=(label,el)=>{const wrap=node('label',undefined,'legal-coach-byok-field');wrap.append(node('span',label),el);return wrap;};
 const hasIssueReplies=()=>window.Study30App?.readLegalCoachFeedback()?.issueReplies?.some(t=>t.trim());
 const config=()=>({service:state.service,key:state.key,model:state.model,limit:state.limit});
 const status=(s)=>{if(ui?.panel.isConnected)ui.status.textContent=s;};
 function clear(){operation?.controller.abort();state.key='';state.models=[];state.model='';if(ui){ui.key.value='';ui.model.value='';ui.consent.checked=false;ui.models.replaceChildren();}status('已清除本次頁面的金鑰；已送出的請求仍可能計費。');update();}
 function update(){
   if(!ui?.panel.isConnected){operation?.controller.abort();return;}
   const ctx=context(),id=identity(ctx),ready=M.readyForHint(ctx);
   if(id!==lastIdentity){
     ui.consent.checked=false;lastIdentity=id;
     if(operation?.kind==='generate'){operation.controller.abort();status('草稿或練習已變更，已要求停止舊請求；已送出的請求仍可能計費。');}
   }
   if(!ready&&operation?.kind==='generate')operation.controller.abort();
   const busy=!!operation,validLimit=Number.isInteger(state.limit)&&state.limit>=B.MIN_LIMIT&&state.limit<=B.MAX_LIMIT;
   for(const control of [ui.service,ui.key,ui.model,ui.limit,ui.consent])control.disabled=busy;
   ui.list.disabled=busy||!state.key.trim()||!validLimit;
   ui.run.disabled=busy||hasIssueReplies()||!ready||!state.key.trim()||!state.model.trim()||!validLimit||!ui.consent.checked;
   ui.stop.disabled=!busy;
 }
 function begin(kind){
   if(operation)return null;
   const controller=new AbortController(),op={kind,controller,identity:identity(context()),panel:ui.panel};
   op.timer=setTimeout(()=>{controller.abort();if(operation===op)status('請求逾時，已要求停止；請先確認服務用量，系統不會自動重試。');},120000);operation=op;update();return op;
 }
 function finish(op){clearTimeout(op.timer);if(operation===op)operation=null;update();}
 const current=op=>operation===op&&!op.controller.signal.aborted&&op.panel.isConnected&&identity(context())===op.identity&&M.readyForHint(context());
 function errorMessage(e){
   const code=e?.message;
   if(code==='http_401'||code==='http_403')return '金鑰或服務權限有誤。';
   if(code==='http_429')return '服務額度不足或請求過於頻繁。';
   if(code==='http_400'||code==='http_404')return '模型或請求設定不相容，請確認模型支援文字生成及設定上限。';
   if(code==='incomplete_response')return '回應未完成（可能達 token 上限），未保存回饋。';
   if(code==='unverified_citation')return '模型引用未通過法源比對，未保存回饋。';
   if(code==='invalid_feedback')return '模型回應不符合教練格式，未保存回饋。';
   if(code==='credential_in_prompt'||code==='credential_in_output')return '偵測到本次金鑰出現在提示詞或回饋中，已拒絕處理；請檢查草稿，必要時更換金鑰。';
   if(code==='invalid_limit')return '請輸入 1,024 至 16,384 的整數 token 上限。';
   return '請求未成功：可能是網路、跨來源限制、模型設定或回應格式。未自動重試。';
 }
 async function loadModels(){
   if(!state.key.trim()||operation)return;
   const op=begin('models');if(!op)return;
   status('正在取得模型清單（不生成內容）…');
   try{
     const list=await B.listModels(config(),{signal:op.controller.signal});
     if(operation!==op||op.controller.signal.aborted||!op.panel.isConnected)return;
     state.models=list;ui.models.replaceChildren(...list.map(id=>{const o=node('option');o.value=id;return o;}));
     status(list.length?'已取得 '+list.length+' 個模型 ID；請選擇支援文字生成的模型。':'未取得可用清單，可手動輸入已確認的模型 ID。');
   }catch(e){if(operation===op&&!op.controller.signal.aborted)status(errorMessage(e));}
   finally{finish(op);}
 }
 async function run(){
   const ctx=context();
   if(!ui?.consent.checked||!M.readyForHint(ctx)||operation||hasIssueReplies())return;
   const conf=config(),op=begin('generate');if(!op)return;
   ui.consent.checked=false;
   status('準備查核本機法源，並依同意內容送出一次 AI 請求…');
   try{
     if(!index){
       try{const res=await fetch('./legal-coach-laws.json',{credentials:'same-origin',cache:'no-cache',signal:op.controller.signal});if(res.ok)index=window.Study30LegalLawIndex.create(await res.json());}catch{}
     }
     if(!current(op))return;
     const articles=index?.references(ctx.questionBody+'\n'+JSON.stringify(ctx.coach)).articles||[];
     const prompt=F.buildPrompt(ctx,articles);
     const raw=await B.generate(conf,prompt,{signal:op.controller.signal});
     if(!current(op))return;
     const feedback=F.parseFeedback(raw,{ctx,provider:conf.service,model:conf.model.replace(/^models\//,''),index,articles});
     if(!current(op))return;
     const key=JSON.stringify([ctx.date,ctx.sessionToken,ctx.questionId,ctx.phase]);
     if(JSON.stringify(feedback).includes(conf.key.trim()))throw Error('credential_in_output');
     const saved=window.Study30App.saveLegalCoachFeedback(key,feedback,JSON.stringify(ctx.coach));
     if(current(op)&&saved)ui.showFeedback(feedback);
     status(saved?'AI 回饋已保存；法律見解仍需自行查證。':'回饋未保存，請先備份草稿；未顯示為正式回饋。');
   }catch(e){if(operation===op&&!op.controller.signal.aborted)status(errorMessage(e));}
   finally{finish(op);}
 }
 function mount(parent,showFeedback){
   if(ui?.panel.isConnected&&parent.contains(ui.panel)){update();return;}
   if(operation)operation.controller.abort();
   if(ui){ui.key.value='';ui.consent.checked=false;}
   const panel=node('details',undefined,'legal-coach-byok');panel.id='legalCoachByok';
   panel.append(node('summary','自備 API｜真實 AI 教練（選用）'));
   if(!window.isSecureContext||window.location.protocol!=='https:'){
     panel.append(node('p','自備 API 僅在 HTTPS 安全網站提供；手動與固定示範仍可使用。','muted tiny'));
     parent.append(panel);return;
   }
   panel.append(node('p','選用功能：瀏覽器直接連到選定服務商。金鑰不寫入學習紀錄或備份，但頁面程式及瀏覽器擴充功能仍可能存取；僅使用專用、限額金鑰。','muted tiny'));
   const service=node('select');for(const [value,label] of Object.entries(names)){const o=node('option',label);o.value=value;service.append(o);}service.value=state.service;
   const key=node('input');key.type='password';key.autocomplete='off';key.spellcheck=false;key.value=state.key;key.maxLength=4096;
   const models=node('datalist');models.id='legalCoachByokModels';for(const id of state.models){const o=node('option');o.value=id;models.append(o);}
   const model=node('input');model.setAttribute('list',models.id);model.autocomplete='off';model.maxLength=160;model.placeholder='選擇或輸入模型 ID';model.value=state.model;
   const limit=node('input');limit.type='number';limit.min=String(B.MIN_LIMIT);limit.max=String(B.MAX_LIMIT);limit.step='1';limit.value=String(state.limit);
   const list=button('測試連線／取得模型',loadModels),stop=button('停止請求',()=>{operation?.controller.abort();status('已要求停止；已送出的請求仍可能計費。');}),clearButton=button('清除金鑰',clear);
   const consent=node('input');consent.type='checkbox';consent.checked=false;
   const consentLabel=node('label',undefined,'legal-coach-byok-consent');consentLabel.append(consent,node('span','我同意將本題、草稿及相關公開法條送到選定服務商，並自行負擔可能的 API 費用。未包含真實個案或機密資料。'));
   const runButton=button('取得 AI 教練追問',run);runButton.className='primary';
   const message=node('p','未設定 API。手動練習及固定示範仍可使用。','muted tiny');message.setAttribute('role','status');message.setAttribute('aria-live','polite');
   ui={panel,service,key,model,models,limit,list,stop,consent,run:runButton,status:message,showFeedback};
   service.addEventListener('change',()=>{state.service=service.value;clear();status('已切換服務，請重新填寫該服務金鑰。');});
   key.addEventListener('input',()=>{state.key=key.value;state.models=[];state.model='';model.value='';models.replaceChildren();consent.checked=false;update();});
   model.addEventListener('input',()=>{state.model=model.value.trim();consent.checked=false;update();});
   limit.addEventListener('input',()=>{state.limit=Number(limit.value);consent.checked=false;update();});
   consent.addEventListener('change',update);
   panel.append(field('服務商',service),field('API Key（僅本頁記憶體）',key),list,field('模型 ID',model),models,field('每次輸出 token 上限（預設 8,192，最高 16,384）',limit),node('p','上限不是費用上限；模型可能另有限制，推理 token 也可能計費。','muted tiny'),consentLabel,runButton,stop,clearButton,message);
   parent.append(panel);update();
 }
 function mountStarter(panel,readStep){
   if(!panel||panel.dataset.ready||!F.buildStarterPrompt)return;
   panel.dataset.ready='1';
   if(location.protocol!=='https:'||!window.isSecureContext){
     panel.append(node('p','AI 起步追問只在 HTTPS 提供，仍可使用固定提示。'));return;
   }
   const service=node('select');
   for(const [value,label] of Object.entries(names)){const o=node('option',label);o.value=value;service.append(o);}
   const key=node('input');key.type='password';key.autocomplete='off';key.spellcheck=false;key.maxLength=4096;
   const model=node('input');model.maxLength=160;model.autocomplete='off';model.placeholder='例如 gemini-4-hydrogen';
   const modelList=node('datalist');modelList.id='legalCoachStarterModels';model.setAttribute('list',modelList.id);
   const consent=node('input');consent.type='checkbox';
   const label=node('label',undefined,'legal-coach-byok-consent');
   label.append(consent,node('span','同意送出本題題幹與起步提示所需的前一步回答。可能產生 API 用量；勿輸入真實個案或個資。'));
   const output=node('p',undefined,'legal-coach-starter-answer');output.hidden=true;output.setAttribute('aria-live','polite');
   const message=node('p','固定提示仍可在上方使用。','muted tiny');message.setAttribute('role','status');
   let operation=null,identity='',adopted=false;
   function current(){
     const step=readStep(),c=context();
     if(!panel.isConnected||![0,1,2].includes(step)||!c?.active||c.finished||c.phase!==0||c.storageAvailable===false)return null;
     return {step,c,id:JSON.stringify([c.date,c.sessionToken,c.questionId,c.subject,c.questionBody,step,step>0?c.coach?.facts:null,step>1?c.coach?.coreQuestion:null])};
   }
   function updateStarter(){
     const snap=current(),id=snap?.id||'';
     if(id!==identity){
       identity=id;consent.checked=false;output.hidden=true;output.textContent='';
       if(operation?.kind==='question'){operation.controller.abort();message.textContent='練習內容已變更，舊請求不會顯示。';}
     }
     const busy=!!operation;
     [service,key,model,consent].forEach(c=>{c.disabled=busy;});
     lookup.disabled=busy||!key.value.trim();runButton.disabled=busy||!snap||!key.value.trim()||!model.value.trim()||!consent.checked;
   }
   async function perform(kind){
     const snap=current(),secret=key.value.trim(),modelId=model.value.trim();
     if(!snap||!secret||operation||(kind==='question'&&(!consent.checked||!modelId)))return;
     const op={kind,controller:new AbortController()};operation=op;
     let expired=false;
     const timer=setTimeout(()=>{expired=true;op.controller.abort();},120000);
     const config={service:service.value,key:secret,model:modelId,limit:B.DEFAULT_LIMIT};
     if(kind==='question'){consent.checked=false;output.hidden=true;output.textContent='';}
     message.textContent=kind==='question'?'正在送出一次 AI 起步追問…':'正在取得模型清單…';
     updateStarter();
     try{
       if(kind==='models'){
         const ids=await B.listModels(config,{signal:op.controller.signal});
         if(!panel.isConnected||op.controller.signal.aborted)return;
         modelList.replaceChildren(...ids.map(id=>{const o=node('option');o.value=id;return o;}));
         message.textContent=ids.length?'已取得模型清單，請選擇文字生成模型。':'沒有可用模型清單；可手動輸入已確認的模型 ID。';
       }else{
         const raw=await B.generate(config,F.buildStarterPrompt(snap.c,snap.step),{signal:op.controller.signal});
         if(op.controller.signal.aborted||current()?.id!==snap.id)return;
         output.textContent=F.parseStarterQuestion(raw);output.hidden=false;message.textContent='可在上方對應欄位回答，不會自動送出。';
       }
     }catch(e){
       if(panel.isConnected&&(expired||!op.controller.signal.aborted))message.textContent=expired?'請求逾時，未自動重試。':errorMessage(e);
     }finally{clearTimeout(timer);if(operation===op)operation=null;updateStarter();}
   }
   const lookup=button('測試連線／取得模型',()=>perform('models'));
   const runButton=button('請 AI 問我一題',()=>perform('question'));runButton.className='primary';
   const clearStarter=()=>{operation?.controller.abort();key.value='';consent.checked=false;model.value='';modelList.replaceChildren();output.hidden=true;output.textContent='';message.textContent='已清除起步區金鑰；已送出的請求仍可能計費。';updateStarter();};
   const clearKey=button('清除起步區金鑰',clearStarter);
   service.addEventListener('change',()=>{key.value='';model.value='';modelList.replaceChildren();consent.checked=false;updateStarter();});
   for(const input of [key,model])input.addEventListener('input',()=>{if(input===key)modelList.replaceChildren();consent.checked=false;updateStarter();});
   consent.addEventListener('change',updateStarter);
   const life=new AbortController();
   function onRender(){if(!panel.isConnected){operation?.controller.abort();life.abort();}else updateStarter();}
   window.addEventListener('study30:render',onRender,{signal:life.signal});
   window.addEventListener('pagehide',clearStarter,{once:true,signal:life.signal});
   panel.addEventListener('toggle',()=>{
     // Prefill only from the current page's existing BYOK settings; never persist or send on open.
     if(panel.open&&!adopted){adopted=true;service.value=state.service;model.value=state.model;key.value=state.key;updateStarter();}
   });
   panel.append(node('p','選用。只問當前這一步，不代寫答案；金鑰只留在本頁。','muted tiny'),field('起步 AI 服務商',service),field('起步 API Key',key),lookup,field('起步模型 ID',model),modelList,label,runButton,clearKey,message,output);
   if(panel.open){adopted=true;service.value=state.service;model.value=state.model;key.value=state.key;}
   updateStarter();
   return updateStarter;
 }
 window.addEventListener('pagehide',clear);
 window.Study30LegalCoachBYOKUI={mount,mountStarter,update,clear};
})();
