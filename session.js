/* =====================================================================
 * Бэлтгэлийн сесс: өдрийн хуваарийг алхам алхмаар хөтөлж,
 * дасгал бүрийг цуврал бүрээр нь бүртгэнэ.
 * ===================================================================== */

let SES = null;               // идэвхтэй сесс
let TRAIN_DAY = null;         // эхлүүлэх дэлгэц дээр сонгосон өдөр
let TRAIN_DATE = null;        // бүртгэх огноо (өнгөрсөн өдрийн бэлтгэлийг бүртгэхэд)
let TICK = null;              // цаг хэмжигчийн interval

const DAY_LABEL = { A: 'A · Оноо', B: 'B · Давхар ба дуусгалт', C: 'C · Тоглолт ба дарамт', S: 'Тоглолтын өдөр', R: 'Амралт', 'Тест': 'Тест' };
const DAY_SAVE = { A: 'A', B: 'B', C: 'C', S: 'Тэмцээн', R: '', 'Тест': 'Тест' };
const INPUT_LABEL = { bobs27: "Bob's 27", ladder: 'Шат', c121: '121', legs: 'Leg-ийн дундаж', winloss: 'Ялалт / ялагдал', simple: 'Энгийн' };

const phaseKey = name => String(name || '').split(/\s|\+/)[0];
const sesKey = () => 'darts_ses_' + (VIEW || 'x');
function sesSave() { try { SES ? localStorage.setItem(sesKey(), JSON.stringify(SES)) : localStorage.removeItem(sesKey()); } catch (e) {} }
function sesLoad() { try { return JSON.parse(localStorage.getItem(sesKey()) || 'null'); } catch (e) { return null; } }

function planFor(pk, day) { return (DATA.schedule || []).filter(r => r.phase === pk && r.day === day).sort((a, b) => a.order - b.order); }
function daysFor(pk) {
  const order = ['Тест', 'A', 'B', 'C', 'S', 'R'];
  const have = new Set((DATA.schedule || []).filter(r => r.phase === pk).map(r => r.day));
  return order.filter(d => have.has(d));
}
function defaultDay(pk) {
  const ds = daysFor(pk);
  const wd = WEEKPLAN[new Date().getDay()];
  if (pk === 'Үнэлгээ' && ds.includes('Тест')) return 'Тест';
  return ds.includes(wd) ? wd : (ds[0] || 'A');
}

/* ---------------- Оролтын хэлбэрүүд ---------------- */

function inputOf(step) { const d = drill(step.item); return d ? (d.input || 'simple') : null; }

/** step.data-аас бүртгэлийн утга гаргана. */
function compute(step) {
  const inp = inputOf(step), d = step.data || {};
  if (!inp) return null;
  if (/^sets:/.test(inp)) {
    const size = +inp.split(':')[1] || 9, a = (d.sets || []).filter(v => v != null);
    if (!a.length) return null;
    const sum = a.reduce((x, y) => x + y, 0);
    return { attempts: a.length * size, result: sum, sets: a.join(','), text: `${sum}/${a.length * size} · ${(sum / (a.length * size) * 100).toFixed(1)}%` };
  }
  if (inp === 'bobs27') {
    const b = bobs(d.hits || []);
    if (!b.n) return null;
    return { attempts: 1, result: b.score, sets: (d.hits || []).slice(0, b.n).join(','), text: `${b.score} оноо${b.over ? ' · дууссан' : ''}` };
  }
  if (inp === 'ladder') {
    const L = d.levels || [];
    if (!L.length) return null;
    const lv = ladderLevel(L);
    return { attempts: L.length * 10, result: lv.maxTried, sets: L.join(','), text: `${lv.maxTried}-р шат хүртэл (${ladderRange(lv.maxTried)})` };
  }
  if (inp === 'c121') {
    const r = d.res || [];
    if (!r.length) return null;
    const c = c121(r);
    return { attempts: r.length, result: c.maxTarget, sets: r.join(','), text: `Дээд бай ${c.maxTarget} · ${r.filter(x => x === 1).length}/${r.length} дуусгалт` };
  }
  if (inp === 'legs') {
    const a = (d.legs || []).filter(v => v != null && !isNaN(v));
    if (!a.length) return null;
    const m = avg(a);
    return { attempts: a.length, result: +m.toFixed(2), sets: a.join(','), text: `${m.toFixed(1)} дундаж · ${a.length} leg` };
  }
  if (inp === 'winloss') {
    const a = d.wl || [];
    if (!a.length) return null;
    const w = a.filter(x => x === 1).length;
    return { attempts: a.length, result: w, sets: a.join(','), text: `${w}/${a.length} ялалт` };
  }
  if (d.result == null || d.result === '') return null;
  return { attempts: d.attempts === '' || d.attempts == null ? '' : +d.attempts, result: +d.result, sets: '', text: `${d.result}${d.attempts ? ' / ' + d.attempts : ''}` };
}

