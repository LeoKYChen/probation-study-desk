#!/usr/bin/env node
/* 把〈核心350〉練習題庫（markdown）轉成網站用的資料檔：law-scoring/core350/index.js 與每科一檔。
   用法：node scripts/build-core350.cjs [來源.md]  （預設 docs/core350/core350-practice-2026-12-04.md）
   歷屆來源會和 law-scoring/data.js 的 553 題對照，對得上的產生連結，對不上的保留文字。
   純轉換，不補寫、不改寫原文；轉換結果由 verification/law-scoring-core350.cjs 核對。 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SRC = process.argv[2] || path.join(ROOT, 'docs/core350/core350-practice-2026-12-04.md');
const OUT = path.join(ROOT, 'law-scoring/core350');

const SUBJECTS = [
  {code: 'CR', slug: 'cr', name: '犯罪學', gpo: '犯罪學'},
  {code: 'JJ', slug: 'jj', name: '少年事件處理法', gpo: '少年事件處理法'},
  {code: 'CL', slug: 'cl', name: '刑法', gpo: '刑法'},
  {code: 'CP', slug: 'cp', name: '刑事訴訟法', gpo: '刑事訴訟法與保安處分執行法'},
  {code: 'SM', slug: 'sm', name: '保安處分執行法', gpo: '刑事訴訟法與保安處分執行法'},
  {code: 'PS', slug: 'ps', name: '心理學', gpo: '心理學'},
  {code: 'CO', slug: 'co', name: '諮商與輔導', gpo: '諮商與輔導'}
];
// 其他類科：標記前綴 → examType；各科目對應的題庫科目名（依序嘗試）
const OTHER = {
  '犯防': {type: '犯罪防治人員預防組', label: '犯防', subj: {CR: ['犯罪學與犯罪預防'], PS: ['心理學'], CO: ['諮商與輔導'], CL: ['刑法與刑事訴訟法'], CP: ['刑法與刑事訴訟法'], SM: ['刑法與刑事訴訟法'], JJ: ['刑法與刑事訴訟法']}},
  '監獄': {type: '監獄官', label: '監獄', subj: {CL: ['刑法與少年事件處理法'], JJ: ['刑法與少年事件處理法'], CP: ['刑法與少年事件處理法'], SM: ['刑法與少年事件處理法'], CR: ['犯罪學與再犯預測'], CO: ['諮商與矯正輔導'], PS: ['諮商與矯正輔導']}},
  '家調': {type: '心理測驗員、心理輔導員、家事調查官', label: '家調', subj: {JJ: ['少年事件處理法', '心理學'], PS: ['心理學', '少年事件處理法'], CO: ['心理學', '少年事件處理法'], CR: ['少年事件處理法', '心理學']}},
  '薦任': {type: '薦任升等（矯正）', label: '薦任', subj: {CL: ['刑法'], PS: ['心理測驗'], CR: ['犯罪學'], CO: ['諮商與輔導']}},
  '監所': {type: '監所管理員', label: '監所', subj: {CR: ['犯罪學概要']}}
};
const NAME_TO_PREFIX = {'監所管理員': '監所', '監獄官': '監獄', '犯罪防治人員': '犯防'};
const REF_NOTE = new Map([['少事', '少年事件處理法'], ['犯罪學', '犯罪學']]);

function loadQuestions() {
  const sb = {window: {}}; vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'law-scoring/data.js'), 'utf8'), sb);
  return sb.window.LawScoringData.questions;
}
const Q = loadQuestions();
const byKey = new Map();
for (const q of Q) byKey.set([q.examType, q.subject, q.year, q.no].join('|'), q);

function parse(md) {
  const lines = md.split('\n'), topics = [], subjectNotes = {}, notes = {};
  let cur = null, field = null, section = null, subj = null, inRemind = false;
  const flush = () => { if (cur) { cur.core = (cur.core || '').trim(); topics.push(cur); cur = null; } };
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    let m;
    if ((m = /^## (.+)$/.exec(line))) { flush(); section = m[1]; subj = SUBJECTS.find(s => section.includes('（' + s.code + '）')) || null; inRemind = section.startsWith('作答後參閱'); field = null; continue; }
    if (inRemind) {
      if ((m = /^- \*\*([A-Z]{2}-\d{3})：\*\*\s*(.+)$/.exec(line))) notes[m[1]] = m[2].trim();
      continue;
    }
    if (subj && (m = /^> (.+)$/.exec(line)) && !cur) { subjectNotes[subj.code] = m[1].trim(); continue; }
    if ((m = /^### ([A-Z]{2})-(\d{3})｜(.+?)〔([SAB])〕\s*$/.exec(line))) {
      flush(); field = null;
      cur = {id: m[1] + '-' + m[2], code: m[1], title: m[3].trim(), level: m[4], subs: []};
      continue;
    }
    if (!cur) continue;
    if ((m = /^\*\*(核心設問|歷屆來源|舉一反三|來源狀態|補充練習)：\*\*\s*(.*)$/.exec(line))) {
      field = {核心設問: 'core', 歷屆來源: 'src', 舉一反三: 'ext', 來源狀態: 'status', 補充練習: 'supp'}[m[1]];
      cur[field] = m[2].trim(); continue;
    }
    if (/^\*\*既有延伸子題（方向）：\*\*/.test(line)) { field = 'subs'; continue; }
    if (field === 'subs' && (m = /^- ([A-Z]{2}-\d{3}[A-Z]?)：(.*)$/.exec(line))) { cur.subs.push({id: m[1], text: m[2].trim()}); continue; }
    if (line.trim() === '' || line === '---') continue;
    if (field && field !== 'subs' && typeof cur[field] === 'string') cur[field] += '\n' + line.trim();
  }
  flush();
  return {topics, subjectNotes, notes};
}

