/* 核心350：七科考點清單。只讀現有紀錄（今日題組、評分紀錄），不寫入任何儲存空間。 */
(function () {
'use strict';
const ROUNDS_KEY = 'lawScoring.rounds.v1', SCORE_KEY = 'lawScoring.v2';
const KIND = {D: '觀護人命題', R: '部分相關', O: '其他類科'};
const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);

// 相同文字的既有延伸子題合併成一行，列出所有原ID
function mergeSubs(subs) {
  const out = [], idx = new Map();
  for (const s of subs || []) {
    if (idx.has(s.text)) idx.get(s.text).ids.push(s.id);
    else { const g = {ids: [s.id], text: s.text}; idx.set(s.text, g); out.push(g); }
  }
  return out;
}
// 這題做過：今日題組有完成紀錄，或評分紀錄有歷史
function practiced(id, rounds, scores) {
  const it = isObj(rounds) && isObj(rounds.items) ? rounds.items[id] : null;
  if (isObj(it) && Array.isArray(it.done) && it.done.length > 0) return true;
  const sc = isObj(scores) ? scores[id] : null;
  return isObj(sc) && Array.isArray(sc.history) && sc.history.length > 0;
}
// 觀護人命題（D）連結中做過幾題
function progress(topic, rounds, scores) {
  const d = (topic.links || []).filter(l => l.kind === 'D');
  return {done: d.filter(l => practiced(l.id, rounds, scores)).length, total: d.length};
}
function filterTopics(list, level, unseenOnly, rounds, scores) {
  return list.filter(t => {
    if (level && t.level !== level) return false;
    if (unseenOnly) { const p = progress(t, rounds, scores); if (p.total > 0 && p.done === p.total) return false; }
    return true;
  });
}
function href(id) { return 'index.html#' + encodeURIComponent(id); }

const api = {mergeSubs, practiced, progress, filterTopics, href, KIND};
window.LawScoringCore350Page = api;
if (typeof document === 'undefined' || !document.getElementById('c350-root')) return;

const $ = id => document.getElementById(id);
function el(tag, attrs, text) { const n = document.createElement(tag); for (const k in (attrs || {})) { if (k === 'class') n.className = attrs[k]; else n.setAttribute(k, attrs[k]); } if (text != null) n.textContent = text; return n; }
function readJSON(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
const C = window.LawScoringCore350, META = C && C.meta;
let current = null, level = '', unseen = false;
const loaded = {};

function loadSubject(s) {
  return new Promise(resolve => {
    if (C.subjects[s.slug]) return resolve(true);
    if (loaded[s.slug]) return loaded[s.slug].then(resolve);
    loaded[s.slug] = new Promise(res => { const sc = el('script', {src: s.file}); sc.onload = () => res(true); sc.onerror = () => res(false); document.head.appendChild(sc); });
    loaded[s.slug].then(resolve);
  });
}
function addBlock(box, title, text) { if (!text) return; box.appendChild(el('h3', null, title)); box.appendChild(el('p', null, text)); }

function card(t, rounds, scores, noteText) {
  const d = el('details', {class: 'c350-card', id: 'c350-' + t.id});
  const p = progress(t, rounds, scores), sm = el('summary');
  sm.appendChild(el('span', {class: 'c350-id'}, t.id));
  sm.appendChild(el('span', {class: 'c350-title'}, t.title));
  sm.appendChild(el('span', {class: 'c350-badge lv-' + t.level}, t.level));
  if (p.total > 0) sm.appendChild(el('span', {class: 'c350-seen'}, '觀護人歷屆題 ' + p.done + '／' + p.total));
  d.appendChild(sm);
  const b = el('div', {class: 'c350-detail'});
  if (t.status) b.appendChild(el('p', {class: 'c350-status'}, '性質：' + t.status));
  addBlock(b, '核心設問', t.core);
  addBlock(b, '舉一反三', t.ext);
  addBlock(b, '補充練習', t.supp);
  b.appendChild(el('h3', null, '歷屆來源'));
  b.appendChild(el('p', null, '原紀錄：' + t.src));
  if ((t.links || []).length) {
    const ul = el('ul', {class: 'c350-links'});
    for (const l of t.links) { const li = el('li'), a = el('a', {href: href(l.id)}, l.label); li.appendChild(a); li.appendChild(el('span', {class: 'c350-kind'}, KIND[l.kind] + (practiced(l.id, rounds, scores) ? '・已練過' : ''))); ul.appendChild(li); }
    b.appendChild(ul);
    b.appendChild(el('p', {class: 'c350-status'}, '連結由來源標示自動對應，若與原紀錄不符，以原紀錄為準。'));
  }
  if (t.note) { b.appendChild(el('h3', null, '校訂提醒')); b.appendChild(el('p', {class: 'c350-warn'}, t.note)); }
  const subs = mergeSubs(t.subs);
  if (subs.length) {
    b.appendChild(el('h3', null, '既有延伸子題（內容邊界待確認）'));
    const ul = el('ul'); for (const g of subs) ul.appendChild(el('li', null, g.ids.join('、') + '：' + g.text)); b.appendChild(ul);
  }
  d.appendChild(b);
  return d;
}

async function render() {
  const s = META.subjects.find(x => x.code === current), list = $('c350-list');
  list.textContent = '';
  const ok = await loadSubject(s);
  if (!ok) { $('c350-count').textContent = '這一科的資料載入失敗，請重新整理。'; return; }
  const rounds = readJSON(ROUNDS_KEY), scores = readJSON(SCORE_KEY);
  const all = C.subjects[s.slug], shown = filterTopics(all, level, unseen, rounds, scores);
  for (const t of shown) { const li = el('li'); li.appendChild(card(t, rounds, scores)); list.appendChild(li); }
  $('c350-count').textContent = s.name + '：顯示 ' + shown.length + '／' + all.length + ' 個考點（S ' + s.counts.S + '・A ' + s.counts.A + '・B ' + s.counts.B + '）';
  $('c350-subnote').textContent = s.note || '';
  for (const b of $('c350-tabs').children) b.setAttribute('aria-selected', b.dataset.code === current ? 'true' : 'false');
  for (const b of $('c350-levels').children) b.setAttribute('aria-pressed', (b.dataset.lv || '') === level ? 'true' : 'false');
}

function init() {
  if (!META) { $('c350-load').textContent = '核心350的資料沒有載入，請重新整理。'; return; }
  $('c350-intro').textContent = META.intro;
  const more = $('c350-more');
  more.appendChild(el('p', null, META.completeness));
  const ul = el('ul'); for (const u of META.usage) ul.appendChild(el('li', null, u)); more.appendChild(ul);
  if (META.versions && META.versions.length) { more.appendChild(el('p', null, '版本紀錄')); const v = el('ul'); for (const x of META.versions) v.appendChild(el('li', null, x)); more.appendChild(v); }
  for (const s of META.subjects) { const b = el('button', {type: 'button', role: 'tab', 'data-code': s.code, 'aria-selected': 'false'}, s.name); b.addEventListener('click', () => { current = s.code; render(); }); $('c350-tabs').appendChild(b); }
  for (const [lv, label] of [['', '全部'], ['S', 'S 核心'], ['A', 'A 重要'], ['B', 'B 補充']]) { const b = el('button', {type: 'button', 'data-lv': lv, 'aria-pressed': 'false'}, label); b.addEventListener('click', () => { level = lv; render(); }); $('c350-levels').appendChild(b); }
  $('c350-unseen').addEventListener('change', e => { unseen = e.target.checked; render(); });
  current = META.subjects[0].code;
  $('c350-load').hidden = true; $('c350-body').hidden = false;
  render();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