function bobs(hits) {
  let score = 27, n = 0, over = false;
  const run = [];
  for (let i = 0; i < 21 && i < hits.length; i++) {
    const h = hits[i]; if (h == null) break;
    const val = i === 20 ? 50 : (i + 1) * 2;
    score += h ? h * val : -val; n++; run.push(score);
    if (score <= 0) { over = true; break; }
  }
  return { score, n, over, run, done: over || n === 21 };
}
const ladderRange = lv => `${41 + lv * 10}–${50 + lv * 10}`;
function ladderLevel(L) { let lv = 1; L.forEach(x => { if (x >= 7) lv++; }); const maxTried = Math.max(1, ...L.map((_, i) => 1 + L.slice(0, i).filter(x => x >= 7).length)); return { current: lv, maxTried }; }
function c121(r) {
  // Амжилттай бол бай +1, амжилтгүй бол сүүлд дуусгасан (аюулгүй) оноонд буцна.
  let t = 121, safe = 121, maxT = 121;
  r.forEach(x => { maxT = Math.max(maxT, t); if (x === 1) { safe = t; t = t + 1; } else { t = safe; } });
  return { target: t, safe, maxTarget: Math.max(maxT, 121) };
}

const numBtns = (from, to, attr, on) => {
  let h = ''; for (let v = from; v <= to; v++) h += `<button class="nb ${on === v ? 'on' : ''}" data-${attr}="${v}">${v}</button>`; return h;
};

