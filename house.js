import {rally} from './rally.js';
const $=q=>document.querySelector(q),modal=$('dialog'),section=$('section'),court=$('#court'),video=$('video'),canvas=$('canvas');
const instructions={football:'Stand your phone upright, 2–3 metres away. Keep both feet in view. Lift a foot or knee to juggle. Use the rear camera to place a goal.',tennis:'Swing either arm across the ball as it reaches you. Your wrist moves the racket. For the original room editor, choose AR court.',volleyball:'Swing across the ball, chop down from overhead to spike, or lift both hands together to bump. For a dive, reach low to one side. Stay on your feet.'};
function panel(title,text){$('h2').textContent=title;section.innerHTML='';const p=document.createElement('p');p.textContent=text;section.append(p);modal.showModal()}
function option(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;section.append(b)}
function choose(game){
 panel(game,instructions[game]);
 option('Practice',()=>start(game));
 if(game==='volleyball')option('1v1',()=>{
  panel('1v1','First to 7 wins. Create a room and share its code, or enter a friend’s code. Both players need a camera.');
  option('Create room',()=>start(game,'create'));
  const input=document.createElement('input');input.placeholder='6-digit code';input.setAttribute('aria-label','Room code');input.inputMode='numeric';input.maxLength=6;section.append(input);
  option('Join room',()=>{if(!/^\d{6}$/.test(input.value)){input.setCustomValidity('Enter six digits');input.reportValidity();return}start(game,'join',input.value)});input.oninput=()=>input.setCustomValidity('');
 });else option(game==='football'?'Match':'AR court',()=>location.href='horror.html?game='+game);
 if(game!=='football')option('Touch practice',()=>start(game,'touch'));
}
$('#help').onclick=()=>{panel('How to play','Choose a sport, then Practice. Allow the camera in an HTTPS browser. Prop up your device and clear space around you. Camera tracking runs on your device.');for(const k in instructions)option(k.toUpperCase(),()=>choose(k))};
$('#close').onclick=()=>modal.close();
document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>choose(b.dataset.game));
const initial=new URLSearchParams(location.search).get('game');if(Object.hasOwn(instructions,initial))choose(initial);
const exit=()=>{Motion.release(video);location.replace('house.html')};$('#leave').onclick=exit;
addEventListener('pagehide',()=>Motion.release(video));
async function start(game,mode='practice',code){
 modal.close();court.hidden=false;$('#score').textContent=game.toUpperCase();$('output').textContent='Starting camera…';
 const W=canvas.width=innerWidth,H=canvas.height=innerHeight;
 const project=q=>{const w=video.videoWidth,h=video.videoHeight,s=Math.max(W/w,H/h);return [W/2+(q.x-.5)*w*s*(window.mrMirror?-1:1),H/2+(q.y-.5)*h*s]};
 try{
  if(game==='football'){
   await Motion.camera(video); window.mrMirror=true;
   $('output').textContent='Loading practice…';
   const practice=await MRPractice({root:court,W,H,video,dir:()=>null,onExit:exit});
   court.classList.add('football');const g=canvas.getContext('2d');
   function frame(t){g.clearRect(0,0,W,H);practice.frame(g,[],project,t);requestAnimationFrame(frame)}requestAnimationFrame(frame);
   await practice.juggle();return;
  }
  let pose;
  if(mode!=='touch'){await Motion.camera(video);window.mrMirror=true;$('output').textContent='Loading body tracking…';pose=await Motion.model()}
  rally({game,mode,code,pose,video,canvas,project,score:$('#score'),status:$('output')});
 }catch(e){Motion.release(video);court.hidden=true;panel('Setup issue',e.message+'. Check camera permission and internet access.');option('Try again',()=>start(game,mode,code));if(game!=='football')option('Touch practice',()=>start(game,'touch'))}
}
