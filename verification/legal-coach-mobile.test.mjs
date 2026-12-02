import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code=fs.readFileSync(new URL('../professional/legal-coach-mobile.js',import.meta.url),'utf8');
// DOM test doubles only: browser layout, sticky positioning and touch gestures need E2E.
function fixture(search='?aiLegalCoach=mock'){
 const events={},nodes=new Map(),watchers=[];let eligible=true,ctx={date:'2026-11-27',sessionToken:'attempt-1',questionId:'q1'},clicks=0;
 class E{
  constructor(tag){this.tag=tag;this.id='';this.textContent='';this.disabled=false;this.isConnected=false;this.children=[];this.attributes={};this.events={};const set=new Set();this.classList={contains:k=>set.has(k),remove:k=>set.delete(k),toggle:k=>set.has(k)?(set.delete(k),false):(set.add(k),true)};}
  connect(){this.isConnected=true;if(this.id)nodes.set(this.id,this);this.children.forEach(x=>x.connect());}
  remove(){this.isConnected=false;nodes.delete(this.id);this.children.forEach(x=>x.remove());}
  append(...es){this.children.push(...es);if(this.isConnected)es.forEach(e=>e.connect());}
  prepend(e){this.children.unshift(e);e.connect();}
  before(e){e.connect();}
  querySelector(tag){return this.children.find(x=>x.tag===tag);}
  setAttribute(k,v){this.attributes[k]=v;}
  addEventListener(k,fn){this.events[k]=fn;}
  click(){if(!this.disabled)this.events.click?.();}
  closest(){return workspace;}
 }
 class Observer{constructor(fn){this.fn=fn;this.connected=true;watchers.push(this);}observe(){}disconnect(){this.connected=false;}}
 const workspace=new E('section');workspace.connect();
 const el=(id,text)=>{const e=new E('div');e.id=id;e.textContent=text||'';e.connect();return e;};
 const phase=el('phaseLabel','第三階段'),timer=el('timer','13:00'),original=el('toggleTimer','開始／繼續'),question=el('questionText');el('structureCoachPanel');
 original.addEventListener('click',()=>{clicks++;});
 const window={Study30LegalCoachModel:{eligible:()=>eligible,getLegalCoachContext:()=>ctx},Study30App:{},addEventListener:(k,fn)=>events[k]=fn};
 const document={readyState:'complete',createElement:tag=>new E(tag),getElementById:id=>nodes.get(id)||null};
 vm.runInNewContext(code,{window,document,location:{search},MutationObserver:Observer,URLSearchParams});
 const render=()=>events['study30:render']?.();
 return {get:id=>nodes.get(id),phase,timer,original,question,render,update:()=>watchers.filter(w=>w.connected).forEach(w=>w.fn()),setCtx:v=>{ctx={...ctx,...v};render()},setEligible:v=>{eligible=v;render()},clicks:()=>clicks,watchers};
}
test('preview mini timer mirrors original',()=>{const f=fixture();assert.equal(f.get('legalCoachMiniTimer').querySelector('span').textContent,'第三階段｜13:00')});
test('timer click delegated once',()=>{const f=fixture();f.get('legalCoachMiniTimer').querySelector('button').click();assert.equal(f.clicks(),1)});
test('timer text and disabled state synchronized',()=>{const f=fixture();f.timer.textContent='12:59';f.original.disabled=true;f.update();const bar=f.get('legalCoachMiniTimer');assert.ok(bar.querySelector('span').textContent.endsWith('12:59'));assert.equal(bar.querySelector('button').disabled,true)});
test('collapse and aria expanded',()=>{const f=fixture();f.get('legalCoachQuestionToggle').click();assert.ok(f.question.classList.contains('legal-coach-question-collapsed'));assert.equal(f.get('legalCoachQuestionToggle').attributes['aria-expanded'],'false')});
test('same question collapse remains during phase render',()=>{const f=fixture();f.get('legalCoachQuestionToggle').click();f.setCtx({phase:2});assert.ok(f.question.classList.contains('legal-coach-question-collapsed'))});
test('new attempt expands question',()=>{const f=fixture();f.get('legalCoachQuestionToggle').click();f.setCtx({sessionToken:'attempt-2'});assert.equal(f.question.classList.contains('legal-coach-question-collapsed'),false)});
test('ineligible mode removes controls and observer',()=>{const f=fixture();f.setEligible(false);assert.equal(f.get('legalCoachMiniTimer'),undefined);assert.equal(f.get('legalCoachQuestionToggle'),undefined);assert.ok(f.watchers.every(x=>!x.connected))});
test('reentry restores single controls',()=>{const f=fixture();f.setEligible(false);f.setEligible(true);f.render();assert.ok(f.get('legalCoachMiniTimer'));assert.equal(f.watchers.filter(x=>x.connected).length,1)});
test('normal mode does not mount preview',()=>assert.equal(fixture('').get('legalCoachMiniTimer'),undefined));