/** Дасгалын оролтын HTML. */
function inputHTML(step) {
  const inp = inputOf(step), d = step.data, dr = drill(step.item);
  if (/^sets:/.test(inp)) {
    const size = +inp.split(':')[1] || 9;
    const n = Math.max(step.param || (size === 3 ? 10 : 10), d.sets.length || 0);
    while (d.sets.length < n) d.sets.push(null);
    const cur = d.sel != null ? d.sel : d.sets.findIndex(v => v == null);
    return `<div class="setgrid">${d.sets.map((v, i) => `<button class="set ${i === cur ? 'cur' : ''} ${v != null ? 'has' : ''}" data-sel="${i}"><small>${i + 1}</small><b>${v == null ? '·' : v}</b></button>`).join('')}
        <button class="set add" data-addset title="Цуврал нэмэх">＋</button></div>
      ${cur >= 0 ? `<div class="pad-title">${cur + 1}-р ${size === 3 ? 'ээлж' : 'цуврал'} · ${size} сумнаас хэд онов?</div><div class="pad ${size > 5 ? 'p10' : ''}">${numBtns(0, size, 'v', d.sets[cur])}</div>`
        : `<div class="pad-done">Бүх ${size === 3 ? 'ээлж' : 'цуврал'} бөглөгдлөө ✓ <button class="btn ghost sm" data-addset>＋ Нэмэх</button></div>`}`;
  }
  if (inp === 'bobs27') {
    const b = bobs(d.hits);
    const cur = b.done ? -1 : b.n;
    return `<div class="bobs">${Array.from({ length: 21 }, (_, i) => {
      const h = d.hits[i]; const lab = i === 20 ? 'Bull' : 'D' + (i + 1);
      return `<div class="bc ${i === cur ? 'cur' : ''} ${h != null && i < b.n ? 'has' : ''} ${h === 0 ? 'miss' : ''}" data-bi="${i}"><small>${lab}</small><b>${h != null && i < b.n ? h : ''}</b><i>${b.run[i] != null ? b.run[i] : ''}</i></div>`;
    }).join('')}</div>
      <div class="bigscore"><span>Оноо</span><b class="${b.score <= 0 ? 'down' : ''}">${b.score}</b></div>
      ${cur >= 0 ? `<div class="pad-title">${cur === 20 ? 'Bull' : 'D' + (cur + 1)} · 3 сумнаас хэд онов?</div><div class="pad">${numBtns(0, 3, 'v', null)}</div>`
        : `<div class="pad-done">${b.over ? 'Оноо 0 хүрсэн тул тоглолт дууслаа.' : 'Бүх давхрыг дуусгалаа ✓'} <button class="btn ghost sm" data-undo>↶ Буцаах</button></div>`}
      ${cur > 0 ? '<div style="text-align:center;margin-top:8px"><button class="btn ghost sm" data-undo>↶ Буцаах</button></div>' : ''}`;
  }
  if (inp === 'ladder') {
    const lv = ladderLevel(d.levels);
    return `<div class="bigscore"><span>Одоогийн шат</span><b>${ladderRange(lv.current)}</b></div>
      ${d.levels.length ? `<div class="sets" style="justify-content:center;margin-bottom:10px">${d.levels.map((x, i) => `<span class="${x >= 7 ? 'ok' : 'no'}">${x}/10</span>`).join('')}</div>` : ''}
      <div class="pad-title">10 оролдлогоос хэдийг дуусгав? <span class="muted">(7+ бол дараагийн шат)</span></div>
      <div class="pad p11">${numBtns(0, 10, 'v', null)}</div>
      ${d.levels.length ? '<div style="text-align:center;margin-top:8px"><button class="btn ghost sm" data-undo>↶ Буцаах</button></div>' : ''}`;
  }
  if (inp === 'c121') {
    const c = c121(d.res), n = step.param || 15;
    return `<div class="bigscore"><span>Одоогийн бай</span><b>${c.target}</b><em>Аюулгүй оноо ${c.safe} · ${d.res.length}/${n} оролдлого</em></div>
      <div class="sets" style="justify-content:center;margin-bottom:12px">${d.res.map(x => `<span class="${x ? 'ok' : 'no'}">${x ? '✓' : '✗'}</span>`).join('')}</div>
      <div class="pad two"><button class="nb ok" data-v="1">✓ 9 сумд дуусгав</button><button class="nb no" data-v="0">✗ Чадсангүй</button></div>
      ${d.res.length ? '<div style="text-align:center;margin-top:8px"><button class="btn ghost sm" data-undo>↶ Буцаах</button></div>' : ''}`;
  }
  if (inp === 'legs') {
    return `<div class="sets" style="margin-bottom:12px">${d.legs.map((v, i) => `<span>${v} <a data-rmleg="${i}">✕</a></span>`).join('') || '<span class="muted" style="background:none">Leg нэмээгүй байна</span>'}</div>
      <div class="flex"><input class="inp mono" id="legInp" type="number" step="0.01" inputmode="decimal" placeholder="Leg-ийн 3 сумын дундаж" style="flex:1"><button class="btn pri" data-addleg>Нэмэх</button></div>
      ${step.param ? `<div class="muted" style="font-size:12.5px;margin-top:8px">Төлөвлөгөө: ${step.param} leg</div>` : ''}`;
  }
  if (inp === 'winloss') {
    return `<div class="bigscore"><span>Ялалт</span><b>${d.wl.filter(x => x === 1).length}/${d.wl.length}</b></div>
      <div class="sets" style="justify-content:center;margin-bottom:12px">${d.wl.map(x => `<span class="${x ? 'ok' : 'no'}">${x ? 'Я' : 'Г'}</span>`).join('')}</div>
      <div class="pad two"><button class="nb ok" data-v="1">Ялсан</button><button class="nb no" data-v="0">Ялагдсан</button></div>
      ${d.wl.length ? '<div style="text-align:center;margin-top:8px"><button class="btn ghost sm" data-undo>↶ Буцаах</button></div>' : ''}`;
  }
  return `<div class="row2"><div class="field"><label>${esc(dr && dr.attemptsLabel || 'Оролдлого')}</label><input class="inp mono" type="number" inputmode="numeric" data-f="attempts" value="${d.attempts ?? ''}"></div>
    <div class="field"><label>${esc(dr && dr.resultLabel || 'Үр дүн')}</label><input class="inp mono" type="number" step="any" inputmode="decimal" data-f="result" value="${d.result ?? ''}"></div></div>`;
}

function emptyData(item) {
  const inp = drill(item) ? (drill(item).input || 'simple') : null;
  if (!inp) return {};
  if (/^sets:/.test(inp)) return { sets: [], sel: null };
  return { bobs27: { hits: [] }, ladder: { levels: [] }, c121: { res: [] }, legs: { legs: [] }, winloss: { wl: [] } }[inp] || { attempts: '', result: '' };
}

/* ---------------- Цаг хэмжигч ---------------- */

