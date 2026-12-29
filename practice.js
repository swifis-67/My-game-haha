// MR Football Practice: field and goal on your floor (rotation-anchored), real leg kicks, hand throws
window.MRPractice = async ({root,W,H,video,dir,onExit}) => {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  const R = .11, V = T.Vector3, clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const ren = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  ren.setPixelRatio(Math.min(devicePixelRatio,1.5)); ren.setSize(W,H); ren.shadowMap.enabled = true;
  ren.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2'; root.appendChild(ren.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(H>W?62:46,W/H,.05,60); cam.rotation.order = 'YXZ'; cam.position.y = 1.4;
  scene.add(new T.HemisphereLight(0xffffff,0x3a2a66,2));
  const sun = new T.DirectionalLight(0xfff2dd,1.8); sun.position.set(2,6,2); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8}); scene.add(sun);
  const mesh = (g,m,p,x=0,y=0,z=0) => { const o = new T.Mesh(g,m); o.position.set(x,y,z); p.add(o); return o; };
  const glow = (c,o=1) => new T.MeshBasicMaterial({color:c,transparent:o<1,opacity:o,side:T.DoubleSide,depthWrite:o===1});
  const floor = mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.45}),scene); floor.rotation.x = -Math.PI/2; floor.receiveShadow = true;

  // ball: black pentagons and white hexagons painted on a canvas
  const phi = 1.618, pent = [], hex = [];
  for(const a of [-1,1]) for(const b of [-phi,phi]) pent.push(new V(0,a,b).normalize(),new V(a,b,0).normalize(),new V(b,0,a).normalize());
  for(let i=0;i<12;i++) for(let j=i+1;j<12;j++) for(let k=j+1;k<12;k++){ const [a,b,c] = [pent[i],pent[j],pent[k]];
    if(a.dot(b)>.4 && a.dot(c)>.4 && b.dot(c)>.4) hex.push(a.clone().add(b).add(c).normalize()); }
  const tex = document.createElement('canvas'); tex.width = 256; tex.height = 128;
  const tg = tex.getContext('2d'), img = tg.createImageData(256,128), p = new V(), cells = [...pent,...hex];
  for(let y=0;y<128;y++) for(let x=0;x<256;x++){
    p.setFromSphericalCoords(1,(y+.5)/128*Math.PI,x/256*Math.PI*2);
    let a = -2, b = -2, n = 0; cells.forEach((c,i)=>{ const d = p.dot(c)+(i<12?-.012:0); if(d>a){ b = a; a = d; n = i; } else if(d>b) b = d; });
    const v = a-b<.006?90:n<12?25:245; img.data.set([v,v,v,255],(y*256+x)*4); }
  tg.putImageData(img,0,0);
  const map = new T.CanvasTexture(tex); map.colorSpace = T.SRGBColorSpace;
  const ball = mesh(new T.SphereGeometry(R,32,24),new T.MeshStandardMaterial({map,roughness:.45}),scene); ball.castShadow = true;

  // field and goal
  let deco, walls = [], front = false, body = [], air = null, streak = 0, best = 0, wait = 0, touched = 0;
  const field = new T.Group(), goal = new T.Group(); scene.add(field,goal);
  let size = 4, gw = 1.6, gh = .8, level = 1;
  const LEVELS = [['Easy',1.25,.22],['Normal',1,.17],['Hard',.75,.13]];
  const clear = g => { g.traverse(o=>{ o.geometry?.dispose(); o.material?.dispose(); }); g.clear(); };
  const rod = (g,a,b,r,m) => { const d = b.clone().sub(a), o = mesh(new T.CylinderGeometry(r,r,d.length(),10),m,g); o.position.copy(a).addScaledVector(d,.5); o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize()); o.castShadow = true; };
  function buildField(){
    clear(field); const w = size, l = size*1.5, line = glow(0xffffff); deco = new T.Group(); field.add(deco); walls = [];
    for(let n=0;n<10;n++) mesh(new T.PlaneGeometry(w,l/10),glow(n%2?0x17a34a:0x22c55e,.45),field,0,.003,-l/2+l/20+n*l/10).rotation.x = -Math.PI/2;
    for(const [x,z,a,b] of [[0,-l/2,w,.03],[0,l/2,w,.03],[0,0,w,.03],[-w/2,0,.03,l],[w/2,0,.03,l]]) mesh(new T.BoxGeometry(a,.008,b),line,field,x,.008,z);
    mesh(new T.RingGeometry(w*.14,w*.14+.025,48),line,field,0,.009,0).rotation.x = -Math.PI/2;
    for(const [x,z,len,rot] of [[-w/2,0,l,1.5708],[w/2,0,l,1.5708],[0,-l/2,w,0],[0,l/2,w,0]]){
      const m = glow(0x22e6ff,.12); walls.push(m); mesh(new T.PlaneGeometry(len,1.2),m,deco,x,.6,z).rotation.y = rot;
      for(const y of [.03,1.2]) mesh(new T.BoxGeometry(len,.03,.03),glow(y>1?0x22e6ff:0xa855f7),deco,x,y,z).rotation.y = rot; }
    const seats = [], colors = [], c = new T.Color();
    for(const [x,z,len,rot] of [[0,-l/2,w,0],[-w/2,0,l,Math.PI/2],[w/2,0,l,-Math.PI/2]]){
      const side = new T.Group(); side.position.set(x,0,z); side.rotation.y = rot; deco.add(side);
      for(let t=0;t<3;t++){ mesh(new T.BoxGeometry(len+t*.6,.3,.35),glow([0x1e3a8a,0x5b21b6,0xc2410c][t],.9),side,0,.25+t*.32,-.4-t*.36);
        for(let n=0;n<len*14;n++){ const q = new V((Math.random()-.5)*len,.46+t*.32,-.4-t*.36).applyAxisAngle(new V(0,1,0),rot); seats.push(q.x+x,q.y,q.z+z); c.setHSL(Math.random(),.9,.65); colors.push(c.r,c.g,c.b); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(seats,3)); g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    deco.add(new T.Points(g,new T.PointsMaterial({size:.08,vertexColors:true})));
    for(const x of [-w/2-.8,w/2+.8]) for(const z of [-l/2-.8,l/2]){ rod(deco,new V(x,0,z),new V(x,2.6,z),.035,glow(0x94a3b8)); mesh(new T.BoxGeometry(.45,.22,.1),glow(0xfffbe6),deco,x,2.65,z).lookAt(field.position.x,0,field.position.z); }
  }
  let keeper = null;
  function buildGoal(){
    clear(goal); const k = LEVELS[level][1], w = gw*k/2, h = gh*k, post = new T.MeshStandardMaterial({color:0xffffff,emissive:0x22e6ff,emissiveIntensity:.5}), pts = [];
    for(const s of [-w,w]) rod(goal,new V(s,0,0),new V(s,h,0),.035,post);
    rod(goal,new V(-w,h,0),new V(w,h,0),.035,post);
    const add = (a,b) => pts.push(new V(...a),new V(...b)), d = -.5;
    for(let i=0;i<=16;i++){ const x = -w+i*w/8; add([x,0,d],[x,h,d]); add([x,h,d],[x,h,0]); }
    for(let j=0;j<=8;j++){ const y = j*h/8, z = j*d/8; add([-w,y,d],[w,y,d]); add([-w,y,0],[-w,y,d]); add([w,y,0],[w,y,d]); add([-w,h,z],[w,h,z]); add([-w,0,z],[-w,h,z]); add([w,0,z],[w,h,z]); }
    goal.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xdff6ff,transparent:true,opacity:.6})));
    keeper = level===2 ? mesh(new T.CapsuleGeometry(.11,h*.45),glow(0xff8a1f,.8),goal,0,h*.4,.08) : null;
  }
  const confetti = new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(600),3)),new T.PointsMaterial({size:.05,color:0xffa62b}));
  const bits = Array.from({length:200},()=>new V()); confetti.frustumCulled = false; confetti.visible = false; scene.add(confetti);

  // sound
  let ac;
  function sound(f,dur,vol=.3,noise){ try{ ac ||= new AudioContext(); ac.resume(); const t = ac.currentTime, a = ac.createGain(); a.gain.setValueAtTime(vol,t); a.gain.exponentialRampToValueAtTime(.001,t+dur); a.connect(ac.destination);
    let s; if(noise){ const b = ac.createBuffer(1,ac.sampleRate*dur,ac.sampleRate), d = b.getChannelData(0); for(let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
      s = ac.createBufferSource(); s.buffer = b; const q = ac.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = f; s.connect(q).connect(a); }
    else { s = ac.createOscillator(); s.frequency.setValueAtTime(f,t); s.frequency.exponentialRampToValueAtTime(f/2,t+dur); s.connect(a); }
    s.start(t); s.stop(t+dur); }catch{} }

  // where a screen point meets the floor
  const ray = new T.Raycaster();
  const rayAt = (x,y) => { ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam); return ray.ray; };
  const onFloor = (x,y) => { const r = rayAt(x,y); if(r.direction.y>-.08) return null; const q = r.at(-r.origin.y/r.direction.y,new V()); return Math.hypot(q.x,q.z)<9?q:null; };
  const screen = q => { const s = q.clone().project(cam); return s.z<1 ? [(s.x+1)*W/2,(1-s.y)*H/2] : null; };

  // interface
  const ui = document.createElement('div'); ui.style.cssText = 'position:absolute;z-index:42;left:0;right:0;bottom:12px;text-align:center'; root.appendChild(ui);
  const hud = document.createElement('div'); hud.style.cssText = 'position:absolute;z-index:42;top:52px;left:8px;right:8px;padding:8px;border-radius:14px;text-align:center;background:#1a1350cc;border:1px solid #22e6ff'; root.appendChild(hud);
  let step = 'area', placed = false, shots = 0, goals = 0, time = 0, power = 0, note = '', noteAt = 0, pose = null, poseAt = 0, cost = 30, feet = {}, seen = 'loading leg tracking';
  const say = t => { note = t; noteAt = performance.now(); };
  const button = (t,fn) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'margin:3px;padding:14px;background:linear-gradient(135deg,#2563eb,#7c3aed)'; b.onclick = fn; ui.appendChild(b); };
  let switching = false;
  // ask strictly for the wanted side, then by camera name; Android needs a moment to free the old one
  async function openCamera(on){
    const side = on?'user':'environment', md = navigator.mediaDevices; let error;
    const tries = [()=>({facingMode:{exact:side},width:{ideal:1280}}), ()=>({facingMode:{exact:side}}),
      async()=>{ const c = (await md.enumerateDevices()).find(d=>d.kind==='videoinput' && (on?/front|user/i:/back|rear|environment/i).test(d.label)); return c && {deviceId:{exact:c.deviceId}}; }];
    for(const make of tries){
      try{ const video = await make(); if(video) return await md.getUserMedia({video,audio:false}); }
      catch(e){ error = e; await new Promise(r=>setTimeout(r,500)); }
    }
    throw error || new Error('no matching camera');
  }
  async function flip(on){
    if(switching) return; switching = true;
    video.srcObject?.getTracks().forEach(t=>t.stop()); video.srcObject = null;
    await new Promise(r=>setTimeout(r,400));
    let failed = null, s = null;
    try{ s = await openCamera(on); }
    catch(e){ failed = e; if(on) s = await openCamera(false).catch(()=>null); }
    switching = false;
    if(!root.isConnected) return s?.getTracks().forEach(t=>t.stop());
    front = on && !failed; window.mrMirror = front; video.style.transform = front?'scaleX(-1)':''; feet = {}; body = [];
    if(s){ video.srcObject = s; video.play().catch(()=>{}); }
    if(dead && front) return flip(false);
    if(failed && !dead){ placed = false; size = 4; buildField(); show('area'); say('Front camera failed: '+failed.name+' '+failed.message); noteAt = performance.now()+8000; }
  }
  function juggle(){ flip(true); size = 3; field.position.set(0,0,-3); field.rotation.y = 0; buildField(); placed = true; air = null; streak = 0; wait = 1.5; show('juggle'); }
  // juggling runs in screen space so the ball lines up with your body in the mirror view
  function juggling(dt){
    const r = H*.04, G = H*[.55,.75,1][level];
    if(!air){ wait -= dt; ball.visible = false; if(wait>0) return;
      const f = Object.values(feet); if(!f.length){ say('Step back until your feet show'); return; }
      air = {x:f[0].x,y:H*.15,vx:0,vy:0}; }
    ball.visible = true; air.vy += G*dt; air.x += air.vx*dt; air.y += air.vy*dt; touched -= dt;
    if((air.x<r && air.vx<0) || (air.x>W-r && air.vx>0)){ air.vx *= -.9; sound(600,.1,.15); }
    const parts = [...Object.values(feet).map(f=>[f.x,f.y,f.vy*H]),...body.map(q=>[q[0],q[1],0])];
    const hit = air.vy>0 && touched<=0 && parts.find(q=>Math.hypot(q[0]-air.x,q[1]-air.y)<r+H*.045);
    if(hit){ air.vy = -clamp(H*.7-Math.min(0,hit[2])*.3,H*.6,H); air.vx = clamp((air.x-hit[0])*3,-W*.4,W*.4); touched = .3; streak++; best = Math.max(best,streak); sound(160,.12,.5); navigator.vibrate?.(20); }
    rayAt(air.x,air.y).at(2.2,ball.position); ball.rotation.x -= dt*5;
    if(air.y>H*.95){ sound(90,.15,.4); say('Dropped at '+streak); air = null; streak = 0; wait = 1.5; }
  }
  const vel = new V(); let state = 'rest', scored = false, flight = 0, held = -1, trail = [];
  function resetBall(){
    const f = new V(0,0,1).applyAxisAngle(new V(0,1,0),goal.rotation.y);
    ball.position.copy(goal.position).addScaledVector(f,Math.min(2,size*.5));
    ball.position.x = clamp(ball.position.x,field.position.x-size/3,field.position.x+size/3); ball.position.y = R;
    vel.set(0,0,0); state = 'rest'; scored = false; held = -1;
  }
  function show(s){
    step = s; ui.textContent = '';
    if(s==='area'){ say('Point at your floor and tap to place the field');
      button('➖ Smaller',()=>{ size = Math.max(2,size-.5); buildField(); }); button('➕ Bigger',()=>{ size = Math.min(8,size+.5); buildField(); });
      button('⟳ Rotate',()=>field.rotation.y += Math.PI/12);
      button('✔ Confirm area',()=>placed ? show('goal') : say('Tap the floor first')); }
    if(s==='goal'){ say('Tap where the goal goes'); goal.position.set(0,0,-size*.65).applyAxisAngle(new V(0,1,0),field.rotation.y).add(field.position); goal.rotation.y = field.rotation.y; buildGoal();
      button('⟳ Rotate',()=>goal.rotation.y += Math.PI/12);
      button('↔ Size',()=>{ gw = gw>=2.4?1.2:gw+.4; gh = gw/2; buildGoal(); });
      button('✔ Confirm goal',()=>{ shots = goals = time = 0; show('play'); resetBall(); }); }
    if(s==='play'){ say('Kick it, or make a fist and throw');
      button('⚽ Reset ball',resetBall); button('↻ Restart',()=>{ shots = goals = time = 0; resetBall(); });
      button('Level: '+LEVELS[level][0],()=>{ level = (level+1)%3; buildGoal(); show('play'); });
      button('✎ Redo area',()=>show('area')); }
    if(s==='juggle'){ say('Prop the phone up, step back 2–3 m');
      button('Level: '+LEVELS[level][0],()=>{ level = (level+1)%3; show('juggle'); });
      button('📷 Rear camera',()=>{ flip(false); placed = false; size = 4; buildField(); show('area'); }); }
    else button('🤳 Front camera: juggle',juggle);
    button('⬅ Leave',stop);
    deco.visible = s!=='juggle';
    field.visible = placed; goal.visible = s==='goal'||s==='play'; ball.visible = s==='play'; if(s==='juggle') field.visible = true;
  }
  const tap = e => { if(e.target.closest('button,.win') || step==='play' || step==='juggle') return; const q = onFloor(e.clientX,e.clientY); if(!q) return say('Aim the phone down at the floor');
    if(step==='area'){ field.position.copy(q); field.rotation.y = cam.rotation.y; placed = field.visible = true; } else goal.position.copy(q); };
  root.addEventListener('pointerdown',tap);

  // body tracking, GPU first then CPU
  let dead = false;
  (async()=>{ try{
    const U = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', M = await import(U+'/vision_bundle.mjs'), files = await M.FilesetResolver.forVisionTasks(U+'/wasm');
    const make = delegate => M.PoseLandmarker.createFromOptions(files,{baseOptions:{delegate,modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},runningMode:'VIDEO',numPoses:1,minPosePresenceConfidence:.5,minTrackingConfidence:.5});
    pose = await make('GPU').catch(()=>make('CPU')); if(dead) pose.close();
  }catch{ seen = 'leg tracking failed: use hand throws'; } })();

  function shoot(v){ vel.copy(v); state = 'fly'; scored = false; flight = 0; shots++; power = clamp(v.length()/9,0,1); sound(130,.15,.6); navigator.vibrate?.(30); }
  // feet: smoothed screen position and speed; a kick is a fast foot touching the ball
  function track(g,toScreen,now){
    if(!pose || now-poseAt<Math.max(33,cost*2) || !video.videoWidth) return;
    const t0 = performance.now(), l = pose.detectForVideo(video,t0).landmarks[0]; cost = cost*.8+(performance.now()-t0)*.2; poseAt = now;
    const names = [];
    body = l ? [0,25,26].filter(i=>l[i].visibility>.5).map(i=>toScreen(l[i])) : [];
    for(const [side,ids] of [['Left',[31,29,27]],['Right',[32,30,28]]]){
      const i = l && ids.find(i=>l[i].visibility>.6), old = feet[side];
      if(i===undefined || i===null || !l){ delete feet[side]; continue; }
      names.push(side+(i>30?' toe':i>28?' heel':' ankle'));
      const q = toScreen(l[i]), fresh = !old || old.id!==i || now-old.t>250, k = .65;
      const x = fresh?q[0]:old.x+(q[0]-old.x)*k, y = fresh?q[1]:old.y+(q[1]-old.y)*k, s = fresh?1:(now-old.t)/1000;
      const vx = fresh?0:(x-old.x)/s/H, vy = fresh?0:(y-old.y)/s/H, sp = Math.hypot(vx,vy);
      feet[side] = {x,y,id:i,t:now,vx,vy,sp};
      const at = screen(ball.position);
      if(step!=='play' || held>=0 || !at || fresh || sp<.6 || sp>6 || (state==='fly'&&flight<.6)) continue;
      // closest distance from the ball to the path the foot just moved along
      const dx = x-old.x, dy = y-old.y, u = clamp(((at[0]-old.x)*dx+(at[1]-old.y)*dy)/(dx*dx+dy*dy||1),0,1);
      if(Math.hypot(at[0]-old.x-dx*u,at[1]-old.y-dy*u)>H*.09) continue;
      const fwd = cam.getWorldDirection(new V()).setY(0).normalize(), right = new V(-fwd.z,0,fwd.x);
      const d = right.multiplyScalar(vx).addScaledVector(fwd,Math.max(.3,-vy)).normalize(), power = clamp(sp*3,2,9);
      shoot(d.multiplyScalar(power).setY(clamp(-vy*2,.6,3.5)));
    }
    seen = !pose ? seen : names.length ? '🦵 '+names.join(', ') : '🦵 no feet seen';
  }
  // fist picks up the ball (even off screen), opening the hand releases it
  function throwing(hands,now){
    const fist = p => { const d = j => Math.hypot(p[j][0]-p[0][0],p[j][1]-p[0][1]); return [8,12,16,20].every(j=>d(j)<d(j-3)*1.35); };
    if(held<0){ const i = hands.findIndex(fist); if(i<0 || (state==='fly'&&flight<1)) return; held = i; trail = []; state = 'held'; }
    const h = hands[held];
    if(h){ trail.push([h[9][0],h[9][1],now]); while(trail.length>2 && now-trail[0][2]>180) trail.shift(); rayAt(h[9][0],h[9][1]).at(.9,ball.position); ball.position.y = Math.max(R,ball.position.y); }
    if(h && fist(h)) return;
    held = -1; state = 'rest';
    const a = trail[0], b = trail.at(-1); if(!a || b===a) return;
    const s = Math.max(.03,(b[2]-a[2])/1000), vx = (b[0]-a[0])/s/H, vy = (b[1]-a[1])/s/H, sp = Math.hypot(vx,vy);
    if(sp<.5){ state = 'fly'; flight = 0; return; }
    const d = cam.getWorldDirection(new V()), right = new V().setFromMatrixColumn(cam.matrixWorld,0);
    shoot(d.multiplyScalar(clamp(2+sp*2,2,9)).addScaledVector(right,clamp(vx*2,-4,4)).add(new V(0,clamp(-vy*2.5,-1,4),0)));
  }
  const local = (q,o) => q.clone().sub(o.position).applyAxisAngle(new V(0,1,0),-o.rotation.y);
  const world = (q,o) => q.applyAxisAngle(new V(0,1,0),o.rotation.y).add(o.position);
  function physics(dt){
    if(state!=='fly') return; flight += dt;
    const before = local(ball.position,goal);
    vel.y -= 9.81*dt; vel.multiplyScalar(1-.12*dt); ball.position.addScaledVector(vel,dt);
    if(ball.position.y<R){ ball.position.y = R; if(vel.y<-.8){ sound(100,.1,Math.min(.4,-vel.y*.08)); vel.y *= -.62; vel.x *= .9; vel.z *= .9; } else { vel.y = 0; vel.multiplyScalar(1-1.1*dt); } }
    // holographic walls
    const f = local(ball.position,field), v = vel.clone().applyAxisAngle(new V(0,1,0),-field.rotation.y); let hit = false;
    for(const [ax,lim] of [['x',size/2-R],['z',size*.75-R]]) if(Math.abs(f[ax])>lim && f.y<2.5){ f[ax] = Math.sign(f[ax])*lim; v[ax] *= -.92; hit = true; }
    if(hit){ ball.position.copy(world(f,field)); vel.copy(v.applyAxisAngle(new V(0,1,0),field.rotation.y)); sound(600,.1,.15); walls.forEach(m=>m.opacity = .45); }
    // goal: posts, keeper, net
    const k = LEVELS[level][1], w = gw*k/2, h = gh*k, q = local(ball.position,goal), gv = vel.clone().applyAxisAngle(new V(0,1,0),-goal.rotation.y);
    const bounce = n => { const into = gv.dot(n); if(into<0){ gv.addScaledVector(n,-1.7*into); sound(900,.25,.3); } };
    for(const [a,b] of [[new V(-w,0,0),new V(-w,h,0)],[new V(w,0,0),new V(w,h,0)],[new V(-w,h,0),new V(w,h,0)]]){
      const near = new T.Line3(a,b).closestPointToPoint(q,true,new V()), n = q.clone().sub(near); if(n.length()<R+.035) bounce(n.normalize()); }
    if(keeper && !scored && Math.abs(q.z-.08)<R+.11 && Math.abs(q.x-keeper.position.x)<R+.11 && q.y<h*.7) bounce(new V(0,0,1));
    const inside = Math.abs(q.x)<w && q.y<h;
    if(!scored && before.z>0 && q.z<=0 && inside){ scored = true; goals++; celebrate(); }
    if(scored){ if(q.z<-.5+R){ q.z = -.5+R; gv.multiplyScalar(.1); } if(Math.abs(q.x)>w-R){ q.x = Math.sign(q.x)*(w-R); gv.x *= -.2; } if(q.y>h-R){ q.y = h-R; gv.y = -Math.abs(gv.y)*.2; }
      ball.position.copy(world(q,goal)); }
    else if(q.z<0 && q.z>-.5 && Math.abs(q.x)<w+R && q.y<h+R && !inside) gv.multiplyScalar(.5);
    vel.copy(gv.applyAxisAngle(new V(0,1,0),goal.rotation.y));
    const spin = new V(vel.z,0,-vel.x); if(spin.lengthSq()>.001) ball.rotateOnWorldAxis(spin.normalize(),Math.hypot(vel.x,vel.z)*dt/R);
    if(flight>6 || (flight>1 && vel.length()<.15)){ state = 'rest'; if(scored) resetBall(); }
  }
  let party = 0;
  function celebrate(){ say('⚽ GOAL!'); sound(900,1.6,.5,true); sound(520,.5,.2); navigator.vibrate?.([60,40,120]); party = 2; confetti.visible = true;
    for(let i=0;i<200;i++){ confetti.geometry.attributes.position.setXYZ(i,goal.position.x,gh,goal.position.z); bits[i].set((Math.random()-.5)*3,Math.random()*3,(Math.random()-.5)*3); } }

  function stop(){ if(dead) return; dead = true; if(front) flip(false); root.removeEventListener('pointerdown',tap); pose?.close(); clear(scene); map.dispose(); ren.dispose(); ren.forceContextLoss(); ren.domElement.remove(); ui.remove(); hud.remove(); ac?.close(); onExit(); }
  buildField(); show('area');
  let prev = performance.now(), base = null, shown = 0;
  return { stop,
    frame(g,hands,toScreen,now){
      const dt = Math.min(.05,(performance.now()-prev)/1000); prev = performance.now();
      const d = front?null:dir(); cam.position.y = front?1:1.4; if(d){ base ??= d[0]; cam.rotation.set(d[1],base-d[0],0); } else cam.rotation.set(front?-.12:-.5,0,0);
      cam.updateMatrixWorld();
      track(g,toScreen,now);
      if(step==='play'){ time += dt; throwing(hands,now); for(let i=0;i<4;i++) physics(dt/4); }
      if(step==='juggle') juggling(dt);
      walls.forEach(m=>m.opacity += (.12-m.opacity)*.1);
      if(front){ g.fillStyle = '#22e6ff66'; g.fillRect(0,0,6,H); g.fillRect(W-6,0,6,H); }
      if(keeper) keeper.position.x = Math.sin(now/650)*(gw*LEVELS[level][1]/2-.15);
      if(party>0){ party -= dt; const a = confetti.geometry.attributes.position; bits.forEach((v,i)=>{ v.y -= 4*dt; a.setXYZ(i,a.getX(i)+v.x*dt,Math.max(0,a.getY(i)+v.y*dt),a.getZ(i)+v.z*dt); }); a.needsUpdate = true; confetti.visible = party>0; }
      for(const f of Object.values(feet)){ g.strokeStyle = '#39ff88'; g.lineWidth = 3; g.beginPath(); g.arc(f.x,f.y,H*.025,0,7); g.stroke(); }
      if(now-shown>100){ shown = now;
        const far = Math.hypot(ball.position.x-goal.position.x,ball.position.z-goal.position.z).toFixed(1), clock = `${time/60|0}:${String(time%60|0).padStart(2,'0')}`;
        hud.textContent = (step==='juggle' ? `🤹 ${streak} · best ${best} ` : '') + (step==='play' ? `⚽ ${goals}/${shots} · ${shots?Math.round(goals/shots*100):0}% · ${clock} · ${far} m · power ${'▮'.repeat(Math.round(power*8))||'–'} ` : '')
          + (now-noteAt<3500?` ${note} `:'') + ` | ${seen} · ${hands.length?'✋ hand seen':'✋ none'}`; }
      ren.render(scene,cam);
    }
  };
};
