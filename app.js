/* ================= Data layer ================= */
const CFG = window.DARTS_CONFIG || {};
// API_URL хоосон эсвэл хаягт ?demo байвал демо горимоор ажиллана.
const USE_API = !!CFG.API_URL && !/[?&]demo\b/.test(location.search);
let DATA = null;
const KEY = ['501 дундаж','T20 цуврал','Давхар 30 сум',"Bob's 27"];
const TOUR = 'Тэмцээний дундаж';
const DAY_TYPES = [['A','A · Оноо'],['B','B · Давхар'],['C','C · Тоглолт'],['Тэмцээн','Тэмцээн'],['Тест','Тест']];
const WEEKPLAN = ['R','A','B','C','A','B','S']; // Ням=0

let TOKEN=null,VIEW=null;
try{TOKEN=localStorage.getItem('darts_token')}catch(e){}
/**
 * Apps Script /exec руу POST хийнэ. Content-Type заахгүй (text/plain) тул CORS preflight гарахгүй.
 * Хариу: {ok:true,data} эсвэл {ok:false,error}
 */
async function call(fn, ...args){
  if(!USE_API) return Demo[fn](...args);
  let res;
  try{res=await fetch(CFG.API_URL,{method:'POST',body:JSON.stringify({fn,args}),redirect:'follow'})}
  catch(e){throw new Error('Сервертэй холбогдож чадсангүй. Интернэтээ шалгана уу.')}
  let j;try{j=await res.json()}catch(e){throw new Error('Серверийн хариу буруу байна. API_URL болон deploy-ийн «Anyone» тохиргоог шалгана уу.')}
  if(!j.ok) throw new Error(j.error||'Алдаа гарлаа');
  return j.data;
}
/** Нэвтэрсэн хэрэглэгчийн дуудлага: token-г автоматаар нэмж, хугацаа дуусвал нэвтрэх дэлгэц гаргана. */
async function api(fn,...args){
  try{return await call(fn,TOKEN,...args)}
  catch(err){if(String(err.message).indexOf('SESSION_EXPIRED')!==-1){setToken(null);showLogin('Нэвтрэх хугацаа дууссан. Дахин нэвтэрнэ үү.');throw new Error('SESSION_EXPIRED')}throw err}
}

/* ================= Helpers ================= */
const $ = s=>document.querySelector(s);
const esc = s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dParse = s=>{const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)};
const todayISO = ()=>{const t=new Date();return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const addDays=(iso,n)=>{const t=new Date(dParse(iso)+n*864e5);return t.toISOString().slice(0,10)};
const avg = a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const sd = a=>{if(a.length<2)return null;const m=avg(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1))};
function drill(name){return DATA.drills.find(d=>d.name===name)}
function isPct(name){const d=drill(name);return d?d.type==='%':false}
function metric(e){
  if(e.result==null) return null;
  if(isPct(e.drill)) return e.attempts?e.result/e.attempts:null;
  return e.result;
}
function fmt(name,v,dp){
  if(v==null||isNaN(v)) return '—';
  return isPct(name)?(v*100).toFixed(dp==null?1:dp)+'%':v.toFixed(dp==null?1:dp);
}
function weekOf(iso){
  if(!DATA.settings.startDate) return 0;
  return Math.max(0,Math.floor((dParse(iso)-dParse(DATA.settings.startDate))/(7*864e5))+1);
}
function phaseOf(w){const p=DATA.phases.find(x=>x.week===Math.min(w,12));return p?p.name:''}
function signCls(v){return v==null?'flat':v>0.0001?'up':v<-0.0001?'down':'flat'}
function pctChg(v){return v==null?'—':(v>0?'+':'')+(v*100).toFixed(1)+'%'}
const MON=['1-р','2-р','3-р','4-р','5-р','6-р','7-р','8-р','9-р','10-р','11-р','12-р'];
const WD=['Ня','Да','Мя','Лх','Пү','Ба','Бя'];
function niceDate(iso){const t=new Date(dParse(iso));return {d:t.getUTCDate(),m:MON[t.getUTCMonth()]+' сар',wd:WD[t.getUTCDay()]}}

/* ================= Analytics ================= */
function enrich(){
  DATA.entries.forEach(e=>{e.week=weekOf(e.date);e.m=metric(e)});
  DATA.entries.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.row-a.row);
}
function vals(name,f){return DATA.entries.filter(e=>e.drill===name&&e.m!=null&&(!f||f(e))).map(e=>e.m)}
function weekAvg(name,w){return avg(vals(name,e=>e.week===w))}
function rolling(name,w){ if(w<1||w>lastWeek()) return null; const lo=Math.max(1,w-3); return avg(vals(name,e=>e.week>=lo&&e.week<=w)) }
function vsBase(name,v){const d=drill(name);if(!d||d.baseline==null||!d.baseline||v==null)return null;return (v-d.baseline)/Math.abs(d.baseline)}
function lastWeek(){return DATA.entries.length?Math.max(...DATA.entries.map(e=>e.week)):0}
function maxWeek(){return Math.max(12,...DATA.entries.map(e=>e.week),curWeek())}
function curWeek(){return weekOf(todayISO())}
function weekStats(w){
  const es=DATA.entries.filter(e=>e.week===w);
  const r501=rolling('501 дундаж',w), rT=rolling(TOUR,w);
  const gap=(r501&&rT!=null)?(r501-rT)/r501:null;
  const fat=avg(es.filter(e=>e.fatigue).map(e=>e.fatigue));
  const p1=rolling('501 дундаж',w-1),p2=rolling('501 дундаж',w-2);
  const decline=w>=3&&r501!=null&&p1!=null&&p2!=null&&r501<p1&&p1<p2;
  let rec='',lvl='';
  if(es.length){
    if(fat!=null&&fat<DATA.settings.fatigueThreshold){rec='Ачааллаа 40% бууруул';lvl='bad'}
    else if(gap!=null&&gap>DATA.settings.gapThreshold){rec='C өдрийг 2 болго';lvl='warn'}
    else if(decline){rec='Дасгалын төрлөө өөрчил';lvl='warn'}
    else {rec='Төлөвлөгөөгөөр үргэлжлүүл';lvl='ok'}
  }
  return {w,n:es.length,gap,fat,rec,lvl,r501,rT};
}
function slope(points){ // [[x,y]]
  if(points.length<2) return null;
  const mx=avg(points.map(p=>p[0])),my=avg(points.map(p=>p[1]));
  let num=0,den=0;points.forEach(([x,y])=>{num+=(x-mx)*(y-my);den+=(x-mx)**2});
  return den?num/den:null;
}
function corr(key){
  const by={};DATA.entries.forEach(e=>{if(e.m!=null)(by[e.drill]=by[e.drill]||[]).push(e.m)});
  const st={};Object.keys(by).forEach(k=>{st[k]={m:avg(by[k]),s:sd(by[k])}});
  const pts=DATA.entries.filter(e=>e.m!=null&&e[key]&&st[e.drill].s).map(e=>[e[key],(e.m-st[e.drill].m)/st[e.drill].s]);
  if(pts.length<8) return {r:null,n:pts.length};
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),sx=sd(xs),sy=sd(ys);
  if(!sx||!sy) return {r:null,n:pts.length};
  const mx=avg(xs),my=avg(ys);
  const r=pts.reduce((s,[x,y])=>s+(x-mx)*(y-my),0)/((pts.length-1)*sx*sy);
  return {r,n:pts.length};
}
function streak(){
  const days=new Set(DATA.entries.map(e=>e.date));let n=0,d=todayISO();
  if(!days.has(d)) d=addDays(d,-1);
  while(days.has(d)){n++;d=addDays(d,-1)}
  return n;
}