function timerLeft(st) { const t = st.timer; if (!t) return null; return t.running ? Math.max(0, t.left - (Date.now() - t.at) / 1000) : t.left; }
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function beep() {
  try { const c = new (window.AudioContext || window.webkitAudioContext)(); [0, .25, .5].forEach(t => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + .15); }); } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
}
function tick() {
  if (!SES) return;
  const st = SES.steps[SES.idx]; if (!st || !st.timer) return;
  const left = timerLeft(st), el = $('#tmr');
  if (el) el.textContent = mmss(left);
  const e2 = $('#tmr2'); if (e2) e2.textContent = mmss(left);
  const el2 = $('#sesClock'); if (el2) el2.textContent = mmss((Date.now() - SES.startedAt) / 1000);
  if (st.timer.running && left <= 0) { st.timer = { left: 0, running: false }; sesSave(); beep(); toast('⏱ Хугацаа дууслаа'); renderTrain(); }
}

/* ---------------- Render ---------------- */

function renderTrain() {
  const host = $('#trainHost'); if (!host || !DATA) return;
  if (!SES) { const s = sesLoad(); if (s && s.playerId === VIEW) SES = s; }
  clearInterval(TICK);
  if (!SES) return renderStart(host);
  TICK = setInterval(tick, 500);
  if (SES.idx >= SES.steps.length) return renderFinish(host);
  renderStep(host);
}

/** Энэ долоо хоногт (Даваа → өнөөдөр) хуваарьт байсан ч хийгээгүй өдрийн төрлүүд. */
function missedDays() {
  const t = todayISO(), wd = new Date(dParse(t)).getUTCDay(), mon = addDays(t, -((wd + 6) % 7));
  const need = {}, done = {};
  for (let d = mon; d < t; d = addDays(d, 1)) { const k = WEEKPLAN[new Date(dParse(d)).getUTCDay()]; if (k !== 'R') (need[k] = need[k] || []).push(d); }
  const ses = {}; DATA.entries.filter(e => e.date >= mon && e.date <= t).forEach(e => { ses[e.sessionId || e.date + e.day] = e.day; });
  Object.values(ses).forEach(day => { const k = day === 'Тэмцээн' ? 'S' : day; done[k] = (done[k] || 0) + 1; });
  const out = [];
  Object.keys(need).forEach(k => need[k].slice(done[k] || 0).forEach(d => out.push({ day: k, date: d })));
  return out.sort((a, b) => a.date < b.date ? -1 : 1);
}

