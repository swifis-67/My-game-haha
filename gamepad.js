// Bluetooth/USB controller support: driving, walking, and a pointer for every touch button.
(()=>{
const dot = document.createElement('div');
dot.style.cssText = 'position:fixed;width:22px;height:22px;margin:-11px;border:3px solid #ffd93d;border-radius:50%;background:#0006;z-index:2147483647;pointer-events:none;display:none';
let x = innerWidth/2, y = innerHeight/2, menu = false, held = null, was = [], last = performance.now(), walking = false, drove = {};
const capture = Element.prototype.setPointerCapture;
Element.prototype.setPointerCapture = function(id){ try{ capture.call(this,id); }catch(e){} };   // our pointer is not a real finger
// controller setup: hold Select for 2 seconds. Learns which input is RT, LT and the right stick.
let map = {}, cal = null, selectAt = 0;
try{ map = JSON.parse(localStorage.getItem('uhPadMap'))||{}; }catch(e){}
const note = document.createElement('div');
note.style.cssText = 'position:fixed;left:5%;right:5%;top:12%;padding:14px;border-radius:12px;background:#000d;color:#fff;font:bold 18px system-ui;text-align:center;z-index:2147483647;pointer-events:none';
const STEPS = [['gas','Press RT fully, then let go'],['brake','Press LT fully, then let go'],['rx','Push RIGHT stick to the RIGHT, then let go'],['ry','Push RIGHT stick DOWN, then let go']];
const raw = p => [...p.buttons.map(b=>b.value), ...p.axes];
function read(p,k,fallback){
  const m = map[k]; if(!m) return fallback;
  const v = raw(p)[m.i] ?? m.rest;
  return Math.max(-1,Math.min(1,(v-m.rest)/(m.end-m.rest)));
}
function calibrate(p,now){
  const v = raw(p), key = STEPS[cal.n][0];
  if(!note.isConnected) document.body.append(note);
  note.textContent = (cal.n+1)+'/4: '+STEPS[cal.n][1];
  if(!cal.base){ if(now>cal.wait) cal.base = v; return; }
  if(cal.i===undefined){
    v.forEach((value,i)=>{ if(Math.abs(value-cal.base[i])>0.5 && cal.i===undefined){ cal.i = i; cal.end = value; cal.still = now; cal.last = value; } });
    if(cal.i===undefined && now-cal.wait>8000) next(now);     // nothing seen: skip
    return;
  }
  const c = v[cal.i];
  if(Math.abs(c-cal.base[cal.i])>Math.abs(cal.end-cal.base[cal.i])) cal.end = c;
  if(Math.abs(c-cal.last)>0.05){ cal.last = c; cal.still = now; }
  if(Math.abs(c-cal.end)>0.5 && now-cal.still>500){ map[key] = {i:cal.i,rest:c,end:cal.end}; next(now); }
}
function next(now){
  const n = cal.n+1;
  if(n<STEPS.length){ cal = {n,wait:now+600}; return; }
  cal = null; try{ localStorage.setItem('uhPadMap',JSON.stringify(map)); }catch(e){}
  const missed = STEPS.filter(s=>!map[s[0]]).map(s=>s[0]);
  note.textContent = missed.length ? 'Saved, but no signal from: '+missed.join(', ') : 'Controller saved!';
  setTimeout(()=>{ if(!cal) note.remove(); },4000);
}
// controls screen (Settings > Controls)
let keys = {drift:0,nitro:3,up:5,down:4}, waiting = null, panel = null, tab = 0;
try{ Object.assign(keys,JSON.parse(localStorage.getItem('uhPadKeys'))); }catch(e){}
const NAMES = ['A','B','X','Y','LB','RB','LT','RT','Select','Start','L3','R3','D-pad up','D-pad down','D-pad left','D-pad right'];
const name = i => NAMES[i]||'Button '+i;
const saveKeys = () => { try{ localStorage.setItem('uhPadKeys',JSON.stringify(keys)); }catch(e){} };
function controls(){
  if(!panel){ panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;inset:0;overflow:auto;padding:16px;background:#081426f5;color:#fff;font:16px system-ui;z-index:2147483646'; }
  document.body.append(panel); if(dot.isConnected) document.body.append(dot);
  panel.textContent = '';
  const add = (tag,text,fn,css='') => { const e = document.createElement(tag); e.textContent = text;
    e.style.cssText = (tag==='button'?'margin:4px;padding:10px 14px;border-radius:10px;border:1px solid #fff5;background:#16304f;color:#fff;font:inherit;':'')+css;
    if(fn) e.onclick = fn; panel.append(e); return e; };
  add('button','✕ Close',()=>{ waiting = null; panel.remove(); });
  add('h2','🎮 Controller layout');
  ['Car City','Walking games','Menus & touch games'].forEach((t,i)=>add('button',t,()=>{ tab = i; waiting = null; controls(); },i===tab?'background:#2f7de1':''));
  const row = text => add('div',text,null,'padding:10px 4px;border-bottom:1px solid #fff2');
  if(tab===0){
    row('Steer: Left stick'); row('Camera: Right stick'); row('Gas: RT (press gently to go slowly)'); row('Brake: LT');
    add('p','Tap a button below, then press the controller button you want.');
    for(const [k,label] of [['drift','Drift'],['nitro','Nitro'],['up','Gear up'],['down','Gear down']])
      add('button',label+': '+(waiting===k?'press a button…':name(keys[k])),()=>{ setTimeout(()=>{ waiting = k; controls(); },300); },'display:block;width:100%;text-align:left');
    add('button','Reset buttons',()=>{ keys = {drift:0,nitro:3,up:5,down:4}; saveKeys(); controls(); });
  } else if(tab===1){
    row('Walk: Left stick'); row('Look around: Right stick'); row('Tap a button or object: Select, move the dot, press A');
  } else {
    row('Show or hide the dot: Select'); row('Move the dot: either stick or D-pad'); row('Tap: A (hold A to hold or drag)');
  }
  row('RT, LT or right stick wrong? Hold Select for 2 seconds to set them up.');
}
window.uhControls = controls;
const dead = v => Math.abs(v||0)<0.18 ? 0 : v;
const send = (el,type) => el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,composed:true,pointerId:99,pointerType:'touch',isPrimary:true,clientX:x,clientY:y}));
function release(){
  if(!held) return;
  send(held,'pointerup');
  const at = document.elementFromPoint(x,y);
  if(at && held.contains(at)) held.click();
  held = null;
}
function frame(now){
  requestAnimationFrame(frame);
  const dt = Math.min(0.05,(now-last)/1000); last = now;
  const p = [...(navigator.getGamepads?.()||[])].find(Boolean);
  if(!p){ dot.style.display = 'none'; return; }
  const b = i => p.buttons[i]?.value || 0, on = i => b(i)>0.4, hit = i => on(i) && !was[i];
  if(cal){ calibrate(p,now); was = p.buttons.map((_,i)=>on(i)); return; }
  if(!on(8)) selectAt = 0; else if(!selectAt) selectAt = now;
  else if(now-selectAt>2000){                              // long Select: setup
    selectAt = 0; menu = false; release(); dot.style.display = 'none'; map = {}; cal = {n:0,wait:now+800};
    if(window.uhPad?.cars?.touch) Object.assign(window.uhPad.cars.touch,{axis:0,padGas:0,padBrake:0}); drove = {}; return;
  }
  if(waiting){                                             // choosing a new button
    const i = p.buttons.findIndex((_,n)=>n!==8 && hit(n));
    if(i>=0){
      const other = Object.keys(keys).find(k=>keys[k]===i); if(other) keys[other] = keys[waiting];   // swap, never doubled
      keys[waiting] = i; waiting = null; saveKeys(); controls();
      was = p.buttons.map((_,n)=>on(n)); return;
    }
  }
  const lx = dead(p.axes[0]), ly = dead(p.axes[1]), rx = dead(read(p,'rx',p.axes[2])), ry = dead(read(p,'ry',p.axes[3]));
  const game = window.uhPad, cars = game?.cars;
  const driving = !!(cars?.padEl && cars.padEl.isConnected && cars.padEl.style.display!=='none');
  if(hit(8)){ menu = !menu; release(); if(!menu) dot.style.display = 'none'; }   // Select: dot on/off
  const pointer = menu;

  // pointer: D-pad always, sticks when in pointer mode
  const mx = pointer ? on(15)-on(14) + (lx||rx) : 0, my = pointer ? on(13)-on(12) + (ly||ry) : 0;
  if(pointer){
    x = Math.max(0,Math.min(innerWidth-1,x+mx*700*dt)); y = Math.max(0,Math.min(innerHeight-1,y+my*700*dt));
    if(!dot.isConnected) document.body.append(dot);
    dot.style.display = 'block'; dot.style.left = x+'px'; dot.style.top = y+'px';
    if(held && (mx||my)) send(held,'pointermove');
  }

  // A presses what is under the pointer (hold A to hold the button)
  if(hit(0) && pointer){ held = document.elementFromPoint(x,y); if(held) send(held,'pointerdown'); }
  if(!on(0)) release();

  if(cars){
    const trig = v => v<0.05 ? 0 : v;                         // triggers: half press = half power
    const now = driving && !pointer
      ? {axis:lx*Math.abs(lx), padGas:trig(Math.max(0,read(p,'gas',b(7)))), padBrake:trig(Math.max(0,read(p,'brake',b(6)))), hand:on(keys.drift)}
      : {axis:0, padGas:0, padBrake:0, hand:false};
    // only write changes, so the on-screen pedals still work
    if(cars.touch) for(const k of ['axis','padGas','padBrake']) if(now[k]!==drove[k]) cars.touch[k] = now[k];
    if(now.hand!==!!drove.hand) cars.handbrake = now.hand;
    drove = now;
    if(driving && !pointer){
      if(hit(keys.nitro)) cars.nitro();
      if(hit(keys.up)) cars.shift(1,true);
      if(hit(keys.down)) cars.shift(-1,true);
      cars.lookX = (cars.lookX||0) - rx*2*dt;
      cars.lookY = Math.max(-1,Math.min(1,(cars.lookY||0) - ry*1.5*dt));
    }
  }
  if(game){
    const walk = !driving && !pointer && (lx||ly);
    if(walk) game.walk(lx,ly); else if(walking) game.walk(0,0);
    walking = !!walk;
    if(!driving && !pointer && (rx||ry)) game.look(rx*2.5*dt,ry*2*dt);
  }
  was = p.buttons.map((_,i)=>on(i));
}
requestAnimationFrame(frame);
})();