/* ================= Charts ================= */
Chart.defaults.color='#8a96a6';Chart.defaults.font.family='Manrope';Chart.defaults.font.size=12;
Chart.defaults.borderColor='#222a35';
const charts={};
function mk(id,cfg){if(charts[id])charts[id].destroy();charts[id]=new Chart(document.getElementById(id),cfg)}
const tip={backgroundColor:'#1b212b',borderColor:'#2e3746',borderWidth:1,padding:10,titleFont:{weight:'700'},bodyFont:{family:'JetBrains Mono'}};

/* ================= Render: dashboard ================= */
function renderHeader(){
  const w=curWeek();
  $('#weekTxt').innerHTML = `<b>${w}-р долоо хоног</b> · ${esc(phaseOf(w)||'Дууссан')}`;
  if(!USE_API){$('#weekPill').classList.add('demo');$('#hdrSub').textContent='Демо горим · жишээ өгөгдөл'}
}
function renderDash(){
  const cw=curWeek();
  // banner: current week, else latest week with data
  let ws=weekStats(cw); if(!ws.n){const lw=DATA.entries[0]?DATA.entries[0].week:null; if(lw!=null) ws=weekStats(lw)}
  const icon={ok:'🎯',warn:'⚠️',bad:'🛑'}[ws.lvl]||'📋';
  const why={ok:'Үзүүлэлтүүд хэвийн байна.',warn:ws.rec.startsWith('C')?`Дарамтын зөрүү ${pctChg(ws.gap).replace('+','')} байна. Босго нь ${(DATA.settings.gapThreshold*100).toFixed(0)}%.`:'501-ийн гулсах дундаж 2 долоо хоног дараалан буурсан.',bad:`Ядаргааны дундаж ${ws.fat?ws.fat.toFixed(1):'—'} байна. Босго нь ${DATA.settings.fatigueThreshold}.`}[ws.lvl];
  $('#banner').innerHTML = ws.rec?`<div class="banner ${ws.lvl==='ok'?'':ws.lvl}"><div class="ic">${icon}</div><div><b>${esc(ws.rec)}</b><span>${ws.w}-р долоо хоногийн зөвлөмж · ${esc(why)}</span></div></div>`
    :`<div class="banner"><div class="ic">📋</div><div><b>Бүртгэл алга байна</b><span>Дээрх цэсний «Бэлтгэл» хэсгээс эхний бэлтгэлээ эхлүүлээрэй.</span></div><button class="btn pri sm" style="margin-left:auto" onclick="show('log')">▶ Бэлтгэл</button></div>`;
  // phases
  let ph='';for(let w=0;w<=12;w++){const t=/Тест|Үнэлгээ/.test(phaseOf(w));ph+=`<div class="ph ${t?'test':''} ${w<cw?'done':''} ${w===cw?'now':''}" title="${w}: ${esc(phaseOf(w))}"></div>`}
  $('#phases').innerHTML=ph; $('#phaseNow').textContent=`${cw}/12 · ${phaseOf(cw)||'Дууссан'}`;
  // KPIs
  const refW = Math.max(1,ws.w||cw);
  const items = KEY.map(k=>{
    const v=rolling(k,refW)??avg(vals(k)), ch=vsBase(k,v);
    const series=[];for(let w=1;w<=Math.min(maxWeek(),Math.max(refW,1));w++)series.push(weekAvg(k,w));
    return {k,v,ch,series};
  });
  const g=weekStats(refW);
  $('#kpis').innerHTML = items.map((it,i)=>`<div class="card kpi"><div class="lbl">${esc(it.k)}</div><div class="val">${fmt(it.k,it.v)}</div>
     <div class="sub">${it.ch==null?'<span>Суурь тохируулаагүй</span>':`<span class="chg ${signCls(it.ch)}">${pctChg(it.ch)}</span><span>суурьтай харьц.</span>`}</div>
     <div class="spark"><canvas id="sp${i}"></canvas></div></div>`).join('')
   + `<div class="card kpi"><div class="lbl">Дарамтын зөрүү</div><div class="val ${g.gap!=null&&g.gap>DATA.settings.gapThreshold?'down':''}">${g.gap==null?'—':(g.gap*100).toFixed(1)+'%'}</div><div class="sub">Бэлтгэл vs тэмцээн · босго ${(DATA.settings.gapThreshold*100).toFixed(0)}%</div></div>
      <div class="card kpi"><div class="lbl">Ядаргааны дундаж</div><div class="val">${g.fat==null?'—':g.fat.toFixed(1)}<span class="muted" style="font-size:15px"> /5</span></div><div class="sub">${refW}-р долоо хоног</div></div>
      <div class="card kpi"><div class="lbl">Нийт сесс</div><div class="val">${DATA.entries.length}</div><div class="sub">${new Set(DATA.entries.map(e=>e.date)).size} бэлтгэлийн өдөр</div></div>
      <div class="card kpi"><div class="lbl">Нийт шидсэн сум</div><div class="val">${DATA.entries.filter(e=>isPct(e.drill)).reduce((s,e)=>s+(e.attempts||0),0).toLocaleString('en-US')}</div><div class="sub">хувийн дасгалуудаар</div></div>`;
  items.forEach((it,i)=>mk('sp'+i,{type:'line',data:{labels:it.series.map((_,j)=>j+1),datasets:[{data:it.series,borderColor:'#3ecf8e',borderWidth:2,pointRadius:0,tension:.35,spanGaps:true,fill:{target:'origin'},backgroundColor:'rgba(62,207,142,.08)'}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x:{display:false},y:{display:false}}}}));
  // main chart
  const W=[];for(let w=1;w<=maxWeek();w++)W.push(w);
  const base=drill('501 дундаж');
  mk('cMain',{type:'line',data:{labels:W.map(w=>w+'-р'),datasets:[
    {label:'501 дундаж',data:W.map(w=>rolling('501 дундаж',w)),borderColor:'#3ecf8e',backgroundColor:'rgba(62,207,142,.12)',fill:true,tension:.35,borderWidth:2.5,pointRadius:3,pointBackgroundColor:'#3ecf8e',spanGaps:true},
    {label:'Тэмцээний дундаж',data:W.map(w=>rolling(TOUR,w)),borderColor:'#f0605a',tension:.35,borderWidth:2.5,pointRadius:3,pointBackgroundColor:'#f0605a',spanGaps:true},
    ...(base&&base.baseline?[{label:'Суурь',data:W.map(()=>base.baseline),borderColor:'#5d6876',borderDash:[5,5],borderWidth:1.5,pointRadius:0}]:[])
  ]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
    plugins:{legend:{position:'bottom',labels:{boxWidth:10,boxHeight:10,usePointStyle:true}},tooltip:{...tip,callbacks:{label:c=>`${c.dataset.label}: ${c.parsed.y==null?'—':c.parsed.y.toFixed(1)}`}}},
    scales:{x:{grid:{display:false}},y:{grid:{color:'#1e252f'}}}}});
  // heatmap 13 weeks x 7 days (Mon..Sun rows)
  const cnt={};DATA.entries.forEach(e=>cnt[e.date]=(cnt[e.date]||0)+1);
  const t=todayISO(); const td=new Date(dParse(t)).getUTCDay(); const monday=addDays(t,-((td+6)%7)); const start=addDays(monday,-12*7);
  let h='';const rows=['Да','Мя','Лх','Пү','Ба','Бя','Ня'];
  rows.forEach((r,ri)=>{h+=`<span>${ri%2===0?r:''}</span>`;for(let c=0;c<13;c++){const d=addDays(start,c*7+ri);const n=cnt[d]||0;const l=n===0?0:n<3?1:n<5?2:3;h+=`<div class="c ${d===t?'today':''}" data-l="${d>t?0:l}" title="${d}: ${n} бүртгэл" style="${d>t?'opacity:.35':''}"></div>`}});
  $('#heat').innerHTML=h; $('#streak').textContent=streak()+' өдөр';
  $('#wkSessions').textContent=new Set(DATA.entries.filter(e=>e.week===cw).map(e=>e.date)).size+' өдөр · '+DATA.entries.filter(e=>e.week===cw).length+' бүртгэл';
  // mix
  const mix={};DATA.entries.forEach(e=>{const k=e.day||'Бусад';mix[k]=(mix[k]||0)+1});
  const labs=Object.keys(mix);const col={A:'#6aa8ff',B:'#f5b942',C:'#f0605a','Тэмцээн':'#3ecf8e','Тест':'#f2e6cc'};
  mk('cMix',{type:'doughnut',data:{labels:labs,datasets:[{data:labs.map(l=>mix[l]),backgroundColor:labs.map(l=>col[l]||'#5d6876'),borderColor:'#151a22',borderWidth:3}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:'68%',plugins:{legend:{position:'right',labels:{boxWidth:10,usePointStyle:true}},tooltip:tip}}});
  // recent
  $('#recent').innerHTML = DATA.entries.length?DATA.entries.slice(0,5).map(e=>entryHTML(e,false)).join(''):'<div class="empty"><b>Одоогоор хоосон</b>Эхний бүртгэлээ нэмээрэй.</div>';
}
/** Цувралын дүнг жижиг chip-ээр харуулна. */
function setsHTML(e){
  const a=String(e.sets).split(',').filter(x=>x!=='');
  const inp=(drill(e.drill)||{}).input||'';
  const lab=inp==='bobs27'?(i=>i===20?'Bull':'D'+(i+1)):inp==='ladder'?(i=>'Шат '+(i+1)):null;
  return a.map((v,i)=>{const t=inp==='c121'||inp==='winloss'?(v==='1'?'✓':'✗'):v;return `<span title="${lab?lab(i):(i+1)+'-р'}">${esc(t)}</span>`}).join('');
}
function tagCls(day){return day==='Тэмцээн'||day==='Тест'?'T':day}
function entryHTML(e,acts,noDate){
  const nd=niceDate(e.date);
  const sub=[e.day?`<span class="tag ${tagCls(e.day)}">${esc(e.day)}</span>`:'', isPct(e.drill)?`${e.result}/${e.attempts} онолт`:(e.attempts?`${e.attempts} оролдлого`:''), e.fatigue?`Ядаргаа ${e.fatigue}`:'', e.focus?`Төвлөрөл ${e.focus}`:'', e.note?esc(e.note):''].filter(Boolean).join(' · ');
  return `<div class="entry ${acts?'has-acts':''} ${noDate?'nodate':''}">${noDate?'':`<div class="d"><b>${nd.d}</b>${nd.m.replace(' сар','')} · ${nd.wd}</div>`}
    <div style="min-width:0"><div class="t">${esc(e.drill)}</div><div class="m">${sub}</div>${e.sets?`<div class="sets">${setsHTML(e)}</div>`:''}</div>
    <div class="v">${fmt(e.drill,e.m)}</div>${acts?`<div class="acts"><button class="btn ghost sm" data-ed="${e.row}">Засах</button><button class="btn danger sm" data-del="${e.row}">Устгах</button></div>`:''}</div>`;
}

/* ================= Form ================= */
function formHTML(p){
  const e=p.e||{date:todayISO(),day:WEEKPLAN[new Date().getDay()].replace(/[SR]/,''),drill:'',attempts:'',result:'',fatigue:null,focus:null,note:''};
  return `<form data-f="${p.id}">
   <div class="row2"><div class="field"><label>Огноо</label><input type="date" class="inp" name="date" value="${esc(e.date)}" required></div>
     <div class="field"><label>Долоо хоног</label><div class="inp mono" data-wk style="color:var(--muted)">—</div></div></div>
   <div class="field"><label>Өдрийн төрөл</label><div class="chips" data-g="day">${DAY_TYPES.map(([v,l])=>`<button type="button" class="chip ${e.day===v?'on':''}" data-v="${v}">${l}</button>`).join('')}</div></div>
   <div class="field"><label>Дасгал</label><select class="inp" name="drill" required><option value="">Сонгох…</option>${DATA.drills.map(d=>`<option ${d.name===e.drill?'selected':''}>${esc(d.name)}</option>`).join('')}</select></div>
   <div class="row2"><div class="field"><label data-al>Оролдлого</label><input type="number" min="0" step="1" inputmode="numeric" class="inp mono" name="attempts" value="${e.attempts??''}"></div>
     <div class="field"><label data-rl>Үр дүн</label><input type="number" step="any" inputmode="decimal" class="inp mono" name="result" value="${e.result??''}" required></div></div>
   <div class="preview"><span class="muted" data-pl>Тооцоолсон үзүүлэлт</span><span class="big" data-pv>—</span></div>
   <div class="row2">
     <div class="field"><label>Ядаргаа <span class="muted">(1 ядарсан · 5 сэргэг)</span></label><div class="scale" data-g="fatigue">${[1,2,3,4,5].map(n=>`<button type="button" class="chip ${e.fatigue==n?'on':''}" data-v="${n}">${n}</button>`).join('')}</div></div>
     <div class="field"><label>Төвлөрөл <span class="muted">(1 муу · 5 сайн)</span></label><div class="scale" data-g="focus">${[1,2,3,4,5].map(n=>`<button type="button" class="chip ${e.focus==n?'on':''}" data-v="${n}">${n}</button>`).join('')}</div></div>
   </div>
   <div class="field"><label>Тэмдэглэл</label><input class="inp" name="note" value="${esc(e.note)}" placeholder="Жишээ нь: тохой өргөгдсөн, D16 сайн"></div>
   <div class="flex">${p.edit?'<button type="button" class="btn danger" data-delbtn>Устгах</button>':''}<button class="btn pri" style="flex:1" type="submit">${p.edit?'Хадгалах':'Бүртгэх'}</button></div>
  </form>`;
}
function bindForm(host,onSubmit){
  const f=host.querySelector('form');
  const state={day:null,fatigue:null,focus:null};
  f.querySelectorAll('[data-g]').forEach(g=>{
    const on=g.querySelector('.chip.on');if(on)state[g.dataset.g]=on.dataset.v;
    g.addEventListener('click',ev=>{const b=ev.target.closest('.chip');if(!b)return;
      const was=b.classList.contains('on');g.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));
      if(!was){b.classList.add('on');state[g.dataset.g]=b.dataset.v}else state[g.dataset.g]=null;});
  });
  const upd=()=>{
    const fd=new FormData(f);const dname=fd.get('drill');const d=drill(dname);
    f.querySelector('[data-wk]').textContent=fd.get('date')?`${weekOf(fd.get('date'))}-р · ${phaseOf(weekOf(fd.get('date')))}`:'—';
    f.querySelector('[data-al]').textContent=d&&d.attemptsLabel?d.attemptsLabel:'Оролдлого';
    f.querySelector('[data-rl]').textContent=d&&d.resultLabel?d.resultLabel:'Үр дүн';
    const e={drill:dname,attempts:fd.get('attempts')===''?null:+fd.get('attempts'),result:fd.get('result')===''?null:+fd.get('result')};
    const m=d?metric(e):null;
    f.querySelector('[data-pv]').textContent=d?fmt(dname,m):'—';
    const ch=d&&m!=null?vsBase(dname,m):null;
    f.querySelector('[data-pl]').innerHTML=d?(ch==null?(d.type==='%'?'Онолтын хувь':'Оноо'):`Суурьтай харьц. <span class="chg ${signCls(ch)}">${pctChg(ch)}</span>`):'Тооцоолсон үзүүлэлт';
  };
  f.addEventListener('input',upd);upd();
  const del=f.querySelector('[data-delbtn]');if(del)del.onclick=()=>onSubmit(null,true);
  f.addEventListener('submit',ev=>{ev.preventDefault();const fd=new FormData(f);
    const d=drill(fd.get('drill'));
    if(d&&d.type==='%'&&!(+fd.get('attempts')>0)){toast('Хувийн дасгалд шидсэн сумын тоог оруулна уу.',true);return}
    if(d&&d.type==='%'&&+fd.get('result')>+fd.get('attempts')){toast('Онолтын тоо шидсэн сумаас их байна.',true);return}
    onSubmit({date:fd.get('date'),day:state.day||'',drill:fd.get('drill'),attempts:fd.get('attempts')===''?'':+fd.get('attempts'),result:+fd.get('result'),fatigue:state.fatigue?+state.fatigue:null,focus:state.focus?+state.focus:null,note:fd.get('note')||''});
  });
  return f;
}
/* ================= Analysis ================= */
let anaDrill='501 дундаж';
function renderAna(){
  if(!drill(anaDrill)&&DATA.drills[0])anaDrill=DATA.drills[0].name;
  $('#anaChips').innerHTML=DATA.drills.map(d=>`<button class="chip ${d.name===anaDrill?'on':''}" data-d="${esc(d.name)}">${esc(d.name)}</button>`).join('');
  const k=anaDrill, es=DATA.entries.filter(e=>e.drill===k&&e.m!=null).slice().reverse(), v=es.map(e=>e.m);
  const W=[];for(let w=0;w<=maxWeek();w++)W.push(w);
  const wk=W.map(w=>weekAvg(k,w)); const pts=W.map((w,i)=>[w,wk[i]]).filter(p=>p[1]!=null&&p[0]>=1);
  const sl=slope(pts); const last=v.length?v[v.length-1]:null; const best=v.length?Math.max(...v):null;
  const roll=rolling(k,Math.max(1,curWeek()))??avg(v); const ch=vsBase(k,roll); const cv=avg(v)?sd(v)/avg(v):null;
  const better = k==='Around the clock' ? -1 : 1; // fewer darts is better
  const st=[['Бүртгэл',v.length,null],['Дундаж',fmt(k,avg(v)),null],['Шилдэг',fmt(k,better<0&&v.length?Math.min(...v):best),null],['Сүүлийн',fmt(k,last),null],
    ['Хандлага / 7 хоног',sl==null?'—':(sl*better>0?'▲ ':sl*better<0?'▼ ':'')+(isPct(k)?(Math.abs(sl)*100).toFixed(2)+' пп':Math.abs(sl).toFixed(2)),sl==null?null:sl*better],
    ['Суурьтай харьц.',pctChg(ch),ch==null?null:ch*better]];
  $('#anaStats').innerHTML=st.map(([l,val,s])=>`<div class="stat"><div class="l">${l}</div><div class="v ${s==null?'':signCls(s)}">${val}</div></div>`).join('');
  renderSetsInsight(k);
  const sessData=es.map(e=>({x:e.week+(new Date(dParse(e.date)).getUTCDay()+6)%7/7,y:e.m}));
  const scale=isPct(k)?100:1;
  const d=drill(k);
  mk('cDrill',{type:'scatter',data:{datasets:[
    {type:'scatter',label:'Сесс',data:sessData.map(p=>({x:p.x,y:p.y*scale})),backgroundColor:'rgba(106,168,255,.45)',pointRadius:3.5},
    {type:'line',label:'7 хоногийн дундаж',data:W.map((w,i)=>({x:w+.5,y:wk[i]==null?null:wk[i]*scale})),borderColor:'#f5b942',borderWidth:2,pointRadius:2.5,pointBackgroundColor:'#f5b942',tension:.3,spanGaps:true},
    {type:'line',label:'4 д/х гулсах',data:W.filter(w=>w>=1).map(w=>({x:w+.5,y:rolling(k,w)==null?null:rolling(k,w)*scale})),borderColor:'#3ecf8e',borderWidth:3,pointRadius:0,tension:.35,spanGaps:true},
    ...(d&&d.baseline!=null?[{type:'line',label:'Суурь',data:[{x:0,y:d.baseline*scale},{x:maxWeek()+1,y:d.baseline*scale}],borderColor:'#5d6876',borderDash:[5,5],borderWidth:1.5,pointRadius:0}]:[])
  ]},options:{responsive:true,maintainAspectRatio:false,
    plugins:{legend:{position:'bottom',labels:{usePointStyle:true,boxWidth:9}},tooltip:{...tip,callbacks:{title:c=>`${Math.floor(c[0].parsed.x)}-р долоо хоног`,label:c=>`${c.dataset.label}: ${c.parsed.y==null?'—':c.parsed.y.toFixed(1)}${isPct(k)?'%':''}`}}},
    scales:{x:{type:'linear',min:0,max:maxWeek()+1,ticks:{stepSize:1,callback:v=>Number.isInteger(v)?v:''},grid:{color:'#1a2029'},title:{display:true,text:'Долоо хоног'}},
      y:{grid:{color:'#1e252f'},ticks:{callback:v=>v+(isPct(k)?'%':'')}}}}});
  // correlations
  const cr=(c,host,goodTxt)=>{const r=c.r;$(host).innerHTML=r==null?`<p class="muted" style="margin:0">Хангалттай өгөгдөл алга (${c.n}/8).</p>`:
    `<div class="corr"><div class="meter"><i style="left:${(r+1)*50}%"></i></div><div class="r ${signCls(r)}">${r>0?'+':''}${r.toFixed(2)}</div></div>
     <p class="muted" style="font-size:12.5px;margin:8px 0 0">${Math.abs(r)<.15?'Бараг хамааралгүй.':Math.abs(r)<.35?'Сул хамаарал.':'Мэдэгдэхүйц хамаарал.'} ${r>.15?goodTxt:''} · ${c.n} бүртгэл</p>`};
  cr(corr('fatigue'),'#corrFat','Сэргэг өдрүүдэд илүү сайн шиддэг тул нойр, ачааллаа анхаар.');
  cr(corr('focus'),'#corrFoc','Төвлөрсөн үедээ илүү сайн шиддэг тул дэгээ сахи.');
  // weekly table
  const cols=['501 дундаж','T20 цуврал','Давхар 30 сум',"Bob's 27",TOUR];
  let t=`<thead><tr><th>7 хоног</th><th>Үе</th><th class="num">Сесс</th>${cols.map(c=>`<th class="num">${esc(c)}</th>`).join('')}<th class="num">Дарамт</th><th class="num">Ядаргаа</th><th>Зөвлөмж</th></tr></thead><tbody>`;
  for(let w=0;w<=maxWeek();w++){const s=weekStats(w);
    t+=`<tr style="${w===curWeek()?'background:rgba(62,207,142,.06)':''}"><td class="mono">${w}</td><td>${esc(phaseOf(w))}</td><td class="num">${s.n||''}</td>${cols.map(c=>{const r=rolling(c,w);const ch=vsBase(c,r);return `<td class="num">${r==null?'<span class="muted">—</span>':fmt(c,r)+(ch==null?'':` <small class="${signCls(ch)}">${pctChg(ch)}</small>`)}</td>`}).join('')}
      <td class="num ${s.gap!=null&&s.gap>DATA.settings.gapThreshold?'down':''}">${s.gap==null?'—':(s.gap*100).toFixed(1)+'%'}</td><td class="num">${s.fat==null?'—':s.fat.toFixed(1)}</td>
      <td>${s.rec?`<span class="tag ${s.lvl==='bad'?'C':s.lvl==='warn'?'B':'A'}">${esc(s.rec)}</span>`:''}</td></tr>`}
  $('#weekTbl').innerHTML=t+'</tbody>';
}