function renderStart(host) {
  const tISO = todayISO();
  if (!TRAIN_DATE || TRAIN_DATE > tISO) TRAIN_DATE = tISO;
  const past = TRAIN_DATE !== tISO;
  const w = weekOf(TRAIN_DATE), pk = phaseKey(phaseOf(w)) || 'Суурь';
  const days = daysFor(pk);
  if (!TRAIN_DAY || !days.includes(TRAIN_DAY)) TRAIN_DAY = defaultDay(pk);
  const plan = planFor(pk, TRAIN_DAY);
  const mins = plan.reduce((s, r) => s + (r.minutes || 0), 0);
  const today = DATA.entries.filter(e => e.date === TRAIN_DATE);
  const missed = past ? [] : missedDays().filter(m => days.includes(m.day));
  const nd = niceDate(TRAIN_DATE);
  host.innerHTML = `<div class="grid g2">
    <div class="card">
      <h3>${past ? 'Өнгөрсөн өдрийн бэлтгэл' : 'Өнөөдрийн бэлтгэл'} <small>${w}-р долоо хоног · ${esc(phaseOf(w) || '')}</small></h3>
      <div class="flex" style="margin-bottom:12px"><label class="muted" style="font-size:12.5px;font-weight:600">Огноо</label>
        <input type="date" class="inp" id="trainDate" value="${TRAIN_DATE}" max="${tISO}" style="width:auto;padding:7px 10px">
        ${past ? `<button class="btn ghost sm" id="toToday">Өнөөдөр</button>` : ''}</div>
      ${past ? `<div class="callout">${nd.d} ${nd.m}-д хийсэн бэлтгэлээ бүртгэж байна. Хадгалахад тэр өдрийн огноогоор бичигдэнэ.</div>` : ''}
      ${missed.length ? `<div class="callout" style="background:rgba(106,168,255,.08);border-color:rgba(106,168,255,.3);color:#bcd6ff">
        <b>Энэ долоо хоногт алгассан бэлтгэл</b><div class="chips" id="missChips" style="margin-top:8px">${missed.map(m => { const x = niceDate(m.date);
          return `<button class="chip" data-miss="${m.day}">Нөхөх: ${esc(DAY_LABEL[m.day] || m.day)} <span class="muted">(${x.wd})</span></button>`; }).join('')}</div>
        <div style="font-size:12px;margin-top:6px;opacity:.8">Сонгоход тухайн өдрийн хуваарь ачаалагдана. Өнөөдрийн огноогоор бүртгэгдэнэ.</div></div>` : ''}
      <div class="chips" id="dayChips" style="margin-bottom:14px">${days.map(d => `<button class="chip ${d === TRAIN_DAY ? 'on' : ''}" data-day="${d}">${esc(DAY_LABEL[d] || d)}</button>`).join('')}</div>
      ${plan.length ? `<ol class="plan">${plan.map(r => `<li><div><b>${esc(r.item)}</b>${r.param ? ` <span class="muted">× ${r.param}</span>` : ''}${r.note ? `<div class="muted" style="font-size:12.5px">${esc(r.note)}</div>` : ''}</div>${r.minutes ? `<span class="tag">${r.minutes} мин</span>` : ''}</li>`).join('')}</ol>
        <div class="flex between" style="margin:14px 0 4px"><span class="muted">${plan.length} алхам${mins ? ` · ~${mins} мин` : ''}</span></div>`
      : `<div class="empty" style="padding:20px">Энэ өдөрт хуваарь алга. «Заавар» хэсгээс хуваариа нэмнэ үү, эсвэл чөлөөт бэлтгэл хийнэ үү.</div>`}
      <button class="btn pri" style="width:100%;margin-top:10px" id="startSes">▶ Бэлтгэл эхлүүлэх</button>
      <div class="flex" style="margin-top:10px"><button class="btn ghost sm" id="freeSes" style="flex:1">Чөлөөт бэлтгэл</button><button class="btn ghost sm" id="quickAdd" style="flex:1">Нэг дасгал бүртгэх</button></div>
    </div>
    <div class="card"><h3>${past ? `${nd.d} ${nd.m}-д бүртгэсэн` : 'Өнөөдөр бүртгэсэн'}</h3>${today.length ? today.map(e => entryHTML(e, false)).join('') : `<div class="empty" style="padding:18px">${past ? 'Тэр өдөр' : 'Өнөөдөр'} бүртгэл алга.</div>`}</div>
  </div>`;
  $('#dayChips').onclick = e => { const b = e.target.closest('[data-day]'); if (b) { TRAIN_DAY = b.dataset.day; renderTrain(); } };
  $('#trainDate').onchange = e => { TRAIN_DATE = e.target.value || tISO; TRAIN_DAY = null; renderTrain(); };
  if (past) $('#toToday').onclick = () => { TRAIN_DATE = tISO; TRAIN_DAY = null; renderTrain(); };
  if (missed.length) $('#missChips').onclick = e => { const b = e.target.closest('[data-miss]'); if (b) { TRAIN_DAY = b.dataset.miss; renderTrain(); } };
  $('#startSes').onclick = () => startSession(pk, TRAIN_DAY, plan);
  $('#freeSes').onclick = () => startSession(pk, TRAIN_DAY, []);
  $('#quickAdd').onclick = openQuick;
}

function startSession(pk, day, plan) {
  SES = {
    id: 'S' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    playerId: VIEW, date: TRAIN_DATE || todayISO(), day, phase: pk, startedAt: Date.now(), idx: 0,
    fatigue: null, focus: null, note: '',
    steps: plan.map(r => newStep(r.item, r.minutes, r.param, r.note)),
  };
  if (!SES.steps.length) { sesSave(); renderTrain(); openAddStep(); return; }
  sesSave(); renderTrain(); window.scrollTo({ top: 0 });
}
function newStep(item, minutes, param, note) {
  return { item, minutes: minutes || null, param: param || null, note: note || '', data: emptyData(item), timer: minutes ? { left: minutes * 60, running: false } : null, stepNote: '' };
}

