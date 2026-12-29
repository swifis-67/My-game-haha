import {randomInt} from 'node:crypto';
const rooms=new Map();
const send=(p,d)=>{if(p.readyState===1)p.send(JSON.stringify(d))};
const speed={Spike:1180,Dive:2000,Bump:2150,Swing:1570,Serve:1950};
export function volleyRoom(ws){
 let room;
 const broadcast=d=>room.players.forEach(p=>send(p,d));
 function flight(receiver,move='Serve',x=.5,delay=0){
  clearTimeout(room.timer);
  const duration=speed[move],id=++room.id;
  Object.assign(room,{receiver,start:performance.now()+delay,duration});
  broadcast({k:'flight',id,receiver,move,x,duration,delay,score:room.score});
  room.timer=setTimeout(()=>{
   const winner=1-receiver;
   if(++room.score[winner]===7){room.done=true;broadcast({k:'over',score:room.score});return}
   flight(receiver,'Serve',.25+Math.random()*.5,1300);
  },duration+delay+230);
 }
 ws.on('message',raw=>{
  if(raw.length>256)return;
  let d;try{d=JSON.parse(raw)}catch{return}
  if(!room){
   if(d?.k==='create'){
    let code;do{code=String(randomInt(100000,1000000))}while(rooms.has(code));
    room={code,players:[ws],score:[0,0],id:0};rooms.set(code,room);send(ws,{k:'seat',seat:0,code});
   }else if(d?.k==='join'){
    const found=rooms.get(d.code);if(!found||found.players.length!==1)return send(ws,{k:'error'});
    room=found;room.players.push(ws);send(ws,{k:'seat',seat:1});flight(0,'Serve',.5,3000);
   }return;
  }
  if(room.done||d?.k!=='hit'||d.id!==room.id||room.players[room.receiver]!==ws||!['Spike','Dive','Bump','Swing'].includes(d.move)||!Number.isFinite(d.x))return;
  const elapsed=performance.now()-room.start;
  if(elapsed<room.duration*.49||elapsed>room.duration+230)return;
  flight(1-room.receiver,d.move,Math.max(.19,Math.min(.81,1-d.x)));
 });
 ws.on('close',()=>{if(!room||rooms.get(room.code)!==room)return;clearTimeout(room.timer);rooms.delete(room.code);room.done=true;broadcast({k:'left'});room.players.forEach(p=>p.close())});
}