/** Цувралаар бүртгэсэн дасгалын сесс доторх тогтвортой байдал, ядаргааны нөлөө. */
function renderSetsInsight(k){
  const inp=(drill(k)||{}).input||'';
  const host=$('#anaSets');
  if(!/^sets:/.test(inp)){host.innerHTML='';return}
  const size=+inp.split(':')[1]||9;
  const ses=DATA.entries.filter(e=>e.drill===k&&e.sets).slice(0,12).map(e=>String(e.sets).split(',').map(Number)).filter(a=>a.length>=4);
  if(!ses.length){host.innerHTML=`<div class="card" style="margin-bottom:14px"><h3>Цувралын шинжилгээ</h3><p class="muted" style="margin:0">«Бэлтгэл» хэсгээр цуврал бүрээ бүртгэхэд энд сесс доторх тогтвортой байдал, ядаргааны нөлөө харагдана.</p></div>`;return}
  const cvs=ses.map(a=>{const m=avg(a);return m?sd(a)/m:null}).filter(v=>v!=null);
  const drift=ses.map(a=>{const h=Math.floor(a.length/2),f=avg(a.slice(0,h)),l=avg(a.slice(a.length-h));return f?(l-f)/f:null}).filter(v=>v!=null);
  const cv=avg(cvs),dr=avg(drift),best=Math.max(...ses.flat());
  const last=ses[0];
  host.innerHTML=`<div class="card" style="margin-bottom:14px"><h3>Цувралын шинжилгээ <small>сүүлийн ${ses.length} сесс</small></h3>
   <div class="stat-row" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">
    <div class="stat"><div class="l">Хэлбэлзэл (CV)</div><div class="v ${cv<.35?'up':cv>.6?'down':''}">${(cv*100).toFixed(0)}%</div></div>
    <div class="stat"><div class="l">Сүүлийн хагас vs эхний</div><div class="v ${signCls(dr)}">${pctChg(dr)}</div></div>
    <div class="stat"><div class="l">Шилдэг цуврал</div><div class="v">${best}/${size}</div></div></div>
   <div class="muted" style="font-size:12.5px;margin-bottom:8px">Сүүлийн сессийн цувралууд</div>
   <div class="bars">${last.map(v=>`<div title="${v}/${size}"><i style="height:${Math.max(4,v/size*100)}%"></i><span>${v}</span></div>`).join('')}</div>
   <p class="muted" style="font-size:12px;margin:12px 0 0">Хэлбэлзэл бага байх тусам шидэлт тогтвортой. Сесс дотор сүүлийн хагаст тогтмол буурч байвал ядаргаа нөлөөлж байна гэсэн үг тул цувралын тоог багасгах эсвэл амралтаа уртасгаарай.</p></div>`;
}