function renderStep(host) {
  const st = SES.steps[SES.idx], dr = drill(st.item), inp = inputOf(st), res = compute(st);
  const ch = res && dr ? vsBase(st.item, metric({ drill: st.item, attempts: res.attempts, result: res.result })) : null;
  const left = timerLeft(st);
  host.innerHTML = `
  <div class="ses-top card">
    <div class="flex between"><div><b>${esc(DAY_LABEL[SES.day] || SES.day)}</b> <span class="muted">· ${esc(SES.phase)}${SES.date !== todayISO() ? ' · ' + SES.date : ''}</span></div><span class="mono muted" id="sesClock">${mmss((Date.now() - SES.startedAt) / 1000)}</span></div>
    <div class="steps">${SES.steps.map((s, i) => `<button class="stp ${i === SES.idx ? 'cur' : ''} ${compute(s) ? 'done' : ''} ${s.skipped ? 'skip' : ''}" data-go="${i}" title="${esc(s.item)}">${i + 1}</button>`).join('')}<button class="stp fin" data-go="${SES.steps.length}" title="Дуусгах">✓</button></div>
  </div>
  <div class="grid g3">
    <div class="card span2">
      <div class="flex between" style="margin-bottom:6px"><span class="muted" style="font-size:12.5px;font-weight:700">АЛХАМ ${SES.idx + 1}/${SES.steps.length}${inp ? ' · ' + esc(/^sets:/.test(inp) ? `${inp.split(':')[1]} сумын цуврал` : INPUT_LABEL[inp] || '') : ''}</span>
        <span class="flex">${st.timer ? `<button class="tchip mob-only ${st.timer.running ? 'run' : ''}" id="tmrGo2">⏱ <span id="tmr2">${mmss(left)}</span> ${st.timer.running ? '❚❚' : '▶'}</button>` : ''}<button class="btn ghost sm" id="rmStep">Хасах</button></span></div>
      <h2 class="step-title">${esc(st.item)}${st.param && inp && !/^sets:/.test(inp) && inp !== 'legs' ? ` <span class="muted">× ${st.param}</span>` : ''}</h2>
      ${st.note ? `<div class="callout">${esc(st.note)}</div>` : ''}
      ${dr ? `<div class="step-input">${inputHTML(st)}</div>
        <div class="preview" style="margin-top:14px"><span class="muted">${res ? 'Дүн' : 'Дүн гараагүй'}</span><span class="big" style="font-size:18px">${res ? esc(res.text) : '—'}</span>${ch != null ? `<span class="chg ${signCls(ch)}">${pctChg(ch)} суурь</span>` : ''}</div>
        <div class="field" style="margin-bottom:0"><input class="inp" id="stepNote" placeholder="Энэ дасгалын тэмдэглэл (заавал биш)" value="${esc(st.stepNote || '')}"></div>`
      : `<div class="muted" style="padding:6px 0 4px">Бүртгэл шаардлагагүй алхам. Хугацаагаа дуусгаад дараагийн алхам руу шилжинэ.</div>`}
      <div class="flex" style="margin-top:16px">
        <button class="btn ghost" id="prevStep" ${SES.idx === 0 ? 'disabled' : ''}>←</button>
        ${dr && !res ? '<button class="btn ghost" id="skipStep">Алгасах</button>' : ''}
        <button class="btn pri" style="flex:1" id="nextStep">${SES.idx === SES.steps.length - 1 ? 'Дуусгах →' : 'Дараах →'}</button>
      </div>
    </div>
    <div>
      ${st.timer ? `<div class="card tcard" style="margin-bottom:14px;text-align:center"><h3 style="justify-content:center">Цаг хэмжигч</h3>
        <div class="timer mono" id="tmr">${mmss(left)}</div>
        <div class="flex" style="justify-content:center"><button class="btn ${st.timer.running ? 'ghost' : 'pri'} sm" id="tmrGo">${st.timer.running ? '❚❚ Зогсоох' : '▶ Эхлүүлэх'}</button><button class="btn ghost sm" id="tmrReset">↺</button></div></div>` : ''}
      ${dr ? guideCard(dr, true) : ''}
      <div class="flex" style="margin-top:14px"><button class="btn ghost sm" id="addStep" style="flex:1">＋ Дасгал нэмэх</button><button class="btn danger sm" id="cancelSes">Цуцлах</button></div>
    </div>
  </div>`;
  bindStep(st);
}