// 歷屆來源 → 連結。回傳 {links:[{id,kind,label}], rest:[無法對上的片段]}
function resolveSource(src, code) {
  const links = [], rest = [], seen = new Set();
  const sub = SUBJECTS.find(s => s.code === code);
  const add = (q, kind, label) => { if (!seen.has(q.id)) { seen.add(q.id); links.push({id: q.id, kind, label}); } };
  const text = (src || '').replace(/（[^）]*）/g, ' ');
  for (const seg of text.split('；')) {
    const s = seg.trim();
    if (!s) continue;
    let m = /^(O-D|O-R|O|D|R)：(.*)$/.exec(s), tag = null, body = s;
    if (m) { tag = m[1]; body = m[2]; }
    else if (/^\d{3}-\d/.test(s) || /與\d{3}-\d/.test(s)) { tag = 'R'; body = s; }
    else { continue; } // E、未恢復具體題號、本設問為E類練習 等
    const kind = tag === 'D' ? 'D' : tag === 'R' ? 'R' : 'O';
    if (kind === 'D' || kind === 'R') {
      // 觀護人題：「少事111-1」「犯罪學115-2」指定了科目；其餘用本考點的科目，跨科時再找唯一的一題
      const hint = (() => { for (const [k, v] of REF_NOTE) if (new RegExp(k + '\\d{3}-\\d').test(body)) return v; return null; })();
      for (const r of body.matchAll(/(\d{3})-(\d)/g)) {
        const y = Number(r[1]), n = Number(r[2]);
        let q = byKey.get(['觀護人', hint || sub.gpo, y, n].join('|'));
        if (!q) {
          const cand = Q.filter(x => x.examType === '觀護人' && x.year === y && x.no === n);
          if (cand.length === 1 && /跨科/.test(body)) q = cand[0];
        }
        if (q) add(q, kind, y + '-' + n + (hint ? '（' + q.subject + '）' : '')); else rest.push(kind + '：' + r[0]);
      }
    } else {
      // 其他類科：後面只有數字的沿用前一個前綴；也有「112年監所管理員第1題」的寫法
      let last = null;
      for (const tok of body.split('、')) {
        let t = tok.trim(), mm;
        if ((mm = /^(\d{3})年(監所管理員|監獄官|犯罪防治人員)第(\d)題/.exec(t))) {
          const pf = NAME_TO_PREFIX[mm[2]]; last = pf;
          const o = OTHER[pf], q = (o.subj[code] || []).map(sj => byKey.get([o.type, sj, Number(mm[1]), Number(mm[3])].join('|'))).find(Boolean) || Q.find(x => x.examType === o.type && x.year === Number(mm[1]) && x.no === Number(mm[3]) && (o.subj[code] || [])[0] === x.subject);
          if (q) add(q, 'O', o.label + mm[1] + '-' + mm[3]); else rest.push('O：' + t);
          continue;
        }
        if ((mm = /^(犯防|監獄|家調|薦任|監所)(\d{3})-(\d)/.exec(t))) { last = mm[1]; t = mm[0]; }
        else if ((mm = /^(\d{3})-(\d)/.exec(t)) && last) { t = last + mm[0]; }
        else continue;
        const pf = /^(犯防|監獄|家調|薦任|監所)/.exec(t)[1], num = /(\d{3})-(\d)/.exec(t), o = OTHER[pf];
        const q = (o.subj[code] || []).map(sj => byKey.get([o.type, sj, Number(num[1]), Number(num[2])].join('|'))).find(Boolean);
        if (q) add(q, 'O', t); else rest.push('O：' + t);
      }
    }
  }
  return {links, rest};
}