/* ================= History ================= */
let histLimit=40;
function renderHist(){
  const fd=$('#fDrill'),fw=$('#fWeek');const cd=fd.value,cw=fw.value;
  fd.innerHTML='<option value="">Бүгд</option>'+DATA.drills.map(d=>`<option ${d.name===cd?'selected':''}>${esc(d.name)}</option>`).join('');
  const wks=[...new Set(DATA.entries.map(e=>e.week))].sort((a,b)=>b-a);
  fw.innerHTML='<option value="">Бүгд</option>'+wks.map(w=>`<option value="${w}" ${String(w)===cw?'selected':''}>${w}-р долоо хоног</option>`).join('');
  const list=DATA.entries.filter(e=>(!fd.value||e.drill===fd.value)&&(fw.value===''||e.week===+fw.value));
  // Сесс (эсвэл сессгүй бол өдөр)-өөр бүлэглэнэ
  const groups=[];const idx={};
  list.slice(0,histLimit).forEach(e=>{const k=e.sessionId||('d'+e.date);if(!(k in idx)){idx[k]=groups.length;groups.push({k,date:e.date,day:e.day,s:!!e.sessionId,items:[]})}groups[idx[k]].items.push(e)});
  $('#histList').innerHTML=groups.length?groups.map(g=>{const nd=niceDate(g.date);
    return `<div class="hgroup"><div class="hhead"><b>${nd.d} ${nd.m} · ${nd.wd}</b>${g.day?`<span class="tag ${tagCls(g.day)}">${esc(g.day)}</span>`:''}<span class="muted">${g.s?'Бэлтгэлийн сесс':'Тусдаа бүртгэл'} · ${g.items.length} дасгал · ${weekOf(g.date)}-р долоо хоног</span></div>${g.items.map(e=>entryHTML(e,true,true)).join('')}</div>`}).join('')
    :'<div class="empty"><b>Бүртгэл олдсонгүй</b>Шүүлтүүрээ өөрчилж үзээрэй.</div>';
  $('#moreBtn').classList.toggle('hide',list.length<=histLimit);
}
function openEdit(row){
  const e=DATA.entries.find(x=>x.row===row);if(!e)return;
  const host=$('#modalHost');host.onclick=null;$('#modalTitle').textContent='Бүртгэл засах';host.innerHTML=formHTML({id:'ed',e,edit:true});$('#modal').classList.add('on');
  bindForm(host,async(data,del)=>{
    try{
      if(del){if(!confirmDel())return;await save(()=>api('deleteEntry',row));toast('Устгагдлаа')}
      else{const same=data.attempts===e.attempts&&data.result===e.result;
        await save(()=>api('updateEntry',row,{...data,sessionId:e.sessionId||'',sets:same?e.sets||'':''}));toast('Хадгалагдлаа ✓')}
      $('#modal').classList.remove('on');
    }catch(err){toast(err.message,true)}
  });
}
let delArm=0;function confirmDel(){const n=Date.now();if(n-delArm<3000){delArm=0;return true}delArm=n;toast('Устгахын тулд дахин дарна уу');return false}

