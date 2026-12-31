(()=>{
// Air Sensor: phones act as motion controllers for the normal game shown on the TV
const hands = [{x:.3,y:0},{x:-.3,y:0,on:false}];
let ui, ws, on=false, helper=false, side=0, zero=null, ang=null, gyro=false, sent=0, swungAt=0;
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
  if(helper) ws?.readyState===1 && ws.send(JSON.stringify({t:'airswing',side})); else window.airHooks.swing(side);
});

function loop(){
  if(!on) return;
  if(!helper){
    const menu = document.getElementById('gameSettings').classList.contains('open') || document.getElementById('settings').checkVisibility?.({visibilityProperty:true,opacityProperty:true});
    ui.style.display = menu ? 'none' : 'flex'; window.airHooks.aim(0,hands[0].x,hands[0].y); if(hands[1].on) window.airHooks.aim(1,hands[1].x,hands[1].y); }
  requestAnimationFrame(loop);
}
function link(code){
  ws = new WebSocket(location.origin.replace(/^http/,'ws'));
  ws.onopen = ()=>ws.send(JSON.stringify({k:'join',code:'99'+code,legs:true}));
  ws.onmessage = e=>{ const d = JSON.parse(e.data);
    if(d.k==='ready' && !helper) hands[1].on = true;
    if(d.k==='left') hands[1].on = false;
    if(d.t==='airaim'){ hands[1].x=d.x; hands[1].y=d.y; hands[1].on=true; }
    if(d.t==='airswing') window.airHooks.swing(1); };
}
function close(){ on=false; window.airHooks.walk(false); ws?.close(); ui.remove(); }
async function open(asHelper){
  const code = document.getElementById('tvCode').value.replace(/\D/g,'');
  if(!asHelper && !window.airTV?.()) return alert('Connect with TV first. Enter the TV code in Settings and tap Connect TV.');
  if(code.length!==4) return alert('Enter the TV code shown on the TV in the box above.');
  try{ for(const E of [window.DeviceOrientationEvent,window.DeviceMotionEvent])
    if(E?.requestPermission && await E.requestPermission()!=='granted') return alert('Allow motion access to use Air Sensor.'); }catch{ return alert('Motion access failed.'); }
  await new Promise(r=>setTimeout(r,900));
  if(!gyro) return alert('This phone has no gyroscope, so Air Sensor cannot work on it.');
  helper=asHelper; side=asHelper?1:0; zero=null; hands[1].on=false;
  if(on) close();
  ui = document.createElement('div');
  ui.style.cssText = 'position:fixed;z-index:5000;left:0;right:0;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;padding:8px;background:#0d1b33dd;color:#fff;font:15px system-ui;'+(asHelper?'top:0;bottom:0;align-content:center':'');
  if(!asHelper) ui.style.cssText += ';right:auto;left:6px;top:50%;transform:translateY(-50%);flex-direction:column;width:76px;border-radius:14px;font-size:12px';
  ui.innerHTML = (asHelper?'<p style="width:100%;text-align:center">Left hand: swing this phone.</p>':'')+'<button id="airZero">Centre</button>'+(asHelper?'':'<button id="airWalk">Hold to walk</button><button id="airUse">Use</button>')+'<button id="airExit">Exit air</button>';
  document.body.append(ui);
  ui.querySelectorAll('button').forEach(b=>b.style.cssText='padding:10px 6px;width:'+(asHelper?'auto':'100%')+';border-radius:12px;border:1px solid #fff5;background:#26406a;color:#fff;touch-action:none;user-select:none');
  ui.querySelector('#airZero').onclick = ()=>{ if(ang) zero={a:ang.alpha,b:ang.beta}; };
  ui.querySelector('#airExit').onclick = close;
  if(!asHelper){
    const w = ui.querySelector('#airWalk');                 // walks the way the phone points
    w.onpointerdown = ()=>window.airHooks.walk(true,hands[0].x);
    w.onpointerup = w.onpointercancel = w.onpointerleave = ()=>window.airHooks.walk(false);
    ui.querySelector('#airUse').onclick = ()=>window.airHooks.swing(0);
  }
  on=true; link(code); requestAnimationFrame(loop);
}
document.getElementById('airBtn').onclick = ()=>open(false);
document.getElementById('airHandBtn').onclick = ()=>open(true);
})();