function build() {
  const md = fs.readFileSync(SRC, 'utf8');
  const {topics, subjectNotes, notes} = parse(md);
  const usage = [], notice = [], versions = [];
  let sec = null;
  for (const line of md.split('\n')) {
    let m;
    if ((m = /^## (.+)$/.exec(line))) { sec = m[1]; continue; }
    if (/^---$/.test(line)) sec = sec === '七科索引' ? null : sec;
    if (sec === '使用方式' && (m = /^- (.+)$/.exec(line))) usage.push(m[1]);
    if (sec === '來源與版本紀錄' && (m = /^- (.+)$/.exec(line))) versions.push(m[1]);
  }
  const intro = /^> (.+)$/m.exec(md)[1], completeness = /^\*\*完整性說明：\*\*\s*(.+)$/m.exec(md)[1];
  const files = {}, counts = {};
  const out = {};
  for (const t of topics) {
    const {links, rest} = resolveSource(t.src, t.code);
    const o = {id: t.id, title: t.title, level: t.level, core: t.core, src: t.src || '', ext: t.ext || '', status: t.status || '', links};
    if (rest.length) o.unresolved = rest;
    if (t.supp) o.supp = t.supp;
    if (t.subs.length) o.subs = t.subs;
    if (notes[t.id]) o.note = notes[t.id];
    (out[t.code] = out[t.code] || []).push(o);
  }
  for (const s of SUBJECTS) {
    const list = out[s.code] || [];
    counts[s.slug] = {S: list.filter(x => x.level === 'S').length, A: list.filter(x => x.level === 'A').length, B: list.filter(x => x.level === 'B').length};
    const body = '/* 由 scripts/build-core350.cjs 從〈核心350〉轉換，請勿手改。 */\n(window.LawScoringCore350 = window.LawScoringCore350 || {subjects: {}}).subjects.' + s.slug + ' = [\n' + list.map(x => JSON.stringify(x)).join(',\n') + '\n];\n';
    files[s.slug + '.js'] = body;
  }
  const meta = {
    version: '2026-12-04', label: '學習使用版', intro, completeness, usage, versions,
    subjects: SUBJECTS.map(s => ({code: s.code, slug: s.slug, name: s.name, note: subjectNotes[s.code] || '', counts: counts[s.slug], file: 'core350/' + s.slug + '.js'}))
  };
  files['index.js'] = '/* 由 scripts/build-core350.cjs 從〈核心350〉轉換，請勿手改。 */\nwindow.LawScoringCore350 = Object.assign(window.LawScoringCore350 || {subjects: {}}, {meta: ' + JSON.stringify(meta, null, 1) + '});\n';
  return {files, topics: out};
}

if (require.main === module) {
  const {files, topics} = build();
  fs.mkdirSync(OUT, {recursive: true});
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(OUT, name), body);
  const all = Object.values(topics).flat();
  const links = all.reduce((a, t) => { for (const l of t.links) a[l.kind]++; return a; }, {D: 0, R: 0, O: 0});
  console.log('topics', all.length, 'links', JSON.stringify(links), 'unresolved', all.filter(t => t.unresolved).map(t => t.id + ':' + t.unresolved.join('/')).join(' ') || '-');
}
module.exports = {build, parse, resolveSource, SUBJECTS};
