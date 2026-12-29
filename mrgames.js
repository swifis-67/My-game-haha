// MR games: light wars, gun shop, tennis, badminton, football; works with your party
window.MRGames = ({root,W,H,video,setMenu,appMenu,dir}) => {
  const GUNS = {Pistol:{cost:0,dmg:12,gap:450,c:'#6ff'},Rifle:{cost:100,dmg:9,gap:150,c:'#ff6'},Blaster:{cost:300,dmg:35,gap:900,c:'#f6f'}};
  const load = (k,d) => { try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch{ return d; } };
  const keep = (k,v) => { try{ localStorage.setItem(k,JSON.stringify(v)); }catch{} };
  let coins = load('mrCoins',0), own = load('mrGuns',['Pistol']), gun = load('mrGun','Pistol');
  let game = null, note = '', until = 0, court = null, marks = null, ball = null, me = 0, them = 0, hp = 100, foe = 100, last = 0, flash = null, bodies = [], pose = null, poseBusy = false, poseAt = 0, poseCost = 0, friendAt = -1e9, drone = null;
  const say = (t,s=2500) => { note = t; until = performance.now()+s; };
  const send = d => window.mrSend?.({t:'mr',...d});
  const friend = () => performance.now()-friendAt<5000;
  const earn = n => { coins += n; keep('mrCoins',coins); };
  const beat = setInterval(()=>send({k:'here'}),2000);

  // gun buttons: Scope zooms the camera, Shoot fires at the middle
  let zoom = 1, firing = 0, kick = 0; const swings = [null,null];
  const pad = (label,side) => { const b = document.createElement('button'); b.textContent = label;
    b.style.cssText = `position:absolute;z-index:35;bottom:24px;${side}:18px;width:92px;height:92px;border-radius:50%;border:2px solid #fff;display:none;touch-action:none`; root.appendChild(b); return b; };
  const scopeB = pad('🎯 Scope','left'), shootB = pad('🔥 Shoot','right');
  const scope = on => { zoom = on?2:1; video.style.transform = on?'scale(2)':''; };
  scopeB.onclick = ()=>scope(zoom===1);
  const stopFire = ()=>{ clearInterval(firing); firing = 0; };
  shootB.onpointerdown = ()=>{ stopFire(); shoot(); if(gun==='Rifle') firing = setInterval(()=>shoot(),160); };
  shootB.onpointerup = shootB.onpointercancel = shootB.onpointerleave = stopFire;
  shootB.onclick = e=>{ if(!e.isTrusted) shoot(); };      // a hand pinch
  function drawGun(g,now){
    const since = now-kick, back = since<120?(120-since)/6:0, c = GUNS[gun].c;
    if(zoom>1){ g.fillStyle = '#000d'; g.beginPath(); g.rect(0,0,W,H); g.arc(W/2,H/2,H*.36,0,7,true); g.fill(); }
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; const R = zoom>1?H*.36:14;
    g.beginPath(); g.moveTo(W/2-R,H/2); g.lineTo(W/2-5,H/2); g.moveTo(W/2+5,H/2); g.lineTo(W/2+R,H/2); g.moveTo(W/2,H/2-R); g.lineTo(W/2,H/2-5); g.moveTo(W/2,H/2+5); g.lineTo(W/2,H/2+R); g.stroke();
    if(zoom>1) return;
    g.save(); g.translate(W*.68+back,H+back); g.rotate(-back*.006); g.scale(H/400,H/400);
    const poly = (pts,a,b) => { const m = g.createLinearGradient(0,-190,40,0); m.addColorStop(0,a); m.addColorStop(1,b); g.fillStyle = m; g.beginPath(); pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](...p)); g.closePath(); g.fill(); };
    poly([[30,-95],[105,-80],[150,20],[75,20]],'#3a3f47','#0d0f12');                 // grip
    poly([[-100,-170],[-78,-183],[110,-100],[118,-68],[80,-55],[-88,-145]],'#8b929c','#1c2026');  // slide
    poly([[-88,-145],[80,-55],[62,-38],[-75,-125]],'#2c3138','#111317');             // frame
    g.strokeStyle = '#111'; g.lineWidth = 7; g.beginPath(); g.arc(45,-45,22,.2,3.6); g.stroke();
    g.lineWidth = 3; for(let i=0;i<6;i++){ g.beginPath(); g.moveTo(45+i*11,-130+i*5); g.lineTo(35+i*11,-98+i*5); g.stroke(); }
    g.fillStyle = '#111'; g.fillRect(-84,-190,9,12); g.fillRect(92,-118,14,14); g.fillStyle = c; g.fillRect(-20,-132,45,5);
    if(since<60){ g.translate(-100,-165); g.fillStyle = '#ffd54f'; g.beginPath();
      for(let i=0;i<14;i++){ const a = i*Math.PI/7, r = i%2?14:40+Math.random()*30; g.lineTo(Math.cos(a)*r,Math.sin(a)*r); } g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(0,0,14,0,7); g.fill(); }
    g.restore();
  }
  let audio;
  function bang(){
    try{ audio ||= new AudioContext(); audio.resume();
      const n = audio.sampleRate*.25|0, buf = audio.createBuffer(1,n,audio.sampleRate), d = buf.getChannelData(0);
      for(let i=0;i<n;i++) d[i] = (Math.random()*2-1)*Math.exp(-i/(n*.12)) + Math.sin(i*.012)*Math.exp(-i/(n*.25));
      const src = audio.createBufferSource(), vol = audio.createGain(); src.buffer = buf; vol.gain.value = gun==='Blaster'?.8:.5; src.connect(vol).connect(audio.destination); src.start();
    }catch{}
  }
  // cover blocks are stored as directions in the room, so they stay put when you turn
  let blocks = [], base = null, mode = 'solo', stage = null, owner = true, allowed = false, building = false, goal = .5, drones = [];
  const keeperAt = () => goal+Math.sin(performance.now()/700)*.14;
  const turn = () => { const d = dir(); if(!d) return [0,0]; base ||= [...d]; return [eased[0], eased[1]]; };
  let eased = [0,0];
  const ease = dt => { const d = dir(); if(!d) return; base ||= [...d]; const k = 1-Math.exp(-dt*25);
    eased[0] += Math.atan2(Math.sin(d[0]-base[0]-eased[0]),Math.cos(d[0]-base[0]-eased[0]))*k; eased[1] += (d[1]-base[1]-eased[1])*k; };
  const toScreen2 = (y,p) => { const t = turn(); return [W/2+(y-t[0])*W/1.15*zoom, H/2-(p-t[1])*H/.75*zoom]; };
  const rect = b => { const [x,y] = toScreen2(b[0],b[1]), [sw,sh] = SIZE[b[2]]||SIZE.crate, w = W*sw*zoom, h = H*sh*zoom; return [x-w/2,y-h/2,w,h]; };
  const covered = (x,y) => blocks.some(b=>{ const r = rect(b); return x>r[0]&&x<r[0]+r[2]&&y>r[1]&&y<r[1]+r[3]; });
  // lobby: pick mode and gun, build the map, then start
  const panel = document.createElement('div'); panel.className = 'win'; panel.dataset.fixed = 1;       // the game menu stays in the middle
  panel.style.cssText = 'left:50%;top:50%;transform:translate(-50%,-50%);animation:none;display:none;padding:10px;text-align:center;max-height:80vh;overflow:auto'; root.appendChild(panel);
  const leave = pad('⬅ Leave','left'); leave.style.cssText += ';bottom:auto;top:56px;width:auto;height:auto;border-radius:12px';
  const doneB = pad('✔ Done','right');
  const tray = document.createElement('div'); tray.className = 'tray';
  tray.style.cssText = 'position:absolute;z-index:36;left:8px;right:112px;bottom:24px;display:none;gap:8px;overflow-x:auto;white-space:nowrap;touch-action:pan-x;padding:6px'; root.appendChild(tray);
  const SIZE = {crate:[.22,.28],wall:[.3,.62],low:[.42,.16],pillar:[.1,.6]};
  let tool = 'crate', keeper = .06, startLine = .8;
  function fill(){ const list = game==='war' ? [['crate','📦 Crate'],['wall','🧱 Wall'],['low','🚧 Barrier'],['pillar','🏛 Pillar']]
      : game==='football' ? [['area','⬛ Play area'],['goal','🥅 Goal'],['keeper','🧤 Keeper line'],['start','🚩 Start line']] : [['area','⬛ Court']];
    if(!list.some(t=>t[0]===tool)) tool = list[0][0]; tray.textContent = '';
    for(const [id,label] of list){ const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'flex:none'+(tool===id?';outline:2px solid #6ff':'');
      b.onclick = ()=>{ tool = id; if(id==='area') mark(); else say('Tap to place: '+label); fill(); }; tray.appendChild(b); } }
  function lobby(){
    stage = 'lobby'; window.mrPlaying = true; building = false; ball = null;
    panel.textContent = ''; panel.style.display = 'block';
    const row = items => { const r = document.createElement('div'); r.style.cssText = 'display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:6px'; panel.appendChild(r);
      for(const [t,fn,on] of items){ const b = document.createElement('button'); b.textContent = t; if(on) b.style.outline = '2px solid #6ff'; b.onclick = fn; r.appendChild(b); } };
    panel.append({war:'🔫 LIGHT WARS',tennis:'🎾 TENNIS',badminton:'🏸 BADMINTON',football:'⚽ FOOTBALL'}[game]+'  🪙'+coins);
    row([['🤖 Solo',()=>{ mode = 'solo'; lobby(); },mode==='solo'],['⚔ PvP / Free for all',()=>{ mode = 'pvp'; lobby(); },mode==='pvp']]);
    if(mode==='pvp') row([['📨 Invite party',()=>{ if(!friend()) return say('Friend must be in MR with your party code'); owner = true; send({k:'open',name:game,blocks}); say('Invite sent'); }],
      ...(owner?[[allowed?'Friend can customize ✔':'Allow friend to customize',()=>{ allowed = !allowed; send({k:'perm',on:allowed}); lobby(); },allowed]]:[])]);
    if(game==='war') row(Object.entries(GUNS).map(([n,g])=>[n+(own.includes(n)?'':' 🪙'+g.cost),()=>{
      if(!own.includes(n)){ if(coins<g.cost) return say('Not enough coins'); earn(-g.cost); own.push(n); keep('mrGuns',own); } gun = n; keep('mrGun',n); lobby(); },gun===n]));
    if(game==='football') row([['⚽ Practice mode',practice]]);
    row([['🧱 Customize',()=>{ if(!owner && !allowed) return say('Ask your friend for permission'); building = true; panel.style.display = 'none';
        fill(); if(game==='war') say('Swipe the bar, pick an item, tap to place. Tap it again to remove.',6000); else if(!court) mark(); }],
      ['▶ PLAY',()=>{ if(mode==='pvp' && !friend()) return say('No friend connected'); if(mode==='pvp') send({k:'start',name:game}); play(); }]]);
  }
  function play(){
    stage = 'play'; building = false; panel.style.display = 'none'; hp = foe = 100; me = them = 0; drones = []; ball = null;
    if((game==='war'||game==='football') && !pose && !poseBusy) body();
    if(game==='war') say('Turn to aim. Scope and Shoot.'); else if(!court) mark(); else say('Pinch Serve or tap Serve'); 
  }
  const serveB = pad('🏸 Serve','right'); serveB.onclick = ()=>serve(true);
  const quit = () => { game = null; stage = null; ball = null; building = false; panel.style.display = 'none'; window.mrPlaying = false; base = null; appMenu(); };
  leave.onclick = ()=>{ if(stage==='play') lobby(); else quit(); };
  doneB.onclick = ()=>lobby();
  const open = name => { game = name; owner = true; allowed = false; setMenu([]); lobby(); };
  let prac = null, loading = false, extra = [];
  const clearExtra = () => { extra.forEach(b=>b.remove()); extra = []; };
  async function practice(){
    if(loading||prac) return; loading = true; clearExtra(); setMenu([]); game = stage = null; ball = null; building = false; marks = null; window.mrPlaying = true; window.mrHandGap = 50;
    for(const e of [panel,leave,doneB,tray,serveB,scopeB,shootB]) e.style.display = 'none';
    try{ prac = await window.MRPractice({root,W,H,video,dir,onExit:()=>{ prac = null; window.mrPlaying = false; window.mrHandGap = 0; if(!gone) appMenu(); }}); if(gone) prac.stop(); }
    catch{ say('Practice could not load'); window.mrPlaying = false; appMenu(); }
    loading = false;
  }
  const games = () => setMenu([['🔫 Light Wars',()=>open('war')],['🎾 Tennis',()=>open('tennis')],['🏸 Badminton',()=>open('badminton')],['⚽ Football',()=>open('football')],['🏠 House games',()=>{ setMenu([]); [['👻 Granny','granny'],['🔫 Light Wars','war'],['⚽ Football','football'],['🏸 Badminton','badminton'],['🎾 Tennis','tennis'],['Volleyball','volleyball']].forEach(([t,id],i)=>{
      const b = pad(t,'left'); extra.push(b); b.style.cssText += `;display:block;width:60%;height:auto;left:20%;border-radius:14px;bottom:${70-i*13}%`; b.onclick = e=>{ if(id==='football'){ clearExtra(); extra = [pad('⚽ Practice mode','left'),pad('🏟 Match','left')];
        extra.forEach((c,n)=>{ c.style.cssText += `;display:block;width:60%;height:auto;left:20%;border-radius:14px;bottom:${45-n*13}%`; }); extra[0].onclick = practice; extra[1].onclick = ()=>location.href = 'horror.html?game=football'; }
        else if(id==='tennis'||id==='volleyball') location.href='house.html?game='+id;
        else if(e.isTrusted) location.href = 'horror.html?game='+id; }; }); }],['↩ Apps',appMenu]]);
  // racket: close your fist to hold it, then swing
  function racket(g,p,i,now){
    const d = j => Math.hypot(p[j][0]-p[0][0],p[j][1]-p[0][1]), size = d(9);
    if(![8,12,16,20].every(j=>d(j)<d(j-3)*1.35)){ swings[i] = null; return null; }
    const ux = (p[5][0]-p[17][0]), uy = (p[5][1]-p[17][1]), n = Math.hypot(ux,uy)||1, at = k => [p[9][0]+ux/n*size*k, p[9][1]+uy/n*size*k];
    const head = at(2.3), old = swings[i], speed = old ? Math.hypot(head[0]-old.head[0],head[1]-old.head[1])/Math.max(.03,(now-old.t)/1000) : 0;
    if(!old || now-old.t>40) swings[i] = {head,t:now,speed};
    g.strokeStyle = '#d9a35b'; g.lineWidth = size*.22; g.beginPath(); g.moveTo(...at(-.4)); g.lineTo(...at(1.5)); g.stroke();
    g.strokeStyle = game==='tennis'?'#e53935':'#29b6f6'; g.lineWidth = 6; g.beginPath(); g.ellipse(...head,size*.7,size*.95,Math.atan2(ux,-uy),0,7); g.stroke();
    return {head,speed:Math.max(speed,old?.speed||0)};
  }
  async function body(){
    poseBusy = true;
    try{
      const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
      const {PoseLandmarker,FilesetResolver} = await import(V+'/vision_bundle.mjs'), files = await FilesetResolver.forVisionTasks(V+'/wasm');
      pose = await PoseLandmarker.createFromOptions(files,{baseOptions:{delegate:'GPU',modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},runningMode:'VIDEO',numPoses:2});
    }catch{ say('Body detection could not load'); }
    poseBusy = false;
  }
  // court: tap 4 corners of a clear floor area
  function mark(){ marks = []; court = null; ball = null; say('Tap 4 floor corners: far left, far right, near right, near left',8000); }
  const drift = () => { const d = dir(); if(!court || !d || !court.at) return [0,0]; const x = Math.atan2(Math.sin(d[0]-court.at[0]),Math.cos(d[0]-court.at[0])); return [-x*W/1.15,(d[1]-court.at[1])*H/.75]; };
  const spot = (u,v) => { const [a,b,c,d] = court.p, [dx,dy] = drift(), mix = (p,q,k) => [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];
    const q = mix(mix(a,b,u),mix(d,c,u),v); return [q[0]+dx,q[1]+dy]; };
  function serve(mine){
    if(!court) return mark();
    ball = {u:.5,v:mine?(game==='football'?startLine:.8):.05,to:mine?0:1,du:(Math.random()-.5)*.3,sp:game==='football'?.45:game==='tennis'?.55:.42,wait:false};
    if(mine && friend()){ send({k:'ball',u:.5,du:-ball.du,sp:ball.sp}); ball.wait = true; }
  }
  window.mrData = d => {
    friendAt = performance.now();
    if(d.k==='open'){ game = d.name; owner = false; allowed = false; mode = 'pvp'; blocks = d.blocks||[]; setMenu([]); lobby(); say('Your friend invited you'); }
    if(d.k==='perm'){ allowed = !!d.on; say(allowed?'You can customize now':'Customize turned off'); }
    if(d.k==='pitch'){ goal = +d.goal; keeper = +d.keeper; startLine = +d.startLine; }
    if(d.k==='map') blocks = (d.blocks||[]).slice(0,30);
    if(d.k==='start' && game===d.name) play();
    if(d.k==='hit' && game==='war' && stage==='play'){ hp -= Math.max(0,Math.min(80,+d.dmg||0)); flash = {t:performance.now()};
      if(hp<=0){ hp = 100; them++; send({k:'down'}); say('You were knocked out'); } }
    if(d.k==='down'){ me++; foe = 100; earn(50); say('Friend knocked out! +50'); }
    if(d.k==='ball' && court) ball = {u:+d.u,v:.05,to:1,du:+d.du,sp:+d.sp,wait:false};
    if(d.k==='point'){ me++; earn(10); ball = null; say('Point for you! +10'); }
  };
  // hit test on the real body shape (nothing is drawn): 2 = head, 1 = body or limbs
  function struckBody(x,y){
    for(const l of bodies){
      const u = Math.hypot(l[11][0]-l[12][0],l[11][1]-l[12][1]), wide = Math.max(u,Math.hypot(l[11][0]-l[23][0],l[11][1]-l[23][1])*.45);
      if(Math.hypot(x-l[0][0],y-l[0][1])<wide*.34) return 2;
      const seg = (a,b) => { if(l[a][2]<.5||l[b][2]<.5) return false; const vx = l[b][0]-l[a][0], vy = l[b][1]-l[a][1], t = Math.max(0,Math.min(1,((x-l[a][0])*vx+(y-l[a][1])*vy)/(vx*vx+vy*vy||1))); return Math.hypot(x-l[a][0]-vx*t,y-l[a][1]-vy*t)<wide*.15; };
      let inside = false; const q = [l[11],l[12],l[24],l[23]];
      for(let i=0,j=3;i<4;j=i++) if((q[i][1]>y)!==(q[j][1]>y) && x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0]) inside = !inside;
      if(inside || [[11,13],[13,15],[12,14],[14,16],[23,25],[25,27],[24,26],[26,28]].some(([a,b])=>seg(a,b))) return 1;
    }
    return 0;
  }
  function shoot(){
    const now = performance.now(), gn = GUNS[gun]; if(stage!=='play' || now-last<gn.gap) return; last = now; kick = now; bang(); navigator.vibrate?.(35);
    const x = W/2, y = H/2; if(covered(x,y)) return;
    if(mode==='solo'){ const d = drones.find(d=>{ const p = toScreen2(d.y,d.p); return Math.hypot(x-p[0],y-p[1])<34*zoom; });
      if(d){ d.hp -= gn.dmg; if(d.hp<=0){ drones.splice(drones.indexOf(d),1); me++; earn(10); } } return; }
    const part = struckBody(x,y);                  // the centre stays the centre when zoomed
    if(part){ const dmg = gn.dmg*part; send({k:'hit',dmg}); foe = Math.max(0,foe-dmg); say(part===2?'HEADSHOT':'Hit',500); }
  }
  const tap = e => { if(e.target.closest('button,input,.win,.tray')) return;
    if(marks){ marks.push([e.clientX,e.clientY]); if(marks.length===4){ const d = dir(); court = {p:marks,at:d&&[...d]}; marks = null; say(building&&game==='football'?'Now tap where the goal goes':'Court ready'); } return; }
    if(!building) return;
    if(game==='war'){ const t = turn(), at = blocks.findIndex(b=>{ const r = rect(b); return e.clientX>r[0]&&e.clientX<r[0]+r[2]&&e.clientY>r[1]&&e.clientY<r[1]+r[3]; });
      if(at>=0) blocks.splice(at,1); else if(blocks.length<30) blocks.push([t[0]+(e.clientX-W/2)/(W/1.15), t[1]-(e.clientY-H/2)/(H/.75), tool]);
      send({k:'map',blocks}); }
    else if(court && game==='football'){ const a = spot(0,0)[0], b = spot(1,0)[0], top = spot(.5,0)[1], bot = spot(.5,1)[1], v = (e.clientY-top)/(bot-top||1);
      if(tool==='goal') goal = Math.max(.15,Math.min(.85,(e.clientX-a)/(b-a||1)));
      if(tool==='keeper') keeper = Math.max(.02,Math.min(.4,v));
      if(tool==='start') startLine = Math.max(.5,Math.min(.95,v));
      send({k:'pitch',goal,keeper,startLine}); say('Placed'); } };
  root.addEventListener('pointerdown',tap);

  let three = null, gone = false, fps = 60;
  window.MR3D?.(root,W,H).then(x=>gone?x.stop():three=x).catch(()=>say('3D could not load'));
  let prev = performance.now(); const held = [false,false];
  return {
    games,
    stop(){ gone = true; prac?.stop(); three?.stop(); window.mrHandGap = 0; window.mrPlaying = false; stopFire(); clearInterval(beat); pose?.close(); window.mrData = null; },
    frame(g,hands,toScreen,now){
      const dt = Math.min(.05,(performance.now()-prev)/1000); prev = performance.now(); ease(dt);
      fps += (1/Math.max(dt,.004)-fps)*.05;
      window.mrHandGap = stage==='play' && game==='war' ? 200 : 0;       // the gun uses buttons, so hands can be read less often
      if(prac){ window.mrHandGap=110; three?.render(); prac.frame(g,hands,toScreen,now); return; }
      g.textAlign = 'center'; g.font = 'bold 16px sans-serif';
      if(stage!=='play' && !building && ball) ball = null;
      scopeB.style.display = shootB.style.display = game==='war'&&stage==='play'?'block':'none';
      if((game!=='war'||stage!=='play') && zoom>1) scope(false);
      if(stage!=='play') stopFire();
      if(pose && stage==='play' && ((game==='war'&&mode==='pvp')||game==='football') && now-poseAt>Math.max(100,poseCost*3) && video.videoWidth){ poseAt = now; const t0 = performance.now();
        const r = pose.detectForVideo(video,performance.now()).landmarks;
        poseCost = poseCost*.7+(performance.now()-t0)*.3;
        bodies = r.filter(l=>l[11].visibility>.6 && l[12].visibility>.6).map(l=>l.map(q=>[...toScreen(q),q.visibility])); }
      const playing = stage==='play';
      leave.style.display = stage&&!building?'block':'none'; doneB.style.display = building?'block':'none';
      serveB.style.display = playing&&game!=='war'?'block':'none';
      for(const b of blocks){ if(game!=='war') break; const r = rect(b); g.fillStyle = building?'#29b6f688':'#29b6f633'; g.strokeStyle = '#6ff'; g.lineWidth = 2; if(three){ const c = three.put(b,'crate',r[0]+r[2]/2,r[1]+r[3]/2); c.scale.set(r[2],r[3],Math.min(r[2],r[3])*.6); c.rotation.set(.08,-(r[0]+r[2]/2-W/2)/W*.5,0); }
        else { g.fillRect(...r); g.strokeRect(...r); } if(building) g.strokeRect(...r); }
      if(game==='war' && playing){
        if(mode==='solo'){
          while(drones.length<3) drones.push({y:turn()[0]+(Math.random()-.5)*2.4,p:turn()[1]+Math.random()*.3,hp:36,a:Math.random()*7,fire:now+4000+Math.random()*3000});
          for(const d of drones){ d.a += dt; d.y += Math.cos(d.a)*dt*.25; d.p += Math.sin(d.a*1.7)*dt*.08;
            const [x,y] = toScreen2(d.y,d.p); if(covered(x,y)){ d.fire = now+2000; continue; }       // behind cover: hidden
            if(three){ const o = three.put(d,'drone',x,y+Math.sin(d.a*3)*4*zoom); o.scale.setScalar(zoom); o.rotation.set(.3,Math.sin(d.a)*.5,-Math.cos(d.a)*.25);
              o.rotors.forEach((b,i)=>b.rotation.y = now*.05+i); o.eye.scale.setScalar(now>d.fire-700?8:5); }
            if(now>d.fire){ d.fire = now+3000+Math.random()*3000; if(x>0&&x<W&&y>0&&y<H){ hp -= 8; flash = {t:now}; if(hp<=0){ hp = 100; them++; say('Knocked out'); } } } } }
        drawGun(g,now);
      }
      if(court){ g.strokeStyle = '#6ff'; g.lineWidth = 3; g.beginPath();
        [[0,0],[1,0],[1,1],[0,1],[0,0],[0,.5],[1,.5]].forEach(([u,v],i)=>i?g.lineTo(...spot(u,v)):g.moveTo(...spot(u,v))); g.stroke(); }
      if(court && game==='football'){ const a = spot(goal-.15,0), b = spot(goal+.15,0); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(...a); g.lineTo(a[0],a[1]-H*.14); g.lineTo(b[0],b[1]-H*.14); g.lineTo(...b); g.stroke(); }
      if(court && game==='football'){ for(const [v,c] of [[keeper,'#ff0'],[startLine,'#f66']]){ g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(...spot(0,v)); g.lineTo(...spot(1,v)); g.stroke(); }
        const [x,y] = spot(keeperAt(),keeper); g.font = '44px sans-serif'; g.fillText('🧍',x,y); g.font = 'bold 16px sans-serif'; }
      tray.style.display = building?'flex':'none';
      for(const m of marks||[]){ g.fillStyle = '#6ff'; g.beginPath(); g.arc(...m,8,0,7); g.fill(); }
      const bats = game==='tennis'||game==='badminton' ? hands.map((p,i)=>racket(g,p,i,now)).filter(Boolean) : [];
      if((game==='tennis'||game==='badminton') && !bats.length) g.fillText('✊ Make a fist to grab the racket',W/2,H-30);
      if(ball && court && game && game!=='war' && !ball.wait){
        ball.v += (ball.to?1:-1)*ball.sp*dt; ball.u = Math.max(0,Math.min(1,ball.u+ball.du*dt));
        const [x,y] = spot(ball.u,ball.v), lift = Math.sin(Math.max(0,Math.min(1,ball.v))*Math.PI)*H*(game==='badminton'?.3:game==='tennis'?.18:.04), r = 10+ball.v*14;
        g.fillStyle = '#0006'; g.beginPath(); g.ellipse(x,y,r,r/3,0,0,7); g.fill();
        if(three){ const o = three.put(game,{tennis:'ball',badminton:'shuttle',football:'football'}[game],x,y-lift); o.scale.setScalar(r);
          if(game==='badminton') o.rotation.z = ball.to?2.6:.5; else o.rotation.x += dt*9*(ball.to?1:-1); }
        g.font = r*2+'px sans-serif'; if(!three) g.fillText({tennis:'🎾',badminton:'🏸',football:'⚽'}[game],x,y-lift+r*.7); g.font = 'bold 16px sans-serif';
        if(ball.to===1 && ball.v>.7){
          const reach = bodies.flatMap(b=>[27,28,31,32].filter(i=>b[i][2]>.5).map(i=>b[i]));
          const struck = game==='football' ? (reach.length?reach:hands.map(p=>p[9])).some(q=>Math.hypot(q[0]-x,q[1]-(y-lift))<70)
            : bats.some(b=>b.speed>W*.6 && Math.hypot(b.head[0]-x,b.head[1]-(y-lift))<95);
          if(struck){ ball.to = 0; ball.du = (Math.random()-.5)*.5; ball.sp *= 1.04;
            if(friend()){ send({k:'ball',u:1-ball.u,du:-ball.du,sp:ball.sp}); ball.wait = true; } }
          else if(ball.v>1.1){ them++; ball = null; send({k:'point'}); say('Missed. Pinch Serve to play'); }
        } else if(ball.to===0 && game==='football' && !friend() && ball.v<=keeper && !ball.tried){
          ball.tried = true;
          if(Math.abs(ball.u-keeperAt())<.09){ ball.to = 1; ball.du = (Math.random()-.5)*.4; say('Keeper saved it!'); }
        } else if(ball.to===0 && ball.v<=.02){
          if(game==='football' ? Math.abs(ball.u-goal)>.15 : Math.random()<.8){ ball.to = 1; ball.du = (.15+Math.random()*.7-ball.u)*ball.sp; }
          else { me++; earn(10); ball = null; say('Bot missed! +10 coins'); }
        }
      }
      if(flash && now-flash.t<150){ g.fillStyle = '#f004'; g.fillRect(0,0,W,H); }
      g.fillStyle = '#fff';
      if(game) g.fillText(`🪙${coins}  ${friend()?'👥 friend':'🤖 solo'}  ${game==='war'?`❤️${hp} ${friend()?'vs '+foe:''}  ${me}-${them}`:`${me} - ${them}`}`,W/2,46);
      if(performance.now()<until) g.fillText(note,W/2,70,W-20);
      if(game) g.fillText(Math.round(fps)+' FPS',W-40,H/2);
      three?.render();
    }
  };
};