function bindStep(st) {
  const inp = inputOf(st), d = st.data, re = () => { sesSave(); renderTrain(); };
  const box = document.querySelector('.step-input');
  if (box) box.onclick = e => {
    const v = e.target.closest('[data-v]'), sel = e.target.closest('[data-sel]'), bi = e.target.closest('[data-bi]');
    if (e.target.closest('[data-addset]')) { d.sets.push(null); d.sel = d.sets.length - 1; return re(); }
    if (e.target.closest('[data-undo]')) {
      if (inp === 'bobs27') d.hits.splice(bobs(d.hits).n - 1);
      else if (inp === 'ladder') d.levels.pop(); else if (inp === 'c121') d.res.pop(); else if (inp === 'winloss') d.wl.pop();
      return re();
    }
    if (e.target.closest('[data-addleg]')) { const x = parseFloat($('#legInp').value); if (!isNaN(x) && x >= 0 && x <= 180) { d.legs.push(x); re(); setTimeout(() => $('#legInp') && $('#legInp').focus(), 30); } else toast('0–180 хооронд тоо оруулна уу.', true); return; }
    const rl = e.target.closest('[data-rmleg]'); if (rl) { d.legs.splice(+rl.dataset.rmleg, 1); return re(); }
    if (sel) { d.sel = +sel.dataset.sel; return re(); }
    if (bi && inp === 'bobs27') { const i = +bi.dataset.bi; if (i < bobs(d.hits).n) { d.hits.splice(i); return re(); } return; }
    if (!v) return;
    const val = +v.dataset.v;
    if (/^sets:/.test(inp)) { const cur = d.sel != null ? d.sel : d.sets.findIndex(x => x == null); if (cur < 0) return; d.sets[cur] = val; d.sel = null; }
    else if (inp === 'bobs27') { const b = bobs(d.hits); d.hits = d.hits.slice(0, b.n); d.hits.push(val); }
    else if (inp === 'ladder') d.levels.push(val);
    else if (inp === 'c121') d.res.push(val);
    else if (inp === 'winloss') d.wl.push(val);
    try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
    re();
  };
  if (box) box.oninput = e => { const f = e.target.dataset.f; if (f) { d[f] = e.target.value; sesSave(); } };
  if (box) box.onchange = e => { if (e.target.dataset.f) renderTrain(); };
  const li = $('#legInp'); if (li) li.onkeydown = e => { if (e.key === 'Enter') document.querySelector('[data-addleg]').click(); };
  const sn = $('#stepNote'); if (sn) sn.oninput = () => { st.stepNote = sn.value; sesSave(); };
  const go = i => { SES.idx = Math.max(0, Math.min(SES.steps.length, i)); sesSave(); renderTrain(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  document.querySelector('.steps').onclick = e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go); };
  $('#prevStep').onclick = () => go(SES.idx - 1);
  $('#nextStep').onclick = () => { if (st.timer && st.timer.running) st.timer = { left: timerLeft(st), running: false }; st.skipped = false; go(SES.idx + 1); };
  const sk = $('#skipStep'); if (sk) sk.onclick = () => { st.skipped = true; go(SES.idx + 1); };
  const tg2 = $('#tmrGo2'); if (tg2) tg2.onclick = () => $('#tmrGo').click();
  const tg = $('#tmrGo'); if (tg) tg.onclick = () => { st.timer = st.timer.running ? { left: timerLeft(st), running: false } : { left: timerLeft(st) || st.minutes * 60, running: true, at: Date.now() }; re(); };
  const tr = $('#tmrReset'); if (tr) tr.onclick = () => { st.timer = { left: st.minutes * 60, running: false }; re(); };
  $('#rmStep').onclick = () => { if (!confirmDel()) return; SES.steps.splice(SES.idx, 1); SES.idx = Math.min(SES.idx, SES.steps.length); re(); };
  $('#addStep').onclick = openAddStep;
  $('#cancelSes').onclick = () => { if (!confirmDel()) return; SES = null; sesSave(); renderTrain(); toast('Сесс цуцлагдлаа'); };
}

