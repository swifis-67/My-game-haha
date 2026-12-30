// MR football: a virtual room held by the gyroscope, blue hologram legs, juggle and kick
window.MRFootball = async ({root,W,H,video,dir,onExit}) => {
  const cfg = Object.assign({left:2,right:2,front:3.5,back:1.5,eye:1.5},JSON.parse(localStorage.mrRoom||'{}'));
  let EYE = cfg.eye;
  const F = W/1.15, R = .14, IDS = [23,24,25,26,27,28,29,30,31,32];
  const BONES = [[23,24],[23,25],[25,27],[27,29],[29,31],[31,27],[24,26],[26,28],[28,30],[30,32],[32,28]];
  let yaw0 = null, ball, pose, gone = false, poseAt = 0, cam = null, floor = 0, prev = performance.now(), juggle = 0, best = 0, old = {}, hit = 0;
  const reset = () => { ball = {x:0,y:R,z:.8,vx:0,vy:0,vz:0}; juggle = 0; };
  reset();
  const ui = document.createElement('div'); ui.style.cssText = 'position:absolute;z-index:40;bottom:10px;left:8px;right:8px;display:flex;gap:8px;justify-content:center';
  root.appendChild(ui);
  const stop = () => { gone = true; ui.remove(); ed.remove(); pose?.close(); };
  const btn = (t,fn) => { const b = document.createElement('button'); b.textContent = t; b.onclick = fn; ui.appendChild(b); };
  btn('⚽ Ball',reset); btn('🧭 Front set',()=>yaw0 = null); const ed = document.createElement('div'); ed.style.cssText = 'position:absolute;z-index:41;right:8px;top:90px;width:230px;display:none;background:#000c;padding:8px;border-radius:12px';
  for(const [k,label,lo,hi] of [['left','Left wall',.5,5],['right','Right wall',.5,5],['front','Saamne wall',1,7],['back','Peeche wall',.5,5],['eye','Floor (neeche/upar)',.8,2.2]]){
    const row = document.createElement('label'); row.style.cssText = 'display:block;margin:4px 0'; const t = document.createElement('div'), i = document.createElement('input');
    Object.assign(i,{type:'range',min:lo,max:hi,step:.05,value:cfg[k]}); i.style.width = '100%';
    const show = ()=>t.textContent = `${label}: ${(+cfg[k]).toFixed(2)} m`;
    i.oninput = ()=>{ cfg[k] = +i.value; EYE = cfg.eye; localStorage.mrRoom = JSON.stringify(cfg); show(); }; show(); row.append(t,i); ed.appendChild(row); }
  root.appendChild(ed);
  btn('🧱 Edit room',()=>ed.style.display = ed.style.display==='none'?'block':'none');
  btn('🦵 Leg phone',()=>document.getElementById('legsBtn').click());
  btn('⬅ Leave',()=>{ stop(); onExit(); });
  (async()=>{ try{
    const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', {PoseLandmarker,FilesetResolver} = await import(V+'/vision_bundle.mjs'), files = await FilesetResolver.forVisionTasks(V+'/wasm');
    const make = delegate => PoseLandmarker.createFromOptions(files,{baseOptions:{delegate,modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},runningMode:'VIDEO',numPoses:1});
    const m = await make('GPU').catch(()=>make('CPU')); if(gone) m.close(); else pose = m;
  }catch(e){ console.warn(e); } })();

  return {stop, frame(g,hands,toScreen,now){
    const t = performance.now(), dt = Math.min(.035,(t-prev)/1000)||.016; prev = t;
    const d = dir() || [0,0]; if(yaw0===null) yaw0 = d[0];
    const yaw = Math.atan2(Math.sin(d[0]-yaw0),Math.cos(d[0]-yaw0)), c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(d[1]), sp = Math.sin(d[1]);
    const view = p => { const x = p[0]*c-p[2]*s, z = p[0]*s+p[2]*c, y = p[1]-EYE; return [x, y*cp-z*sp, z*cp+y*sp]; };
    const scr = v => [W/2+F*v[0]/v[2], H/2-F*v[1]/v[2]];
    const line = (a,b) => { let A = view(a), B = view(b); if(A[2]<.1 && B[2]<.1) return; if(A[2]<.1) [A,B] = [B,A];
      if(B[2]<.1){ const k = (A[2]-.1)/(A[2]-B[2]); B = A.map((q,i)=>q+(B[i]-q)*k); }
      g.beginPath(); g.moveTo(...scr(A)); g.lineTo(...scr(B)); g.stroke(); };
    // room
    const XL = -cfg.left, XR = cfg.right, Z0 = -cfg.back, Z1 = cfg.front;
    g.save(); g.lineWidth = 1; g.strokeStyle = '#4cf6';
    for(let i=0;i<=8;i++){ const x = XL+i*(XR-XL)/8, z = Z0+i*(Z1-Z0)/8; line([x,0,Z0],[x,0,Z1]); line([XL,0,z],[XR,0,z]); }
    g.lineWidth = 4; g.strokeStyle = '#6ff'; for(const x of [XL,XR]) for(const z of [Z0,Z1]) line([x,0,z],[x,2.4,z]);
    for(const x of [XL,XR]) for(const y of [0,2.4]) line([x,y,Z0],[x,y,Z1]); for(const z of [Z0,Z1]) for(const y of [0,2.4]) line([XL,y,z],[XR,y,z]);

    // legs: VR camera first, leg phone when the feet are outside its view
    if(pose && t-poseAt>70 && video.videoWidth){ poseAt = t; const l = pose.detectForVideo(video,t).landmarks[0];
      cam = l && [27,28,31,32].some(i=>l[i].visibility>.5 && l[i].y<1) ? {at:t,p:Object.fromEntries(IDS.filter(i=>l[i].visibility>.4).map(i=>[i,toScreen(l[i])]))} : cam; }
    const world = {}, flat = {}, lc = window.legCam;
    let source = '';
    if(cam && t-cam.at<300){ source = 'VR camera';
      const dist = Math.hypot(ball.x,ball.y-EYE,ball.z);
      for(const [i,q] of Object.entries(cam.p)){ flat[i] = q;
        const vx = (q[0]-W/2)/F, vy = (H/2-q[1])/F, y = vy*cp+sp, z = cp-vy*sp, n = Math.hypot(vx,y,z);
        const ray = [(vx*c+z*s)/n, y/n, (-vx*s+z*c)/n];
        let k = ray[1]<-.05 ? EYE/-ray[1] : 2; if(Math.hypot(ball.x,ball.z)<2.2 && +i>26) k = Math.min(k,dist);
        world[i] = [ray[0]*k, EYE+ray[1]*k, ray[2]*k]; }
    } else if(lc?.pts && t-lc.ptsAt<500){ source = 'Leg phone';
      const p = lc.pts, a = lc.aspect||1.33, hipx = (p[0][0]+p[1][0])/2, hipy = (p[0][1]+p[1][1])/2, low = Math.max(p[4][1],p[5][1]);
      floor = !floor||low>floor ? low : floor+(low-floor)*.005;
      const m = .85/Math.max(.12,low-hipy);
      IDS.forEach((id,n)=>{ world[id] = [-(p[n][0]-hipx)*a*m, Math.max(0,(floor-p[n][1])*m), Math.max(-.2,Math.min(.9,.3-p[n][2]*a*m*.6))]; });
    }
    // hologram
    g.lineCap = 'round'; g.shadowColor = '#08f'; g.shadowBlur = 18;
    for(const [w,col] of [[26,'#1e90ff66'],[4,'#9df']]){ g.lineWidth = w; g.strokeStyle = col;
      for(const [a,b] of BONES){ if(flat[a]&&flat[b]){ g.beginPath(); g.moveTo(...flat[a]); g.lineTo(...flat[b]); g.stroke(); }
        else if(!cam||source==='Leg phone'){ if(world[a]&&world[b]) line(world[a],world[b]); } } }
    g.shadowBlur = 0;

    // foot touches: drag back, flick up, juggle, kick
    ball.vy -= 6*dt; let touching = false;
    for(const side of [0,1]){
      const toe = world[31+side], ankle = world[27+side]; if(!toe && !ankle){ delete old[side]; continue; }
      const f = (toe&&ankle) ? toe.map((q,i)=>(q+ankle[i])/2) : toe||ankle, o = old[side];
      const v = o && t-o.t<400 && t>o.t ? f.map((q,i)=>Math.max(-5,Math.min(5,(q-o.f[i])/((t-o.t)/1000)))) : null;
      if(!o || f.some((q,i)=>q!==o.f[i])) old[side] = {f,t,v:v||[0,0,0]};
      const u = old[side].v, dx = ball.x-f[0], dy = ball.y-f[1], dz = ball.z-f[2];
      if(Math.hypot(dx,dy,dz)>R+.17) continue;
      touching = true; if(t-hit<250) continue;
      const flat2 = Math.hypot(u[0],u[2]);
      if(u[1]>.5){ ball.vy = 2.2+u[1]*.7; ball.vx = u[0]*.4-ball.x*.3; ball.vz = u[2]*.4+(.6-ball.z)*.5; hit = t; juggle++; }
      else if(flat2>1.6){ ball.vx = u[0]*1.7; ball.vz = u[2]*1.7; ball.vy = 1.5+flat2*.3; hit = t; }
      else if(ball.y<.25){ ball.x += dx*.0+(f[0]-ball.x)*.3; ball.z += (f[2]-ball.z)*.3; ball.vx = u[0]; ball.vz = u[2]; }   // drag
      else if(dy>0 && ball.vy<0){ ball.vy = Math.max(1.8,-ball.vy*.7); hit = t; juggle++; }
    }
    // physics and bounces
    ball.x += ball.vx*dt; ball.y += ball.vy*dt; ball.z += ball.vz*dt;
    if(ball.y<R){ ball.y = R; if(ball.vy<-.8) juggle = 0; ball.vy = ball.vy<-.4?-ball.vy*.65:0; if(!touching){ const k = Math.exp(-dt*1.2); ball.vx *= k; ball.vz *= k; } }
    if(ball.y>2.4-R){ ball.y = 2.4-R; ball.vy = -Math.abs(ball.vy)*.6; }
    for(const [k,v,lo,hi] of [['x','vx',XL,XR],['z','vz',Z0,Z1]]){ if(ball[k]<lo+R){ ball[k] = lo+R; ball[v] = Math.abs(ball[v])*.8; } if(ball[k]>hi-R){ ball[k] = hi-R; ball[v] = -Math.abs(ball[v])*.8; } }
    best = Math.max(best,juggle);
    const sh = view([ball.x,0,ball.z]), bv = view([ball.x,ball.y,ball.z]);
    if(sh[2]>.15){ const [x,y] = scr(sh), r = F*R/sh[2]; g.fillStyle = '#0007'; g.beginPath(); g.ellipse(x,y,r,r*.35,0,0,7); g.fill(); }
    if(bv[2]>.15){ const [x,y] = scr(bv), r = F*R/bv[2], gr = g.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r); gr.addColorStop(0,'#fff'); gr.addColorStop(.35,'#ffd21f'); gr.addColorStop(1,'#ff6a00');
      g.fillStyle = gr; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#000'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x,y,r+4,0,7); g.stroke(); g.fillStyle = '#111';
      for(let i=0;i<6;i++){ const a = i*1.256+ball.x*9+ball.z*9, k = i<5?.68:0; g.beginPath(); g.arc(x+Math.cos(a)*r*k,y+Math.sin(a)*r*k,r*.2,0,7); g.fill(); } }
    g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center';
    g.fillText(`⚽ Juggle ${juggle}  Best ${best}  |  ${source||'Pair dikhao'}`,W/2,46);
    g.fillText(document.getElementById('legsBtn').textContent,W/2,68);
    if(bv[2]<.15 || Math.abs(bv[0]/bv[2])>.55 || Math.abs(bv[1]/bv[2])>.3) g.fillText(bv[0]<0?'◀ Ball':'Ball ▶ (neeche dekho)',W/2,90);
    g.restore();
  }};
};
