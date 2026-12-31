import type { FastifyInstance } from "fastify";

/** Tablet cabin — same visual language as owner portal. */
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="apple-mobile-web-app-capable" content="yes"/>
<title>Weighbridge — Cabin</title>
<style>
:root{--bg:#eef2f6;--surface:#fff;--text:#0f172a;--muted:#64748b;--line:#e2e8f0;--brand:#1e4d7b;--brand-dark:#163a5e;--shadow:0 8px 30px rgba(15,23,42,.06);--radius:14px}
*{box-sizing:border-box}body{margin:0;font-family:Segoe UI,system-ui,sans-serif;background:var(--bg);color:var(--text);line-height:1.45}
.hidden{display:none!important}
.login-screen{min-height:100vh;display:grid;place-items:center;padding:1.25rem;background:linear-gradient(160deg,#dbeafe 0%,var(--bg) 45%,#f8fafc 100%)}
.login-panel{width:min(420px,100%);background:var(--surface);border-radius:var(--radius);box-shadow:var(--shadow);overflow:hidden}
.brand-block{padding:2rem 2rem 1rem;text-align:center;background:linear-gradient(180deg,#f8fafc,#fff)}
.brand-mark{display:inline-grid;place-items:center;width:3rem;height:3rem;border-radius:12px;background:var(--brand);color:#fff;font-weight:700;margin-bottom:.75rem}
.brand-tag{margin:.35rem 0 0;color:var(--muted);font-size:.92rem}
.login-form{padding:1.25rem 2rem 2rem;display:flex;flex-direction:column;gap:.85rem}
label.field{display:flex;flex-direction:column;gap:.35rem;font-size:.85rem;font-weight:600;color:#334155}
input,select,button{font-size:1rem;font-family:inherit}
input,select{width:100%;padding:.65rem .75rem;border:1px solid #cbd5e1;border-radius:10px;margin-bottom:.65rem;background:#fff;color:var(--text)}
input:focus,select:focus{outline:2px solid #93c5fd;border-color:#60a5fa}
.btn-primary{padding:.7rem 1rem;border:none;border-radius:10px;background:var(--brand);color:#fff;font-weight:600;cursor:pointer;width:100%}
.btn-primary:hover{background:var(--brand-dark)}
.btn-secondary{padding:.55rem 1rem;border-radius:10px;border:1px solid var(--line);background:#f8fafc;color:var(--text);font-weight:500;cursor:pointer;width:100%}
.btn-ghost{background:transparent;border:1px solid rgba(255,255,255,.55);color:#fff;padding:.35rem .75rem;border-radius:8px;cursor:pointer}
.app-header{display:flex;justify-content:space-between;align-items:center;padding:.85rem 1rem;background:var(--brand);color:#fff;flex-wrap:wrap;gap:.5rem}
.header-brand{display:flex;align-items:center;gap:.65rem}
.header-mark{width:2.25rem;height:2.25rem;border-radius:8px;background:rgba(255,255,255,.15);display:grid;place-items:center;font-weight:700;font-size:.85rem}
.header-sub{display:block;font-size:.78rem;opacity:.9;font-weight:400}
.workspace{display:grid;grid-template-columns:1fr;gap:1rem;padding:1rem 1rem 2rem;max-width:1320px;margin:0 auto;align-items:start}
.workflow{display:flex;flex-direction:column;gap:1rem;min-width:0;width:100%}
.live-card{background:var(--surface);border-radius:var(--radius);box-shadow:var(--shadow);padding:1.25rem;text-align:center;border-left:4px solid #3b82f6;width:100%}
@media(min-width:960px){
  .workspace{grid-template-columns:minmax(0,1fr) minmax(340px,400px);gap:1.25rem}
  .live-card{text-align:left}
}
.activity-panel{background:var(--surface);border-radius:var(--radius);box-shadow:var(--shadow);padding:1.1rem 1.25rem 1.15rem;border:1px solid var(--line);min-width:0}
@media(min-width:960px){.activity-panel{position:sticky;top:.75rem;max-height:calc(100vh - 5rem);overflow:auto}}
.activity-panel h3{margin:0 0 .75rem;font-size:.95rem;color:#334155;display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.activity-feed{display:flex;flex-direction:column;gap:.5rem;min-height:3rem}
.activity-item{border-left:4px solid #94a3b8;padding:.65rem .85rem;background:#f8fafc;border-radius:0 10px 10px 0;font-size:.9rem;line-height:1.45}
.activity-item strong{display:block;font-size:.95rem;color:var(--text)}
.activity-item .act-time{font-size:.75rem;color:var(--muted);font-weight:500}
.activity-item .act-detail{margin-top:.35rem;color:#475569;white-space:pre-wrap;word-break:break-word;max-height:11rem;overflow:auto;font-size:.86rem}
.activity-item.in{border-left-color:#22c55e;background:#f0fdf4}
.activity-item.out{border-left-color:#3b82f6;background:#eff6ff}
.activity-item.err{border-left-color:#ef4444;background:#fef2f2}
.activity-empty{color:var(--muted);font-size:.85rem;padding:.5rem 0}
.live-value{font-size:2.25rem;font-weight:700;color:var(--brand);margin:.25rem 0}
.live-meta{font-size:.85rem;color:var(--muted)}
.panel{background:var(--surface);border-radius:var(--radius);box-shadow:var(--shadow);padding:1.1rem 1.2rem;margin-bottom:1rem}
.panel{width:100%}
.panel h2{margin:0 0 1rem;font-size:1.05rem;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;width:100%}
.step{background:var(--brand);color:#fff;min-width:1.6rem;height:1.6rem;border-radius:8px;display:inline-grid;place-items:center;font-size:.8rem;font-weight:700}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}
.row2 .btn-primary,.row2 .btn-secondary{margin-bottom:0}
.reading-slots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.5rem;margin-top:1rem}
.reading-slot{border:1px dashed #cbd5e1;border-radius:10px;padding:.55rem .3rem;background:#f8fafc}
.reading-slot span{display:block;font-size:.7rem;color:var(--muted);font-weight:600}
.reading-slot strong{display:block;margin-top:.15rem;font-size:.95rem}
.reading-slot.filled{border-style:solid;border-color:#7dd3fc;background:#e0f2fe}
.chip{background:#e0f2fe;color:#0369a1;padding:.25rem .55rem;border-radius:999px;font-size:.8rem;font-weight:600}
.check-row{display:flex;align-items:center;gap:.5rem;font-size:.88rem;color:var(--muted);margin:.35rem 0 .75rem;font-weight:500}
.check-row input{width:auto;margin:0}
.tip{font-size:.82rem;color:var(--muted);margin:.25rem 0 .65rem}
.pending{list-style:none;padding:0;margin:0 0 .75rem}
.pending li{padding:.75rem;border:1px solid var(--line);border-radius:10px;margin-bottom:.5rem;cursor:pointer;background:#fafbfc}
.pending li.active{border-color:#3b82f6;background:#eff6ff;box-shadow:0 0 0 1px #3b82f6}
.pending li.empty{cursor:default;opacity:.7;text-align:center}
.mgr-zone{margin-top:.75rem;padding-top:.75rem;border-top:1px dashed var(--line)}
.mgr-zone .tip{font-weight:600;color:#475569}
.toast{padding:.65rem 1rem;border-radius:10px;font-size:.88rem;margin-bottom:1rem;display:none}
.toast.show{display:block}
.toast.ok{background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46}
.toast.err{background:#fef2f2;border:1px solid #fecaca;color:#991b1b}
.badge-pending{background:#fef3c7;color:#92400e;font-size:.75rem;padding:.15rem .5rem;border-radius:6px;font-weight:700}
.cam-preview{width:100%;max-height:140px;object-fit:cover;border-radius:10px;border:1px solid var(--line);margin:.35rem 0 .65rem;background:#e2e8f0}
.plate-src{display:inline-block;margin:.35rem 0 .5rem}
</style>
</head>
<body>
<div id="loginView" class="login-screen">
  <div class="login-panel">
    <div class="brand-block"><div class="brand-mark">WB</div><h1>Weighbridge</h1><p class="brand-tag">Cabin — weighing desk</p></div>
    <form class="login-form" id="loginForm">
      <label class="field">Username<input id="u" autocomplete="username" placeholder="Your account"/></label>
      <label class="field">Password<input id="p" type="password" autocomplete="current-password" placeholder="••••••••"/></label>
      <button type="submit" class="btn-primary">Sign in</button>
    </form>
  </div>
</div>
<div id="appView" class="hidden">
  <header class="app-header">
    <div class="header-brand"><span class="header-mark">WB</span><div><strong>Cabin</strong><span class="header-sub" id="who"></span></div></div>
    <div style="display:flex;align-items:center;gap:.65rem;flex-wrap:wrap">
      <span class="badge-pending" id="shiftBadge">No shift</span>
      <span class="badge-pending" id="pendingBadge">0 on yard</span>
      <button type="button" class="btn-ghost" id="btnLogout">Sign out</button>
    </div>
  </header>
  <div class="workspace">
    <div class="workflow">
    <div id="toast" class="toast"></div>
    <section class="live-card">
      <div class="live-meta" id="scaleSrc">Scale</div>
      <div class="live-value" id="live">— kg</div>
      <p class="live-meta">8 readings · each within 10 kg · DharamKanta match</p>
      <div class="reading-slots" id="slots"></div>
    </section>
    <section class="panel">
      <h2><span class="step">1</span> Connect &amp; capture</h2>
      <div class="row2">
        <button type="button" class="btn-secondary" id="btnWs">Connect live</button>
        <button type="button" class="btn-secondary" id="btnCap">Add reading</button>
      </div>
      <label class="check-row"><input type="checkbox" id="autoStable" checked/> Auto-record when stable (fills all 8)</label>
    </section>
    <section class="panel">
      <h2><span class="step">2</span> First weight (IN)</h2>
      <img id="camPreview" class="cam-preview hidden" alt="Last camera capture"/>
      <p class="tip" id="plateHint">Camera fills vehicle number — always editable if wrong.</p>
      <div class="row2">
        <button type="button" class="btn-secondary" id="btnReadPlate">Read plate from camera</button>
        <button type="button" class="btn-secondary" id="btnVehCtx">Find pending</button>
      </div>
      <label class="check-row"><input type="checkbox" id="autoPlate"/> Auto-read plate when scale stable (empty vehicle field)</label>
      <span class="chip plate-src hidden" id="plateSrc"></span>
      <label class="field">Vehicle number<input id="veh" placeholder="e.g. DL01AB1234" autocomplete="off"/></label>
      <label class="field">Material<select id="prod"></select></label>
      <button type="button" class="btn-primary" id="btnFirst">Save first weight</button>
    </section>
    <section class="panel">
      <h2><span class="step">3</span> Second weight (OUT)</h2>
      <label class="field">Ticket<input id="tid" placeholder="From queue or step 2"/></label>
      <label class="check-row"><input type="checkbox" id="dst"/> Driver-stated tare on slip</label>
      <div class="row2">
        <button type="button" class="btn-primary" id="btnSecond">Complete OUT</button>
        <button type="button" class="btn-secondary" id="btnSlip">Preview slip</button>
      </div>
    </section>
    <section class="panel">
      <h2><span class="step">4</span> Payment &amp; shift</h2>
      <p class="tip" id="drawerSummary">Open a shift to accept payments.</p>
      <label class="field">Opening float (Rs)<input id="openFloat" type="number" min="0" step="1" placeholder="0"/></label>
      <button type="button" class="btn-secondary" id="btnOpenShift">Open shift</button>
      <label class="field">Payment method<select id="payMethod"><option value="cash">Cash</option><option value="card">Card</option><option value="credit">Prepaid / credit</option><option value="b2b">B2B monthly</option></select></label>
      <label class="field">Amount (Rs)<input id="payAmt" type="number" min="0" step="0.01" placeholder="Suggested from net ton rate"/></label>
      <label class="field">Reference / note<input id="payRef" placeholder="Card ref, party code, etc."/></label>
      <button type="button" class="btn-primary" id="btnPay">Record payment</button>
      <div id="mgrMoney" class="mgr-zone hidden">
        <p class="tip">Manager — drawer &amp; safe</p>
        <label class="field">Transfer to safe (Rs)<input id="safeAmt" type="number" min="0" step="1"/></label>
        <button type="button" class="btn-secondary" id="btnSafe">Transfer to safe</button>
        <label class="field">Declared cash at close (Rs)<input id="closeCash" type="number" min="0" step="1"/></label>
        <button type="button" class="btn-secondary" id="btnCloseShift">Close shift</button>
      </div>
      <div class="row2" style="margin-top:.5rem">
        <button type="button" class="btn-secondary" id="btnExpense">Log expense</button>
        <button type="button" class="btn-secondary" id="btnRefreshShift">Refresh drawer</button>
      </div>
    </section>
    <section class="panel">
      <h2><span class="step">5</span> Queue &amp; corrections</h2>
      <button type="button" class="btn-secondary" id="btnPending">Refresh queue</button>
      <ul class="pending" id="pendingList"></ul>
      <label class="field">Reason code<select id="creason"></select></label>
      <p class="tip">GST03, MGR01, etc.</p>
      <button type="button" class="btn-secondary" id="btnCancel">Cancel ticket</button>
      <div id="mgrBlock" class="mgr-zone hidden">
        <p class="tip">Manager tools</p>
        <button type="button" class="btn-secondary" id="btnRestart">Restart first weight</button>
        <button type="button" class="btn-secondary" id="btnReprint">Reprint duplicate slip</button>
      </div>
    </section>
    </div>
    <aside class="activity-panel" aria-label="Activity">
      <h3><span>Activity</span><span class="act-time" id="actCount">Ready</span></h3>
      <div class="activity-feed" id="activityFeed"><p class="activity-empty" id="activityEmpty">Latest result shows here (IN, then OUT/print), then clears for the next vehicle.</p></div>
    </aside>
  </div>
</div>
<script>
const $=id=>document.getElementById(id);
const S={token:localStorage.getItem('wb_token')||'',readings:[],ws:null,ticketId:null,role:'',lastCapKg:null,lastPlateAutoAt:0};
const NEED=8;
function renderSlots(){
  $('slots').innerHTML=Array.from({length:NEED},(_,i)=>{
    const v=S.readings[i];
    return '<div class="reading-slot'+(v!=null?' filled':'')+'"><span>'+(i+1)+'/8</span><strong>'+(v!=null?v+' kg':'—')+'</strong></div>';
  }).join('');
}
function pushReading(kg){
  if(S.readings.length>=NEED){toast('8 readings already captured',true);return;}
  S.readings.push(kg);
  renderSlots();
  if(S.readings.length>=NEED) toast('8 readings ready',true);
}
function clearReadings(){ S.readings=[]; renderSlots(); }
let activityClearTimer=null;
const ACTIVITY_HOLD_MS=6500;
const activityEmptyHtml='<p class="activity-empty" id="activityEmpty">Latest result shows here (IN, then OUT/print), then clears for the next vehicle.</p>';
function clearActivity(){
  if(activityClearTimer){clearTimeout(activityClearTimer);activityClearTimer=null;}
  $('activityFeed').innerHTML=activityEmptyHtml;
  $('actCount').textContent='Ready';
}
function activity(kind,title,detail,holdMs){
  if(activityClearTimer){clearTimeout(activityClearTimer);activityClearTimer=null;}
  const feed=$('activityFeed');
  feed.innerHTML='';
  const el=document.createElement('div');
  el.className='activity-item '+(kind||'');
  const time=new Date().toLocaleTimeString();
  const det=detail==null?'':(typeof detail==='string'?detail:JSON.stringify(detail,null,2));
  el.innerHTML='<strong>'+title+'</strong><span class="act-time">'+time+'</span>'+(det?'<div class="act-detail">'+det.replace(/</g,'&lt;')+'</div>':'');
  feed.appendChild(el);
  $('actCount').textContent='Result';
  const ms=holdMs===undefined?ACTIVITY_HOLD_MS:holdMs;
  if(ms>0){activityClearTimer=setTimeout(clearActivity,ms);}
}
const auth=()=>({'Authorization':'Bearer '+S.token,'Content-Type':'application/json'});
function toast(msg,ok){const t=$('toast');t.textContent=msg;t.className='toast show '+(ok?'ok':'err');setTimeout(()=>t.classList.remove('show'),4000);}
function showApp(on){$('loginView').classList.toggle('hidden',on);$('appView').classList.toggle('hidden',!on);}
function setRole(role,label){
  S.role=role; $('who').textContent=label||role;
  $('mgrBlock').classList.toggle('hidden',role!=='manager'&&role!=='owner');
  $('mgrMoney').classList.toggle('hidden',role!=='manager'&&role!=='owner');
}
function rsToPaise(rs){const n=parseFloat(rs); return isNaN(n)?0:Math.round(n*100);}
function fmtRs(p){return'Rs '+(p/100).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});}
async function refreshShift(){
  const j=await (await fetch('/shifts/current',{headers:auth()})).json();
  if(!j.shift){$('shiftBadge').textContent='No shift';$('drawerSummary').textContent='Open a shift before walk-in cash.';return;}
  $('shiftBadge').textContent='Shift #'+j.shift.id+' open';
  const d=j.drawer;
  let txt='Expected cash in drawer: '+fmtRs(d.expectedCashPaise)+' · Sales '+fmtRs(d.totalSalesPaise);
  if(j.safe) txt+=' · Safe moved '+fmtRs(j.safe.transferredTotalPaise);
  else if(S.role==='operator') txt+=' · (Safe hidden)';
  $('drawerSummary').textContent=txt;
}
async function loadPaySuggest(){
  const id=$('tid').value||S.ticketId; if(!id)return;
  const j=await (await fetch('/shifts/suggest/'+id,{headers:auth()})).json();
  if(j.suggestedAmountPaise)$('payAmt').value=(j.suggestedAmountPaise/100).toFixed(2);
}
async function loadProducts(){
  const j=await (await fetch('/masters/products',{headers:auth()})).json();
  $('prod').innerHTML=(j.products||[]).map(p=>'<option value="'+p.id+'">'+p.code+' — '+p.name+'</option>').join('');
}
async function loadCancelReasons(){
  const j=await (await fetch('/masters/cancel-reasons',{headers:auth()})).json();
  $('creason').innerHTML=(j.reasons||[]).map(x=>'<option value="'+x.code+'">'+x.code+' — '+x.label+'</option>').join('');
}
function pickTicket(t){
  if(!t)return; S.ticketId=t.id; $('tid').value=t.id; $('veh').value=t.vehicleNo;
  document.querySelectorAll('#pendingList li').forEach(el=>el.classList.remove('active'));
}
async function refreshPending(){
  const j=await (await fetch('/tickets/pending',{headers:auth()})).json();
  const list=j.tickets||[];
  $('pendingBadge').textContent=list.length+' on yard';
  $('pendingList').innerHTML=list.length?list.map(t=>'<li data-id="'+t.id+'"><strong>'+t.vehicleNo+'</strong><br/><span style="color:#64748b;font-size:.85rem">'+t.serial+' · '+t.firstWeightKg+' kg</span></li>').join(''):'<li class="empty">No vehicles waiting for second weight</li>';
  $('pendingList').querySelectorAll('li[data-id]').forEach(li=>{li.onclick=()=>{pickTicket(list.find(x=>String(x.id)===li.dataset.id));li.classList.add('active');toast('Selected '+$('veh').value,true);};});
}
async function loadVehicleCtx(){
  const v=$('veh').value.trim(); if(!v){toast('Enter vehicle number',false);return;}
  const j=await (await fetch('/vehicles/'+encodeURIComponent(v)+'/context',{headers:auth()})).json();
  if(j.pending){pickTicket(j.pending);toast('Pending ticket '+j.pending.id,true);} else toast('No pending ticket for this vehicle',false);
}
async function readPlateFromCam(manual){
  const r=await fetch('/cameras/read-plate',{method:'POST',headers:auth(),body:'{}'});
  const j=await r.json();
  if(j.snapshotFile){
    const pr=await fetch('/cameras/snapshot/latest',{headers:auth()});
    if(pr.ok){const u=URL.createObjectURL(await pr.blob());const img=$('camPreview');img.src=u;img.classList.remove('hidden');}
  }
  if(j.plate){
    const cur=$('veh').value.trim();
    if(!cur||manual||window.confirm('Replace '+cur+' with camera plate '+j.plate+'?')) $('veh').value=j.plate;
    const src=j.source==='anpr'?'Camera (ANPR)':j.source==='mock'?'Camera (demo)':'Camera';
    const ps=$('plateSrc');ps.textContent=src+(j.confidence!=null?' · '+Math.round(j.confidence*100)+'%':'');
    ps.classList.remove('hidden');toast('Plate: '+j.plate,true);
    activity('','Plate from camera',j.plate+(j.message?('\\n'+j.message):''));
  }else{toast(j.message||'No plate — enter manually',false);if(j.message)activity('err','Plate read',j.message);}
}
function maybeAutoPlate(){
  if(!$('autoPlate').checked||$('veh').value.trim())return;
  const live=$('live').textContent||'';
  if(!live.includes('✓'))return;
  const now=Date.now();
  if(now-S.lastPlateAutoAt<15000)return;
  S.lastPlateAutoAt=now;
  void readPlateFromCam(false);
}
$('loginForm').onsubmit=async e=>{
  e.preventDefault();
  const r=await fetch('/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({username:$('u').value,password:$('p').value})});
  const j=await r.json();
  if(!j.token){toast(j.error||'Login failed',false);return;}
  if(j.user.role==='owner'){location.href='/portal';return;}
  S.token=j.token; localStorage.setItem('wb_token',S.token);
  setRole(j.user.role,j.user.displayName);
  showApp(true);
  await Promise.all([loadProducts(),loadCancelReasons(),refreshPending(),refreshShift()]);
  fetch('/cameras/status',{headers:auth()}).then(r=>r.json()).then(s=>{
    if(s.useMockAnpr&&!s.snapshotUrlConfigured) $('plateHint').textContent='Demo plate reader on. On site: set CAMERA_SNAPSHOT_URL and ANPR_URL in apps/outlet-service/.env on the bridge PC.';
  }).catch(()=>{});
  toast('Signed in',true);
  clearActivity();
};
if(S.token){
  showApp(true); loadProducts(); loadCancelReasons(); refreshPending(); refreshShift();
  fetch('/auth/me',{headers:auth()}).then(r=>r.json()).then(j=>{if(j.user){setRole(j.user.role,j.user.displayName);}});
}
fetch('/weight/status').then(r=>r.json()).then(s=>{$('scaleSrc').textContent='Scale: '+(s.useMock?'mock':'serial')+(s.scalePort?' · '+s.scalePort:'');}).catch(()=>{});
$('btnLogout').onclick=()=>{localStorage.removeItem('wb_token');location.reload();};
renderSlots();
$('btnWs').onclick=()=>{ if(S.ws)S.ws.close(); clearReadings(); S.lastCapKg=null;
  const p=location.protocol==='https:'?'wss:':'ws:'; S.ws=new WebSocket(p+'//'+location.host+'/weight/live');
  toast('Live weight connected',true);
  S.ws.onmessage=e=>{const d=JSON.parse(e.data);$('live').textContent=d.kg+' kg'+(d.stable?' ✓':'');
    $('live').style.color=d.stable?'#166534':'#1e4d7b';
    $('scaleSrc').textContent='Source: '+(d.source||'?')+(d.port?' · '+d.port:'');
    if($('autoStable').checked&&d.stable&&d.kg!=null&&S.readings.length<NEED&&d.kg!==S.lastCapKg){
      S.lastCapKg=d.kg; pushReading(d.kg);
    }
    if(d.stable) maybeAutoPlate();
  }; };
$('btnReadPlate').onclick=()=>readPlateFromCam(true);
$('btnCap').onclick=()=>{const n=parseInt($('live').textContent,10); if(isNaN(n)){toast('No weight on display',false);return;}
  pushReading(n);};
$('btnFirst').onclick=async()=>{ if(S.readings.length<NEED){toast('Need 8 readings',false);return;}
  const r=await fetch('/tickets/first',{method:'POST',headers:auth(),body:JSON.stringify({
    vehicleNo:$('veh').value,productId:Number($('prod').value),weightKg:S.readings.at(-1),readings:S.readings})});
  const j=await r.json();
  if(j.error){toast(j.error,false);activity('err','IN failed',j.error,9000);return;}
  S.ticketId=j.ticket.id;$('tid').value=j.ticket.id;clearReadings();
  await refreshPending();
  toast('First weight saved · '+j.ticket.serial,true);
  activity('in','IN saved',j.ticket.serial+' · '+j.ticket.vehicleNo+' · '+j.ticket.firstWeightKg+' kg\\n'+j.ticket.productName);
};
$('btnSecond').onclick=async()=>{ if(S.readings.length<NEED){toast('Need 8 readings',false);return;}
  const id=$('tid').value||S.ticketId;
  const r=await fetch('/tickets/'+id+'/second',{method:'POST',headers:auth(),body:JSON.stringify({
    weightKg:S.readings.at(-1),readings:S.readings,driverStatedTare:$('dst').checked})});
  const j=await r.json();
  if(j.error){toast(j.error,false);activity('err','OUT failed',j.error,9000);return;}
  toast('OUT saved · net '+(j.ticket.netKg||'?')+' kg',true);
  activity('out','OUT saved',j.ticket.serial+' · net '+(j.ticket.netKg||'?')+' kg\\nRecord payment in step 4, then print.');
  clearReadings(); await refreshPending(); await loadPaySuggest();};
$('btnPay').onclick=async()=>{
  const id=$('tid').value||S.ticketId; if(!id){toast('Select completed ticket',false);return;}
  const r=await fetch('/tickets/'+id+'/payment',{method:'POST',headers:auth(),body:JSON.stringify({
    method:$('payMethod').value,amountPaise:rsToPaise($('payAmt').value),ref:$('payRef').value||undefined})});
  const j=await r.json();
  if(j.error){toast(j.error,false);activity('err','Payment failed',j.error);return;}
  toast('Payment recorded',true);
  activity('','Payment',j.ticket.paymentMethod+' '+fmtRs(j.ticket.amount));
  await refreshShift();
  const pr=await fetch('/tickets/'+id+'/print',{method:'POST',headers:auth(),body:'{}'});
  if(pr.ok) toast('Slip file saved',true);
};
$('btnOpenShift').onclick=async()=>{
  const r=await fetch('/shifts/open',{method:'POST',headers:auth(),body:JSON.stringify({openingFloatPaise:rsToPaise($('openFloat').value||'0')})});
  const j=await r.json();
  if(j.error){toast(j.error,false);return;}
  toast('Shift opened',true); await refreshShift();};
$('btnRefreshShift').onclick=()=>{refreshShift();toast('Drawer updated',true);};
$('btnSafe').onclick=async()=>{
  const r=await fetch('/shifts/transfer-safe',{method:'POST',headers:auth(),body:JSON.stringify({amountPaise:rsToPaise($('safeAmt').value),note:'Cabin transfer'})});
  const j=await r.json();
  if(j.error){toast(j.error,false);return;}
  toast('Moved to safe',true); await refreshShift();};
$('btnCloseShift').onclick=async()=>{
  const r=await fetch('/shifts/close',{method:'POST',headers:auth(),body:JSON.stringify({declaredCashPaise:rsToPaise($('closeCash').value),notes:''})});
  const j=await r.json();
  if(j.error){toast(j.error,false);return;}
  const v=j.variancePaise;
  toast('Shift closed · variance '+fmtRs(v),v===0); activity('','Shift closed','Expected '+fmtRs(j.expectedCashPaise)+' · declared '+fmtRs(j.shift.declaredCashPaise));
  await refreshShift();};
$('btnExpense').onclick=async()=>{
  const note=window.prompt('Expense reason:'); if(!note)return;
  const rs=window.prompt('Amount in Rs:'); if(!rs)return;
  const r=await fetch('/shifts/expense',{method:'POST',headers:auth(),body:JSON.stringify({amountPaise:rsToPaise(rs),note})});
  const j=await r.json();
  if(j.error)toast(j.error,false); else{toast('Expense logged',true);await refreshShift();}};
$('btnSlip').onclick=async()=>{const id=$('tid').value||S.ticketId;
  const txt=await (await fetch('/tickets/'+id+'/slip',{headers:auth()})).text();
  activity('out','Slip preview',txt,10000); toast('Slip shown in Activity panel',true);};
$('btnVehCtx').onclick=()=>loadVehicleCtx();
$('btnPending').onclick=()=>{refreshPending();toast('Queue updated',true);};
$('btnCancel').onclick=async()=>{const id=$('tid').value||S.ticketId;
  if(!id){toast('Select a ticket',false);return;}
  const r=await fetch('/tickets/'+id+'/cancel',{method:'POST',headers:auth(),body:JSON.stringify({reason:$('creason').value})});
  const j=await r.json();
  if(j.error){toast(j.error,false);activity('err','Cancel failed',j.error);}
  else{toast('Ticket cancelled',true);activity('','Ticket cancelled',id+' · '+$('creason').value);}
  await refreshPending();};
$('btnRestart').onclick=async()=>{
  const r=await fetch('/vehicles/'+encodeURIComponent($('veh').value)+'/restart-first',{method:'POST',headers:auth(),body:JSON.stringify({reason:$('creason').value||'MGR01'})});
  const j=await r.json();
  if(j.error){toast(j.error,false);activity('err','Restart failed',j.error);}
  else{toast('First weight restarted',true);activity('in','First weight restarted',$('veh').value);}
  await refreshPending();};
$('btnReprint').onclick=async()=>{const id=$('tid').value||S.ticketId;
  const r=await fetch('/tickets/'+id+'/reprint',{method:'POST',headers:auth(),body:'{}'});
  const j=await r.json();
  if(j.error){toast(j.error,false);activity('err','Reprint failed',j.error);}
  else{toast('Duplicate slip printed',true);activity('out','Duplicate printed',id+' · count '+(j.reprintCount||'?'));}};
</script>
</body></html>`;

export async function cabinUiRoutes(app: FastifyInstance) {
  app.get("/cabin", async (_req, reply) => {
    reply.type("text/html").send(html);
  });
}