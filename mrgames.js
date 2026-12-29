// MR games: light wars, gun shop, tennis, badminton, football; works with your party
window.MRGames = ({root,W,H,video,setMenu,appMenu,dir}) => {
  const GUNS = {Pistol:{cost:0,dmg:12,gap:450,c:'#6ff'},Rifle:{cost:100,dmg:9,gap:150,c:'#ff6'},Blaster:{cost:300,dmg:35,gap:900,c:'#f6f'}};
  const load = (k,d) => { try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch{ return d; } };
  const keep = (k,v) => { try{ localStorage.setItem(k,JSON.stringify(v)); }catch{} };
  let coins = load('mrCoins',0), own = load('mrGuns',['Pistol']), gun = load('mrGun','Pistol');
  let game = null, note = '', until = 0, court = null, marks = null, ball = null, me = 0, them = 0, hp = 100, foe = 100, last = 0, flash = null, bodies = [], pose = null, poseBusy = false, poseAt = 0, friendAt = -1e9, drone = null;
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
  shootB.onpointerdown = ()=>{ stopFire(); shoot(W/2,H/2); if(gun==='Rifle') firing = setInterval(()=>shoot(W/2,H/2),160); };
  shootB.onpointerup = shootB.onpointercancel = shootB.onpointerleave = stopFire;
  shootB.onclick = e=>{ if(!e.isTrusted) shoot(W/2,H/2); };      // a hand pinch
  function drawGun(g,now){
    const c = GUNS[gun].c, back = now-kick<90?14:0;
    if(zoom>1){ g.fillStyle = '#000b'; g.beginPath(); g.rect(0,0,W,H); g.arc(W/2,H/2,Math.min(W,H)*.34,0,7,true); g.fill(); }
    g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(W/2,H/2,zoom>1?Math.min(W,H)*.34:16,0,7);
    g.moveTo(W/2-26,H/2); g.lineTo(W/2+26,H/2); g.moveTo(W/2,H/2-26); g.lineTo(W/2,H/2+26); g.stroke();
    if(zoom>1) return;
    const k = H/400, shape = (pts,fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](W*.66+x*k+back,H+y*k+back)); g.fill(); };
    shape([[-95,-150],[-70,-165],[90,-70],[60,-35]],'#2b3140');          // barrel
    shape([[20,-110],[125,-60],[150,0],[60,0],[55,-45]],'#444c60');      // body and grip
    shape([[-80,-160],[-72,-164],[55,-90],[47,-84]],c);                  // light strip
  }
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
  const home = () => { appMenu(); };
  const gameMenu = () => setMenu([
    ...(game==='war' ? [['🛒 Shop',shop]] : [['⬛ Mark court',mark],['🏸 Serve',()=>serve(true)]]),
    ['🎮 Games',games],['⏹ Quit',()=>{ game = null; ball = drone = null; home(); }]]);
  const games = () => setMenu([['🔫 Light Wars',()=>start('war',true)],['🎾 Tennis',()=>start('tennis',true)],['🏸 Badminton',()=>start('badminton',true)],['⚽ Football',()=>start('football',true)],['↩ Apps',home]]);
  const shop = () => setMenu([...Object.entries(GUNS).map(([n,g])=>[`${n} ${own.includes(n)?(gun===n?'✔':'use'):'🪙'+g.cost}`,()=>{
      if(!own.includes(n)){ if(coins<g.cost) return say('Not enough coins'); earn(-g.cost); own.push(n); keep('mrGuns',own); }
      gun = n; keep('mrGun',n); say(n+' ready'); shop(); }]),['↩ Back',gameMenu]]);
  function start(name,invite){
    game = name; hp = foe = 100; me = them = 0; ball = drone = null; gameMenu();
    if(invite) send({k:'game',name});
    if(name==='war') say('Turn to aim. Tap Scope to zoom and Shoot to fire.',4000);
    else if(!court) mark(); else say('Open palm, then pinch Serve');
    if((name==='war'||name==='football') && !pose && !poseBusy) body();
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
    ball = {u:.5,v:mine?.8:.05,to:mine?0:1,du:(Math.random()-.5)*.3,sp:game==='football'?.45:game==='tennis'?.55:.42,wait:false};
    if(mine && friend()){ send({k:'ball',u:.5,du:-ball.du,sp:ball.sp}); ball.wait = true; }
  }
  window.mrData = d => {
    friendAt = performance.now();
    if(d.k==='game' && game!==d.name){ say('Your friend started '+d.name); start(d.name,false); }
    if(d.k==='hit' && game==='war'){ hp -= Math.max(0,Math.min(40,+d.dmg||0)); flash = {red:true,t:performance.now()};
      if(hp<=0){ hp = 100; them++; send({k:'down'}); say('You were knocked out'); } }
    if(d.k==='down'){ me++; foe = 100; earn(50); say('Friend knocked out! +50 coins'); }
    if(d.k==='ball' && court) ball = {u:+d.u,v:.05,to:1,du:+d.du,sp:+d.sp,wait:false};
    if(d.k==='point'){ me++; earn(10); ball = null; say('Point for you! +10 coins'); }
  };
  function shoot(x,y){
    const now = performance.now(), g = GUNS[gun]; if(now-last<g.gap) return; last = now; kick = now; flash = {x,y,c:g.c,t:now}; navigator.vibrate?.(30);
    if(drone && Math.hypot(x-drone.x,y-drone.y)<60/zoom){ drone.hp -= g.dmg; if(drone.hp<=0){ drone = null; earn(10); say('Drone down +10'); } return; }
    if(bodies.some(b=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3])){
      if(friend()){ send({k:'hit',dmg:g.dmg}); foe = Math.max(0,foe-g.dmg); } else { earn(2); say('Body hit +2',700); } }
  }
  const tap = e => { if(e.target.closest('button,input,.win')) return;
    if(marks){ marks.push([e.clientX,e.clientY]); if(marks.length===4){ const d = dir(); court = {p:marks,at:d&&[...d]}; marks = null; say('Court ready. Open palm, then pinch Serve'); } }
    };
  root.addEventListener('pointerdown',tap);

  let prev = performance.now(); const held = [false,false];
  return {
    games,
    stop(){ stopFire(); clearInterval(beat); pose?.close(); window.mrData = null; },
    frame(g,hands,toScreen,now){
      const dt = Math.min(.05,(performance.now()-prev)/1000); prev = performance.now();
      g.textAlign = 'center'; g.font = 'bold 16px sans-serif';
      scopeB.style.display = shootB.style.display = game==='war'?'block':'none';
      if(game!=='war' && zoom>1) scope(false);
      if(game!=='war') stopFire();
      if(pose && (game==='war'||game==='football') && now-poseAt>150 && video.videoWidth){ poseAt = now;
        const r = pose.detectForVideo(video,performance.now()).landmarks;
        bodies = r.map(l=>{ const p = l.filter(q=>q.visibility>.5).map(toScreen); return p.length<4?null:[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1])),[27,28,31,32].filter(i=>l[i].visibility>.5).map(i=>toScreen(l[i]))]; }).filter(Boolean); }
      if(game==='war'){
        g.lineWidth = 3; g.strokeStyle = '#f55'; for(const b of bodies) g.strokeRect(W/2+(b[0]-W/2)*zoom,H/2+(b[1]-H/2)*zoom,(b[2]-b[0])*zoom,(b[3]-b[1])*zoom);
        if(!friend()){ drone ||= {x:W*(.2+Math.random()*.6),y:H*(.2+Math.random()*.4),hp:36,a:0}; drone.a += dt*2; drone.x += Math.cos(drone.a)*2;
          g.fillStyle = '#f44'; g.beginPath(); g.arc(W/2+(drone.x-W/2)*zoom,H/2+(drone.y-H/2)*zoom,26*zoom,0,7); g.fill(); } else drone = null;
        drawGun(g,now);
      }
      if(court){ g.strokeStyle = '#6ff'; g.lineWidth = 3; g.beginPath();
        [[0,0],[1,0],[1,1],[0,1],[0,0],[0,.5],[1,.5]].forEach(([u,v],i)=>i?g.lineTo(...spot(u,v)):g.moveTo(...spot(u,v))); g.stroke(); }
      for(const m of marks||[]){ g.fillStyle = '#6ff'; g.beginPath(); g.arc(...m,8,0,7); g.fill(); }
      const bats = game==='tennis'||game==='badminton' ? hands.map((p,i)=>racket(g,p,i,now)).filter(Boolean) : [];
      if((game==='tennis'||game==='badminton') && !bats.length) g.fillText('✊ Make a fist to grab the racket',W/2,H-30);
      if(ball && court && game && game!=='war' && !ball.wait){
        ball.v += (ball.to?1:-1)*ball.sp*dt; ball.u = Math.max(0,Math.min(1,ball.u+ball.du*dt));
        const [x,y] = spot(ball.u,ball.v), lift = Math.sin(Math.max(0,Math.min(1,ball.v))*Math.PI)*H*(game==='badminton'?.3:game==='tennis'?.18:.04), r = 10+ball.v*14;
        g.fillStyle = '#0006'; g.beginPath(); g.ellipse(x,y,r,r/3,0,0,7); g.fill();
        g.font = r*2+'px sans-serif'; g.fillText({tennis:'🎾',badminton:'🏸',football:'⚽'}[game],x,y-lift+r*.7); g.font = 'bold 16px sans-serif';
        if(ball.to===1 && ball.v>.7){
          const reach = [...hands.map(p=>p[9]),...(game==='football'?bodies.flatMap(b=>b[4]):[])];
          const struck = game==='football' ? reach.some(q=>Math.hypot(q[0]-x,q[1]-(y-lift))<70)
            : bats.some(b=>b.speed>W*.6 && Math.hypot(b.head[0]-x,b.head[1]-(y-lift))<95);
          if(struck){ ball.to = 0; ball.du = (Math.random()-.5)*.5; ball.sp *= 1.04;
            if(friend()){ send({k:'ball',u:1-ball.u,du:-ball.du,sp:ball.sp}); ball.wait = true; } }
          else if(ball.v>1.1){ them++; ball = null; send({k:'point'}); say('Missed. Pinch Serve to play'); }
        } else if(ball.to===0 && ball.v<=.02){
          if(Math.random()<.8){ ball.to = 1; ball.du = (.15+Math.random()*.7-ball.u)*ball.sp; }
          else { me++; earn(10); ball = null; say('Bot missed! +10 coins'); }
        }
      }
      if(flash && now-flash.t<150){ if(flash.red){ g.fillStyle = '#f004'; g.fillRect(0,0,W,H); } else { g.strokeStyle = flash.c; g.lineWidth = 6; g.beginPath(); g.moveTo(W/2,H); g.lineTo(flash.x,flash.y); g.stroke(); } }
      g.fillStyle = '#fff';
      if(game) g.fillText(`🪙${coins}  ${friend()?'👥 friend':'🤖 solo'}  ${game==='war'?`❤️${hp} ${friend()?'vs '+foe:''}  ${me}-${them}`:`${me} - ${them}`}`,W/2,46);
      if(performance.now()<until) g.fillText(note,W/2,70,W-20);
    }
  };
};
