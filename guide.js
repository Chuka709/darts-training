/* =====================================================================
 * Заавар: 12 долоо хоногийн систем, долоо хоногийн хуваарь, дасгалын сан.
 * Админ хуваарь болон дасгалын зааврыг эндээс засна (Sheet-д хадгалагдана).
 * ===================================================================== */

let GUIDE_PHASE = null;
const PHASE_KEYS = ['Үнэлгээ', 'Суурь', 'Хөнгөлөлт', 'Хөгжүүлэлт', 'Тоглолт', 'Хурцлалт'];
const PHASE_INFO = {
  'Үнэлгээ': '0-р долоо хоног. Тайван нөхцөлд тестээ өгч суурь түвшнээ тогтооно.',
  'Суурь': '1–3-р долоо хоног. Техник ба оноо. Нэг байнд олон давтах блок бэлтгэл давамгайлна.',
  'Хөнгөлөлт': '4, 8-р долоо хоног. Ачааллыг 40% бууруулж тестээ давтана.',
  'Хөгжүүлэлт': '5–7-р долоо хоног. Давхар, дуусгалт, холимог бэлтгэл, дарамтын дүрэм.',
  'Тоглолт': '9–11-р долоо хоног. Тоглолтын загварчлал, хүчтэй өрсөлдөгч, тэмцээн.',
  'Хурцлалт': '12-р долоо хоног. Ачааллыг 50% бууруулж хурц байдлаа хадгалан, эцсийн тест өгнө.',
};
const PRINCIPLES = [
  ['Чанар > хэмжээ', 'Өдөрт 60–90 минут төвлөрсөн бэлтгэл нь олон цаг зорилгогүй шидэхээс илүү үр дүнтэй.'],
  ['Бүгдийг хэмж', 'Хэмжээгүй бэлтгэл бол зүгээр л шидэлт. Сесс бүрээ цуврал бүрээр нь бүртгэ.'],
  ['Нэг өөрчлөлт', 'Техникт нэг удаад нэг л өөрчлөлт хийж, 3–4 долоо хоног туршина.'],
  ['Дарамтыг бэлтгэ', 'Хөгжүүлэлт үеэс дарамтын дүрэм, 9-р долоо хоногоос бодит өрсөлдөгч нэмнэ.'],
  ['Дэг сахи', 'Шидэлт бүрийн өмнө: байрлал → амьсгал → харц → шидэлт (3–5 сек).'],
  ['Гадаад фокус', 'Гарын хөдөлгөөн биш, бай болон сумны нисэлтийг бод.'],
];

