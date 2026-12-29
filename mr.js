// MR mode: the game shatters, then your real room appears with floating windows and hand tracking
window.startMR = async (shot, onExit) => {
  const root = document.createElement('div'); root.id = 'mr'; document.body.appendChild(root);
  root.innerHTML = `<style>#mr{position:fixed;inset:0;z-index:9999;background:#000;overflow:hidden;font:15px sans-serif;color:#fff;touch-action:none}
#mr>video,#mr>canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#mr>canvas{z-index:50;pointer-events:none}
#mr .win{position:absolute;z-index:10;width:min(62vw,420px);background:rgba(20,24,40,.9);border-radius:16px;overflow:hidden;box-shadow:0 10px 40px #0008}
#mr .bar{padding:10px;cursor:move;display:flex;justify-content:space-between}#mr iframe{width:100%;aspect-ratio:16/9;border:0;display:block}
#mr .dock{position:absolute;z-index:20;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:8px}
#mr button,#mr input{border:0;border-radius:12px;padding:10px 12px;font-size:15px}#mr button{background:#2b3358ee;color:#fff;white-space:nowrap}#mr .win{border:1px solid #6ff8;box-shadow:0 0 14px #4ef6;contain:layout paint}#mr .win:not([data-fixed]){will-change:transform}
#mr .holo{position:absolute;inset:0;z-index:30;pointer-events:none;display:none}
#mr .holo button{position:absolute;width:72px;height:72px;border-radius:50%;transform:translate(-50%,-50%);pointer-events:auto;background:#0ff2;border:2px solid #6ff;box-shadow:0 0 22px #3ff,inset 0 0 18px #3ff8;font-size:12px;white-space:normal}
#mr .res{max-height:38vh;overflow:auto}#mr .res div{display:flex;gap:8px;padding:6px;cursor:pointer}#mr .res img{width:96px;height:54px;border-radius:6px}
#mr .x{position:absolute;z-index:40;top:8px;right:8px}
</style>
<video playsinline muted></video><canvas></canvas><div class="holo"></div><button class="x">✖ Exit MR</button>`;
  const video = root.querySelector('video'), cv = root.querySelector('canvas'), g = cv.getContext('2d'), holo = root.querySelector('.holo');
  const W = cv.width = innerWidth, H = cv.height = innerHeight;
  let dir = null, raw = null, leaving = 0, menuUntil = 0, before = performance.now(), cost = 0;
  const turned = e=>{ if(e.alpha===null) return; const r = Math.PI/180, a = e.alpha*r, b = e.beta*r, c = e.gamma*r;
    const x = -(Math.cos(a)*Math.sin(c)+Math.sin(a)*Math.sin(b)*Math.cos(c)), y = -(Math.sin(a)*Math.sin(c)-Math.cos(a)*Math.sin(b)*Math.cos(c));
    raw = [Math.atan2(x,y), Math.asin(Math.max(-1,Math.min(1,-Math.cos(b)*Math.cos(c))))]; };
  window.DeviceOrientationEvent?.requestPermission?.().catch(()=>{});
  addEventListener('deviceorientation',turned);
  let alive = true, stream, model, z = 10, msg = 'Starting hand tracking...';

  // shatter: cut the last game picture into triangles
  const pieces = [], N = 7, M = 5, pts = [];
  for(let j=0;j<=M;j++) for(let i=0;i<=N;i++) pts.push([(i+(i&&i<N?Math.random()*.6-.3:0))*W/N, (j+(j&&j<M?Math.random()*.6-.3:0))*H/M]);
  for(let j=0;j<M;j++) for(let i=0;i<N;i++){ const a = pts[j*(N+1)+i], b = pts[j*(N+1)+i+1], c = pts[(j+1)*(N+1)+i], d = pts[(j+1)*(N+1)+i+1];
    for(const t of [[a,b,c],[b,d,c]]){ const x = (t[0][0]+t[1][0]+t[2][0])/3, y = (t[0][1]+t[1][1]+t[2][1])/3; pieces.push({t,x,y,spin:Math.random()*6-3,speed:.6+Math.random()}); } }
  const t0 = performance.now();
  function breakFrame(s){
    g.clearRect(0,0,W,H);
    if(s<1.8){ const k = Math.max(0,s-.35);
      for(const p of pieces){ const fly = k*k*p.speed, size = 1+fly*1.4;
        g.save(); g.translate(p.x+(p.x-W/2)*fly*2, p.y+(p.y-H/2)*fly*2); g.rotate(p.spin*fly); g.scale(size,size); g.translate(-p.x,-p.y);
        g.beginPath(); p.t.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q)); g.closePath(); g.save(); g.clip(); g.drawImage(shot,0,0,W,H); g.restore();
        g.strokeStyle = '#bff'; g.lineWidth = 2; g.stroke(); g.restore(); } }
    if(s>1.1){ const a = Math.min(1,(3.2-s)/.8);                       // warp tunnel
      g.globalAlpha = Math.max(0,a); g.lineWidth = 3;
      for(let i=0;i<120;i++){ const an = i*2.4, r = ((i*37+(s*s)*700)%(Math.max(W,H))); g.strokeStyle = `hsl(${190+i%90} 100% 70%)`;
        g.beginPath(); g.moveTo(W/2+Math.cos(an)*r,H/2+Math.sin(an)*r); g.lineTo(W/2+Math.cos(an)*r*1.35,H/2+Math.sin(an)*r*1.35); g.stroke(); }
      g.globalAlpha = 1; }
  }

  // floating windows
  function win(title,html){
    const w = document.createElement('div'); w.className = 'win'; w.style.left = w.style.top = '0px'; w.tx = w.cx = 20+Math.random()*30; w.ty = w.cy = 50+Math.random()*30;
    w.innerHTML = `<div class="bar"><b>${title}</b><button>✕</button></div>${html}`; root.appendChild(w); w.at = dir && [...dir]; w.style.zIndex = z = Math.min(45,z+1);
    w.querySelector('.bar button').onclick = ()=>w.remove();
    const bar = w.querySelector('.bar');
    bar.onpointerdown = e=>{ if(e.target.tagName==='BUTTON') return; const dx = e.clientX-w.tx, dy = e.clientY-w.ty; bar.setPointerCapture(e.pointerId); w.style.zIndex = z = Math.min(45,z+1);
      bar.onpointermove = m=>move(w,m.clientX-dx,m.clientY-dy); bar.onpointerup = bar.onpointercancel = ()=>bar.onpointermove = null; };
    return w;
  }
  const move = (w,x,y) => { w.tx = Math.max(60-w.offsetWidth,Math.min(W-60,x)); w.ty = Math.max(0,Math.min(H-60,y)); };
  function youtube(){
    const w = win('▶ YouTube','<form style="display:flex;gap:6px;padding:8px"><input type="search" placeholder="Search YouTube" style="flex:1;min-width:0"><button>🔍</button><button type="button" class="pp">⏯</button></form><div class="p"></div><div class="res"></div>');
    const res = w.querySelector('.res'), box = w.querySelector('.p'), text = t => new DOMParser().parseFromString(t,'text/html').documentElement.textContent;
    let playing = true;
    w.querySelector('form').onsubmit = async e=>{ e.preventDefault(); const q = w.querySelector('input').value.trim(); if(!q) return;
      res.textContent = 'Searching...';
      try{ const r = await fetch('/api/yt?q='+encodeURIComponent(q)), d = await r.json(); if(!r.ok) throw new Error(d.error);
        res.textContent = d.items.length ? '' : 'No results';
        for(const v of d.items){ const row = document.createElement('div'); row.innerHTML = '<img><span></span>';
          row.firstChild.src = v.thumb; row.lastChild.textContent = text(v.title);
          row.onclick = ()=>{ playing = true; res.textContent = ''; box.innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(v.id)}?autoplay=1&playsinline=1&enablejsapi=1" allow="autoplay; encrypted-media; fullscreen"></iframe>`; };
          res.appendChild(row); }
      }catch(err){ res.textContent = 'Search failed: '+err.message; } };
    w.querySelector('.pp').onclick = ()=>{ playing = !playing; w.querySelector('iframe')?.contentWindow.postMessage(JSON.stringify({event:'command',func:playing?'playVideo':'pauseVideo',args:[]}),'*'); };
  }
  function exit(){ if(leaving) return; leaving = performance.now(); holo.style.display = 'none';
    root.querySelectorAll('.win,.x').forEach(e=>e.remove()); }
  function done(){ alive = false; removeEventListener('deviceorientation',turned); mg.stop(); stream?.getTracks().forEach(t=>t.stop()); video.srcObject?.getTracks().forEach(t=>t.stop()); window.mrMirror = false; model?.close(); root.remove(); onExit(); }
  root.querySelector('.x').onclick = exit;
  const apps = [['▶ YouTube',youtube],
    ...[['🔎 Google','https://www.google.com'],['🌐 Chrome','https://www.google.com/chrome/'],['📸 Instagram','https://www.instagram.com']].map(([n,u])=>
      [n,()=>win(n,`<div style="padding:14px">This site does not allow floating inside games.<br><br><a href="${u}" target="_blank" rel="noopener" style="color:#8cf;font-size:18px">Tap here to open it</a></div>`)]),
    ['✖ Exit',exit]];
  const setMenu = list => { holo.textContent = ''; list.forEach(([name,fn],n)=>{ const b = document.createElement('button'); b.textContent = name;
      const a = Math.PI*(1.05+n*(list.length>1?.9/(list.length-1):0)); b.style.left = W/2+Math.cos(a)*Math.min(W*.4,240)+'px'; b.style.top = H*.62+Math.sin(a)*Math.min(H*.3,200)+'px';
      b.onclick = ()=>{ menuUntil = performance.now()+4000; fn(); }; holo.appendChild(b); }); };
  const appMenu = () => setMenu([['🎮 Games',()=>mg.games()],...apps]);
  const mg = MRGames({root,W,H,video,setMenu,appMenu,dir:()=>dir});
  appMenu();
  const open = document.createElement('button'); open.textContent = '☰ Menu';        // works even if the palm is missed
  open.style.cssText = 'position:absolute;z-index:40;top:8px;left:8px';
  open.onclick = ()=>{ const shown = holo.style.display==='block'; holo.style.display = shown?'none':'block'; menuUntil = shown?0:performance.now()+8000; };
  root.appendChild(open);
  // camera and hand tracking load while the animation plays
  (async()=>{
    try{
      stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}}});
      if(!alive) return stream.getTracks().forEach(t=>t.stop());
      video.srcObject = stream; await video.play();
      const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
      const {HandLandmarker,FilesetResolver} = await import(V+'/vision_bundle.mjs'), files = await FilesetResolver.forVisionTasks(V+'/wasm');
      const make = delegate => HandLandmarker.createFromOptions(files,{baseOptions:{delegate,modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:2});
      model = await make('GPU').catch(()=>make('CPU')); msg = '';
      if(!alive) model.close();
    }catch(e){ msg = 'Camera or hand tracking failed: '+e.message; }
  })();

  let hands = [], last = 0; const pinched = [], grab = [];
  // match each new reading to the hand already on screen, so hands do not swap or jump
  function follow(old,found){
    const rest = [...old], out = [];
    for(const f of found){ let n = -1, best = .25; rest.forEach((h,i)=>{ if(!h) return; const d = Math.hypot(h.to[0].x-f[0].x,h.to[0].y-f[0].y); if(d<best){ best = d; n = i; } });
      const h = n<0 ? f.map(q=>({x:q.x,y:q.y})) : rest[n]; if(n>=0){ rest[n] = null; h.slot = old.indexOf(h); } h.to = f; out.push(h); }
    return out.sort((a,b)=>(a.slot??9)-(b.slot??9));
  }
  const bones = [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]];
  (function loop(now){
    if(!alive) return; requestAnimationFrame(loop);
    if(leaving){ const e = (performance.now()-leaving)/1000; video.style.opacity = Math.max(0,1-e); breakFrame(2.2-e*1.2); if(e>2) done(); return; }
    const s = (performance.now()-t0)/1000;
    if(s<3.2){ breakFrame(s); video.style.opacity = s>1.1?1:0; return; }
    const dt = Math.min(.05,(performance.now()-before)/1000); before = performance.now();
    const ease = rate => 1-Math.exp(-dt*rate), turn = (a,b) => Math.atan2(Math.sin(b-a),Math.cos(b-a));
    if(raw){ if(!dir) dir = [...raw]; else { dir = [dir[0]+turn(dir[0],raw[0])*ease(14), dir[1]+(raw[1]-dir[1])*ease(14)]; } }
    video.style.opacity = 1; g.clearRect(0,0,W,H);
    g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.textAlign = 'center'; if(!window.mrPlaying) g.fillText(msg || (now>menuUntil?'Show your open palm for apps':''),W/2,24);
    for(const w of root.querySelectorAll('.win:not([data-fixed])')){
      w.cx += (w.tx-w.cx)*ease(22); w.cy += (w.ty-w.cy)*ease(22); let x = w.cx, y = w.cy;
      if(dir){ w.at ||= [...dir]; x -= turn(w.at[0],dir[0])*W/1.15; y += (dir[1]-w.at[1])*H/.75; }
      w.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; }
    if(now>menuUntil || window.mrPlaying) holo.style.display = 'none';
    if(!video.srcObject || video.readyState<2 || window.mrMirror) hands=[];
    else if(model && video.videoWidth && now-last>Math.max(window.mrHandGap||45,cost*1.6)){ last = now; const t = performance.now(); const found = model.detectForVideo(video,t).landmarks; cost = cost*.8+(performance.now()-t)*.2; hands = follow(hands,found); }
    for(const h of hands) h.forEach((q,j)=>{ const to = h.to[j]; q.x += (to.x-q.x)*ease(26); q.y += (to.y-q.y)*ease(26); });
    const sc = Math.max(W/video.videoWidth,H/video.videoHeight), ox = (W-video.videoWidth*sc)/2, oy = (H-video.videoHeight*sc)/2;
    const seen = [];
    const toS = q => { const x = ox+q.x*video.videoWidth*sc; return [window.mrMirror?W-x:x, oy+q.y*video.videoHeight*sc]; };
    for(let i=0;i<2;i++){
      const lm = hands[i]; if(!lm){ grab[i] = null; pinched[i] = false; continue; }
      const p = lm.map(toS);
      seen.push(p);
      g.strokeStyle = '#6ff'; g.lineWidth = 3; g.fillStyle = '#fff';
      for(const b of bones){ g.beginPath(); b.forEach((j,n)=>n?g.lineTo(...p[j]):g.moveTo(...p[j])); g.stroke(); }
      for(const q of p){ g.beginPath(); g.arc(...q,4,0,7); g.fill(); }
      const size = Math.hypot(p[0][0]-p[9][0],p[0][1]-p[9][1]), gap = Math.hypot(p[4][0]-p[8][0],p[4][1]-p[8][1]);
      const x = (p[4][0]+p[8][0])/2, y = (p[4][1]+p[8][1])/2, down = gap<size*(pinched[i]?.45:.3);
      const d = j => Math.hypot(p[j][0]-p[0][0],p[j][1]-p[0][1]);
      if(!window.mrPlaying && !down && [8,12,16,20].filter(j=>d(j)>d(j-2)*1.1).length>=3 && (now>menuUntil || holo.hand===i)){
        holo.hand = i; holo.style.display = 'block'; menuUntil = now+3000;          // stays 3s so you can pinch an icon

        g.strokeStyle = '#3ff8'; g.beginPath(); g.arc(p[9][0],p[9][1],size*.7,0,7); g.stroke();
      }
      if(down && !pinched[i]){                                  // new pinch: press a button or grab a window
        const el = document.elementFromPoint(x,y), button = el?.closest('#mr button'), w = el?.closest('.bar')?.parentElement;
        const row = el?.closest('#mr .res div');
        if(button) button.form && !button.type.includes('button') ? button.form.requestSubmit() : button.click(); else if(row) row.click(); else if(w && w.tx!==undefined) grab[i] = {w,dx:x-w.tx,dy:y-w.ty};
      }
      if(down && grab[i]) move(grab[i].w,x-grab[i].dx,y-grab[i].dy); else grab[i] = null;
      pinched[i] = down;
    }
    mg.frame(g,seen,toS,now);
  })(0);
};
