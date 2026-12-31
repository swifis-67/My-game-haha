// WebSocket client: clock sync, interpolation. Behaves like the old PeerJS connection.
window.Net = (()=>{
  const N = {on:false,offset:0,rtt:1e9,buf:[],fix:null,DELAY:100};
  let ws, timer;
  N.serverNow = () => performance.now()+N.offset;
  N.viewTime = () => N.serverNow()-N.DELAY;
  N.connect = (url,code,name)=>{
    ws?.close(); clearInterval(timer);
    const h = {}, emit = (e,a) => h[e]?.(a);
    const conn = {open:false,peer:'Friend',on:(e,f)=>h[e]=f,
      send:d=>ws.readyState===1 && ws.send(JSON.stringify(d)), close:()=>ws.close(),
      dataChannel:{get bufferedAmount(){ return ws.bufferedAmount; }}};
    const sock = ws = new WebSocket(url); N.on = true; N.buf = []; N.rtt = 1e9;
    const ping = () => conn.send({k:'ping',c:performance.now()});
    sock.onopen = ()=>{ conn.send({k:'join',code,...N.meta}); ping(); timer = setInterval(()=>{ N.rtt *= 1.2; ping(); },2000); };
    sock.onmessage = e=>{
      const d = JSON.parse(e.data);
      if(d.k==='pong'){ const t = performance.now(), rtt = t-d.c; if(rtt<=N.rtt){ N.rtt = rtt; N.offset = d.s+rtt/2-t; } return; }
      if(d.k==='ready'){ conn.open = true; return emit('open'); }
      if(d.k==='left'){ conn.open = false; N.buf = []; return emit('close'); }
      if(d.k==='full') return emit('error',new Error('Room is full'));
      if(d.k==='fix'){ N.fix = d; return; }
      if(d.type==='state'){ N.buf.push(d); if(N.buf.length>30) N.buf.shift(); }
      emit('data',d);
    };
    sock.onerror = ()=>emit('error',new Error('Server not reachable'));
    sock.onclose = ()=>{ if(sock!==ws) return; clearInterval(timer); conn.open = false; emit('close'); };
    return conn;
  };
  const mix = (a,b,k,key) => {
    if(typeof b==='number' && typeof a==='number'){
      if(key==='yaw') return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
      return a+(b-a)*k;
    }
    if(!a || !b || typeof b!=='object') return b;
    const out = Array.isArray(b) ? [] : {};
    for(const i in b) out[i] = mix(a[i],b[i],k,i);
    return out;
  };
  N.sample = ()=>{
    const t = N.viewTime(), B = N.buf;
    for(let i=B.length-1;i>0;i--){ const a = B[i-1], b = B[i];
      if(a.st<=t) return a.place===b.place && a.game===b.game ? mix(a,b,Math.min(1,(t-a.st)/(b.st-a.st||1))) : b; }
    return B[0];
  };
  return N;
})();
// body pose from 3D landmarks, measured against your own shoulders (works whichever way you face)
window.poseInfo = w => {
  const P = i => ({x:w[i].x,y:-w[i].y,z:-w[i].z}), see = i => (w[i].visibility??1)>0.5;
  const R = {x:P(12).x-P(11).x,z:P(12).z-P(11).z}, n = Math.hypot(R.x,R.z)||1; R.x /= n; R.z /= n;
  const arms = [[12,16],[11,15]].map(([s,h])=>{          // right, left: sideways, up, forward
    if(!see(h)) return null; const a = P(s), b = P(h), x = b.x-a.x, z = b.z-a.z;
    return [x*R.x+z*R.z, b.y-a.y, x*R.z-z*R.x].map(v=>+v.toFixed(2));
  });
  const up = i => !!arms[i] && arms[i][1]>0.15, legs = see(27)&&see(28), l = P(27), r = P(28);
  const feet = [[24,28],[23,27]].map(([h,a])=>{ if(!see(a)) return null; const p = P(h), q = P(a); return [(q.x-p.x)*R.x+(q.z-p.z)*R.z, q.y-p.y].map(v=>+v.toFixed(2)); });
  const el = [[12,14],[11,13]].map(([s,e])=>{ if(!see(e)) return null; const a = P(s), b = P(e), x = b.x-a.x, z = b.z-a.z; return [x*R.x+z*R.z, b.y-a.y, x*R.z-z*R.x].map(v=>+v.toFixed(2)); });
  return {arms, el, feet, f:{
    ra:up(0), la:up(1),
    out: arms.every((a,i)=>a && (i?-a[0]:a[0])>0.38 && Math.abs(a[1])<0.22),
    ll: legs && l.y-r.y>0.18, rl: legs && r.y-l.y>0.18,
    thin: legs && Math.hypot(l.x-r.x,l.z-r.z)<0.25 && arms.every(a=>a && a[1]<-0.3 && Math.abs(a[0])<0.25),
    duck: see(25) && P(23).y-P(25).y<0.25 }};
};
