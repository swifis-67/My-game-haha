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
    sock.onopen = ()=>{ conn.send({k:'join',code}); ping(); timer = setInterval(()=>{ N.rtt *= 1.2; ping(); },2000); };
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
