export function rally({game,mode,code,pose,video,canvas,project,score,status}){
 const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height,U=Math.min(H,W*1.35),tennis=game==='tennis',touch=mode==='touch',online=['join','create'].includes(mode);
 const gold='#ffda35',white='#fff',navy='#0b101c';
 let socket,seat,flight,ball,hands=[],sample=-1,last=0,points=0,best=0,note='',until=0,ended=false;
 const message=(s,ms=950)=>{note=s;until=performance.now()+ms};
 function finish(s){ended=true;flight=null;status.textContent=s;Motion.release(video);pose?.close();socket?.close()}
 const tally=a=>score.textContent=online?`YOU ${a[seat]}   :   ${a[1-seat]} RIVAL`:`RALLY ${points}   /   BEST ${best}`;
 function feed(delay=900){flight={start:performance.now()+delay,duration:tennis?1750:2100,x:points===0?.5:.24+Math.random()*.52,incoming:true};tally()}
 if(online){
  status.textContent='Connecting…';socket=new WebSocket(location.origin.replace(/^http/,'ws'),'volley');
  socket.onopen=()=>socket.send(JSON.stringify({k:mode,code}));
  socket.onclose=()=>{if(!ended)finish('Connection lost. Leave to retry.')};
  socket.onmessage=e=>{
   const d=JSON.parse(e.data);if(ended)return;
   if(d.k==='error')finish('Room not found or full. Leave to try again.');
   if(d.k==='seat'){seat=d.seat;if(!seat)status.textContent='Room '+d.code+' · Waiting for a friend'}
   if(d.k==='flight'){tally(d.score);flight={...d,start:performance.now()+d.delay,incoming:d.receiver===seat};if(d.delay)message('Get ready',d.delay);else message(d.move,420)}
   if(d.k==='over'){tally(d.score);finish(d.score[seat]===7?'You won!':'Rival wins')}
   if(d.k==='left')finish('Your rival left');
  };
 }else feed(1500);
 const dot=(x,y,r,color)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill()};
 function line(x,y,a,b,c,width){g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=width;g.stroke()}
 function hit(p,move){
  if(!move||!flight?.incoming||flight.sent||!ball||ball.t<.51||ball.t>1.04)return;
  const dx=p.x-p.px,dy=p.y-p.py,k=Math.max(0,Math.min(1,((ball.x-p.px)*dx+(ball.y-p.py)*dy)/(dx*dx+dy*dy||1)));
  if(Math.hypot(ball.x-p.px-k*dx,ball.y-p.py-k*dy)>ball.r+U*(tennis?.17:move==='Dive'?.21:.135))return;
  const x=Math.max(.18,Math.min(.82,.5+p.vx*.13));
  if(online){if(socket.readyState!==1)return;socket.send(JSON.stringify({k:'hit',move,id:flight.id,x}));flight.sent=true}
  else{points++;best=Math.max(points,best);tally();flight={start:performance.now(),duration:move==='Spike'?460:780,x,incoming:false,from:ball}}
  message(move+'!');navigator.vibrate?.(22);
 }
 if(touch){let prev;
  canvas.parentElement.onpointerdown=e=>{prev={x:e.clientX,y:e.clientY,t:e.timeStamp}};
  canvas.parentElement.onpointermove=e=>{if(!prev||!e.buttons)return;const x=e.clientX,y=e.clientY,dt=Math.max(.016,(e.timeStamp-prev.t)/1000),vx=(x-prev.x)/dt/U,vy=(y-prev.y)/dt/U;
   const p={x,y,px:prev.x,py:prev.y,vx,vy,t:e.timeStamp};hands=[p];if(Math.hypot(vx,vy)>.25)hit(p,tennis?'Swing':vy>.6?'Spike':vy<-.6?'Bump':y>.57*H?'Dive':'Swing');prev=p};
 }
 function track(now){
  if(!pose||video.readyState<2||sample===video.currentTime||now-last<30)return;
  sample=video.currentTime;last=now;
  const lm=pose.detectForVideo(video,now).landmarks[0],joint=i=>Motion.point(lm,[i],project,null,now,U);
  hands=[15,16].map((i,n)=>Motion.point(lm,[i,i+4,i+2],project,hands[n],now,U));
  hands.forEach((p,n)=>{if(!p||p.fresh)return;const move=tennis?(p.sp>.48?'Swing':null):Motion.gesture(p,hands[1-n],joint(11+n),joint(23+n),U);hit(p,move)});
 }
 function drawBall(t){
  const f=flight,a=f.incoming?t:1-t,from=f.from;
  const x=from?from.x+(W*f.x-from.x)*t:W*(f.incoming?.5+(f.x-.5)*a:.5+(.5-f.x)*t);
  const y=from?from.y+(.34*H-from.y)*t-H*.2*Math.sin(t*Math.PI):H*(.34+.4*a-(tennis?.13:.23)*Math.sin(a*Math.PI));
  const r=U*(.017+.037*a)*(tennis?.65:1);ball={t,x,y,r};
  g.save();g.translate(x,y);g.rotate(t*6);dot(0,0,r+2,navy);dot(0,0,r,gold);g.clip();g.strokeStyle=tennis?white:'#1256c4';g.lineWidth=r*(tennis?.14:.38);
  for(let n=0;n<(tennis?2:3);n++){g.rotate(Math.PI*2/(tennis?2:3));g.beginPath();g.arc(r*1.24,0,r,-1.6,1.6);g.stroke()}
  g.restore();
 }
 function frame(now){
  if(ended)return;
  g.clearRect(0,0,W,H);ball=null;
  const net=H*(tennis?.62:.46);g.fillStyle='#0b101c55';g.fillRect(0,net,W,H*.1);
  for(let x=0;x<W;x+=18)line(x,net,x,net+.1*H,'#ffffff55',1);
  for(let j=0;j<=4;j++)line(0,net+.025*H*j,W,net+.025*H*j,white,j?1:4);
  if(flight){const t=(now-flight.start)/flight.duration;
   if(t>=0&&t<=1.04)drawBall(t);
   if(t>1.04&&!online){if(flight.incoming){points=0;message('Miss · Try again')}feed(850)}
   status.textContent=now<until?note:!flight.incoming?'Rival’s turn':t<0?'Get ready':!touch&&!hands.some(Boolean)?'Step back so your hands are visible':touch?'Swipe through the ball':tennis?'Swing through the ball':'Swing, dive, spike or bump';
  }
  try{track(now)}catch{finish('Tracking interrupted. Leave and retry.');return}
  for(const p of hands){if(!p||now-p.t>180)continue;
   if(tennis){line(p.x,p.y,p.x,p.y-U*.09,navy,8);g.beginPath();g.ellipse(p.x,p.y-.13*U,.059*U,.084*U,0,0,7);g.strokeStyle=gold;g.lineWidth=5;g.stroke();for(let i=-2;i<=2;i++)line(p.x+i*.018*U,p.y-.19*U,p.x+i*.018*U,p.y-.07*U,white,1)}
   dot(p.x,p.y,11,navy);dot(p.x,p.y,8,gold);
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
