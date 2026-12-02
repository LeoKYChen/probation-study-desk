/* Opt-in preview only. Original timer and question nodes remain the source of truth. */
(()=>{
 'use strict';
 if(new URLSearchParams(location.search).get('aiLegalCoach')!=='mock')return;
 const $=id=>document.getElementById(id);
 let bar,questionToggle,observer,active=false,lastQuestion='';
 function sync(){
   if(!bar)return;
   bar.querySelector('span').textContent=($('phaseLabel')?.textContent||'')+'｜'+($('timer')?.textContent||'');
   const original=$('toggleTimer'),button=bar.querySelector('button');
   button.textContent=original?.textContent||'計時';
   button.disabled=!original||original.disabled;
 }
 function render(){
   const model=window.Study30LegalCoachModel,ctx=model?.getLegalCoachContext(window.Study30App);
   const question=$('questionText'),host=$('structureCoachPanel');
   if(!question||!host)return;
   active=!!model?.eligible(ctx);
   if(!active){
     bar?.remove();bar=null;observer?.disconnect();observer=null;
     questionToggle?.remove();questionToggle=null;
     question.classList.remove('legal-coach-question-collapsed');lastQuestion='';return;
   }
   if(!bar?.isConnected){
     observer?.disconnect();
     bar=document.createElement('div');bar.id='legalCoachMiniTimer';bar.className='legal-coach-mini-timer';
     const label=document.createElement('span'),button=document.createElement('button');button.type='button';button.className='secondary';
     button.addEventListener('click',()=>$('toggleTimer')?.click());bar.append(label,button);
     const workspace=host.closest('.workspace');if(!workspace)return;
     workspace.prepend(bar);
     observer=new MutationObserver(sync);
     for(const el of [$('phaseLabel'),$('timer'),$('toggleTimer')])if(el)observer.observe(el,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled']});
   }
   if(!questionToggle?.isConnected){
     questionToggle=document.createElement('button');questionToggle.type='button';questionToggle.id='legalCoachQuestionToggle';questionToggle.className='secondary legal-coach-question-toggle';
     questionToggle.setAttribute('aria-controls','questionText');
     questionToggle.addEventListener('click',()=>{const collapsed=question.classList.toggle('legal-coach-question-collapsed');questionToggle.textContent=collapsed?'展開完整題目':'收合題目';questionToggle.setAttribute('aria-expanded',String(!collapsed));});
     question.before(questionToggle);
   }
   const qkey=JSON.stringify([ctx.date,ctx.sessionToken,ctx.questionId]);
   if(qkey!==lastQuestion){question.classList.remove('legal-coach-question-collapsed');lastQuestion=qkey;}
   const collapsed=question.classList.contains('legal-coach-question-collapsed');
   questionToggle.textContent=collapsed?'展開完整題目':'收合題目';questionToggle.setAttribute('aria-expanded',String(!collapsed));
   sync();
 }
 function start(){window.addEventListener('study30:render',render);render();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
