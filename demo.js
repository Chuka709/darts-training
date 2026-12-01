/* =====================================================================
 * Демо backend — config.js-д API_URL хоосон эсвэл хаягт ?demo байвал ашиглана.
 * Apps Script-ийн API-тай ижил функцуудыг санах ойд дуурайна.
 * DEFAULT_DRILLS / DEFAULT_SCHEDULE нь apps-script/Code.gs-ээс хуулсан.
 * ===================================================================== */
const Demo = (() => {
const DEFAULT_DRILLS = {
  'T20 цуврал': ['sets:9',
    'Оноо авах гол бай болох T20-ийг тогтвортой онох.',
    '3 сум × 3 ээлж = 9 сум нэг цуврал. Цуврал бүрт T20-д онолтоо тоолно.',
    '1. Байрлалаа ол, нэг амьсгал ав, харцаа T20-д тогтоо.\n2. 9 сумаа өөрийн хэмнэлээр шид.\n3. Онолтоо дараад 20–30 сек амар.\n4. Цуврал бүрийг ижил дэгээр эхлүүл.',
    'Сүүлийн 4 долоо хоногийн дундаж суурь түвшнээсээ +10%.',
    'Алдсаны дараа хурдлах · тохойгоо өргөх · онох гэж булчингаа чангалах.'],
  'T19 цуврал': ['sets:9',
    'T20 хаагдсан үед шилжих хоёрдогч оноо авах бай.',
    'T20 цувралтай ижил: 9 сум нэг цуврал, T19-д онолт тоолно.',
    '1. Хөлийн байрлалаа бага зэрэг тохируул.\n2. Харцаа T19-д тогтоо.\n3. 9 сум шидэж онолтоо дар.',
    'T20-ийн онолтоос 2–3 пунктээс ихгүй зөрүүтэй байх.',
    'Биеэ эргүүлж онилох · T20-ийн хэмнэлийг хуулах гэж хэт хурдлах.'],
  'Давхар 30 сум': ['sets:3',
    'Leg дуусгах давхрын нарийвчлал.',
    'Дуртай давхар (D20 / D16 / D8) руу 3 сумаар 10 ээлж = 30 сум. Ээлж бүрт онолтоо дарна. Дараа нь хажуугийн давхруудад давтана.',
    '1. Давхраа сонго.\n2. Ээлж бүрийн өмнө дэгээ сахи.\n3. 3 сум шидээд онолтоо дар.\n4. Дарамтын дүрэм: давхар алдвал эхнээс нь эхлүүл (Хөгжүүлэлт үеэс).',
    'Суурь түвшнээсээ +10%. Тэмцээнд хэрэглэдэг 3 давхартаа жигд байх.',
    'Ирмэгээс айж дотогш онилох · алдсан сумаа «засах» гэж шидэлтээ өөрчлөх.'],
  "Bob's 27": ['bobs27',
    'Бүх давхарт дарамттай нөхцөлд онох.',
    '27 оноотой эхэлнэ. D1 → D20 → Bull руу тус бүр 3 сум шидэнэ. Онолт бүр давхрын утгыг нэмнэ. 3 сумаа бүгдийг алдвал давхрын утгыг хасна. 0 буюу түүнээс доош бууртал тоглоно.',
    '1. D1-ээс эхэл.\n2. Давхар бүрт 3 сум шидээд онолтоо дар (0–3).\n3. Оноо автоматаар бодогдоно.',
    'Тоглолтыг эерэг оноотой дуусгах. Дундаж оноо 4 долоо хоногоор өсөх.',
    'Жижиг давхруудыг (D1–D5) хөнгөн хандах · оноо сөрөг болоход бууж өгөх.'],
  '121': ['c121',
    'Дуусгалтын зам сонгох, тохируулах шидэлт, давхрыг нэг дор.',
    '121-ээс эхэлнэ. 9 сумд (3 ээлж) дуусгавал дараагийн бай +1 болно. Чадахгүй бол сүүлд амжилттай дуусгасан оноондоо буцна.',
    '1. Байгаа оноогоо хар.\n2. Дуусгалтын замаа төлөвлө.\n3. Амжилттай бол ✓, үгүй бол ✗ дар.',
    'Хүрсэн дээд оноо долоо хоногоор өсөх.',
    'Замаа шидэж байх дундаа өөрчлөх · тохируулах шидэлтэд хэт эрсдэл гаргах.'],
  'Дуусгалтын шат': ['ladder',
    'Бага оноон дээрх дуусгалтыг найдвартай болгох (Ван дер Воорт / Ван Гервен).',
    '51–60 оноонд 10 удаа дуусгахыг оролдоно. 7-оос дээш амжилттай бол 61–70 руу шилжинэ гэх мэт.',
    '1. Шатан доторх оноог санамсаргүй сонго.\n2. 10 оролдлого хий.\n3. Амжилттай тоогоо дар.',
    'Шат бүрт 7/10. Хүрсэн шат долоо хоногоор өсөх.',
    'Ижил оноог давтан сонгох · алдсан дуусгалтын дараа яарах.'],
  '501 дундаж': ['legs',
    'Тоглолтын нөхцөл дэх оноо авалт, дуусгалтыг нэгтгэх.',
    'Leg бүрийн 3 сумын дундажийг (апп эсвэл тооцоолуураар) оруулна.',
    '1. 501-ээс эхэлж давхраар дуусгана.\n2. Leg бүрийн дунджаа оруул.',
    'Сүүлийн 4 долоо хоногийн гулсах дундаж суурьтайгаа харьцуулахад өсөх.',
    'Оноо авалтад анхаарч дуусгалтаа хойш тавих · leg хооронд дэгээ мартах.'],
  'Сүүдэр өрсөлдөгч': ['winloss',
    'Апп-ын CPU-тай дарамттай тоглолт.',
    'CPU-гийн түвшинг өөрийн дунджаас ~5 оноогоор өндөр тохируулна. Leg бүрийн ялалт/ялагдлыг дарна.',
    '1. CPU түвшнээ тохируул.\n2. Leg бүрийн дараа Ялсан / Ялагдсан дар.',
    'Ялалтын хувь 50%-иас дээш болбол CPU-гийн түвшинг өсгөнө.',
    'Хожигдож байхдаа шидэлтийн хэмнэлээ өөрчлөх.'],
  'Around the clock': ['simple',
    'Бүх сегментийн нарийвчлал (анхан, дунд түвшин).',
    '1-ээс 20 хүртэл дараалан онох. Зарцуулсан сумаа тоолно (бага байх тусам сайн).',
    '1. 1-ээс эхэл.\n2. Онох бүрт дараагийн тоо руу шилж.\n3. Нийт сумаа оруул.',
    'Зарцуулсан сумны тоо буурах.',
    'Хурдлах.'],
  'Тэмцээний дундаж': ['legs',
    'Дарамттай нөхцөлийн гүйцэтгэлийг хэмжих.',
    'Хүнтэй тоглосон тоглолт, лиг, тэмцээний leg бүрийн 3 сумын дундажийг оруулна.',
    '1. Тоглолт бүрийн дараа leg-ийн дунджуудаа оруул.',
    'Бэлтгэлийн дундажтай зөрүү 10%-иас бага байх.',
    'Зөвхөн сайн тоглолтоо бүртгэх.'],
};
const DEFAULT_SCHEDULE = (() => {
  const W = ['Халаалт', 10, null, 'Хурдлахгүй, хэмнэлээ ол. Дуртай давхар руугаа хэдэн сум шидээд дуусга.'];
  const M = ['Мардлын самбар', 10, null, 'Самбараа өвөр дээрээ тавиад 2–170 дуусгалтын замыг сумаар байрлуул. Алдсан тохиолдолд ямар зам үлдэхийг тооцоол.'];
  const REST = [['Амралт', null, null, 'Бие амраана. Шидэлт хийхгүй.'], M];
  const MATCH = [W, ['Тэмцээний дундаж', null, 3, 'Хүнтэй тоглох эсвэл лиг. Leg бүрийн дундажаа оруул.']];
  const TEST = [W, ['T20 цуврал', null, 11, '99 сум (11 цуврал).'], ["Bob's 27", null, null, ''], ['Давхар 30 сум', null, 10, 'D20, D16, D8 тус бүрт тусад нь бүртгэж болно.'], ['121', null, 15, ''], ['501 дундаж', null, 10, '10 leg.']];
  return {
    'Үнэлгээ': { 'Тест': TEST, 'R': REST },
    'Суурь': {
      A: [W, ['T20 цуврал', 30, 10, 'Блок бэлтгэл: нэг байнд тогтвортой давт.'], ['T19 цуврал', 10, 4, ''], ['Давхар 30 сум', 15, 10, ''], ['501 дундаж', 10, 1, '']],
      B: [W, ["Bob's 27", 15, null, ''], ['Давхар 30 сум', 15, 10, 'D20 / D16 / D8 ээлжлэх.'], ['Дуусгалтын шат', 20, null, ''], ['121', 15, 15, '']],
      C: [W, ['501 дундаж', 30, 3, ''], ['T20 цуврал', 20, 5, ''], ['121', 15, 15, '']],
      S: MATCH, R: REST },
    'Хөнгөлөлт': {
      'Тест': TEST,
      A: [W, ['T20 цуврал', 15, 5, 'Ачааллыг 40% бууруулна.'], ['Давхар 30 сум', 10, 10, '']],
      B: [W, ["Bob's 27", 15, null, ''], ['121', 10, 10, '']],
      S: MATCH, R: REST },
    'Хөгжүүлэлт': {
      A: [W, ['T20 цуврал', 25, 8, ''], ['T19 цуврал', 10, 4, 'T20 / T19 ээлжлэн шидэж холимог бэлтгэл хий.'], ['Давхар 30 сум', 15, 10, 'Дарамтын дүрэм: давхар алдвал цувралаа эхнээс нь эхлүүл.'], ['501 дундаж', 10, 2, '']],
      B: [W, ["Bob's 27", 15, null, ''], ['Давхар 30 сум', 15, 10, 'Бай бүрийг солих холимог бэлтгэл.'], ['Дуусгалтын шат', 20, null, ''], ['121', 15, 15, '']],
      C: [W, ['Сүүдэр өрсөлдөгч', 30, 5, ''], ['Давхар 30 сум', 20, 10, 'Дарамтын тоглоом: «сүүлийн сум» дүрэм — ээлж бүрийн 3 дахь сум заавал онох ёстой.'], ['121', 15, 15, '']],
      S: MATCH, R: REST },
    'Тоглолт': {
      A: [W, ['T20 цуврал', 20, 6, ''], ['Давхар 30 сум', 15, 10, ''], ['501 дундаж', 30, 3, '']],
      B: [W, ["Bob's 27", 15, null, ''], ['Дуусгалтын шат', 20, null, ''], ['121', 20, 15, '']],
      C: [W, ['Сүүдэр өрсөлдөгч', 40, 7, 'Хүчтэй өрсөлдөгчтэй тоглох боломжтой бол түүгээр солино.'], ['121', 15, 15, ''], ['501 дундаж', 20, 3, '']],
      S: MATCH, R: REST },
    'Хурцлалт': {
      'Тест': TEST,
      A: [W, ['T20 цуврал', 15, 5, 'Ачааллыг 50% бууруулж хурц байдлаа хадгална.'], ['Давхар 30 сум', 10, 10, '']],
      B: [W, ["Bob's 27", 15, null, '']],
      S: MATCH, R: REST },
  };
})();
  const clone = o => JSON.parse(JSON.stringify(o));
  const TYPES = { 'T20 цуврал': '%', 'T19 цуврал': '%', 'Давхар 30 сум': '%', "Bob's 27": 'Оноо', '121': 'Оноо', 'Дуусгалтын шат': 'Оноо', '501 дундаж': 'Оноо', 'Сүүдэр өрсөлдөгч': '%', 'Around the clock': 'Оноо', [TOUR]: 'Оноо' };
  const drills = Object.keys(TYPES).map(n => { const d = DEFAULT_DRILLS[n] || ['simple', '', '', '', '', '']; return { name: n, type: TYPES[n], attemptsLabel: '', resultLabel: '', input: d[0], goal: d[1], rules: d[2], steps: d[3], target: d[4], mistakes: d[5] }; });
  const schedule = [];
  Object.keys(DEFAULT_SCHEDULE).forEach(ph => Object.keys(DEFAULT_SCHEDULE[ph]).forEach(day => DEFAULT_SCHEDULE[ph][day].forEach((x, i) =>
    schedule.push({ phase: ph, day, order: i + 1, item: x[0], minutes: x[1], param: x[2], note: x[3] || '' }))));
  const phases = [[0, 'Үнэлгээ'], [1, 'Суурь'], [2, 'Суурь'], [3, 'Суурь'], [4, 'Хөнгөлөлт + Тест 1'], [5, 'Хөгжүүлэлт'], [6, 'Хөгжүүлэлт'], [7, 'Хөгжүүлэлт'], [8, 'Хөнгөлөлт + Тест 2'], [9, 'Тоглолт'], [10, 'Тоглолт'], [11, 'Тоглолт'], [12, 'Хурцлалт + Тест 3']].map(([w, n]) => ({ week: w, name: n }));
  let seed = 7; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const players = [{ id: 'P1', name: 'Чука', lvl: 52, days: 38 }, { id: 'P2', name: 'Болд', lvl: 61, days: 30 }, { id: 'P3', name: 'Сараа', lvl: 44, days: 24 }]
    .map(p => ({ ...p, active: true, startDate: addDays(todayISO(), -p.days), created: addDays(todayISO(), -p.days - 5), note: '' }));
  const base = { P1: { 'T20 цуврал': .15, 'Давхар 30 сум': .12, "Bob's 27": -80, '121': 124, '501 дундаж': 52 }, P2: { 'T20 цуврал': .2, 'Давхар 30 сум': .16, '501 дундаж': 61 }, P3: { 'T20 цуврал': .1, '501 дундаж': 44 } };
  const entries = []; let row = 2;
  const setsOf = (n, size, p) => Array.from({ length: n }, (_, i) => Math.max(0, Math.min(size, Math.round(size * (p + (rnd() - .5) * .25 - i * .006)))));
  players.forEach(pl => {
    const L = pl.lvl, start = pl.startDate, k = L / 52;
    for (let i = -5; i <= pl.days; i++) {
      const d = addDays(start, i), wd = new Date(dParse(d)).getUTCDay(); if (wd === 0 || rnd() < .15) continue;
      const p = Math.max(0, i) / 38, fat = Math.max(1, Math.min(5, Math.round(3.4 + rnd() * 1.6 - (rnd() < .15 ? 2 : 0)))), fo = Math.max(1, Math.min(5, Math.round(3 + rnd() * 2))), boost = (fat - 3) * .012;
      const day = i < 0 ? 'Тест' : ['', 'A', 'B', 'C', 'A', 'B', 'Тэмцээн'][wd], sid = 'S' + pl.id + i;
      const add = (drill, a, r, sets) => entries.push({ row: row++, playerId: pl.id, date: d, day, drill, attempts: a, result: r, fatigue: fat, focus: fo, note: '', sessionId: sid, sets: sets || '' });
      if (day === 'A' || day === 'Тест') { const s = setsOf(10, 9, .15 * k + .05 * p + boost); add('T20 цуврал', 90, s.reduce((x, y) => x + y, 0), s.join(',')); add('501 дундаж', 1, +(L + 9 * p + boost * 120 + (rnd() - .5) * 6).toFixed(1)); }
      if (day === 'B' || day === 'Тест') { const s = setsOf(10, 3, .12 * k + .06 * p + boost); add('Давхар 30 сум', 30, s.reduce((x, y) => x + y, 0), s.join(',')); add("Bob's 27", 1, Math.round(-80 * (2 - k) + 150 * p + (rnd() - .5) * 90)); }
      if (day === 'C') { add('121', 15, Math.round(124 + 8 * p + rnd() * 4)); add('501 дундаж', 3, +(L + 1 + 8 * p + (rnd() - .5) * 6).toFixed(1)); }
      if (day === 'Тэмцээн') add(TOUR, 9, +(L - 6 + 6 * p + (rnd() - .5) * 7).toFixed(1));
    }
  });
  const st = { gapThreshold: .10, fatigueThreshold: 2.5, teamVisible: true };
  let sess = { role: 'admin', playerId: 'P1' };
  const pub = p => ({ id: p.id, name: p.name, active: p.active, startDate: p.startDate, created: p.created, note: p.note });
  const isP = n => (drills.find(d => d.name === n) || {}).type === '%';
  const wait = v => new Promise(r => setTimeout(() => r(clone(v)), 200));
  const data = pid => {
    const p = players.find(x => x.id === (sess.role === 'admin' ? (pid || sess.playerId) : sess.playerId)), b = base[p.id] || {};
    return wait({ me: sess.role === 'admin' ? { role: 'admin', name: 'Админ', playerId: sess.playerId } : { role: 'player', name: p.name, playerId: p.id }, player: pub(p),
      settings: { ...st, startDate: p.startDate }, phases, schedule, drills: drills.map(d => ({ ...d, baseline: b[d.name] ?? null })),
      entries: entries.filter(e => e.playerId === p.id), players: sess.role === 'admin' ? players.map(pub) : [], sheetUrl: '' });
  };
  const pidOfRow = r => (entries.find(e => e.row === r) || {}).playerId;
  return {
    getPublicPlayers: () => wait(players.filter(p => p.active).map(p => ({ id: p.id, name: p.name }))),
    login: (k, pid, sec) => { if (!sec) return Promise.reject(new Error('Нэвтрэх мэдээлэл буруу байна.')); sess = k === 'admin' ? { role: 'admin', playerId: 'P1' } : { role: 'player', playerId: pid }; return wait({ token: 'demo' }); },
    logout: () => wait(true),
    getData: (t, pid) => data(pid),
    addEntries: (t, pid, l) => { const id = sess.role === 'admin' ? pid : sess.playerId; l.forEach(e => entries.push({ ...e, playerId: id, attempts: e.attempts === '' ? null : e.attempts, row: row++ })); return data(id); },
    updateEntry: (t, r, e) => { const i = entries.findIndex(x => x.row === r); entries[i] = { ...e, playerId: entries[i].playerId, attempts: e.attempts === '' ? null : e.attempts, row: r }; return data(entries[i].playerId); },
    deleteEntry: (t, r) => { const pid = pidOfRow(r); entries.splice(entries.findIndex(x => x.row === r), 1); return data(pid); },
    saveProfile: (t, pid, pr) => { const p = players.find(x => x.id === pid); if (pr.startDate) p.startDate = pr.startDate; base[pid] = pr.baselines; return data(pid); },
    saveSettings: (t, pid, s) => { Object.assign(st, s); return data(pid); },
    saveDrills: (t, pid, l) => { drills.splice(0, drills.length, ...l.map(d => { const { baseline, ...rest } = d; return rest; })); return data(pid); },
    saveSchedule: (t, pid, ph, day, rows) => { for (let i = schedule.length - 1; i >= 0; i--) if (schedule[i].phase === ph && schedule[i].day === day) schedule.splice(i, 1);
      rows.forEach((r, i) => schedule.push({ phase: ph, day, order: i + 1, item: r.item, minutes: r.minutes === '' ? null : +r.minutes, param: r.param === '' ? null : +r.param, note: r.note || '' })); return data(pid); },
    changePin: () => wait(true),
    savePlayer: (t, d) => { let p = players.find(x => x.id === d.id); if (!p) { p = { id: 'P' + (players.length + 1), created: todayISO() }; players.push(p); } Object.assign(p, { name: d.name, startDate: d.startDate, note: d.note, active: d.id ? d.active : true }); return data(p.id); },
    setAdminPlayer: (t, pid) => { sess.playerId = pid; return data(pid); },
    getTeam: () => {
      const today = dParse(todayISO()), D = 864e5, av = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
      return wait(players.filter(p => p.active).map(p => {
        const es = entries.filter(e => e.playerId === p.id), m = e => isP(e.drill) ? e.result / e.attempts : e.result;
        const rec = es.filter(e => today - dParse(e.date) < 28 * D), prv = es.filter(e => { const x = today - dParse(e.date); return x >= 28 * D && x < 56 * D; });
        const of = (l, n) => av(l.filter(e => e.drill === n).map(m)); const a = of(rec, '501 дундаж'), pp = of(prv, '501 дундаж'), b = (base[p.id] || {})['501 дундаж'];
        return { id: p.id, name: p.name, days7: new Set(es.filter(e => today - dParse(e.date) < 7 * D).map(e => e.date)).size, entries: es.length, last: es.reduce((x, e) => e.date > x ? e.date : x, ''),
          avg501: a, trend501: a != null && pp != null ? a - pp : null, vsBase501: a != null && b ? (a - b) / Math.abs(b) : null, t20: of(rec, 'T20 цуврал'), dbl: of(rec, 'Давхар 30 сум'), tour: of(rec, TOUR) };
      }));
    },
  };
})();