/* ================= Settings / profile ================= */
function renderSet(){
  const adm=isAdmin();
  $('#profName').textContent=DATA.player.name;
  $('#sStart').value=DATA.settings.startDate||'';
  $('#baseEd').innerHTML=DATA.drills.map(d=>{const b=d.baseline==null?'':(d.type==='%'?+(d.baseline*100).toFixed(2):d.baseline);
    return `<div class="base-row" data-n="${esc(d.name)}" data-t="${d.type}"><span>${esc(d.name)} <span class="muted" style="font-size:12px">${d.type==='%'?'(%)':''}</span></span><input class="inp mono" type="number" step="any" value="${b}" placeholder="—"></div>`}).join('');
  if(adm){
    $('#sGap').value=Math.round(DATA.settings.gapThreshold*100);$('#sFat').value=DATA.settings.fatigueThreshold;$('#sTeam').checked=!!DATA.settings.teamVisible;
    $('#drillEd').innerHTML=DATA.drills.map(drillRow).join('');
    if(DATA.sheetUrl)$('#sheetLink').href=DATA.sheetUrl;
  }
}
function drillRow(d){
  return `<div class="drill-row" data-orig="${esc(d.name)}" data-al="${esc(d.attemptsLabel||'')}" data-rl="${esc(d.resultLabel||'')}"><input class="inp nm" value="${esc(d.name)}" placeholder="Дасгалын нэр"><select class="inp"><option ${d.type==='%'?'selected':''} value="%">%</option><option ${d.type!=='%'?'selected':''}>Оноо</option></select><button class="btn ghost sm" data-rm title="Хасах">✕</button></div>`;
}

