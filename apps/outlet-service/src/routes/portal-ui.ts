import type { FastifyInstance } from "fastify";

/** Owner dashboard — same APIs as portal-react. */
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Weighbridge</title>
<style>
:root{--bg:#eef2f6;--surface:#fff;--text:#0f172a;--muted:#64748b;--line:#e2e8f0;--brand:#1e4d7b;--shadow:0 8px 30px rgba(15,23,42,.06);--radius:14px}
*{box-sizing:border-box}body{margin:0;font-family:Segoe UI,system-ui,sans-serif;background:var(--bg);color:var(--text)}
.hidden{display:none!important}
.login-screen{min-height:100vh;display:grid;place-items:center;padding:1.5rem;background:linear-gradient(160deg,#dbeafe 0%,var(--bg) 45%,#f8fafc 100%)}
.login-panel{width:min(420px,100%);background:var(--surface);border-radius:var(--radius);box-shadow:var(--shadow);overflow:hidden}
.brand-block{padding:2rem 2rem 1rem;text-align:center;background:linear-gradient(180deg,#f8fafc,#fff)}
.brand-mark{display:inline-grid;place-items:center;width:3rem;height:3rem;border-radius:12px;background:var(--brand);color:#fff;font-weight:700;margin-bottom:.75rem}
.brand-tag{margin:.35rem 0 0;color:var(--muted);font-size:.92rem}
.login-form{padding:1.25rem 2rem 2rem;display:flex;flex-direction:column;gap:.85rem}
label{display:flex;flex-direction:column;gap:.35rem;font-size:.85rem;font-weight:600;color:#334155}
input{padding:.65rem .75rem;border:1px solid #cbd5e1;border-radius:10px;font-size:1rem}
.btn-primary{padding:.7rem;border:none;border-radius:10px;background:var(--brand);color:#fff;font-weight:600;cursor:pointer}
.app-header{display:flex;justify-content:space-between;align-items:center;padding:.85rem 1.5rem;background:var(--brand);color:#fff;flex-wrap:wrap;gap:.75rem}
.header-brand{display:flex;align-items:center;gap:.75rem}
.header-mark{width:2.25rem;height:2.25rem;border-radius:8px;background:rgba(255,255,255,.15);display:grid;place-items:center;font-weight:700;font-size:.85rem}
.header-outlet{display:block;font-size:.8rem;opacity:.85;font-weight:400}
.btn-text{background:transparent;border:1px solid rgba(255,255,255,.5);color:#fff;padding:.35rem .75rem;border-radius:8px;cursor:pointer}
.app-main{max-width:1100px;margin:0 auto;padding:1.5rem}
.hero h1{margin:0 0 .25rem;font-size:1.65rem}
.hero-sub{margin:0 0 1.25rem;color:var(--muted)}
.stats-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1rem;margin-bottom:1.5rem}
.stat-card{background:var(--surface);border-radius:var(--radius);padding:1rem;box-shadow:var(--shadow);border-left:4px solid #94a3b8}
.stat-card.amber{border-left-color:#f59e0b}.stat-card.green{border-left-color:#22c55e}.stat-card.blue{border-left-color:#3b82f6}.stat-card.red{border-left-color:#ef4444}
.stat-label{display:block;font-size:.75rem;color:var(--muted);text-transform:uppercase}
.stat-value{display:block;font-size:1.6rem;font-weight:700}
.stat-hint{font-size:.8rem;color:var(--muted)}
.list-panel{background:var(--surface);border-radius:var(--radius);box-shadow:var(--shadow);overflow:hidden}
.list-toolbar{padding:1rem;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:.75rem}
.search{max-width:360px;padding:.55rem .75rem;border:1px solid #cbd5e1;border-radius:10px}
.chips{display:flex;flex-wrap:wrap;gap:.5rem}
.chip{padding:.35rem .85rem;border-radius:999px;border:1px solid var(--line);background:#f8fafc;font-size:.88rem;cursor:pointer}
.chip.active{background:var(--brand);color:#fff;border-color:var(--brand)}
.period-tabs{display:flex;flex-wrap:wrap;gap:.5rem;margin-bottom:1.25rem}
.period-tab{padding:.45rem 1rem;border-radius:999px;border:1px solid var(--line);background:var(--surface);font-size:.9rem;cursor:pointer}
.period-tab.active{background:var(--brand);color:#fff;border-color:var(--brand)}
.ticket-grid{display:grid;gap:.75rem;padding:1rem}
.ticket-card{border:1px solid var(--line);border-radius:12px;padding:1rem;background:#fafbfc}
.ticket-head{display:flex;justify-content:space-between;gap:.5rem;margin-bottom:.5rem}
.badge{padding:.2rem .5rem;border-radius:6px;font-size:.72rem;font-weight:700}
.badge-IN{background:#fef3c7;color:#92400e}.badge-OUT{background:#dcfce7;color:#166534}.badge-C{background:#fee2e2;color:#991b1b}
.ticket-note{margin:.5rem 0 0;font-size:.88rem;color:#475569}
.ticket-note.warn{color:#9f1239;background:#fff1f2;padding:.5rem;border-radius:8px}
.table-wrap{display:none;overflow-x:auto;padding:0 1rem 1rem}
@media(min-width:900px){.ticket-grid{display:none}.table-wrap{display:block}}
table{width:100%;border-collapse:collapse;font-size:.9rem}
th,td{text-align:left;padding:.6rem .5rem;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:.75rem;text-transform:uppercase;color:var(--muted)}
.muted{color:var(--muted);padding:1rem}
.btn-mini{padding:.3rem .55rem;font-size:.75rem;border:1px solid var(--line);border-radius:6px;background:#f8fafc;cursor:pointer;margin:.15rem .2rem 0 0}
.btn-mini.danger{color:#b91c1c;border-color:#fecaca;background:#fff}
.ticket-actions{margin-top:.65rem;display:flex;flex-wrap:wrap;gap:.2rem}
</style>
</head>
<body>
<div id="loginView" class="login-screen">
  <div class="login-panel">
    <div class="brand-block"><div class="brand-mark">WB</div><h1>Weighbridge</h1><p class="brand-tag">Outlet overview &amp; ticket history</p></div>
    <form class="login-form" id="loginForm">
      <label>Username<input id="u" autocomplete="username"/></label>
      <label>Password<input id="p" type="password" autocomplete="current-password"/></label>
      <button type="submit" class="btn-primary">Sign in</button>
    </form>
  </div>
</div>
<div id="dashView" class="hidden">
  <header class="app-header">
    <div class="header-brand"><span class="header-mark">WB</span><div><strong>Weighbridge</strong><span class="header-outlet" id="outletLbl"></span></div></div>
    <div><span id="who"></span> <button type="button" class="btn-text" id="out">Sign out</button></div>
  </header>
  <main class="app-main">
    <div id="retentionNotice" class="hidden" style="background:#fffbeb;border:1px solid #fcd34d;color:#92400e;padding:.85rem 1rem;border-radius:10px;margin-bottom:1rem;font-size:.92rem"></div>
    <section class="hero"><h1 id="periodTitle">Today</h1><p class="hero-sub" id="heroSub">Local history on this PC.</p>
    <button type="button" class="btn-primary" id="btnExport" style="width:auto;margin-top:.5rem">Export CSV</button></section>
    <nav class="period-tabs" id="periodTabs"></nav>
    <section class="stats-grid" id="stats"></section>
    <section class="list-panel">
      <div class="list-toolbar">
        <input class="search" id="q" type="search" placeholder="Search vehicle or slip no."/>
        <div class="chips" id="chips"></div>
      </div>
      <p class="muted hidden" id="empty">No tickets match.</p>
      <div class="ticket-grid" id="cards"></div>
      <div class="table-wrap"><table><thead><tr><th>Slip</th><th>Vehicle</th><th>Material</th><th>Status</th><th>Net</th><th>Note</th><th>Actions</th></tr></thead><tbody id="rows"></tbody></table></div>
    </section>
  </main>
</div>
<script>
let token=localStorage.getItem('wb_owner')||'';
let dash=null, filter='all', period='today';
const periodDefs=[['today','Today'],['yesterday','Yesterday'],['last3','Last 3 days'],['last7','Last 7 days'],['last15','Last 15 days']];
const h=()=>({Authorization:'Bearer '+token});
const $=id=>document.getElementById(id);
const show=on=>{$('loginView').classList.toggle('hidden',on);$('dashView').classList.toggle('hidden',!on);};
const statusLbl=s=>s==='IN'?'On yard':s==='OUT'?'Completed':'Cancelled';
const fmtKg=kg=>kg==null?'—':kg.toLocaleString()+' kg';
function note(t){
  if(t.status==='C') return t.ownerSummary||t.cancelReasonLabel||'Cancelled';
  if((t.reprintCount||0)>0) return 'Duplicate reprinted '+t.reprintCount+'×';
  if(t.status==='IN') return 'First '+fmtKg(t.firstWeightKg)+' · waiting second';
  return '—';
}
function actionBtns(t){
  if(t.status==='C') return '<button type="button" class="btn-mini danger" data-del="'+t.id+'" data-serial="'+t.serial+'">Delete</button>';
  let h='<button type="button" class="btn-mini" data-edit="'+t.id+'">Edit</button>';
  if(t.status==='IN') h+='<button type="button" class="btn-mini" data-cancel="'+t.id+'">Cancel</button>';
  if(t.status==='OUT') h+='<button type="button" class="btn-mini" data-reprint="'+t.id+'">Reprint</button>';
  h+='<button type="button" class="btn-mini danger" data-del="'+t.id+'" data-serial="'+t.serial+'">Delete</button>';
  return h;
}
async function editTicket(id){
  const t=(dash.tickets||[]).find(x=>x.id===id); if(!t) return;
  const v=prompt('Vehicle number',t.vehicleNo); if(v==null||!v.trim()) return;
  const body={vehicleNo:v.trim()};
  if(t.status==='IN'){
    const pj=await (await fetch('/masters/products',{headers:h()})).json();
    const pick=prompt('Material product id:\\n'+(pj.products||[]).map(p=>p.id+': '+p.code+' — '+p.name).join('\\n'), String(t.productId||''));
    if(pick&&pick.trim()) body.productId=Number(pick);
  }
  const r=await fetch('/tickets/'+id,{method:'PATCH',headers:{...h(),'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json();
  if(j.error) alert(j.error); else load();
}
async function delTicket(id,serial){
  if(!confirm('Permanently delete '+serial+'?')) return;
  const r=await fetch('/tickets/'+id,{method:'DELETE',headers:h()});
  const j=await r.json();
  if(j.error) alert(j.error); else load();
}
document.body.addEventListener('click',async e=>{
  const el=e.target.closest('[data-edit],[data-cancel],[data-reprint],[data-del]'); if(!el) return;
  const id=Number(el.dataset.edit||el.dataset.cancel||el.dataset.reprint||el.dataset.del);
  if(el.dataset.edit) return editTicket(id);
  if(el.dataset.cancel){
    const reason=prompt('Cancel reason code','GST03'); if(!reason) return;
    const j=await (await fetch('/tickets/'+id+'/cancel',{method:'POST',headers:{...h(),'Content-Type':'application/json'},body:JSON.stringify({reason})})).json();
    if(j.error) alert(j.error); else load(); return;
  }
  if(el.dataset.reprint){
    const j=await (await fetch('/tickets/'+id+'/reprint',{method:'POST',headers:{...h(),'Content-Type':'application/json'},body:'{}'})).json();
    if(j.error) alert(j.error); else load(); return;
  }
  if(el.dataset.del) return delTicket(id,el.dataset.serial);
});
function matchFilter(t){
  if(filter==='pending') return t.status==='IN';
  if(filter==='done') return t.status==='OUT';
  if(filter==='attention') return t.status==='C'||(t.reprintCount||0)>0;
  return true;
}
function render(){
  if(!dash) return;
  const needle=($('q').value||'').trim().toUpperCase();
  const list=(dash.tickets||[]).filter(t=>{
    if(needle&&!t.serial.toUpperCase().includes(needle)&&!t.vehicleNo.toUpperCase().includes(needle)) return false;
    return matchFilter(t);
  });
  const badge=s=>'<span class="badge badge-'+s+'">'+statusLbl(s)+'</span>';
  $('cards').innerHTML=list.map(t=>{
    const n=note(t);
    return '<article class="ticket-card"><div class="ticket-head"><div><strong>'+t.serial+'</strong><br/>'+t.vehicleNo+'</div>'+badge(t.status)+'</div><div>'+(t.productName||'—')+' · Net '+fmtKg(t.netKg)+'</div><p class="ticket-note '+(t.status==='C'?'warn':'')+'">'+n+'</p><div class="ticket-actions">'+actionBtns(t)+'</div></article>';
  }).join('');
  $('rows').innerHTML=list.map(t=>'<tr><td><strong>'+t.serial+'</strong></td><td>'+t.vehicleNo+'</td><td>'+(t.productName||'—')+'</td><td>'+badge(t.status)+'</td><td>'+fmtKg(t.netKg)+'</td><td>'+note(t)+'</td><td>'+actionBtns(t)+'</td></tr>').join('');
  const empty=$('empty'); if(empty) empty.classList.toggle('hidden',list.length>0);
}
function renderStats(){
  const s=dash.summary;
  const live=period==='today';
  $('stats').innerHTML=[
    ['amber',live?'On yard now':'First weighings',live?s.pendingOnYard:s.firstWeighings,live?'Live count':'In this period'],
    ['green','Completed',s.completed,'Slips closed in period'],
    ['blue','Net weight',fmtKg(s.netKg),'Sum of net'],
    ['red','Cancelled',s.cancelled,'Includes retests']
  ].map(x=>'<article class="stat-card '+x[0]+'"><span class="stat-label">'+x[1]+'</span><span class="stat-value">'+x[2]+'</span><span class="stat-hint">'+x[3]+'</span></article>').join('');
  $('outletLbl').textContent=(dash.outletCode||'')+' outlet';
  $('periodTitle').textContent=dash.periodLabel||'Today';
  $('heroSub').textContent='Days 1-15 kept each month; 16-end cleared after month close. Export before month end.';
  const n=$('retentionNotice');
  if(dash.retention&&dash.retention.showNotice&&dash.retention.message){
    n.textContent='Data retention: '+dash.retention.message;n.classList.remove('hidden');
  } else n.classList.add('hidden');
}
$('btnExport').onclick=async()=>{
  const r=await fetch('/dashboard/owner/export?period='+(period==='today'?'last15':period),{headers:h()});
  const b=await r.blob(); const u=URL.createObjectURL(b); const a=document.createElement('a');
  a.href=u; a.download='weighbridge-'+period+'.csv'; a.click(); URL.revokeObjectURL(u);
};
async function load(){
  const r=await fetch('/dashboard/owner?period='+period,{headers:h()});
  dash=await r.json(); renderStats(); render();
}
$('periodTabs').innerHTML=periodDefs.map(p=>'<button type="button" class="period-tab" data-p="'+p[0]+'">'+p[1]+'</button>').join('');
$('periodTabs').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;period=b.dataset.p;document.querySelectorAll('.period-tab').forEach(el=>el.classList.toggle('active',el.dataset.p===period));load();};
document.querySelector('.period-tab[data-p="today"]')?.classList.add('active');
const chipDefs=[['all','All'],['pending','On yard'],['done','Completed'],['attention','Needs review']];
$('chips').innerHTML=chipDefs.map(c=>'<button type="button" class="chip'+(c[0]===filter?' active':'')+'" data-f="'+c[0]+'">'+c[1]+'</button>').join('');
$('chips').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;filter=b.dataset.f;document.querySelectorAll('.chip').forEach(el=>el.classList.toggle('active',el.dataset.f===filter));render();};
$('q').oninput=()=>render();
$('loginForm').onsubmit=async e=>{
  e.preventDefault();
  const r=await fetch('/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({username:$('u').value,password:$('p').value})});
  const j=await r.json();
  if(j.user&&j.user.role!=='owner'){location.href='/cabin';return;}
  token=j.token; localStorage.setItem('wb_owner',token);
  $('who').textContent=j.user.displayName; show(true); load();
};
$('out').onclick=()=>{localStorage.removeItem('wb_owner');location.reload();};
if(token){show(true);load();}
</script>
</body></html>`;

export async function portalUiRoutes(app: FastifyInstance) {
  app.get("/portal", async (_req, reply) => {
    reply.type("text/html").send(html);
  });
}