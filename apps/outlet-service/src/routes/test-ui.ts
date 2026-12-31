import type { FastifyInstance } from "fastify";

/** P1/P2 manual test when Vite is blocked on Desktop. */
const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><title>Weighbridge P2 test</title>
<style>
body{font-family:system-ui;max-width:640px;margin:1.5rem auto;padding:0 1rem}
section{border:1px solid #ccc;border-radius:8px;padding:1rem;margin:1rem 0}
input,select,button{width:100%;padding:.45rem;margin:.2rem 0 .6rem}
pre{background:#f4f4f4;padding:1rem;overflow:auto;font-size:.8rem;white-space:pre-wrap}
.row{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}
#live{font-size:1.4rem;font-weight:bold;color:#1f4e79}
</style></head>
<body>
<h1>P2 — Weigh & slip</h1>
<section>
<h2>1. Login</h2>
<div class="row">
<label>User<input id="u" value="operator"/></label>
<label>Pass<input id="p" type="password" value="operator123"/></label>
</div>
<button id="login">Login</button>
</section>
<section>
<h2>2. Live weight (mock)</h2>
<p id="live">— kg</p>
<button id="ws">Connect WebSocket</button>
<p>Wait until stable, then capture readings into buffer.</p>
<button id="cap">Capture reading to buffer</button>
<ul id="buf"></ul>
</section>
<section>
<h2>3. First weight (IN)</h2>
<label>Vehicle<input id="veh" value="DL01AB1234"/></label>
<label>Product<select id="prod"></select></label>
<button id="ctx">Check pending / history</button>
<button id="first">Save first weight</button>
</section>
<section>
<h2>4. Second weight (OUT)</h2>
<label>Ticket id<input id="tid" placeholder="from first weight response"/></label>
<label><input type="checkbox" id="dst"/> Driver-stated tare (As per driver/party)</label>
<button id="second">Save second weight</button>
<button id="slip">View slip</button>
<button id="print">Mark printed</button>
</section>
<pre id="out">Log in to start.</pre>
<script>
let token='', products=[], readings=[], ws=null, pendingTicketId=null;
const out=document.getElementById('out');
const log=m=>{out.textContent=typeof m==='string'?m:JSON.stringify(m,null,2)};
const auth=()=>({Authorization:'Bearer '+token,'Content-Type':'application/json'});

document.getElementById('login').onclick=async()=>{
  const r=await fetch('/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({username:document.getElementById('u').value,password:document.getElementById('p').value})});
  const j=await r.json(); token=j.token||''; log(j);
  if(token){
    const pr=await fetch('/masters/products',{headers:auth()});
    const pj=await pr.json(); products=pj.products||[];
    const sel=document.getElementById('prod');
    sel.innerHTML=products.map(p=>'<option value="'+p.id+'">'+p.code+'</option>').join('');
  }
};
document.getElementById('ws').onclick=()=>{
  if(ws) ws.close();
  readings=[];
  document.getElementById('buf').innerHTML='';
  const proto=location.protocol==='https:'?'wss:':'ws:';
  ws=new WebSocket(proto+'//'+location.host+'/weight/live');
  ws.onmessage=e=>{const d=JSON.parse(e.data); document.getElementById('live').textContent=d.kg+' kg'+(d.stable?' (stable)':'');};
};
document.getElementById('cap').onclick=()=>{
  const t=document.getElementById('live').textContent;
  const n=parseInt(t,10);
  if(!isNaN(n)){ readings.push(n); const li=document.createElement('li'); li.textContent=n+' kg'; document.getElementById('buf').appendChild(li); }
  if(readings.length<8){ log('Need '+ (8-readings.length)+' more captures (8 stable readings)'); }
};
document.getElementById('ctx').onclick=async()=>{
  const v=document.getElementById('veh').value;
  const r=await fetch('/vehicles/'+encodeURIComponent(v)+'/context',{headers:auth()});
  log(await r.json());
};
document.getElementById('first').onclick=async()=>{
  if(readings.length<8){ log('Capture at least 8 readings while stable'); return; }
  const r=await fetch('/tickets/first',{method:'POST',headers:auth(),
    body:JSON.stringify({vehicleNo:document.getElementById('veh').value,productId:Number(document.getElementById('prod').value),
      weightKg:readings[readings.length-1],readings})});
  const j=await r.json(); log(j);
  if(j.ticket){ pendingTicketId=j.ticket.id; document.getElementById('tid').value=j.ticket.id; readings=[]; document.getElementById('buf').innerHTML=''; }
};
document.getElementById('second').onclick=async()=>{
  if(readings.length<8){ log('Capture 8 readings for second weight'); return; }
  const id=document.getElementById('tid').value||pendingTicketId;
  const r=await fetch('/tickets/'+id+'/second',{method:'POST',headers:auth(),
    body:JSON.stringify({weightKg:readings[readings.length-1],readings,driverStatedTare:document.getElementById('dst').checked})});
  const j=await r.json(); log(j);
};
document.getElementById('slip').onclick=async()=>{
  const id=document.getElementById('tid').value||pendingTicketId;
  const r=await fetch('/tickets/'+id+'/slip',{headers:auth()});
  log(await r.text());
};
document.getElementById('print').onclick=async()=>{
  const id=document.getElementById('tid').value||pendingTicketId;
  const r=await fetch('/tickets/'+id+'/print',{method:'POST',headers:auth()});
  log(await r.json());
};
</script></body></html>`;

export async function testUiRoutes(app: FastifyInstance) {
  app.get("/test", async (_req, reply) => {
    reply.type("text/html").send(html);
  });
}