/* ================= Who / role ================= */
const isAdmin=()=>DATA&&DATA.me.role==='admin';
const initials=n=>String(n||'?').trim().split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase();
/** Толгой хэсгийн нэр / аватар дээр дарахад гарах цэс. */
function whoMenu(name){
  return `<div class="whomenu hide ${isAdmin()?'adm':''}" id="whoMenu"><div class="muted" style="font-size:12px;padding:6px 10px 8px">${esc(name)}</div>
    <button data-wm="set">⚙️ Тохиргоо</button><button data-wm="out" class="out">⎋ Гарах</button></div>`;
}
document.addEventListener('click',e=>{
  const m=$('#whoMenu');if(!m)return;
  if(e.target.closest('[data-whomenu]')){m.classList.toggle('hide');return}
  const it=e.target.closest('[data-wm]');
  if(it){m.classList.add('hide');if(it.dataset.wm==='out')$('#logoutBtn').click();else show('set');return}
  if(!e.target.closest('#whoMenu'))m.classList.add('hide');
});
function renderWho(){
  const adm=isAdmin();
  document.querySelectorAll('.admin-only').forEach(el=>el.classList.toggle('hide',!adm));
  document.querySelectorAll('.player-only').forEach(el=>el.classList.toggle('hide',adm));
  $('.tab[data-v="team"]').classList.toggle('hide',!(adm||DATA.settings.teamVisible));
  if(adm){
    const opts=DATA.players.filter(p=>p.active||p.id===DATA.player.id).map(p=>`<option value="${p.id}" ${p.id===DATA.player.id?'selected':''}>${esc(p.name)}${p.id===DATA.me.playerId?' (би)':''}</option>`).join('');
    $('#who').innerHTML=`<button class="avatar admin" data-whomenu title="Админ">А</button><select class="inp" id="viewSel" title="Тоглогч сонгох">${opts}</select>${whoMenu('Админ')}`;
    $('#viewSel').onchange=e=>switchPlayer(e.target.value);
  } else {
    $('#who').innerHTML=`<button class="who-btn" data-whomenu><span class="avatar">${esc(initials(DATA.player.name))}</span><b style="font-size:14px">${esc(DATA.player.name)}</b><span class="muted">▾</span></button>${whoMenu(DATA.player.name)}`;
  }
}
async function switchPlayer(pid){
  VIEW=pid;$('#loader').classList.remove('off');
  try{await save(()=>api('getData',pid))}catch(err){toast(err.message,true)}
  $('#loader').classList.add('off');
}

