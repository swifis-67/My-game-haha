// Air Sensor: the phone is the racket, the TV shows the court. A second phone can be the other hand.
(()=>{
const G = { tennis:{n:'Tennis',ball:'#d8ff3a',floor:'#2b7a4b',t:1.6,arc:.25},
  badminton:{n:'Badminton',ball:'#ffffff',floor:'#1f6f78',t:2.0,arc:.55},
  table:{n:'Table tennis',ball:'#ffb13b',floor:'#1d4f91',t:1.15,arc:.18} };
const hands = [{x:.3,y:0,flash:0},{x:-.3,y:0,flash:0,on:false}];
let ui, cv, ws, on=false, helper=false, side=0, zero=null, ang=null, gyro=false, last=0, sent=0, swungAt=0;
let game='tennis', ball, score=[0,0], msg='Swing to serve';
const clamp = v => Math.max(-1,Math.min(1,v));

addEventListener('deviceorientation',e=>{
  if(e.alpha===null) return; ang = e; zero ||= {a:e.alpha,b:e.beta};
  const h = hands[side];
  h.x = clamp(-(((e.alpha-zero.a+540)%360)-180)/40); h.y = clamp((e.beta-zero.b)/40);
  if(helper && ws?.readyState===1 && performance.now()-sent>50){ sent = performance.now(); ws.send(JSON.stringify({t:'airaim',side,x:h.x,y:h.y})); }
});
addEventListener('devicemotion',e=>{
  const r = e.rotationRate; if(!r || r.alpha===null) return; gyro = true;
  if(!on || Math.hypot(r.alpha,r.beta,r.gamma)<250 || performance.now()-swungAt<350) return;
  swungAt = performance.now(); navigator.vibrate?.(30);
  if(helper) ws?.readyState===1 && ws.send(JSON.stringify({t:'airswing',side})); else swing(side);
});

function serve(){ ball = {z:1,dir:-1,x:0,fx:0,tx:(Math.random()-.5)*1.2,p:0}; msg=''; }
function swing(i){
  hands[i].flash = performance.now();
  if(!ball){ if(score.some(s=>s>=11)) score=[0,0]; return serve(); }
  if(ball.dir<0 && ball.z<.3 && Math.abs(ball.x-hands[i].x)<.65){
    ball = {z:ball.z,dir:1,x:ball.x,fx:ball.x,tx:clamp(hands[i].x*.9),p:0};
  }
}
function step(dt){
  if(!ball) return;
  ball.p += dt/G[game].t; const k = Math.min(1,ball.p);
  ball.x = ball.fx+(ball.tx-ball.fx)*k; ball.z = ball.dir<0 ? 1-k : k;
  if(k<1) return;
  if(ball.dir>0){                                   // computer's turn: it sometimes misses
    if(Math.random()<.18){ score[0]++; point('Your point'); }
    else ball = {z:1,dir:-1,x:ball.x,fx:ball.x,tx:(Math.random()-.5)*1.4,p:0};
  } else { score[1]++; point('Missed'); }
}
function point(t){ ball=null; const w = score[0]>=11?'You win! ':score[1]>=11?'Computer wins. ':t+'. '; msg = w+'Swing to serve'; }

function draw(g,W,H){
  const now = performance.now(), c = G[game];
  g.fillStyle='#0d1b33'; g.fillRect(0,0,W,H);
  g.fillStyle=c.floor; g.beginPath(); g.moveTo(W*.34,H*.38); g.lineTo(W*.66,H*.38); g.lineTo(W*.96,H); g.lineTo(W*.04,H); g.fill();
  g.strokeStyle='#fff'; g.lineWidth=3; g.stroke(); g.fillStyle='#ffffffaa'; g.fillRect(W*.25,H*.55,W*.5,4);
  if(ball){ const s = 1-ball.z*.65, x = W/2+ball.x*W*.36*s, y = H*(.8-ball.z*.42)-Math.sin(ball.z*Math.PI)*H*c.arc;
    g.fillStyle=c.ball; g.beginPath(); g.arc(x,y,H*.035*s+2,0,7); g.fill();
    if(ball.dir<0 && ball.z<.3){ g.strokeStyle='#ffe14d'; g.beginPath(); g.arc(x,y,H*.07,0,7); g.stroke(); } }
  hands.forEach((h,i)=>{ if(h.on===false) return;
    const x = W/2+h.x*W*.36, y = H*(.78-h.y*.15), hit = now-h.flash<180;
    g.save(); g.translate(x,y); g.rotate((i?-1:1)*(hit?-.9:.4));
    g.strokeStyle = i?'#ff7ac8':'#5ce1ff'; g.lineWidth=6; g.beginPath(); g.ellipse(0,-H*.05,H*.065,H*.085,0,0,7); g.moveTo(0,H*.035); g.lineTo(0,H*.14); g.stroke(); g.restore(); });
  g.fillStyle='#fff'; g.textAlign='center'; g.font='bold '+H*.08+'px system-ui'; g.fillText(score[0]+' : '+score[1],W/2,H*.1);
  g.font='bold '+H*.055+'px system-ui'; g.fillText(msg,W/2,H*.22,W-20);
}
function loop(now){
  if(!on) return; if(!helper){ step(Math.min(.05,(now-last)/1000)); draw(cv.getContext('2d'),cv.width,cv.height); }
  last = now; requestAnimationFrame(loop);
}
function link(code){
  ws = new WebSocket(location.origin.replace(/^http/,'ws'));
  ws.onopen = ()=>ws.send(JSON.stringify({k:'join',code:'99'+code,legs:true}));
  ws.onmessage = e=>{ const d = JSON.parse(e.data);
    if(d.k==='ready' && !helper) hands[1].on = true;
    if(d.k==='left') hands[1].on = false;
    if(d.t==='airaim'){ hands[1].x=d.x; hands[1].y=d.y; hands[1].on=true; }
    if(d.t==='airswing') swing(1); };
}
function close(){ on=false; ws?.close(); ui.remove(); window.airDraw=null; }
async function open(asHelper){
  const code = document.getElementById('tvCode').value.replace(/\D/g,'');
  if(!asHelper && !window.airTV?.()) return alert('Connect with TV first. Enter the TV code in Settings and tap Connect TV.');
  if(code.length!==4) return alert('Enter the TV code shown on the TV in the box above.');
  try{ for(const E of [window.DeviceOrientationEvent,window.DeviceMotionEvent])
    if(E?.requestPermission && await E.requestPermission()!=='granted') return alert('Allow motion access to use Air Sensor.'); }catch{ return alert('Motion access failed.'); }
  await new Promise(r=>setTimeout(r,900));
  if(!gyro) return alert('This phone has no gyroscope, so Air Sensor cannot work on it.');
  helper=asHelper; side=asHelper?1:0; zero=null; ball=null; score=[0,0]; msg='Swing to serve'; hands[1].on=false;
  ui = document.createElement('div');
  ui.style.cssText='position:fixed;inset:0;z-index:5000;background:#0d1b33;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;font:16px system-ui;text-align:center';
  ui.innerHTML = (asHelper?'<h2>Second hand</h2><p>Hold this phone in your left hand and swing.</p>'
    :'<h2>Air Sensor</h2><canvas width="512" height="288" style="width:min(100%,640px);border-radius:12px"></canvas><div id="airGames"></div>')+'<button id="airZero">Point at TV, then tap to centre</button><button id="airExit">Exit</button>';
  document.body.append(ui); cv = ui.querySelector('canvas');
  const style = 'padding:12px 16px;margin:3px;border-radius:12px;border:1px solid #fff5;background:#26406a;color:#fff;font-size:15px';
  if(!asHelper) for(const k in G){ const b = document.createElement('button'); b.textContent = G[k].n;
    b.onclick = ()=>{ game=k; ball=null; score=[0,0]; msg='Swing to serve'; }; ui.querySelector('#airGames').append(b); }
  ui.querySelectorAll('button').forEach(b=>b.style.cssText=style);
  ui.querySelector('#airZero').onclick = ()=>{ if(ang) zero={a:ang.alpha,b:ang.beta}; };
  ui.querySelector('#airExit').onclick = close;
  on=true; if(!asHelper) window.airDraw=draw; link(code); last=performance.now(); requestAnimationFrame(loop);
}
document.getElementById('airBtn').onclick = ()=>open(false);
document.getElementById('airHandBtn').onclick = ()=>open(true);
})();
