/* 讀書計畫：116 年觀護人在職備考的三個階段、本週清單與檢核點。
   今日題組、模擬題與完整寫題的數字從既有紀錄讀取（只讀不寫）；心理學函授堂數、四科講義重讀與整卷練習在網站外進行，由使用者手動記。
   手動記錄存在 lawScoring.plan.v1（已納入完整備份；不認得的欄位原樣保留，避免舊版頁面存檔時洗掉新欄位）；檢核點日期可以自己往後調，也存在這裡。考試日期讀首頁倒數的設定（psd-home-exam-countdown-v1），沒設定時以 2027-08-14 估。 */
(function () {
'use strict';
const KEY = 'lawScoring.plan.v1';
const EXAM_KEY = 'psd-home-exam-countdown-v1', STUDY30_KEY = 'probation-study30-v251:v1', SCORE_KEY = 'lawScoring.v2';
const START = '2026-11-16', EXAM_GUESS = '2027-08-14', PSYCH_TOTAL = 34;
const PHASES = [
  {n: 1, name: '打底', start: START, end: '2027-02-28', goal: '心理學上完第一遍；刑法、刑訴、犯罪學、諮商重讀；少事法、保安處分開始寫題。', psych: [2, 3], write: 1,
    slots: [['通勤', '今日題組 60 分鐘；其餘做要點卡、考點回想（先做刑法、刑訴、犯罪學、諮商）。做完可以休息，不必塞滿。'], ['平日晚上 1 小時', '週一刑法、週二刑訴、週三犯罪學、週四諮商：重讀函授講義，讀一章就寫那一章的題。週五完整寫 1 題（少事法或保安處分）。'], ['假日', '心理學函授 2 到 3 堂，上課前先翻前一堂講義；有餘力再完整寫 1 題。']],
    notes: ['心理學的考古題先當教材讀：輪到時直接翻開看評分要點，自評按「沒抓到」。', '刑法、刑訴以現行條文為準，舊筆記不直接沿用。']},
  {n: 2, name: '穩固', start: '2027-03-01', end: '2027-06-13', goal: '六科都以寫題為主；完成四科重讀；開始整卷練習。', psych: null, write: 6,
    slots: [['通勤', '今日題組（第 2 輪起每天題數增加）；要點卡、考點回想六科都做。'], ['平日晚上 1 小時', '週一到週四繼續完成四科重讀（4 月底前讀完）；讀完的科目改成每晚完整寫 1 題並訂正。'], ['假日', '每天完整寫 2 到 3 題並訂正；心理學講義讀第二遍；5 月起每兩週一次整卷限時（一科 4 題）。']],
    notes: ['開始累積「沒抓到」的題，作為衝刺期的複習清單。', '共同科目每週固定一個時段：法學知識選擇題、英文閱讀。']},
  {n: 3, name: '衝刺', start: '2027-06-14', end: null, goal: '把會的寫穩，把常錯的補起來，不再開新教材。', psych: null, write: 4,
    slots: [['通勤', '只做「沒抓到／抓到一半」的題與到期的卡片。'], ['平日晚上 1 小時', '一天一科，讀自己的錯題與重點整理的「優先複習」。'], ['假日', '整卷限時，每個假日至少一科；訂正後把漏掉的要點補到講義上。']],
    notes: ['考前 4 週核對一次修法（刑法、刑訴、少事法、保安處分執行法）。', '考前 2 週不再寫新題，只看錯題與講義上的註記。']}
];
// 四科講義重讀的計畫週次（與三個階段表一致）；只用來把舊的「每週打勾」紀錄轉成每一單元的紀錄。
const REREAD_PLAN = {criminal: {weeks: 4, start: '2026-11-16', end: '2026-12-13'}, procedure: {weeks: 4, start: '2026-12-14', end: '2027-01-10'}, criminology: {weeks: 3, start: '2027-01-11', end: '2027-01-31'}, counseling: {weeks: 3, start: '2027-02-01', end: '2027-02-21'}};
const REREAD = [['criminal', '刑法'], ['procedure', '刑事訴訟法'], ['criminology', '犯罪學'], ['counseling', '諮商與輔導']];
const PAPERS = [['juvenile', '少年事件處理法'], ['criminal', '刑法'], ['procedure', '刑訴與保安處分'], ['criminology', '犯罪學'], ['psychology', '心理學'], ['counseling', '諮商與輔導']];
const CHECKPOINTS = [
  {date: '2026-12-13', fallback: '假日先保心理學，今日題組每天降為 3 題。'},
  {date: '2027-01-10', fallback: '過年連假補心理學；四科改成只讀「重點整理」對應的章節。'},
  {date: '2027-02-28', fallback: '穩固期前三週的假日仍先上完心理學。'},
  {date: '2027-04-30', fallback: '沒讀完的章節改用寫題帶讀。'},
  {date: '2027-06-13', fallback: '衝刺期的假日全部排整卷。'}
];

/* ---------- 日期 ---------- */
function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function parseDay(day) { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d); }
function validDay(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(parseDay(s)) === s; }
function addDays(day, n) { const d = parseDay(day); d.setDate(d.getDate() + n); return ymd(d); }
function diffDays(a, b) { return Math.round((parseDay(a) - parseDay(b)) / 86400000); }
function monday(day) { return addDays(day, -((parseDay(day).getDay() + 6) % 7)); } // 一週從週一到週日
function fmtDay(day) { const [, m, d] = day.split('-'); return Number(m) + '/' + Number(d); }
function phaseOf(day) { let p = PHASES[0]; for (const x of PHASES) if (day >= x.start) p = x; return p; }
function weekNo(day) { return Math.floor(diffDays(monday(day), monday(START)) / 7) + 1; }
function examDate(raw) { return raw && typeof raw === 'object' && validDay(raw.date) ? {date: raw.date, set: true} : {date: EXAM_GUESS, set: false}; }

/* ---------- 手動記錄：lecture:psych → {n}；week:<週一日期> → {psych, read:{科目:true}}；done:reread、done:paper → {科目:true}；checkpoints → {序號:日期} ---------- */
function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
function flags(x, ids) { const o = {}; if (isObj(x)) for (const id of ids) if (x[id] === true) o[id] = true; return o; }
const RID = REREAD.map(x => x[0]), PID = PAPERS.map(x => x[0]);
function normalize(raw) {
  const out = {psych: 0, weeks: {}, reread: {}, paper: {}, cps: {}, extra: {}, subj: null};
  if (!isObj(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!isObj(v)) continue;
    if (k === 'lecture:psych') { if (Number.isInteger(v.n)) out.psych = Math.max(0, Math.min(PSYCH_TOTAL, v.n)); }
    else if (k === 'subjects') { const l = normSubjects(v); if (l) out.subj = l; }
    else if (k === 'done:reread') out.reread = flags(v, RID);
    else if (k === 'done:paper') out.paper = flags(v, PID);
    else if (k === 'checkpoints') { for (const [i, d] of Object.entries(v)) if (/^[0-9]$/.test(i) && Number(i) < CHECKPOINTS.length && validDay(d) && d !== CHECKPOINTS[i].date) out.cps[i] = d; }
    else if (k.startsWith('week:') && validDay(k.slice(5))) {
      const w = {psych: Number.isInteger(v.psych) && v.psych > 0 ? Math.min(PSYCH_TOTAL, v.psych) : 0, read: flags(v.read, RID)};
      if (w.psych || Object.keys(w.read).length) out.weeks[k.slice(5)] = w;
    }
    else if (!k.startsWith('week:')) out.extra[k] = v; // 不認得的欄位（較新版本寫入的）原樣保留
  }
  return out.subj ? applyDerived(out) : out; // 有科目資料時，堂數、每週紀錄、讀完旗標都由科目資料算出
}
function pack(st) {
  const out = {};
  if (st.psych) out['lecture:psych'] = {n: st.psych};
  if (Object.keys(st.reread).length) out['done:reread'] = st.reread;
  if (Object.keys(st.paper).length) out['done:paper'] = st.paper;
  if (st.cps && Object.keys(st.cps).length) out.checkpoints = st.cps;
  for (const [d, w] of Object.entries(st.weeks)) if (w.psych || Object.keys(w.read).length) out['week:' + d] = w.psych ? {psych: w.psych, read: w.read} : {read: w.read};
  if (st.subj) out.subjects = {list: st.subj.map(s => ({id: s.id, name: s.name, kind: s.kind, hours: s.hours, goal: s.goal, units: s.units.map(u => { const o = {}; if (u.d) o.d = u.d; if (u.x) o.x = u.x; if (u.h) o.h = u.h; if (u.n) o.n = u.n; return o; })}))};
  for (const [k, v] of Object.entries(st.extra || {})) if (!(k in out)) out[k] = v;
  return out;
}
function weekOf(st, day) { return st.weeks[monday(day)] || {psych: 0, read: {}}; }
function withWeek(st, day, w) { return Object.assign({}, st, {weeks: Object.assign({}, st.weeks, {[monday(day)]: w})}); }
// 心理學堂數加減：總數限制在 0 到 34；本週的堂數跟著加減（不低於 0）。
function bumpPsych(st, day, delta) {
  const n = Math.max(0, Math.min(ptotal(st), st.psych + delta)); if (n === st.psych) return st;
  const w = weekOf(st, day), next = withWeek(st, day, {psych: Math.max(0, w.psych + (n - st.psych)), read: w.read});
  next.psych = n; return next;
}
function toggle(map, id, on) { const o = Object.assign({}, map); if (on) o[id] = true; else delete o[id]; return o; }
function setRead(st, day, id, on) { const w = weekOf(st, day); return withWeek(st, day, {psych: w.psych, read: toggle(w.read, id, on)}); }
function setReread(st, id, on) { return Object.assign({}, st, {reread: toggle(st.reread, id, on)}); }
function setPaper(st, id, on) { return Object.assign({}, st, {paper: toggle(st.paper, id, on)}); }
// 檢核點日期：可自己調；date 為空或等於原日期時恢復原日期。
function cpDate(st, i) { return st && st.cps && validDay(st.cps[i]) ? st.cps[i] : CHECKPOINTS[i].date; }
function setCheckpoint(st, i, date) {
  if (!(i >= 0 && i < CHECKPOINTS.length) || (date && !validDay(date))) return st;
  const cps = Object.assign({}, st.cps || {});
  if (!date || date === CHECKPOINTS[i].date) delete cps[i]; else cps[i] = date;
  return Object.assign({}, st, {cps});
}
function readWeeks(st, id) { return Object.values(st.weeks).filter(w => w.read[id]).length; }

/* ---------- 從既有紀錄讀數字（只讀） ---------- */
// 新版完整寫題只計一般30分鐘完成且有完整答案草稿的紀錄；舊日期仍沿用原代理指標，另加申論評分參考作答歷程。
function writesInWeek(study30, scoreStore, day) {
  const a = monday(day), b = addDays(a, 6), inWeek = d => typeof d === 'string' && d >= a && d <= b;
  let n = 0;
  const sessions = isObj(study30) && isObj(study30.sessions) ? study30.sessions : {};
  for (const [d, s] of Object.entries(sessions)) {
    if(!inWeek(d)||!isObj(s))continue;
    const seen=new Set();
    if(!s.coreSubject&&(s.finished===true||!!s.rating)){n++;if(s.questionId)seen.add(s.questionId);}
    for(const a of [s,...(Array.isArray(s.repeatAttempts)?s.repeatAttempts:[])]){
      if(!isObj(a)||!a.coreSubject||String(a.mode)!=='30'||a.practiceMode==='structure'||a.finished!==true||!a.questionId||seen.has(a.questionId))continue;
      if(!String(a.essayDrafts?.[a.questionId]?.fullAnswer||'').trim())continue;
      seen.add(a.questionId);n++;
    }
  }
  if (isObj(scoreStore)) for (const s of Object.values(scoreStore)) if (isObj(s) && Array.isArray(s.history)) n += s.history.filter(h => isObj(h) && inWeek(h.d)).length;
  return n;
}
// 今日題組在某一週的完成數（題目與模擬題分開算）與目前進度。RD、roundState 沒有時回傳 null。
function roundsInWeek(RD, questions, roundState, day, exam) {
  if (!RD || !roundState) return null;
  const a = monday(day), b = addDays(a, 6), ids = new Set(questions.map(q => q.id));
  let done = 0, mock = 0;
  for (const [k, v] of Object.entries(roundState.items)) { const n = v.done.filter(x => x.d >= a && x.d <= b).length; if (k.startsWith(RD.MOCK)) mock += n; else if (ids.has(k)) done += n; }
  const p = RD.plan(questions, roundState, day, 0, exam), perDay = p.perDay;
  return {done, mock, target: p.finished ? 0 : perDay * 6, perDay, finish: p.finish, late: p.late, round: p.round, roundDone: p.roundDone, roundTotal: p.roundTotal, finished: p.finished};
}
// 本週清單。env：{state, today, RD, questions, roundState, study30, scoreStore}
function weekStats(env) {
  const ph = phaseOf(env.today), w = weekOf(env.state, env.today);
  return {phase: ph, week: weekNo(env.today), monday: monday(env.today), sunday: addDays(monday(env.today), 6),
    rounds: roundsInWeek(env.RD, env.questions || [], env.roundState, env.today, env.exam),
    write: {done: writesInWeek(env.study30, env.scoreStore, env.today), target: ph.write},
    psych: {week: w.psych, total: env.state.psych, of: ptotal(env.state), target: env.state.psych >= ptotal(env.state) ? null : ph.psych || [1, 2]},
    read: REREAD.map(([id, name]) => ({id, name, week: !!w.read[id], done: !!env.state.reread[id], weeks: readWeeks(env.state, id)}))};
}
// 五個檢核點與狀態：done（都達到）、late（日期已過仍未達到）、todo（還沒到）。
function checkpoints(env) {
  const st = env.state, r = roundsInWeek(env.RD, env.questions || [], env.roundState, env.today, env.exam);
  const d3 = cpDate(st, 3), wDay = env.today < d3 ? env.today : d3;
  const rereadDone = RID.filter(id => st.reread[id]).length, papers = PID.filter(id => st.paper[id]).length;
  const items = [
    [{label: '心理學函授至少 10 堂', ok: st.psych >= 10, detail: st.psych + ' 堂'}, {label: '今日題組照目前每天題數，預計考前跑完', ok: !!r && (r.finished || !r.late), detail: r ? (r.finished ? '已跑完' : r.finish ? '預計 ' + fmtDay(r.finish) : '—') : '讀不到'}],
    [{label: '心理學函授至少 20 堂', ok: st.psych >= 20, detail: st.psych + ' 堂'}, st.frac ? {label: '四科講義各讀了至少三分之一', ok: RID.every(id => st.reread[id] || st.frac[id] >= 1 / 3), detail: REREAD.map(([id, n]) => n + ' ' + (st.reread[id] ? '讀完' : st.frac[id] ? Math.round(st.frac[id] * 100) + '%' : '未設定或未開始')).join('、')} : {label: '四科講義各讀了至少 6 週（約三分之一）', ok: RID.every(id => st.reread[id] || readWeeks(st, id) >= 6), detail: REREAD.map(([id, n]) => n + ' ' + (st.reread[id] ? '讀完' : readWeeks(st, id) + ' 週')).join('、')}],
    [{label: '心理學函授 ' + ptotal(st) + ' 堂上完', ok: st.psych >= ptotal(st), detail: st.psych + '／' + ptotal(st) + ' 堂'}, {label: '今日題組第 1 輪過半', ok: !!r && (r.round > 1 || r.finished || r.roundDone * 2 >= r.roundTotal), detail: r ? (r.round > 1 || r.finished ? '第 1 輪已完成' : r.roundDone + '／' + r.roundTotal) : '讀不到'}],
    [{label: '四科講義重讀完成', ok: rereadDone === RID.length, detail: rereadDone + '／' + RID.length + ' 科'}, {label: '一週完整寫題至少 6 題', ok: writesInWeek(env.study30, env.scoreStore, wDay) >= 6, detail: '該週 ' + writesInWeek(env.study30, env.scoreStore, wDay) + ' 題'}],
    [{label: '六科各做過一次整卷限時', ok: papers === PID.length, detail: papers + '／' + PID.length + ' 科'}]
  ];
  return CHECKPOINTS.map((c, i) => { const ok = items[i].every(x => x.ok), date = cpDate(st, i); return {i, date, original: c.date, moved: date !== c.date, fallback: c.fallback, items: items[i], status: ok ? 'done' : env.today > date ? 'late' : 'todo', days: diffDays(date, env.today)}; });
}
/* ---------- 科目與每一單元（函授的堂、講義的章）：自己設定、自己排日期 ----------
   科目資料存在 subjects.list；沒存過時，用舊的心理學堂數與四科重讀紀錄換算成預設的七科（只在記憶體，存檔時才寫入）。
   每個單元 {d: 排定日, x: 完成日, h: 這個單元的小時數（0＝用科目預設）, n: 備註}。有科目資料之後，st.psych、st.weeks、st.reread 由它算出，供檢核點與今日清單沿用。 */
const KINDS = {lecture: {name: '函授', unit: '堂', hours: 3}, handout: {name: '講義', unit: '章', hours: 1}};
const DEFAULT_SUBJECTS = [['criminal', '刑法', 'handout'], ['procedure', '刑事訴訟法', 'handout'], ['psychology', '心理學', 'lecture'], ['security', '保安處分執行法', 'handout'], ['criminology', '犯罪學', 'handout'], ['counseling', '諮商與輔導', 'handout'], ['juvenile', '少年事件處理法', 'handout']];
const MAX_UNITS = 200, MAX_SUBJECTS = 30;
function cleanHours(v, fb) { const n = Number(v); return Number.isFinite(n) && n > 0 && n <= 12 ? Math.round(n * 10) / 10 : fb; }
function cleanUnit(u) { u = isObj(u) ? u : {}; return {d: validDay(u.d) ? u.d : '', x: validDay(u.x) ? u.x : '', h: cleanHours(u.h, 0), n: typeof u.n === 'string' ? u.n.slice(0, 60) : ''}; }
function normSubjects(raw) {
  if (!isObj(raw) || !Array.isArray(raw.list)) return null;
  const seen = new Set(), list = [];
  for (const s of raw.list.slice(0, MAX_SUBJECTS)) {
    if (!isObj(s) || typeof s.id !== 'string' || !/^[a-z0-9_-]{1,24}$/.test(s.id) || seen.has(s.id)) continue;
    const name = typeof s.name === 'string' ? s.name.trim().slice(0, 20) : ''; if (!name) continue;
    const kind = KINDS[s.kind] ? s.kind : 'handout'; seen.add(s.id);
    list.push({id: s.id, name, kind, hours: cleanHours(s.hours, KINDS[kind].hours), goal: validDay(s.goal) ? s.goal : '', units: (Array.isArray(s.units) ? s.units.slice(0, MAX_UNITS) : []).map(cleanUnit)});
  }
  return list;
}
function ptotal(st) { return st && st.psychTotal ? st.psychTotal : PSYCH_TOTAL; }
function legacySubjects(st) {
  const wk = Object.keys(st.weeks).sort();
  return DEFAULT_SUBJECTS.map(([id, name, kind]) => {
    const s = {id, name, kind, hours: KINDS[kind].hours, goal: '', units: []};
    if (id === 'psychology') {
      s.goal = cpDate(st, 2); const dates = [];
      for (const k of wk) for (let i = 0; i < st.weeks[k].psych && dates.length < st.psych; i++) dates.push(k);
      while (dates.length < st.psych) dates.push(START);
      s.units = Array.from({length: PSYCH_TOTAL}, (_, i) => ({d: '', x: dates[i] || '', h: 0, n: ''}));
    } else if (REREAD_PLAN[id] && (st.reread[id] || readWeeks(st, id))) {
      const pl = REREAD_PLAN[id], rw = wk.filter(k => st.weeks[k].read[id]);
      s.units = Array.from({length: pl.weeks}, (_, i) => ({d: '', x: st.reread[id] ? (rw[i] || addDays(pl.start, 7 * i)) : (rw[i] || ''), h: 0, n: ''}));
    }
    return s;
  });
}
function subjectsOf(st) { return st.subj || legacySubjects(st); }
function applyDerived(st) {
  const weeks = {}, reread = {}, frac = {}, wk = d => weeks[monday(d)] || (weeks[monday(d)] = {psych: 0, read: {}});
  let psych = 0; const psy = st.subj.find(s => s.id === 'psychology');
  if (psy) for (const u of psy.units) if (u.x) { psych++; wk(u.x).psych++; }
  for (const s of st.subj) if (REREAD_PLAN[s.id]) {
    const dn = s.units.filter(u => u.x); for (const u of dn) wk(u.x).read[s.id] = true;
    frac[s.id] = s.units.length ? dn.length / s.units.length : 0; if (s.units.length && dn.length === s.units.length) reread[s.id] = true;
  }
  return Object.assign({}, st, {psych, weeks, reread, frac, psychTotal: psy && psy.units.length ? psy.units.length : 0});
}
function setSubjects(st, list) { return applyDerived(Object.assign({}, st, {subj: list})); }
function cloneList(st) { return subjectsOf(st).map(s => Object.assign({}, s, {units: s.units.map(u => Object.assign({}, u))})); }
function editSubject(st, id, fn) { const list = cloneList(st), s = list.find(x => x.id === id); if (!s) return st; return fn(s, list) === false ? st : setSubjects(st, list); }
function addSubject(st, name, kind) {
  name = String(name || '').trim().slice(0, 20); const list = cloneList(st); if (!name || list.length >= MAX_SUBJECTS) return st;
  let n = 1; while (list.some(s => s.id === 'c' + n)) n++;
  kind = KINDS[kind] ? kind : 'handout'; list.push({id: 'c' + n, name, kind, hours: KINDS[kind].hours, goal: '', units: []}); return setSubjects(st, list);
}
// patch：name、kind、hours、goal（空字串清除）。壞的值略過。
function updateSubject(st, id, p) {
  return editSubject(st, id, s => {
    if (typeof p.name === 'string' && p.name.trim()) s.name = p.name.trim().slice(0, 20);
    if (KINDS[p.kind]) s.kind = p.kind;
    if (p.hours !== undefined) s.hours = cleanHours(p.hours, s.hours);
    if (p.goal === '') s.goal = ''; else if (validDay(p.goal)) s.goal = p.goal;
  });
}
function removeSubject(st, id) { const list = cloneList(st).filter(s => s.id !== id); return list.length === subjectsOf(st).length ? st : setSubjects(st, list); }
// 改總數：增加時補空白單元；減少時只能刪最後面還沒上的，會刪到已上的就不動（回傳同一個物件）。
function setUnitCount(st, id, n) {
  if (!Number.isInteger(n) || n < 0 || n > MAX_UNITS) return st;
  return editSubject(st, id, s => {
    if (n === s.units.length) return false;
    if (n > s.units.length) { while (s.units.length < n) s.units.push({d: '', x: '', h: 0, n: ''}); return; }
    if (s.units.slice(n).some(u => u.x)) return false; s.units.length = n;
  });
}
function setUnit(st, id, i, p) {
  return editSubject(st, id, s => {
    const u = s.units[i]; if (!u) return false;
    if (p.d !== undefined) u.d = validDay(p.d) ? p.d : ''; if (p.x !== undefined) u.x = validDay(p.x) ? p.x : '';
    if (p.h !== undefined) u.h = cleanHours(p.h, 0); if (typeof p.n === 'string') u.n = p.n.slice(0, 60);
  });
}
function doneUnit(st, id, i, day) { return setUnit(st, id, i, {x: day}); }
function undoUnit(st, id, i) { return setUnit(st, id, i, {x: ''}); }
function completeNext(st, id, day) { const s = subjectsOf(st).find(x => x.id === id), i = s ? s.units.findIndex(u => !u.x) : -1; return i < 0 ? st : doneUnit(st, id, i, day); }
function undoLast(st, id) {
  const s = subjectsOf(st).find(x => x.id === id); if (!s) return st; let best = -1;
  s.units.forEach((u, i) => { if (u.x && (best < 0 || u.x >= s.units[best].x)) best = i; });
  return best < 0 ? st : undoUnit(st, id, best);
}
// 一鍵排程：把還沒上的單元，從 start 起依序排到所選的星期（0＝週日）每天 perDay 個。已上的不動。
function autoSchedule(st, id, o) {
  if (!o || !validDay(o.start)) return st;
  const days = (o.days || []).filter(d => Number.isInteger(d) && d >= 0 && d <= 6), per = Math.floor(Number(o.perDay));
  if (!days.length || !(per >= 1 && per <= 20)) return st;
  return editSubject(st, id, s => {
    let day = o.start, used = 0, guard = 0;
    for (const u of s.units) {
      if (u.x) continue;
      while (!days.includes(parseDay(day).getDay()) || used >= per) { day = addDays(day, 1); used = 0; if (++guard > 5000) return false; }
      u.d = day; used++;
    }
  });
}
// 順延：第 from 個（從 0 算）起、還沒上且有排日期的單元，日期加 days 天（可為負）。
function shiftUnits(st, id, from, days) {
  if (!Number.isInteger(from) || from < 0 || !Number.isInteger(days) || !days || Math.abs(days) > 365) return st;
  return editSubject(st, id, s => { let n = 0; s.units.forEach((u, i) => { if (i >= from && !u.x && u.d) { u.d = addDays(u.d, days); n++; } }); return n ? undefined : false; });
}
// 某一天排定或完成的單元（今天分頁用）。
function unitsOn(st, day) {
  const out = [];
  for (const s of subjectsOf(st)) s.units.forEach((u, i) => { if (u.d === day || u.x === day) out.push({id: s.id, name: s.name, kind: s.kind, i, d: u.d, x: u.x, done: !!u.x, hours: u.h || s.hours}); });
  return out;
}
// 一科的進度：完成、剩餘、時數、最近 3 週速度、預估完成日（有速度用速度，沒有就用排程最後一個單元）、和目標日的比較。
function subjectStats(s, today) {
  const total = s.units.length, hOf = u => u.h || s.hours, sum = a => Math.round(a.reduce((t, u) => t + hOf(u), 0) * 10) / 10;
  const doneU = s.units.filter(u => u.x), undone = s.units.filter(u => !u.x), left = undone.length;
  const mon = monday(today), n = Math.min(3, Math.max(1, weekNo(today)));
  const recent = doneU.filter(u => u.x >= addDays(mon, -14) && u.x <= today).length, pace = Math.round(recent / n * 10) / 10;
  const week = doneU.filter(u => u.x >= mon && u.x <= addDays(mon, 6)).length;
  const sched = undone.filter(u => u.d), allSched = left > 0 && sched.length === left;
  const lastSched = allSched ? sched.map(u => u.d).sort().pop() : null, next = sched.map(u => u.d).filter(d => d >= today).sort()[0] || null, overdue = sched.filter(u => u.d < today).length;
  const paceFinish = recent > 0 && left > 0 ? addDays(today, Math.ceil(left / (recent / n) * 7)) : null;
  const finish = paceFinish || lastSched, basis = paceFinish ? 'pace' : lastSched ? 'schedule' : null, goal = s.goal || '', daysLeft = goal ? diffDays(goal, today) : null;
  let status = 'stalled', lateWeeks = 0;
  if (!total) status = 'unset'; else if (!left) status = 'done'; else if (goal && daysLeft < 0) status = 'overdue';
  else if (finish) { status = !goal ? 'nogoal' : finish <= goal ? 'ok' : 'late'; if (status === 'late') lateWeeks = Math.ceil(diffDays(finish, goal) / 7); }
  const need = status !== 'done' && left > 0 && goal && daysLeft > 0 ? Math.ceil(left / (daysLeft / 7) * 10) / 10 : null;
  return {total, done: doneU.length, left, doneH: sum(doneU), leftH: sum(undone), week, pace, finish, basis, goal, daysLeft, status, lateWeeks, need, next, overdue, lastSched, pct: total ? Math.round(doneU.length / total * 100) : 0};
}
// 全部科目合計：以每個單元的小時數加權。目標日取各科目標日中最晚的；預估完成日依最近 3 週完成的小時數。
function overall(st, today) {
  const list = subjectsOf(st), stats = list.map(s => subjectStats(s, today)), active = stats.filter(x => x.total > 0);
  const doneH = Math.round(active.reduce((t, x) => t + x.doneH, 0) * 10) / 10, leftH = Math.round(active.reduce((t, x) => t + x.leftH, 0) * 10) / 10, totalH = Math.round((doneH + leftH) * 10) / 10;
  const mon = monday(today), n = Math.min(3, Math.max(1, weekNo(today)));
  let recentH = 0; list.forEach(s => s.units.forEach(u => { if (u.x && u.x >= addDays(mon, -14) && u.x <= today) recentH += u.h || s.hours; }));
  const left = active.reduce((t, x) => t + x.left, 0), goals = list.filter((s, i) => s.goal && stats[i].left > 0).map(s => s.goal).sort(), goal = goals.length ? goals[goals.length - 1] : '';
  const finish = left > 0 && recentH > 0 ? addDays(today, Math.ceil(leftH / (recentH / n) * 7)) : null;
  const daysLeft = goal ? diffDays(goal, today) : null;
  return {subjects: active.length, total: active.reduce((t, x) => t + x.total, 0), done: active.reduce((t, x) => t + x.done, 0), left, doneH, leftH, totalH, pct: totalH ? Math.round(doneH / totalH * 100) : 0,
    week: active.reduce((t, x) => t + x.week, 0), weekH: Math.round(recentH / n * 10) / 10, goal, daysLeft, finish, status: !active.length ? 'unset' : !left ? 'done' : !goal ? (finish ? 'nogoal' : 'stalled') : daysLeft < 0 ? 'overdue' : !finish ? 'stalled' : finish <= goal ? 'ok' : 'late'};
}
// 今日清單用的一行摘要。
function summary(state, today) {
  const ph = phaseOf(today), next = CHECKPOINTS.map((c, i) => cpDate(state, i)).filter(d => d >= today).sort()[0];
  return {phase: ph.name, week: weekNo(today), started: today >= START, psych: state.psych, psychTotal: ptotal(state), next: next || null};
}

window.LawScoringStudyPlan = {KEY, START, EXAM_GUESS, PSYCH_TOTAL, PHASES, REREAD, PAPERS, CHECKPOINTS, monday, weekNo, phaseOf, examDate, diffDays, normalize, pack, bumpPsych, setRead, setReread, setPaper, cpDate, setCheckpoint, readWeeks, writesInWeek, roundsInWeek, weekStats, checkpoints, KINDS, subjectsOf, setSubjects, addSubject, updateSubject, removeSubject, setUnitCount, setUnit, doneUnit, undoUnit, completeNext, undoLast, autoSchedule, shiftUnits, unitsOn, subjectStats, overall, summary,
  read() { try { return normalize(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return normalize(null); } }};
if (typeof document === 'undefined' || !document.getElementById('plan-root')) return;

/* ====================== 畫面 ====================== */
const DATA = window.LawScoringData, RD = window.LawScoringRounds;
const $ = id => document.getElementById(id);
function el(tag, attrs, text) { const n = document.createElement(tag); for (const k in (attrs || {})) { if (k === 'class') n.className = attrs[k]; else n.setAttribute(k, attrs[k]); } if (text != null) n.textContent = text; return n; }
function readJSON(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
let today = ymd(new Date()), state = window.LawScoringStudyPlan.read();
function save(next, msg, where) {
  const out = $(where || 'pl-status'); $('pl-status').textContent = ''; $('pl-cp-status').textContent = ''; $('pl-pg-status').textContent = ''; $('pl-td-status').textContent = '';
  try { localStorage.setItem(KEY, JSON.stringify(pack(next))); } catch (e) { out.textContent = '目前瀏覽器無法保存，這次的更動沒有記錄。'; render(); return; }
  state = next; out.textContent = msg || '已記錄。'; render();
}
function env() { return {state, today, RD, exam: examDate(readJSON(EXAM_KEY)).date, questions: DATA ? DATA.questions : [], roundState: RD ? RD.read() : null, study30: readJSON(STUDY30_KEY), scoreStore: readJSON(SCORE_KEY)}; }
function row(host, title, value, cls) { const li = el('li', cls ? {class: cls} : null); li.appendChild(el('strong', null, title)); li.appendChild(el('span', {class: 'pl-val'}, value)); host.appendChild(li); return li; }
function check(id, label, on, fn) { const l = el('label', {class: 'pl-check'}), c = el('input', {type: 'checkbox', id}); c.checked = on; c.addEventListener('change', () => fn(c.checked)); l.appendChild(c); l.appendChild(el('span', null, label)); return l; }

function renderHead(s) {
  const ex = examDate(readJSON(EXAM_KEY)), left = diffDays(ex.date, today), cps = checkpoints(env()), next = cps.filter(c => c.days >= 0).sort((a, b) => a.days - b.days)[0];
  $('pl-phase').textContent = today < START ? s.phase.name + '期・' + fmtDay(START) + ' 開始' : s.phase.name + '期・第 ' + s.week + ' 週';
  $('pl-goal').textContent = s.phase.goal;
  const chips = $('pl-chips'); chips.textContent = '';
  chips.appendChild(el('span', {class: 'rd-chip'}, left >= 0 ? '距離考試 ' + left + ' 天' : '考試已過 ' + (-left) + ' 天'));
  if (next) chips.appendChild(el('span', {class: 'rd-chip'}, '下個檢核點 ' + fmtDay(next.date) + '（' + next.days + ' 天後）'));
  chips.appendChild(el('span', {class: 'rd-chip'}, '本週 ' + fmtDay(s.monday) + '–' + fmtDay(s.sunday)));
  $('pl-exam-note').textContent = ex.set ? '考試日期取自首頁倒數的設定（' + ex.date + '）。' : '考試日期還沒設定，先以 ' + EXAM_GUESS + ' 估算；公告後到首頁的倒數設定填入實際日期。';
}
function renderWeek(s) {
  const ul = $('pl-week'); ul.textContent = '';
  const r = s.rounds;
  if (r) {
    const li = row(ul, '今日題組', r.finished ? '五輪都跑完了' : '本週 ' + r.done + '／' + r.target + ' 題（每天 ' + r.perDay + ' 題）' + (r.late ? '・照這個題數會超過考期' : ''), r.late ? 'is-late' : '');
    li.appendChild(el('a', {href: 'rounds.html'}, '去練'));
    row(ul, '模擬題', '本週 ' + r.mock + '／7 題');
  } else row(ul, '今日題組', '讀不到紀錄');
  const w = row(ul, '完整寫題', '本週 ' + s.write.done + ' 題（目標 ' + s.write.target + ' 題）');
  w.appendChild(el('a', {href: '../professional/'}, '每日30分鐘'));
  // 各科本週完成：由「進度」分頁的科目資料算出
  let shown = 0;
  for (const sj of subjectsOf(state)) { const t = subjectStats(sj, today); if (!t.total) continue; shown++; row(ul, sj.name, '本週完成 ' + t.week + ' ' + KINDS[sj.kind].unit + '・共 ' + t.done + '／' + t.total + ' ' + KINDS[sj.kind].unit); }
  if (!shown) ul.appendChild(el('li', {class: 'small muted'}, '還沒有科目設定堂數或章數；到「進度」分頁各科的「設定」填寫後，這裡會顯示本週完成。'));
}
function renderPhases(s) {
  const host = $('pl-phases'); if (host.dataset.phase === String(s.phase.n)) return; // 階段沒變就不重畫，保留展開狀態
  host.dataset.phase = String(s.phase.n); host.textContent = '';
  PHASES.forEach(p => {
    const now = p.n === s.phase.n, det = el('details', {class: 'pl-phase' + (now ? ' is-now' : '')}); if (now) det.open = true;
    det.appendChild(el('summary', null, p.name + '期（' + fmtDay(p.start) + '–' + (p.end ? fmtDay(p.end) : '考前') + '）' + (now ? '・現在' : '')));
    const body = el('div', {class: 'pl-phase-body'}); body.appendChild(el('p', null, p.goal));
    const dl = el('dl'); p.slots.forEach(([t, d]) => { dl.appendChild(el('dt', null, t)); dl.appendChild(el('dd', null, d)); }); body.appendChild(dl);
    const ul = el('ul', {class: 'small muted'}); p.notes.forEach(n => ul.appendChild(el('li', null, n))); body.appendChild(ul);
    det.appendChild(body); host.appendChild(det);
  });
}
function renderCheckpoints() {
  const host = $('pl-cps'); host.textContent = '';
  const LABEL = {done: '已達到', late: '未達到', todo: '進行中'};
  checkpoints(env()).forEach((c, i) => {
    const li = el('li', {class: 'pl-cp is-' + c.status});
    const head = el('p', {class: 'pl-cp-head'}); head.appendChild(el('strong', null, fmtDay(c.date))); head.appendChild(el('span', {class: 'pl-badge'}, LABEL[c.status] + (c.status === 'todo' && c.days >= 0 ? '・還有 ' + c.days + ' 天' : ''))); li.appendChild(head);
    const ul = el('ul'); c.items.forEach(x => ul.appendChild(el('li', {class: x.ok ? 'is-ok' : ''}, (x.ok ? '✓ ' : '・') + x.label + '（' + x.detail + '）'))); li.appendChild(ul);
    if (i === CHECKPOINTS.length - 1) { const g = el('div', {class: 'pl-papers', role: 'group', 'aria-label': '已做過整卷限時的科目'}); PAPERS.forEach(([id, name]) => g.appendChild(check('pl-paper-' + id, name, !!state.paper[id], on => save(setPaper(state, id, on))))); li.appendChild(g); }
    if (c.status === 'late') li.appendChild(el('p', {class: 'pl-fallback'}, '調整：' + c.fallback + '也可以把這個檢核點往後調。'));
    else if (c.status === 'todo') li.appendChild(el('p', {class: 'small muted'}, '沒達到時：' + c.fallback));
    if (c.moved) li.appendChild(el('p', {class: 'small muted'}, '原訂 ' + fmtDay(c.original) + '，已改到 ' + fmtDay(c.date) + '。'));
    li.appendChild(cpForm(c));
    host.appendChild(li);
  });
}
// 檢核點改日期：展開後選日期，按「改日期」；改過的可以恢復原日期。
function cpForm(c) {
  const det = el('details', {class: 'pl-cp-edit'}); if (openCp === c.i) det.open = true;
  det.addEventListener('toggle', () => { if (det.open) openCp = c.i; else if (openCp === c.i) openCp = -1; });
  det.appendChild(el('summary', null, '調整這個檢核點的日期'));
  const f = el('form', {class: 'pl-cp-form', novalidate: ''}), id = 'pl-cp-date-' + c.i;
  f.appendChild(el('label', {for: id}, '日期'));
  const inp = el('input', {type: 'date', id, min: today, max: '2028-12-31'}); inp.value = c.date; f.appendChild(inp);
  f.appendChild(el('button', {class: 'btn primary', type: 'submit', id: 'pl-cp-save-' + c.i}, '改日期'));
  if (c.moved) { const b = el('button', {class: 'btn ghost', type: 'button', id: 'pl-cp-reset-' + c.i}, '恢復 ' + fmtDay(c.original)); b.onclick = () => save(setCheckpoint(state, c.i, null), '檢核點已恢復為 ' + fmtDay(c.original) + '。', 'pl-cp-status'); f.appendChild(b); }
  f.addEventListener('submit', e => { e.preventDefault(); const v = inp.value; if (!validDay(v)) { $('pl-cp-status').textContent = '請選一個日期。'; return; } save(setCheckpoint(state, c.i, v), '檢核點已改到 ' + fmtDay(v) + '。', 'pl-cp-status'); });
  det.appendChild(f); return det;
}
let openCp = -1;
/* ---------- 進度分頁 ---------- */
const WD = ['日', '一', '二', '三', '四', '五', '六'];
function fmtDayWd(day) { return fmtDay(day) + ' 週' + WD[parseDay(day).getDay()]; }
function svgEl(tag, attrs) { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; }
function ring(pct) {
  const R = 52, C = 2 * Math.PI * R, svg = svgEl('svg', {viewBox: '0 0 130 130', class: 'pl-ring', role: 'img', 'aria-label': '全部完成 ' + pct + '%'});
  svg.appendChild(svgEl('circle', {cx: 65, cy: 65, r: R, class: 'pl-ring-bg'}));
  svg.appendChild(svgEl('circle', {cx: 65, cy: 65, r: R, class: 'pl-ring-fg', 'stroke-dasharray': (C * pct / 100).toFixed(1) + ' ' + C.toFixed(1), transform: 'rotate(-90 65 65)'}));
  return svg;
}
function bar(pct, label) { const b = el('div', {class: 'rd-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct), 'aria-label': label}), f = el('span'); f.style.width = pct + '%'; b.appendChild(f); return b; }
function tile(label, value, sub) { const d = el('div', {class: 'pl-tile'}); d.appendChild(el('span', {class: 'pl-tile-k'}, label)); d.appendChild(el('strong', {class: 'pl-tile-v'}, value)); if (sub) d.appendChild(el('span', {class: 'pl-tile-s'}, sub)); return d; }
function verdict(t, who) {
  const need = t.need ? '每週需要 ' + t.need + ' ' + who + '才趕得上。' : '';
  if (t.status === 'unset') return ['', '還沒設定總數：到「設定」填總' + who + '數。'];
  if (t.status === 'done') return ['is-ok', '✓ 全部完成'];
  if (t.status === 'overdue') return ['is-late', '⚠ 目標日已過，還剩 ' + t.left + ' ' + who];
  if (t.status === 'stalled') return ['is-late', '⚠ 沒有排程，最近 3 週也沒有進度，無法估算。' + need];
  const how = t.basis === 'schedule' ? '照排程預計 ' : '照最近速度預計 ';
  if (t.status === 'nogoal') return ['', how + fmtDay(t.finish) + ' 完成（還沒設目標日）。'];
  if (t.status === 'ok') return ['is-ok', '✓ ' + how + fmtDay(t.finish) + ' 完成，趕得上 ' + fmtDay(t.goal) + '。'];
  return ['is-late', '⚠ ' + how + fmtDay(t.finish) + ' 完成，晚 ' + t.lateWeeks + ' 週。' + need];
}
const openMg = new Set(), openUn = new Set();
function lab(text, input, id) { const w = el('label', {class: 'pl-fld', for: id}); w.appendChild(el('span', null, text)); w.appendChild(input); return w; }
function inp(type, id, value, extra) { const i = el('input', Object.assign({type, id}, extra || {})); if (value !== undefined && value !== null) i.value = value; return i; }
function renderProgress() {
  const o = overall(state, today), ov = $('pl-overview'); ov.textContent = '';
  const top = el('div', {class: 'pl-ov-top'}), rw = el('div', {class: 'pl-ring-wrap'}); rw.appendChild(ring(o.pct));
  const ct = el('div', {class: 'pl-ring-text'}); ct.appendChild(el('strong', null, o.pct + '%')); ct.appendChild(el('span', null, '全部完成')); rw.appendChild(ct); top.appendChild(rw);
  top.appendChild(el('p', {class: 'small muted pl-ov-note'}, '以每個單元的小時數加權（函授預設每堂 3 小時、講義預設每章 1 小時，各科可以改）。' + (o.subjects ? '合計約 ' + o.totalH + ' 小時，已完成約 ' + o.doneH + ' 小時。' : '')));
  ov.appendChild(top);
  const tiles = el('div', {class: 'pl-tiles'});
  tiles.appendChild(tile('距離目標日', o.goal ? (o.daysLeft >= 0 ? o.daysLeft + ' 天' : '已過 ' + (-o.daysLeft) + ' 天') : '未設定', o.goal ? fmtDay(o.goal) + '（各科目標日最晚的）' : '在各科「設定」裡填目標日'));
  tiles.appendChild(tile('預估完成日', o.status === 'done' ? '已完成' : o.finish ? fmtDayWd(o.finish) : '無法估算', o.weekH ? '最近每週約 ' + o.weekH + ' 小時' : '最近 3 週沒有完成的單元'));
  tiles.appendChild(tile('剩餘', o.left + ' 個單元', '約 ' + o.leftH + ' 小時'));
  tiles.appendChild(tile('已完成', o.done + '／' + o.total, '本週已完成 ' + o.week));
  ov.appendChild(tiles);
  const v = o.status === 'unset' ? ['', '還沒有科目設定總數。往下找到科目，按「設定」填總堂數或章數。'] : o.status === 'done' ? ['is-ok', '✓ 所有科目都完成了'] : o.status === 'overdue' ? ['is-late', '⚠ 最晚的目標日已過'] : o.status === 'stalled' ? ['is-late', '⚠ 最近 3 週沒有完成的單元，無法依速度估算。'] : o.status === 'nogoal' ? ['', '照最近速度預計 ' + fmtDay(o.finish) + ' 全部完成（還沒設目標日）。'] : o.status === 'ok' ? ['is-ok', '✓ 照最近速度預計 ' + fmtDay(o.finish) + ' 完成，趕得上目標日。'] : ['is-late', '⚠ 照最近速度預計 ' + fmtDay(o.finish) + ' 完成，晚於目標日 ' + fmtDay(o.goal) + '。'];
  ov.appendChild(el('p', {class: 'pl-verdict ' + v[0], id: 'pl-ov-verdict'}, v[1]));

  const sb = $('pl-subjects'); sb.textContent = '';
  subjectsOf(state).forEach(sj => sb.appendChild(subjectCard(sj)));
  sb.appendChild(addForm());
}
function subjectCard(sj) {
  const t = subjectStats(sj, today), K = KINDS[sj.kind], card = el('article', {class: 'pl-card', 'aria-labelledby': 'pl-pg-' + sj.id + '-h', id: 'pl-card-' + sj.id}), h = el('div', {class: 'pl-card-head'});
  h.appendChild(el('h3', {id: 'pl-pg-' + sj.id + '-h'}, sj.name)); h.appendChild(el('span', {class: 'pl-badge'}, K.name)); h.appendChild(el('span', {class: 'pl-card-pct'}, t.total ? t.pct + '%' : '—')); card.appendChild(h);
  card.appendChild(bar(t.pct, sj.name + '完成度'));
  const g = el('div', {class: 'pl-tiles pl-tiles3'}); g.appendChild(tile('總' + K.unit + '數', t.total ? String(t.total) : '未設定')); g.appendChild(tile('已完成', String(t.done))); g.appendChild(tile('剩餘', String(t.left))); card.appendChild(g);
  const bits = []; if (t.total) bits.push('剩餘約 ' + t.leftH + ' 小時'); if (t.next) bits.push('下一次排定 ' + fmtDayWd(t.next)); if (t.overdue) bits.push('排定日已過還沒上 ' + t.overdue + ' ' + K.unit);
  if (bits.length) card.appendChild(el('p', {class: 'small muted'}, bits.join('・')));
  const v = verdict(t, K.unit); card.appendChild(el('p', {class: 'pl-verdict ' + v[0], id: 'pl-verdict-' + sj.id}, v[1]));
  const box = el('div', {class: 'pl-step', role: 'group', 'aria-label': sj.name + '完成紀錄'});
  const plus = el('button', {class: 'btn primary', type: 'button', id: 'pl-next-' + sj.id}, '✓ 完成下一' + K.unit), minus = el('button', {class: 'btn ghost', type: 'button', id: 'pl-undo-' + sj.id}, '撤銷');
  plus.disabled = !t.left; minus.disabled = !t.done;
  plus.onclick = () => save(completeNext(state, sj.id, today), sj.name + ' 完成第 ' + (sj.units.findIndex(u => !u.x) + 1) + ' ' + K.unit + '。', 'pl-pg-status');
  minus.onclick = () => save(undoLast(state, sj.id), sj.name + ' 已撤銷最近完成的一' + K.unit + '。', 'pl-pg-status');
  box.appendChild(plus); box.appendChild(minus); card.appendChild(box);
  card.appendChild(manage(sj, t)); return card;
}
function manage(sj, t) {
  const K = KINDS[sj.kind], u = K.unit, det = el('details', {class: 'pl-manage', id: 'pl-mg-' + sj.id}); if (openMg.has(sj.id)) det.open = true;
  det.addEventListener('toggle', () => { if (det.open) openMg.add(sj.id); else openMg.delete(sj.id); });
  det.appendChild(el('summary', null, '設定與排程'));
  const p = id => 'pl-f-' + sj.id + '-' + id, say = (m) => { $('pl-pg-status').textContent = m; };
  // 基本設定
  const f1 = el('form', {class: 'pl-cp-form pl-fm', novalidate: ''}); f1.appendChild(el('h4', null, '基本設定'));
  const kind = el('select', {id: p('kind')}); for (const [k, v] of Object.entries(KINDS)) { const o = el('option', {value: k}, v.name + '（' + v.unit + '）'); if (k === sj.kind) o.selected = true; kind.appendChild(o); }
  f1.appendChild(lab('科目名稱', inp('text', p('name'), sj.name, {maxlength: '20'}), p('name'))); f1.appendChild(lab('類型', kind, p('kind')));
  f1.appendChild(lab('每' + u + '小時數', inp('number', p('hours'), sj.hours, {min: '0.5', max: '12', step: '0.5', inputmode: 'decimal'}), p('hours')));
  f1.appendChild(lab('總' + u + '數', inp('number', p('count'), sj.units.length, {min: '0', max: String(MAX_UNITS), step: '1', inputmode: 'numeric'}), p('count')));
  f1.appendChild(lab('目標完成日（可留空）', inp('date', p('goal'), sj.goal, {max: '2028-12-31'}), p('goal')));
  f1.appendChild(el('button', {class: 'btn primary', type: 'submit', id: p('save')}, '儲存設定'));
  f1.addEventListener('submit', e => { e.preventDefault();
    const n = Number($(p('count')).value); let next = updateSubject(state, sj.id, {name: $(p('name')).value, kind: $(p('kind')).value, hours: $(p('hours')).value, goal: $(p('goal')).value});
    const sized = Number.isInteger(n) && n >= 0 && n <= MAX_UNITS ? setUnitCount(next, sj.id, n) : next, want = Number.isInteger(n) && n >= 0 && n <= MAX_UNITS ? n : subjectsOf(next).find(x => x.id === sj.id).units.length;
    if (sized.subj.find(x => x.id === sj.id).units.length !== want) { say('總' + u + '數不能小於已完成的' + u + '數，其他設定沒有儲存。'); return; }
    save(sized, sj.name + ' 的設定已儲存。', 'pl-pg-status'); });
  det.appendChild(f1);
  // 一鍵排程
  const f2 = el('form', {class: 'pl-cp-form pl-fm', novalidate: ''}); f2.appendChild(el('h4', null, '一鍵排程（只排還沒完成的' + u + '）'));
  f2.appendChild(lab('從哪一天開始', inp('date', p('start'), today, {max: '2028-12-31'}), p('start')));
  const wd = el('div', {class: 'pl-wd', role: 'group', 'aria-label': '每週哪幾天'}); const defDays = sj.kind === 'lecture' ? [6, 0] : [1, 2, 3, 4];
  [1, 2, 3, 4, 5, 6, 0].forEach(d => wd.appendChild(check(p('wd' + d), '週' + WD[d], defDays.includes(d), () => {})));
  f2.appendChild(wd); f2.appendChild(lab('每天幾' + u, inp('number', p('per'), 1, {min: '1', max: '20', step: '1', inputmode: 'numeric'}), p('per')));
  f2.appendChild(el('button', {class: 'btn primary', type: 'submit', id: p('sched')}, '排程'));
  f2.addEventListener('submit', e => { e.preventDefault(); const days = [0, 1, 2, 3, 4, 5, 6].filter(d => $(p('wd' + d)).checked), start = $(p('start')).value;
    const next = autoSchedule(state, sj.id, {start, days, perDay: Number($(p('per')).value)});
    if (next === state) { say(t.left ? '請選開始日、至少一個星期，每天 1 到 20 ' + u + '。' : '沒有還沒完成的' + u + '可以排。'); return; } save(next, sj.name + ' 已排好程。', 'pl-pg-status'); });
  det.appendChild(f2);
  // 順延
  const f3 = el('form', {class: 'pl-cp-form pl-fm', novalidate: ''}); f3.appendChild(el('h4', null, '順延'));
  const first = Math.max(1, sj.units.findIndex(x => !x.x) + 1);
  f3.appendChild(lab('從第幾' + u + '起', inp('number', p('from'), first, {min: '1', max: String(Math.max(1, sj.units.length)), step: '1', inputmode: 'numeric'}), p('from')));
  f3.appendChild(lab('順延幾天（負數＝提前）', inp('number', p('days'), 7, {min: '-365', max: '365', step: '1', inputmode: 'numeric'}), p('days')));
  f3.appendChild(el('button', {class: 'btn primary', type: 'submit', id: p('shift')}, '順延'));
  f3.addEventListener('submit', e => { e.preventDefault(); const next = shiftUnits(state, sj.id, Number($(p('from')).value) - 1, Number($(p('days')).value));
    if (next === state) { say('沒有可以移動的：要有排定日期、還沒完成，天數不能是 0。'); return; } save(next, sj.name + ' 已順延。', 'pl-pg-status'); });
  det.appendChild(f3);
  // 逐單元
  const ld = el('details', {class: 'pl-units'}); if (openUn.has(sj.id)) ld.open = true; ld.addEventListener('toggle', () => { if (ld.open) openUn.add(sj.id); else openUn.delete(sj.id); }); ld.appendChild(el('summary', null, '逐' + u + '設定日期與完成（' + sj.units.length + '）'));
  if (!sj.units.length) ld.appendChild(el('p', {class: 'small muted'}, '先在「基本設定」填總' + u + '數。'));
  const ol = el('ol', {class: 'pl-ul'});
  sj.units.forEach((x, i) => { const li = el('li', {class: x.x ? 'is-done' : ''}), n = i + 1;
    li.appendChild(el('span', {class: 'pl-un'}, '第 ' + n + ' ' + u));
    const d = inp('date', 'pl-u-' + sj.id + '-' + i + '-d', x.d, {'aria-label': sj.name + '第 ' + n + u + '排定日', max: '2028-12-31'}); d.addEventListener('change', () => save(setUnit(state, sj.id, i, {d: d.value}), '', 'pl-pg-status'));
    li.appendChild(d);
    li.appendChild(check('pl-u-' + sj.id + '-' + i + '-x', x.x ? '已完成 ' + fmtDay(x.x) : '完成', !!x.x, on => save(on ? doneUnit(state, sj.id, i, today) : undoUnit(state, sj.id, i), '', 'pl-pg-status')));
    ol.appendChild(li); });
  ld.appendChild(ol); det.appendChild(ld);
  // 刪除
  const f4 = el('div', {class: 'pl-fm pl-del'}), sure = check(p('sure'), '確定要刪除「' + sj.name + '」和它的所有紀錄', false, on => { $(p('del')).disabled = !on; });
  const del = el('button', {class: 'btn ghost', type: 'button', id: p('del')}, '刪除這一科'); del.disabled = true; del.onclick = () => { openMg.delete(sj.id); save(removeSubject(state, sj.id), sj.name + ' 已刪除。', 'pl-pg-status'); };
  f4.appendChild(sure); f4.appendChild(del); det.appendChild(f4);
  return det;
}
function addForm() {
  const f = el('form', {class: 'pl-cp-form pl-fm pl-add', novalidate: ''}); f.appendChild(el('h3', null, '新增科目'));
  const kind = el('select', {id: 'pl-add-kind'}); for (const [k, v] of Object.entries(KINDS)) kind.appendChild(el('option', {value: k}, v.name + '（' + v.unit + '）'));
  f.appendChild(lab('科目名稱', inp('text', 'pl-add-name', '', {maxlength: '20', placeholder: '例如：民法'}), 'pl-add-name')); f.appendChild(lab('類型', kind, 'pl-add-kind'));
  f.appendChild(el('button', {class: 'btn primary', type: 'submit', id: 'pl-add-go'}, '新增'));
  f.addEventListener('submit', e => { e.preventDefault(); const next = addSubject(state, $('pl-add-name').value, $('pl-add-kind').value); if (next === state) { $('pl-pg-status').textContent = '請輸入科目名稱（最多 20 字）。'; return; } openMg.add(subjectsOf(next).slice(-1)[0].id); save(next, '已新增科目，請在它的「設定與排程」填總數。', 'pl-pg-status'); });
  return f;
}
/* ---------- 今天排定的單元 ---------- */
function renderToday() {
  const ul = $('pl-td'); ul.textContent = ''; const items = unitsOn(state, today);
  items.forEach(it => { const K = KINDS[it.kind], li = el('li', {class: 'pl-td-item'});
    li.appendChild(check('pl-td-' + it.id + '-' + it.i, it.name + ' 第 ' + (it.i + 1) + ' ' + K.unit + '（約 ' + it.hours + ' 小時）' + (it.d && it.d !== today ? '・原排 ' + fmtDay(it.d) : ''), it.done, on => save(on ? doneUnit(state, it.id, it.i, today) : undoUnit(state, it.id, it.i), (on ? '完成：' : '已取消：') + it.name + ' 第 ' + (it.i + 1) + ' ' + K.unit + '。', 'pl-td-status'))); ul.appendChild(li); });
  $('pl-td-note').textContent = items.length ? '打勾會記成今天完成；取消打勾就還原。沒做的不會累積成欠債，明天不會再出現（可以到「進度」分頁順延）。' : '今天沒有排定的單元。到「進度」分頁幫科目排程，或在那裡直接按「完成下一堂」。';
}
/* ---------- 分頁（網址 #today／#progress／#plan） ---------- */
const TABS = ['today', 'progress', 'plan'];
function tabFromHash() { const h = location.hash.slice(1); return TABS.includes(h) ? h : 'today'; }
function showTab(id, focus) {
  TABS.forEach(t => { const b = $('pl-tab-' + t), on = t === id; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; $('pl-panel-' + t).hidden = !on; });
  if (focus) $('pl-tab-' + id).focus();
}
function pickTab(id, focus) { try { history.replaceState(null, '', '#' + id); } catch (e) { /* 不能改網址也照常切換 */ } showTab(id, focus); }
TABS.forEach((t, i) => {
  const b = $('pl-tab-' + t); b.addEventListener('click', () => pickTab(t, false));
  b.addEventListener('keydown', e => { const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (k) { e.preventDefault(); pickTab(TABS[(i + k + TABS.length) % TABS.length], true); } else if (e.key === 'Home') { e.preventDefault(); pickTab(TABS[0], true); } else if (e.key === 'End') { e.preventDefault(); pickTab(TABS[TABS.length - 1], true); } });
});
window.addEventListener('hashchange', () => showTab(tabFromHash(), false));
function render() {
  // 重畫前先從畫面讀出哪些設定面板是打開的（toggle 事件可能還沒送到），畫完照樣打開。
  document.querySelectorAll('details.pl-manage').forEach(d => { const id = d.id.slice(6); if (d.open) openMg.add(id); else openMg.delete(id); });
  document.querySelectorAll('details.pl-units').forEach(d => { const id = d.closest('.pl-manage').id.slice(6); if (d.open) openUn.add(id); else openUn.delete(id); });
  const live = new Set(subjectsOf(state).map(x => x.id)); [openMg, openUn].forEach(set => set.forEach(id => { if (!live.has(id)) set.delete(id); }));
  // 重畫會換掉打勾框與按鈕，先記住焦點，畫完放回去。
  const focus = document.activeElement && document.activeElement.id;
  const s = weekStats(env());
  renderHead(s); renderToday(); renderWeek(s); renderProgress(); renderPhases(s); renderCheckpoints();
  if (focus && $(focus) && !$(focus).disabled) $(focus).focus({preventScroll: true});
}
$('pl-load').hidden = true; $('pl-body').hidden = false;
showTab(tabFromHash(), false);
render();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { today = ymd(new Date()); state = window.LawScoringStudyPlan.read(); render(); } });
window.addEventListener('storage', e => { if (e.key === KEY || e.key === (RD && RD.KEY) || e.key === STUDY30_KEY || e.key === SCORE_KEY) { state = window.LawScoringStudyPlan.read(); render(); } });
})();
