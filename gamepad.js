// Bluetooth/USB controller support: driving, walking, and a pointer for every touch button.
(()=>{
const dot = document.createElement('div');
dot.style.cssText = 'position:fixed;width:22px;height:22px;margin:-11px;border:3px solid #ffd93d;border-radius:50%;background:#0006;z-index:2147483647;pointer-events:none;display:none';
let x = innerWidth/2, y = innerHeight/2, menu = false, held = null, was = [], last = performance.now(), walking = false, drove = {};
const capture = Element.prototype.setPointerCapture;
Element.prototype.setPointerCapture = function(id){ try{ capture.call(this,id); }catch(e){} };   // our pointer is not a real finger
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
  const lx = dead(p.axes[0]), ly = dead(p.axes[1]), rx = dead(p.axes[2]), ry = dead(p.axes[3]);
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
      ? {axis:lx*Math.abs(lx), padGas:trig(b(7)), padBrake:trig(b(6)), hand:on(0)}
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