function renderFinish(host) {
  const rows = SES.steps.map(s => ({ s, r: compute(s), d: drill(s.item) }));
  const toSave = rows.filter(x => x.d && x.r);
  host.innerHTML = `<div class="grid g2">
    <div class="card"><h3>Бэлтгэлийн дүн <small>${esc(DAY_LABEL[SES.day] || SES.day)} · ${mmss((Date.now() - SES.startedAt) / 1000)}</small></h3>
      ${rows.map(({ s, r, d }, i) => `<div class="sumrow ${!r && d ? 'skip' : ''}"><span class="stp ${r ? 'done' : ''}" data-go="${i}">${i + 1}</span><div style="min-width:0"><b>${esc(s.item)}</b>${s.stepNote ? `<div class="muted" style="font-size:12.5px">${esc(s.stepNote)}</div>` : ''}</div><span class="mono">${r ? esc(r.text) : d ? '<span class="muted">алгассан</span>' : '<span class="muted">—</span>'}</span></div>`).join('')}
      <div class="flex" style="margin-top:12px"><button class="btn ghost sm" id="backSes">← Буцах</button><button class="btn ghost sm" id="addStep2">＋ Дасгал нэмэх</button></div>
    </div>
    <div class="card"><h3>Төгсгөл</h3>
      <div class="field"><label>Ядаргаа <span class="muted">(1 ядарсан · 5 сэргэг)</span></label><div class="scale" data-g="fatigue">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="chip ${SES.fatigue == n ? 'on' : ''}" data-v="${n}">${n}</button>`).join('')}</div></div>
      <div class="field"><label>Төвлөрөл <span class="muted">(1 муу · 5 сайн)</span></label><div class="scale" data-g="focus">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="chip ${SES.focus == n ? 'on' : ''}" data-v="${n}">${n}</button>`).join('')}</div></div>
      <div class="field"><label>Сессийн тэмдэглэл</label><input class="inp" id="sesNote" value="${esc(SES.note)}" placeholder="Жишээ нь: D16 сайн, сүүлийн хагаст ядарсан"></div>
      <button class="btn pri" style="width:100%" id="saveSes" ${toSave.length ? '' : 'disabled'}>Хадгалах · ${toSave.length} дасгал</button>
      <button class="btn danger sm" style="width:100%;margin-top:10px" id="cancelSes2">Хадгалахгүй цуцлах</button>
    </div></div>`;
  host.querySelectorAll('[data-g]').forEach(g => g.onclick = e => { const b = e.target.closest('.chip'); if (!b) return; SES[g.dataset.g] = SES[g.dataset.g] == b.dataset.v ? null : +b.dataset.v; sesSave(); renderTrain(); });
  $('#sesNote').oninput = e => { SES.note = e.target.value; sesSave(); };
  host.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { SES.idx = +b.dataset.go; sesSave(); renderTrain(); });
  $('#backSes').onclick = () => { SES.idx = Math.max(0, SES.steps.length - 1); sesSave(); renderTrain(); };
  $('#addStep2').onclick = openAddStep;
  $('#cancelSes2').onclick = () => { if (!confirmDel()) return; SES = null; sesSave(); renderTrain(); };
  $('#saveSes').onclick = async () => {
    if (!SES.fatigue || !SES.focus) { toast('Ядаргаа, төвлөрлөө үнэлнэ үү.', true); return; }
    const list = toSave.map(({ s, r }) => ({ date: SES.date, day: DAY_SAVE[SES.day] ?? '', drill: s.item, attempts: r.attempts, result: r.result,
      fatigue: SES.fatigue, focus: SES.focus, note: [s.stepNote, SES.note].filter(Boolean).join(' · '), sessionId: SES.id, sets: r.sets }));
    $('#saveSes').disabled = true;
    try { await save(() => api('addEntries', VIEW, list)); SES = null; TRAIN_DATE = null; sesSave(); renderTrain(); toast(`Бэлтгэл хадгалагдлаа ✓ ${list.length} дасгал`); show('dash'); }
    catch (err) { toast(err.message, true); $('#saveSes').disabled = false; }
  };
}

/* ---------------- Модалууд ---------------- */

function openAddStep() {
  const host = $('#modalHost');
  $('#modalTitle').textContent = 'Дасгал нэмэх';
  host.innerHTML = `<div class="chips">${DATA.drills.map(d => `<button class="chip" data-pick="${esc(d.name)}">${esc(d.name)}</button>`).join('')}<button class="chip" data-pick="Халаалт">Халаалт</button></div>
    <div class="field" style="margin-top:14px"><label>Минут (заавал биш)</label><input class="inp" type="number" id="asMin" inputmode="numeric"></div>`;
  $('#modal').classList.add('on');
  host.onclick = e => {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    const at = SES.idx >= SES.steps.length ? SES.steps.length : SES.idx + (SES.steps.length ? 1 : 0);
    SES.steps.splice(at, 0, newStep(b.dataset.pick, +$('#asMin').value || null, null, ''));
    SES.idx = at; sesSave(); $('#modal').classList.remove('on'); host.onclick = null; renderTrain();
  };
}

function openQuick() {
  const host = $('#modalHost');
  $('#modalTitle').textContent = 'Нэг дасгал бүртгэх';
  host.onclick = null;
  host.innerHTML = formHTML({ id: 'q' });
  $('#modal').classList.add('on');
  bindForm(host, async e => {
    try { await save(() => api('addEntries', VIEW, [e])); $('#modal').classList.remove('on'); toast('Бүртгэгдлээ ✓'); }
    catch (err) { toast(err.message, true); }
  });
}
