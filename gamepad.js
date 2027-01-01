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
      ? {axis:lx*Math.abs(lx), padGas:trig(Math.max(0,read(p,'gas',b(7)))), padBrake:trig(Math.max(0,read(p,'brake',b(6)))), hand:on(0)}
      : {axis:0, padGas:0, padBrake:0, hand:false};
    // only write changes, so the on-screen pedals still work
    if(cars.touch) for(const k of ['axis','padGas','padBrake']) if(now[k]!==drove[k]) cars.touch[k] = now[k];
    if(now.hand!==!!drove.hand) cars.handbrake = now.hand;
    drove = now;
    if(driving && !pointer){
      if(hit(3)) cars.nitro();
      if(hit(5)) cars.shift(1,true);
      if(hit(4)) cars.shift(-1,true);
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