function guideCard(d, compact) {
  const steps = String(d.steps || '').split('\n').map(x => x.replace(/^\d+\.\s*/, '').trim()).filter(Boolean);
  const body = `
    ${d.goal ? `<div class="gsec"><span>Зорилго</span><p>${esc(d.goal)}</p></div>` : ''}
    ${d.rules ? `<div class="gsec"><span>Дүрэм</span><p>${esc(d.rules)}</p></div>` : ''}
    ${steps.length ? `<div class="gsec"><span>Алхам</span><ol>${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>` : ''}
    ${d.target ? `<div class="gsec ok"><span>Зорилт</span><p>${esc(d.target)}</p></div>` : ''}
    ${d.mistakes ? `<div class="gsec bad"><span>Түгээмэл алдаа</span><p>${esc(d.mistakes)}</p></div>` : ''}`;
  const empty = !d.goal && !d.rules && !steps.length && !d.target && !d.mistakes;
  if (compact) return `<details class="card gcard" ${empty ? '' : 'open'}><summary><b>Заавар</b><span class="muted">▾</span></summary>${empty ? '<p class="muted">Заавар оруулаагүй байна.</p>' : body}</details>`;
  return `<div class="card gcard"><div class="flex between"><div><b style="font-size:16px">${esc(d.name)}</b>
      <div class="muted" style="font-size:12.5px">${d.type === '%' ? 'Хувийн' : 'Онооны'} дасгал · ${esc(/^sets:/.test(d.input || '') ? `${d.input.split(':')[1]} сумын цуврал` : INPUT_LABEL[d.input] || 'Энгийн')}</div></div>
      ${isAdmin() ? `<button class="btn ghost sm" data-gedit="${esc(d.name)}">Засах</button>` : ''}</div>
    ${empty ? '<p class="muted">Заавар оруулаагүй байна.</p>' : body}</div>`;
}

function renderGuide() {
  const host = $('#guideHost'); if (!host || !DATA) return;
  const cw = curWeek(), curPk = phaseKey(phaseOf(cw));
  const pks = PHASE_KEYS.filter(k => (DATA.schedule || []).some(r => r.phase === k) || k === curPk);
  if (!GUIDE_PHASE || !pks.includes(GUIDE_PHASE)) GUIDE_PHASE = pks.includes(curPk) ? curPk : pks[0];
  const days = ['Тест', 'A', 'B', 'C', 'S', 'R'];
  host.innerHTML = `
  <div class="section-title">Заавар</div>
  <p class="section-sub">12 долоо хоногийн систем, өдөр бүрийн хуваарь, дасгал бүрийг хэрхэн хийх.</p>
  <div class="grid g2" style="margin-bottom:14px">
    <div class="card"><h3>12 долоо хоногийн систем <small>одоо ${cw}-р долоо хоног</small></h3>
      ${PHASE_KEYS.map(k => { const ws = DATA.phases.filter(p => phaseKey(p.name) === k).map(p => p.week);
        return `<div class="phrow ${k === curPk ? 'now' : ''}"><b>${esc(k)}</b><span class="mono muted">${ws.length ? (ws.length > 1 ? ws[0] + '–' + ws[ws.length - 1] : ws[0]) : ''}</span><p>${esc(PHASE_INFO[k] || '')}</p></div>`; }).join('')}
    </div>
    <div class="card"><h3>Гол зарчим</h3>
      ${PRINCIPLES.map(([t, d], i) => `<div class="prin"><span>${i + 1}</span><div><b>${t}</b><p>${d}</p></div></div>`).join('')}
    </div>
  </div>
  <div class="card" style="margin-bottom:14px">
    <h3>Долоо хоногийн хуваарь</h3>
    <div class="chips" id="gPhase" style="margin-bottom:14px">${pks.map(k => `<button class="chip ${k === GUIDE_PHASE ? 'on' : ''}" data-ph="${esc(k)}">${esc(k)}</button>`).join('')}</div>
    <div class="sched">${days.map(d => { const pl = planFor(GUIDE_PHASE, d); if (!pl.length && !isAdmin()) return '';
      const mins = pl.reduce((s, r) => s + (r.minutes || 0), 0);
      return `<div class="sday"><div class="flex between"><b>${esc(DAY_LABEL[d])}</b><span class="flex">${mins ? `<span class="tag">${mins} мин</span>` : ''}${isAdmin() ? `<button class="btn ghost sm" data-sedit="${d}">Засах</button>` : ''}</span></div>
        ${pl.length ? `<ol>${pl.map(r => `<li><b>${esc(r.item)}</b>${r.param ? ` × ${r.param}` : ''}${r.minutes ? ` <span class="muted">· ${r.minutes} мин</span>` : ''}${r.note ? `<div class="muted">${esc(r.note)}</div>` : ''}</li>`).join('')}</ol>` : '<p class="muted" style="margin:6px 0 0">Хоосон</p>'}</div>`; }).join('')}</div>
    <p class="muted" style="font-size:12.5px;margin:12px 0 0">Долоо хоногийн жишиг: Да A · Мя B · Лх C · Пү A · Ба B · Бя тоглолт · Ня амралт. «Бэлтгэл» хэсэгт өдрөө сонгож хуваарийг алхам алхмаар хийнэ.</p>
  </div>
  <div class="flex between" style="margin:20px 0 10px"><div class="section-title" style="margin:0">Дасгалын сан</div></div>
  <div class="grid g2">${DATA.drills.map(d => guideCard(d, false)).join('')}</div>`;
  $('#gPhase').onclick = e => { const b = e.target.closest('[data-ph]'); if (b) { GUIDE_PHASE = b.dataset.ph; renderGuide(); } };
}

/* ---------------- Админ: дасгалын заавар засах ---------------- */
const INPUT_OPTS = [['sets:9', '9 сумын цуврал (0–9)'], ['sets:3', '3 сумын ээлж (0–3)'], ['bobs27', "Bob's 27"], ['ladder', 'Дуусгалтын шат'], ['c121', '121 (✓/✗)'], ['legs', "Leg-ийн дундаж"], ['winloss', 'Ялалт / ялагдал'], ['simple', 'Энгийн (оролдлого + үр дүн)']];

function openDrillEdit(name) {
  const d = DATA.drills.find(x => x.name === name); if (!d) return;
  $('#modalTitle').textContent = d.name;
  const host = $('#modalHost'); host.onclick = null;
  const ta = (k, l, rows) => `<div class="field"><label>${l}</label><textarea class="inp" rows="${rows}" data-k="${k}">${esc(d[k] || '')}</textarea></div>`;
  host.innerHTML = `
    <div class="field"><label>Оролтын хэлбэр</label><select class="inp" data-k="input">${INPUT_OPTS.map(([v, l]) => `<option value="${v}" ${d.input === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    ${ta('goal', 'Зорилго', 2)}${ta('rules', 'Дүрэм', 3)}${ta('steps', 'Алхам (мөр бүр нэг алхам)', 4)}${ta('target', 'Зорилт', 2)}${ta('mistakes', 'Түгээмэл алдаа', 2)}
    <button class="btn pri" style="width:100%" id="gdSave">Хадгалах</button>`;
  $('#modal').classList.add('on');
  $('#gdSave').onclick = async () => {
    const upd = { ...d }; host.querySelectorAll('[data-k]').forEach(el => upd[el.dataset.k] = el.value);
    const list = DATA.drills.map(x => x.name === d.name ? upd : x);
    try { await save(() => api('saveDrills', VIEW, list)); $('#modal').classList.remove('on'); toast('Заавар хадгалагдлаа ✓'); }
    catch (err) { toast(err.message, true); }
  };
}

/* ---------------- Админ: хуваарь засах ---------------- */
function openSchedEdit(day) {
  const pk = GUIDE_PHASE;
  let rows = planFor(pk, day).map(r => ({ item: r.item, minutes: r.minutes ?? '', param: r.param ?? '', note: r.note || '' }));
  $('#modalTitle').textContent = `${pk} · ${DAY_LABEL[day]}`;
  const host = $('#modalHost'); host.onclick = null;
  const opts = [...DATA.drills.map(d => d.name), 'Халаалт', 'Мардлын самбар', 'Амралт'];
  const draw = () => {
    host.innerHTML = `<datalist id="itemList">${opts.map(o => `<option value="${esc(o)}">`).join('')}</datalist>
      <div id="srows">${rows.map((r, i) => `<div class="srow" data-i="${i}">
        <div class="flex"><span class="mono muted">${i + 1}</span><input class="inp" list="itemList" data-k="item" value="${esc(r.item)}" placeholder="Дасгал эсвэл алхам" style="flex:1">
          <button class="btn ghost sm" data-mv="-1" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn ghost sm" data-mv="1" ${i === rows.length - 1 ? 'disabled' : ''}>↓</button><button class="btn ghost sm" data-rm2>✕</button></div>
        <div class="row2" style="margin-top:6px"><input class="inp" type="number" data-k="minutes" value="${r.minutes}" placeholder="Минут"><input class="inp" type="number" data-k="param" value="${r.param}" placeholder="Цуврал / leg / оролдлого"></div>
        <input class="inp" data-k="note" value="${esc(r.note)}" placeholder="Тайлбар (заавал биш)" style="margin-top:6px"></div>`).join('')}</div>
      <button class="btn ghost sm" id="sAdd" style="margin:6px 0 14px">＋ Алхам нэмэх</button>
      <p class="muted" style="font-size:12px;margin:0 0 12px">Дасгалын нэрийг жагсаалтаас сонговол «Бэлтгэл» хэсэгт оролтын хэлбэр нь гарна. Бусад алхам (халаалт гэх мэт) зөвхөн цаг хэмжигчтэй харагдана.</p>
      <button class="btn pri" style="width:100%" id="sSave">Хадгалах</button>`;
    host.oninput = e => { const r = e.target.closest('.srow'), k = e.target.dataset.k; if (r && k) rows[+r.dataset.i][k] = e.target.value; };
    host.onclick = e => {
      const r = e.target.closest('.srow');
      if (e.target.closest('[data-rm2]')) { rows.splice(+r.dataset.i, 1); return draw(); }
      const mv = e.target.closest('[data-mv]'); if (mv) { const i = +r.dataset.i, j = i + +mv.dataset.mv; [rows[i], rows[j]] = [rows[j], rows[i]]; return draw(); }
      if (e.target.id === 'sAdd') { rows.push({ item: '', minutes: '', param: '', note: '' }); return draw(); }
      if (e.target.id === 'sSave') saveSched();
    };
  };
  const saveSched = async () => {
    try { await save(() => api('saveSchedule', VIEW, pk, day, rows.filter(r => String(r.item).trim()))); $('#modal').classList.remove('on'); toast('Хуваарь хадгалагдлаа ✓'); }
    catch (err) { toast(err.message, true); }
  };
  draw(); $('#modal').classList.add('on');
}

document.addEventListener('click', e => {
  const g = e.target.closest('[data-gedit]'); if (g) { openDrillEdit(g.dataset.gedit); return; }
  const s = e.target.closest('[data-sedit]'); if (s) { openSchedEdit(s.dataset.sedit); return; }
});