/* ================= Team ================= */
let TEAM=[],teamSort={k:'avg501',d:-1};
const TEAM_COLS=[['name','Тоглогч'],['avg501','501 дундаж'],['trend501','Өөрчлөлт*'],['vsBase501','Суурьтай харьц.'],['t20','T20 %'],['dbl','Давхар %'],['tour','Тэмцээн'],['days7','7 хоногт'],['last','Сүүлд']];
async function loadTeam(){
  if(!(isAdmin()||DATA.settings.teamVisible))return;
  try{TEAM=await api('getTeam')}catch(err){toast(err.message,true);return}
  renderTeam();
}
function renderTeam(){
  const f={avg501:v=>v==null?'—':v.toFixed(1),trend501:v=>v==null?'—':`<span class="${signCls(v)}">${v>0?'+':''}${v.toFixed(1)}</span>`,vsBase501:v=>v==null?'—':`<span class="chg ${signCls(v)}">${pctChg(v)}</span>`,
    t20:v=>v==null?'—':(v*100).toFixed(1)+'%',dbl:v=>v==null?'—':(v*100).toFixed(1)+'%',tour:v=>v==null?'—':v.toFixed(1),days7:v=>v+' өдөр',last:v=>v?v.slice(5):'—'};
  const rows=TEAM.slice().sort((a,b)=>{const x=a[teamSort.k],y=b[teamSort.k];if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return (x>y?1:x<y?-1:0)*teamSort.d});
  $('#teamTbl').innerHTML=`<thead><tr><th></th>${TEAM_COLS.map(([k,l])=>`<th class="sort ${k===teamSort.k?'on':''} ${k==='name'?'':'num'}" data-k="${k}">${l}${k===teamSort.k?(teamSort.d<0?' ↓':' ↑'):''}</th>`).join('')}</tr></thead><tbody>`+
    (rows.length?rows.map((r,i)=>`<tr><td><span class="rank r${i+1}">${i+1}</span></td><td>${isAdmin()?`<a href="#" data-view="${r.id}" style="color:var(--text);font-weight:700;text-decoration:none">${esc(r.name)}</a>`:`<b>${esc(r.name)}</b>`}${r.id===DATA.player.id?' <span class="tag A">та</span>':''}</td>${TEAM_COLS.slice(1).map(([k])=>`<td class="num">${f[k](r[k])}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="10" class="empty">Тоглогч алга</td></tr>`)+
    `</tbody>`;
  const bars=TEAM.filter(r=>r.avg501!=null).sort((a,b)=>b.avg501-a.avg501);
  mk('cTeam',{type:'bar',data:{labels:bars.map(r=>r.name),datasets:[{data:bars.map(r=>r.avg501),backgroundColor:bars.map(r=>r.id===DATA.player.id?'#3ecf8e':'rgba(106,168,255,.55)'),borderRadius:8,barThickness:22}]},
    options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:tip},scales:{x:{grid:{color:'#1e252f'}},y:{grid:{display:false}}}}});
  if(isAdmin()){
    const ps=DATA.players.slice().sort((a,b)=>(b.active-a.active)||a.name.localeCompare(b.name));
    $('#playerList').innerHTML=ps.length?ps.map(p=>`<div class="prow ${p.active?'':'off'}"><span class="avatar">${esc(initials(p.name))}</span>
      <div style="min-width:0"><b>${esc(p.name)}</b>${p.id===DATA.me.playerId?' <span class="tag B">админ</span>':''}${p.active?'':' <span class="tag">идэвхгүй</span>'}<div class="muted" style="font-size:12.5px">Эхэлсэн ${esc(p.startDate||'—')}${p.note?' · '+esc(p.note):''}</div></div>
      <div class="flex"><button class="btn ghost sm" data-view="${p.id}">Самбар</button><button class="btn ghost sm" data-pedit="${p.id}">Засах</button></div></div>`).join('')
      :'<div class="empty"><b>Тоглогч алга</b>«Тоглогч нэмэх» дарж эхний тоглогчоо бүртгэнэ үү.</div>';
  }
}
let PEDIT=null;
function openPlayer(p){
  PEDIT=p||null;
  $('#pmTitle').textContent=p?'Тоглогч засах':'Шинэ тоглогч';
  $('#pmName').value=p?p.name:'';$('#pmStart').value=p?(p.startDate||todayISO()):todayISO();
  $('#pmPin').value='';$('#pmPinLbl').textContent=p?'Шинэ PIN (солих бол)':'PIN (4–8 оронтой)';
  $('#pmNote').value=p?p.note||'':'';$('#pmActive').checked=p?p.active:true;
  $('#pmActiveRow').classList.toggle('hide',!p);$('#pmMine').classList.toggle('hide',!p||p.id===DATA.me.playerId);
  $('#pModal').classList.add('on');setTimeout(()=>$('#pmName').focus(),50);
}

/* ================= Save & render ================= */
async function save(fn){
  const res=await fn();
  DATA=res;VIEW=DATA.player.id;enrich();renderAll(true);
}
function renderAll(keepForm){
  renderWho();renderHeader();renderDash();renderTrain();renderAna();renderHist();renderSet();renderGuide();
  if(TEAM.length&&isAdmin())renderTeam();
}
function show(v){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.v===v));
  document.querySelectorAll('section[id^=v-]').forEach(s=>s.classList.toggle('hide',s.id!=='v-'+v));
  window.scrollTo({top:0,behavior:'smooth'});
  if(v==='team')loadTeam();
  Object.values(charts).forEach(c=>c.resize());
}
let tt;function toast(m,err){const t=$('#toast');t.textContent=m;t.classList.toggle('err',!!err);t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}

/* ================= Events ================= */
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('.tab');if(b)show(b.dataset.v)});
$('#anaChips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(b){anaDrill=b.dataset.d;renderAna()}});
$('#fDrill').onchange=$('#fWeek').onchange=()=>{histLimit=40;renderHist()};
$('#moreBtn').onclick=()=>{histLimit+=40;renderHist()};
document.addEventListener('click',async e=>{
  const ed=e.target.closest('[data-ed]');if(ed){openEdit(+ed.dataset.ed);return}
  const dl=e.target.closest('[data-del]');if(dl){if(!confirmDel())return;try{await save(()=>api('deleteEntry',+dl.dataset.del));toast('Устгагдлаа')}catch(err){toast(err.message,true)}return}
  const rm=e.target.closest('[data-rm]');if(rm){rm.parentElement.remove();return}
  const vw=e.target.closest('[data-view]');if(vw){e.preventDefault();await switchPlayer(vw.dataset.view);show('dash');return}
  const pe=e.target.closest('[data-pedit]');if(pe){openPlayer(DATA.players.find(p=>p.id===pe.dataset.pedit));return}
  const th=e.target.closest('#teamTbl th.sort');if(th){const k=th.dataset.k;teamSort=teamSort.k===k?{k,d:-teamSort.d}:{k,d:k==='name'?1:-1};renderTeam();return}
  const cl=e.target.closest('[data-close]');if(cl){cl.closest('.modal-bg').classList.remove('on');return}
});
$('#mClose').onclick=()=>$('#modal').classList.remove('on');
['#modal','#pModal'].forEach(id=>$(id).addEventListener('click',e=>{if(e.target===$(id))$(id).classList.remove('on')}));
$('#addDrill').onclick=()=>$('#drillEd').insertAdjacentHTML('beforeend',drillRow({name:'',type:'Оноо'}));
/** 0-р долоо хоногийн (Тест өдрийн) бүртгэлээс суурь түвшнийг тооцож талбаруудыг бөглөнө. Хадгалах товчийг хэрэглэгч өөрөө дарна. */
$('#baseFromTest').onclick=()=>{
  const w0=DATA.entries.filter(e=>e.week===0&&e.m!=null);
  const src=w0.some(e=>e.day==='Тест')?w0.filter(e=>e.day==='Тест'):w0;
  if(!src.length){toast('0-р долоо хоногт бүртгэл алга. «Бэлтгэл» хэсэгт эхлэх огнооноос өмнөх өдрөөр «Тест» бэлтгэл бүртгэнэ үү.',true);return}
  let n=0;
  document.querySelectorAll('#baseEd .base-row').forEach(r=>{const v=avg(src.filter(e=>e.drill===r.dataset.n).map(e=>e.m));
    if(v==null)return;const inp=r.querySelector('input');inp.value=r.dataset.t==='%'?+(v*100).toFixed(1):+v.toFixed(1);inp.style.borderColor='var(--green)';n++});
  toast(n?`${n} дасгалын суурь бөглөгдлөө. Шалгаад «Профайл хадгалах» дарна уу.`:'Тестэд эдгээр дасгалын бүртгэл алга.',!n);
};
$('#saveProf').onclick=async()=>{
  const baselines={};document.querySelectorAll('#baseEd .base-row').forEach(r=>{const v=r.querySelector('input').value;if(v!=='')baselines[r.dataset.n]=r.dataset.t==='%'?+v/100:+v});
  try{await save(()=>api('saveProfile',VIEW,{startDate:$('#sStart').value,baselines}));toast('Профайл хадгалагдлаа ✓')}catch(err){toast(err.message,true)}
};
$('#saveSet').onclick=async()=>{
  try{await save(()=>api('saveSettings',VIEW,{gapThreshold:(+$('#sGap').value||0)/100,fatigueThreshold:+$('#sFat').value||0,teamVisible:$('#sTeam').checked}));toast('Тохиргоо хадгалагдлаа ✓')}catch(err){toast(err.message,true)}
};
$('#saveDrills').onclick=async()=>{
  const list=[...document.querySelectorAll('#drillEd .drill-row')].map(r=>{const [n,t]=r.querySelectorAll('input,select');
    const old=DATA.drills.find(d=>d.name===r.dataset.orig)||{};
    return {...old,name:n.value.trim(),type:t.value,attemptsLabel:r.dataset.al||'',resultLabel:r.dataset.rl||'',input:old.input||'simple'}}).filter(d=>d.name);
  try{await save(()=>api('saveDrills',VIEW,list));toast('Дасгалууд хадгалагдлаа ✓')}catch(err){toast(err.message,true)}
};
$('#savePin').onclick=async()=>{
  try{await api('changePin',$('#pOld').value,$('#pNew').value);$('#pOld').value=$('#pNew').value='';toast('PIN солигдлоо ✓')}catch(err){toast(err.message,true)}
};
$('#addPlayer').onclick=()=>openPlayer(null);
$('#pmSave').onclick=async()=>{
  const d={id:PEDIT?PEDIT.id:null,name:$('#pmName').value.trim(),startDate:$('#pmStart').value,pin:$('#pmPin').value.trim()||null,note:$('#pmNote').value.trim(),active:$('#pmActive').checked};
  if(!d.name){toast('Нэрээ оруулна уу.',true);return}
  if(!PEDIT&&!/^\d{4,8}$/.test(d.pin||'')){toast('PIN нь 4–8 оронтой тоо байх ёстой.',true);return}
  $('#pmSave').disabled=true;
  try{await save(()=>api('savePlayer',d));$('#pModal').classList.remove('on');toast(PEDIT?'Хадгалагдлаа ✓':`${d.name} нэмэгдлээ ✓ PIN-г нь хэлж өгөөрэй`);await loadTeam()}
  catch(err){toast(err.message,true)}finally{$('#pmSave').disabled=false}
};
$('#pmMine').onclick=async()=>{
  try{await save(()=>api('setAdminPlayer',PEDIT.id));$('#pModal').classList.remove('on');toast('Таны профайл холбогдлоо ✓');await loadTeam()}catch(err){toast(err.message,true)}
};
$('#reloadBtn').onclick=async()=>{try{await save(()=>api('getData',VIEW));toast('Шинэчлэгдлээ')}catch(err){toast(err.message,true)}};
$('#logoutBtn').onclick=async()=>{try{await call('logout',TOKEN)}catch(e){}setToken(null);location.reload()};
$('#csvBtn').onclick=()=>{
  const h=['Тоглогч','Огноо','Долоо хоног','Өдөр','Дасгал','Оролдлого','Үр дүн','Үзүүлэлт','Ядаргаа','Төвлөрөл','Тэмдэглэл'];
  const rows=DATA.entries.map(e=>[DATA.player.name,e.date,e.week,e.day,e.drill,e.attempts??'',e.result??'',e.m==null?'':(isPct(e.drill)?(e.m*100).toFixed(1)+'%':e.m),e.fatigue??'',e.focus??'',e.note]);
  const csv='﻿'+[h,...rows].map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`darts_${DATA.player.name}.csv`;a.click();
};

/* ================= Login ================= */
let LKIND='player';
function setToken(t){TOKEN=t;try{t?localStorage.setItem('darts_token',t):localStorage.removeItem('darts_token')}catch(e){}}
async function showLogin(msg){
  $('#loader').classList.add('off');$('#login').classList.remove('hide');
  if(msg)toast(msg,true);
  try{const ps=await call('getPublicPlayers');
    $('#lPlayer').innerHTML=ps.length?ps.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join(''):'<option value="">Тоглогч бүртгэгдээгүй</option>';
    try{const last=localStorage.getItem('darts_last');if(last&&ps.some(p=>p.id===last))$('#lPlayer').value=last}catch(e){}
  }catch(err){toast(err.message,true)}
}
$('#lSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;LKIND=b.dataset.k;
  $('#lSeg').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  $('#lWho').classList.toggle('hide',LKIND==='admin');$('#lSecLbl').textContent=LKIND==='admin'?'Нууц үг':'PIN';
  const s=$('#lSecret');s.value='';s.classList.toggle('pin',LKIND!=='admin');s.inputMode=LKIND==='admin'?'text':'numeric';s.focus()});
$('#lSecret').addEventListener('keydown',e=>{if(e.key==='Enter')$('#lBtn').click()});
$('#lBtn').onclick=async()=>{
  const pid=$('#lPlayer').value,sec=$('#lSecret').value;
  if(!sec){toast(LKIND==='admin'?'Нууц үгээ оруулна уу.':'PIN-ээ оруулна уу.',true);return}
  $('#lBtn').disabled=true;
  try{const r=await call('login',LKIND,LKIND==='admin'?null:pid,sec);setToken(r.token);
    try{if(LKIND==='player')localStorage.setItem('darts_last',pid)}catch(e){}
    $('#lSecret').value='';await boot();}
  catch(err){toast(err.message,true)}finally{$('#lBtn').disabled=false}
};

/* ================= Boot ================= */
async function boot(){
  if(!TOKEN){await showLogin();return}
  $('#loader').classList.remove('off');
  try{DATA=await api('getData',VIEW);VIEW=DATA.player.id;enrich();renderAll(false);$('#login').classList.add('hide');TEAM=[];if(isAdmin())loadTeam()}
  catch(err){if(err.message!=='SESSION_EXPIRED')toast(err.message,true);return}
  $('#loader').classList.add('off');
}
window.addEventListener('DOMContentLoaded',boot);
