// Game server: serves the files and runs WebSocket rooms (2 players)
import http from 'http'; import fs from 'fs'; import path from 'path';
import {fileURLToPath} from 'url'; import {WebSocketServer} from 'ws';
const root = path.dirname(fileURLToPath(import.meta.url));
const types = {'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.css':'text/css','.webmanifest':'application/manifest+json'};
const meta = new Map();                    // public rooms, by code
const web = http.createServer((q,r)=>{
  if(q.url.startsWith('/api/rooms')){
    r.writeHead(200,{'content-type':'application/json','access-control-allow-origin':'*','cache-control':'no-store'});
    return r.end(JSON.stringify([...meta].filter(([code])=>rooms.get(code)?.length===1).map(([code,name])=>({code,name}))));
  }
  if(q.url.startsWith('/api/yt?')){                       // YouTube search: the key stays on the server
    const reply = (code,d)=>{ r.writeHead(code,{'content-type':'application/json'}); r.end(JSON.stringify(d)); };
    if(!process.env.YT_KEY) return reply(500,{error:'Add YT_KEY in Render settings'});
    const u = new URLSearchParams({part:'snippet',type:'video',videoEmbeddable:'true',safeSearch:'strict',maxResults:'8',q:(new URLSearchParams(q.url.split('?')[1]).get('q')||'').slice(0,80),key:process.env.YT_KEY});
    return void fetch('https://www.googleapis.com/youtube/v3/search?'+u).then(x=>x.json()).then(d=>d.items
      ? reply(200,{items:d.items.map(i=>({id:i.id.videoId,title:i.snippet.title,thumb:i.snippet.thumbnails.default.url}))})
      : reply(502,{error:d.error?.errors?.[0]?.reason||'YouTube error'})).catch(()=>reply(502,{error:'YouTube not reachable'}));
  }
  let p; try{ p = decodeURIComponent(q.url.split('?')[0]); }catch{ p = '/'; }
  const f = path.join(root, p==='/'?'index.html':p);
  if(!f.startsWith(root+path.sep) || /server\.js|package|node_modules|[\\/]\./.test(f.slice(root.length))) return r.writeHead(404).end();
  fs.readFile(f,(e,d)=>{ if(e) return r.writeHead(404).end(); r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}); r.end(d); });
});
const rooms = new Map(), now = () => performance.now();
const send = (ws,d) => ws?.readyState===1 && ws.send(JSON.stringify(d));
const num = v => Number.isFinite(v);
const dubs = new Map();                    // Dub Stage rooms (up to 8 players)
let dubId = 0;
const roster = list => list.forEach(x=>send(x,{k:'dub',t:'roster',list:list.map(p=>({id:p.id,name:p.name}))}));
function dub(ws,d){
  if(d.t==='join'){
    if(ws.dub || !/^\d{6}$/.test(d.code)) return;
    const list = dubs.get(d.code) || []; if(list.length>=8) return ws.close();
    ws.dub = d.code; ws.id = ++dubId; ws.name = String(d.name).slice(0,12); list.push(ws); dubs.set(d.code,list);
    send(ws,{t:'welcome',id:ws.id}); return roster(list);
  }
  for(const x of dubs.get(ws.dub)||[]) if(x!==ws && (!d.to || d.to===x.id)) send(x,{...d,from:ws.id});
}
function dubLeave(ws){
  const list = (dubs.get(ws.dub)||[]).filter(x=>x!==ws);
  if(list.length){ dubs.set(ws.dub,list); roster(list); } else dubs.delete(ws.dub);
}
function rewind(h,t){                      // where a player was at server time t
  for(let i=h.length-1;i>0;i--){ const a = h[i-1], b = h[i];
    if(a.st<=t){ const k = Math.min(1,(t-a.st)/(b.st-a.st||1)); return {...b,x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k}; } }
  return h[0];
}
new WebSocketServer({server:web,maxPayload:65536}).on('connection',ws=>{
  let room = null; ws.hist = [];
  const other = () => rooms.get(room)?.find(x=>x!==ws);
  ws.on('message',raw=>{
    let d; try{ d = JSON.parse(raw); }catch{ return; }
    if(!d || typeof d!=='object') return;
    if(d.k==='dub') return dub(ws,d);
    if(d.k==='ping') return send(ws,{k:'pong',c:d.c,s:now()});
    if(d.k==='join'){
      if(room || !/^\d{6}$/.test(d.code)) return;
      const key = (d.arena===true?'A':d.legs===true?'L':'')+d.code, list = rooms.get(key) || [];
      if(list.length>1) return send(ws,{k:'full'});
      list.push(ws); rooms.set(key,list); room = key;
      if(d.pub===true && key===d.code && list.length===1){ ws.host = true; meta.set(key,String(d.name||'Player').slice(0,16)); }
      if(list.length===2) for(const x of list) send(x,{k:'ready'});
      return;
    }
    if(!room) return;
    if(d.type==='state'){
      const t = now(), last = ws.hist.at(-1);
      if(![d.x,d.y,d.z].every(num)) return;
      if(last && last.place===d.place && last.game===d.game){
        const dist = Math.hypot(d.x-last.x,d.y-last.y,d.z-last.z);
        // impossible speed: send the player back. Very big jumps count as respawns.
        if(dist>80*(t-last.st)/1000+4 && dist<30) return send(ws,{k:'fix',x:last.x,y:last.y,z:last.z});
      }
      d.st = t; ws.hist.push(d); if(ws.hist.length>40) ws.hist.shift();
    }
    if(d.t==='hit' && d.dmg===undefined) return;
    if(d.t==='shot'){                       // lag compensation
      const o = other(); if(!o?.hist.length || ![d.at,d.max,d.dmg,...(d.o||[]),...(d.d||[])].every(num)) return;
      const t = now(); if(t-(ws.lastShot||0)<80) return; ws.lastShot = t;
      const p = rewind(o.hist,Math.max(t-400,Math.min(t,d.at)));
      const v = [p.x-d.o[0], p.y-0.6-d.o[1], p.z-d.o[2]];
      const along = v[0]*d.d[0]+v[1]*d.d[1]+v[2]*d.d[2];
      if(along>0 && along<d.max+1.5 && Math.hypot(...v.map((c,i)=>c-d.d[i]*along))<1.2) send(o,{t:'hit',dmg:Math.max(0,Math.min(100,d.dmg))});
      return;
    }
    send(other(),d);
  });
  ws.on('close',()=>{
    if(ws.dub) return dubLeave(ws);
    if(!room) return; if(ws.host) meta.delete(room); const list = (rooms.get(room)||[]).filter(x=>x!==ws);
    if(list.length){ rooms.set(room,list); send(list[0],{k:'left'}); list[0].hist = []; } else rooms.delete(room);
  });
});
web.listen(process.env.PORT||3000,()=>console.log('Game on port '+(process.env.PORT||3000)));
