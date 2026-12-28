// MR mode: the game shatters, then your real room appears with floating windows and hand tracking
window.startMR = async (shot, onExit) => {
  const root = document.createElement('div'); root.id = 'mr'; document.body.appendChild(root);
  root.innerHTML = `<style>#mr{position:fixed;inset:0;z-index:9999;background:#000;overflow:hidden;font:15px sans-serif;color:#fff;touch-action:none}
#mr>video,#mr>canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#mr>canvas{z-index:50;pointer-events:none}
#mr .win{position:absolute;z-index:10;width:min(62vw,420px);background:rgba(20,24,40,.9);border-radius:16px;overflow:hidden;box-shadow:0 10px 40px #0008}
#mr .bar{padding:10px;cursor:move;display:flex;justify-content:space-between}#mr iframe{width:100%;aspect-ratio:16/9;border:0;display:block}
#mr .dock{position:absolute;z-index:20;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:8px}
#mr button,#mr input{border:0;border-radius:12px;padding:10px 12px;font-size:15px}#mr button{background:#2b3358ee;color:#fff;white-space:nowrap}</style>
<video playsinline muted></video><canvas></canvas><div class="dock"></div>`;
  const video = root.querySelector('video'), cv = root.querySelector('canvas'), g = cv.getContext('2d'), dock = root.querySelector('.dock');
  const W = cv.width = innerWidth, H = cv.height = innerHeight;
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
    const w = document.createElement('div'); w.className = 'win'; w.style.left = 20+Math.random()*30+'px'; w.style.top = 20+Math.random()*30+'px';
    w.innerHTML = `<div class="bar"><b>${title}</b><button>✕</button></div>${html}`; root.appendChild(w); w.style.zIndex = z = Math.min(45,z+1);
    w.querySelector('.bar button').onclick = ()=>w.remove();
    const bar = w.querySelector('.bar');
    bar.onpointerdown = e=>{ if(e.target.tagName==='BUTTON') return; const dx = e.clientX-w.offsetLeft, dy = e.clientY-w.offsetTop; bar.setPointerCapture(e.pointerId);
      bar.onpointermove = m=>{ w.style.left = m.clientX-dx+'px'; w.style.top = m.clientY-dy+'px'; }; bar.onpointerup = ()=>bar.onpointermove = null; };
    return w;
  }
  function youtube(){
    const w = win('YouTube','<div style="padding:8px"><input placeholder="Paste YouTube link" style="width:65%"> <button class="go">Play</button> <button class="pp">⏯</button></div><div class="p"></div>');
    let playing = true;
    w.querySelector('.go').onclick = ()=>{ const id = w.querySelector('input').value.match(/(?:v=|be\/|shorts\/|live\/|embed\/)([\w-]{11})/)?.[1];
      if(!id) return w.querySelector('input').value = '';
      playing = true; w.querySelector('.p').innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&enablejsapi=1" allow="autoplay; encrypted-media; fullscreen"></iframe>`; };
    w.querySelector('.pp').onclick = ()=>{ playing = !playing; w.querySelector('iframe')?.contentWindow.postMessage(JSON.stringify({event:'command',func:playing?'playVideo':'pauseVideo',args:[]}),'*'); };
  }
  function exit(){ alive = false; stream?.getTracks().forEach(t=>t.stop()); model?.close(); root.remove(); onExit(); }
  const apps = [['▶ YouTube',youtube],
    ...[['🔎 Google','https://www.google.com'],['🌐 Chrome','https://www.google.com/chrome/'],['📸 Instagram','https://www.instagram.com']].map(([n,u])=>
      [n,()=>win(n,`<div style="padding:14px">This site does not allow floating inside games.<br><br><a href="${u}" target="_blank" rel="noopener" style="color:#8cf;font-size:18px">Tap here to open it</a></div>`)]),
    ['✖ Exit MR',exit]];
  for(const [name,fn] of apps){ const b = document.createElement('button'); b.textContent = name; b.onclick = fn; dock.appendChild(b); }
  dock.style.display = 'none';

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
  const bones = [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]];
  (function loop(now){
    if(!alive) return; requestAnimationFrame(loop);
    const s = (performance.now()-t0)/1000;
    if(s<3.2){ breakFrame(s); video.style.opacity = s>1.1?1:0; return; }
    video.style.opacity = 1; dock.style.display = 'flex'; g.clearRect(0,0,W,H);
    g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText(msg,W/2,24);
    if(model && video.videoWidth && now-last>50){ last = now; hands = model.detectForVideo(video,performance.now()).landmarks; }
    const sc = Math.max(W/video.videoWidth,H/video.videoHeight), ox = (W-video.videoWidth*sc)/2, oy = (H-video.videoHeight*sc)/2;
    for(let i=0;i<2;i++){
      const lm = hands[i]; if(!lm){ grab[i] = null; pinched[i] = false; continue; }
      const p = lm.map(q=>[ox+q.x*video.videoWidth*sc, oy+q.y*video.videoHeight*sc]);
      g.strokeStyle = '#6ff'; g.lineWidth = 3; g.fillStyle = '#fff';
      for(const b of bones){ g.beginPath(); b.forEach((j,n)=>n?g.lineTo(...p[j]):g.moveTo(...p[j])); g.stroke(); }
      for(const q of p){ g.beginPath(); g.arc(...q,4,0,7); g.fill(); }
      const size = Math.hypot(p[0][0]-p[9][0],p[0][1]-p[9][1]), gap = Math.hypot(p[4][0]-p[8][0],p[4][1]-p[8][1]);
      const x = (p[4][0]+p[8][0])/2, y = (p[4][1]+p[8][1])/2, down = gap<size*(pinched[i]?.45:.3);
      if(down && !pinched[i]){                                  // new pinch: press a button or grab a window
        const el = document.elementFromPoint(x,y), button = el?.closest('#mr button'), w = el?.closest('.bar')?.parentElement;
        if(button) button.click(); else if(w) grab[i] = {w,dx:x-w.offsetLeft,dy:y-w.offsetTop};
      }
      if(down && grab[i]){ grab[i].w.style.left = x-grab[i].dx+'px'; grab[i].w.style.top = y-grab[i].dy+'px'; } else grab[i] = null;
      pinched[i] = down;
    }
  })(0);
};
