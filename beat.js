// NEON SLASH: saber rhythm game. Body mode = hand sabers, Leg phone = kicks, touch = backup.
(()=>{
const $ = id => document.getElementById(id), BPM = 110, BEAT = 60/BPM;
const el = (tag,css,text='') => { const e = document.createElement(tag); e.style.cssText = css; e.textContent = text; return e; };
let running = false;
const cfg = {speed:'Normal',notes:'Normal',volume:'High',length:'90s',kicks:'On',vr:'Off'};
const LIST = {speed:['Slow','Normal','Fast'],notes:['Easy','Normal','Hard'],volume:['Off','Low','High'],length:['60s','90s','150s'],kicks:['On','Off'],vr:['Off','On']};
const NAMES = {speed:'Block speed',notes:'Difficulty',volume:'Volume',length:'Song length (next game)',kicks:'Leg kicks',vr:'VR split view'};
try{ Object.assign(cfg,JSON.parse(localStorage.getItem('neonCfg'))); }catch(e){}

async function play(){
  if(running) return; running = true;
  const root = el('div','position:fixed;inset:0;z-index:9000;background:#07030f;touch-action:none');
  const hud = el('div','position:absolute;top:12px;width:100%;text-align:center;color:#fff;font:bold 16px sans-serif;pointer-events:none','Loading...');
  const exit = el('button','position:absolute;top:44px;left:12px;padding:10px','← Back');
    const audio = new AudioContext(), master = audio.createGain(), LEN = parseInt(cfg.length); master.connect(audio.destination);
  const gear = el('button','position:absolute;top:44px;left:50%;transform:translateX(-50%);padding:10px','⚙️ Settings');
  const menu = el('div','position:absolute;top:96px;left:10%;right:10%;max-height:70%;overflow:auto;display:none;background:#1b1033;border-radius:14px;padding:10px');
  const draw = ()=>{
    master.gain.value = {Off:0,Low:.4,High:1}[cfg.volume]; stereo = cfg.vr==='On'; menu.textContent = '';
    const row = (text,go)=>{ const b = el('button','display:block;width:100%;margin:4px 0;padding:10px',text); b.onclick = go; menu.append(b); };
    for(const k in cfg) row(NAMES[k]+': '+cfg[k],()=>{ cfg[k] = LIST[k][(LIST[k].indexOf(cfg[k])+1)%LIST[k].length]; try{ localStorage.setItem('neonCfg',JSON.stringify(cfg)); }catch(e){} draw(); });
    row('🦵 Leg phone: '+window.legText(),()=>{ $('legsBtn').click(); draw(); });
  };
  gear.onclick = async ()=>{ const open = menu.style.display==='none'; menu.style.display = open?'block':'none';
    if(open){ draw(); await audio.suspend(); } else await audio.resume(); };
  const timer = setInterval(()=>{ if(menu.style.display!=='none') draw(); },1000);
  let gone = false, stereo = false, r, oldZ;
  const box = $('mocapBox');
  exit.onclick = ()=>{ gone = true; running = false; clearInterval(timer); audio.close(); if(startedBody && window.XR.mocap.on) $('bodyBtn').click(); r?.dispose(); r?.forceContextLoss(); if(box) box.style.zIndex = oldZ; root.remove(); };
  root.append(hud,exit,gear,menu); document.body.append(root);
  if(box){ oldZ = box.style.zIndex; box.style.zIndex = 9001; }
  const startedBody = !window.XR.mocap.on; if(startedBody) $('bodyBtn').click();   // turn the body camera on
  let T;
  try{ T = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'); }
  catch(e){ hud.textContent = '3D could not load. Check your internet.'; return; }
  if(gone) return;
  r = new T.WebGLRenderer({antialias:true}); r.setPixelRatio(Math.min(devicePixelRatio,1.25));
  root.prepend(r.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(70,1,.1,60);
  scene.fog = new T.Fog(0x07030f,8,24);
  const mat = c => new T.MeshBasicMaterial({color:c});
  const mesh = (g,m,x=0,y=0,z=0,p=scene) => { const o = new T.Mesh(g,m); o.position.set(x,y,z); p.add(o); return o; };
  for(const x of [-2,2]) mesh(new T.BoxGeometry(.05,.05,40),mat(0x8a2be2),x,-1.4,-18);
  for(let z=0;z<12;z++) mesh(new T.BoxGeometry(4,.02,.03),mat(0x331a66),0,-1.4,-z*2);
  const COL = [0x39ff14,0xd500f9];                         // left green, right purple
  const sabers = COL.map((c,i)=>{ const g = new T.Group(); mesh(new T.BoxGeometry(.05,.05,1),mat(c),0,0,-.5,g); g.rotation.x = .5; scene.add(g);
    return {g,x:i?.7:-.7,y:-.3,vx:0,vy:0}; });
  const cube = new T.BoxGeometry(.42,.42,.42), disc = new T.CylinderGeometry(.3,.3,.12,20), edge = new T.LineBasicMaterial({color:0xffffff});

  let score = 0, combo = 0, start = audio.currentTime+3, next = 0, last = performance.now(), touch = null;
  const notes = [], legBase = [0,0], kickUp = [false,false], kickAt = [0,0];
  const point = e => { touch = {x:(e.clientX/innerWidth-.5)*3.4, y:(.5-e.clientY/innerHeight)*2.4}; };
  r.domElement.onpointerdown = r.domElement.onpointermove = e => { if(e.buttons) point(e); };
  r.domElement.onpointerup = ()=> touch = null;
  draw();

  function tone(f,t,len,type,vol){
    const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+len);
    o.connect(g).connect(master); o.start(t); o.stop(t+len);
  }
  const bass = [55,55,65.4,49];
  for(let b=0;b*BEAT<LEN;b++){ const t = start+b*BEAT;
    tone(110,t,.15,'sine',.5); tone(bass[(b>>2)%4],t+BEAT/2,.2,'sawtooth',.15); tone([440,523,659,587][b%4],t,.12,'square',.04); }

  function addNote(time,legsOn,handsOn){
    const side = Math.random()<.5?0:1, leg = legsOn && (!handsOn || Math.random()<.25);
    const o = mesh(leg?disc:cube,mat(COL[side]));
    o.add(new T.LineSegments(new T.EdgesGeometry(o.geometry),edge));
    const x = leg ? (side?.5:-.5) : (side?1:-1)*(.3+Math.random()*.7), y = leg ? -1.1 : -.4+Math.random()*.9;
    notes.push({o,side,leg,x,y,time});
  }

  function frame(now){
    if(gone) return; requestAnimationFrame(frame);
    const dt = Math.max(.001,(now-last)/1000); last = now;
    const t = audio.currentTime, {mocap,legCam,trackBody} = window.XR;
    trackBody();   // the main game loop skips this while you are on the menu
    const pose = mocap.on && mocap.pose, legsOn = cfg.kicks==='On' && now-(legCam.ptsAt||0)<1000 && !!legCam.pts;

    // hands: body camera first, then touch
    let targets = null;
    if(pose){
      const l = pose[11], rt = pose[12], v = document.querySelector('video'), a = v?.videoWidth ? v.videoWidth/v.videoHeight : 1.33;
      const mx = (l.x+rt.x)/2, my = (l.y+rt.y)/2, u = Math.max(.08,Math.hypot((l.x-rt.x)*a,l.y-rt.y));
      targets = [15,16].map(n=>({x:-(pose[n].x-mx)*a/u*.7, y:(my-pose[n].y)/u*.7}));
    } else if(touch){ targets = sabers.map((s,i)=>(touch.x<0?0:1)===i ? touch : s); }
    sabers.forEach((s,i)=>{
      const p = targets?.[i] || s, k = Math.min(1,dt*25), x = s.x+(p.x-s.x)*k, y = s.y+(p.y-s.y)*k;
      const speed = Math.hypot(x-s.x,y-s.y)/dt; s.vx = Math.max(speed,s.vx*.85); s.x = x; s.y = y; s.g.position.set(x,y,.3);
    });

    // legs: a foot lifting toward the hip is a kick
    if(legsOn){ const hip = (legCam.pts[0][1]+legCam.pts[1][1])/2;
      for(const i of [0,1]){ const len = legCam.pts[4+i][1]-hip; legBase[i] = Math.max(len,legBase[i]*.999);
        const up = len<legBase[i]*.75; if(up && !kickUp[i]) kickAt[i] = now; kickUp[i] = up; } }

    // one new note every beat, 2.5 s before it arrives
    while(start+next*BEAT < t+2.5 && next*BEAT<LEN){ if(next>3 && (cfg.notes==='Hard' || cfg.notes==='Normal' && next%4!==3 || next%2===0)) addNote(start+next*BEAT,legsOn,!!pose || !legsOn); next++; }

    for(let i=notes.length-1;i>=0;i--){
      const n = notes[i], z = (t-n.time)*{Slow:6,Normal:8,Fast:11}[cfg.speed]; n.o.position.set(n.x,n.y,z); if(!n.leg) n.o.rotation.z += dt;
      let hit = false;
      if(Math.abs(t-n.time)<.22){
        const s = sabers[n.side];
        hit = n.leg ? now-kickAt[n.side]<300 : s.vx>1.2 && Math.hypot(s.x-n.x,s.y-n.y)<.55;
      }
      if(hit){ combo++; score += 10*Math.min(8,1+(combo>>3)); tone(900,t,.08,'triangle',.3); navigator.vibrate?.(20); }
      else if(t-n.time>.22) combo = 0; else continue;
      scene.remove(n.o); n.o.material.dispose(); notes.splice(i,1);
    }
    const done = t>start+LEN+1;
    hud.textContent = done ? `Finished! Score ${score}. Press Back.` : `NEON SLASH · ${score} · x${combo} · ${pose?'Body ✅':mocap.error||'Touch'}${legsOn?' · Legs ✅':''}`;

    const W = root.clientWidth, H = root.clientHeight; r.setSize(W,H); r.setScissorTest(stereo);
    (stereo?[0,1]:[0]).forEach(eye=>{
      const w = stereo?W/2:W; r.setViewport(eye*w,0,w,H); r.setScissor(eye*w,0,w,H);
      cam.aspect = w/H; cam.fov = cam.aspect<1?90:70; cam.updateProjectionMatrix();
      cam.position.set(stereo?(eye?.06:-.06):0,.1,2.2); r.render(scene,cam);
    });
  }
  requestAnimationFrame(frame);
}

// menu: game card in "Pick a Game" + Body Mode button on the main menu
const list = $('games');
const card = el('button','','⚔️ NEON SLASH (VR saber rhythm)'); card.onclick = play;
const addCard = ()=>{ if(!card.isConnected) list.append(card); };
new MutationObserver(addCard).observe(list,{childList:true}); addCard();

const real = $('bodyBtn'), menuBtn = el('button','');
menuBtn.id = 'menuBodyBtn';
const sync = ()=> menuBtn.textContent = real.textContent.trim();
menuBtn.onclick = ()=> real.click();
new MutationObserver(sync).observe(real,{childList:true,characterData:true,subtree:true}); sync();
$('quickLinks').append(menuBtn);
})();
