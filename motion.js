window.Motion=(()=>{
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 function release(v){v.srcObject?.getTracks().forEach(t=>t.stop());v.srcObject=null}
 async function camera(v,front=true){
  const md=navigator.mediaDevices,side=front?'user':'environment';
  if(!md?.getUserMedia)throw Error('Open in an HTTPS browser with camera access');
  const devices=await md.enumerateDevices().catch(()=>[]);
  const wanted=devices.find(d=>d.kind==='videoinput'&&d.deviceId&&(front?/front|user|facetime/i:/back|rear|environment/i).test(d.label));
  if(v.srcObject){release(v);await pause(280)}
  let error;
  for(const spec of [{facingMode:{exact:side}},...(wanted?[{deviceId:{exact:wanted.deviceId}}]:[]),{facingMode:{ideal:side}}]){
   try{
    v.muted=true;v.playsInline=true;
    v.srcObject=await md.getUserMedia({video:{...spec,width:{ideal:960},frameRate:{ideal:30}},audio:false});
    const track=v.srcObject.getVideoTracks()[0], actual=track.getSettings().facingMode;
    if(actual?actual!==side:(front?/rear|back camera|environment/i:/front|facetime/i).test(track.label))throw Error('Requested camera unavailable');
    await Promise.race([v.play(),pause(4500).then(()=>{throw Error('Camera timed out')})]);
    if(!v.videoWidth||track.readyState==='ended')throw Error('No video');
    v.style.transform=front?'scaleX(-1)':'';return;
   }catch(e){release(v);error=e;if(e.name==='NotAllowedError')throw Error('Allow camera access and retry');await pause(320)}
  }throw error;
 }
 async function model(){
  const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const M=await import(base+'/vision_bundle.mjs'),files=await M.FilesetResolver.forVisionTasks(base+'/wasm');
  const make=delegate=>M.PoseLandmarker.createFromOptions(files,{baseOptions:{delegate,modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.42,minPosePresenceConfidence:.43,minTrackingConfidence:.45});
  return make('GPU').catch(()=>make('CPU'));
 }
 function point(l,ids,project,old,t,unit){
  let x=0,y=0,total=0;
  ids.forEach((id,i)=>{const p=l?.[id];if(!p||p.visibility<.38||!(p.x>=0&&p.y>=0&&p.x<=1&&p.y<=1))return;
   const w=(p.visibility??1)**2*[1,.65,.48][i],q=project(p);x+=w*q[0];y+=w*q[1];total+=w});
  if(!total)return null;
  x/=total;y/=total;
  const dt=old?(t-old.t)/1000:0,dist=old?Math.hypot(x-old.x,y-old.y)/unit:0;
  if(!old||dt>.18||dt<=0||dist>.46||dist/dt>7)return {x,y,t,sp:0,vx:0,vy:0,fresh:true};
  const k=1-Math.exp(-dt*(14+Math.min(50,dist*700)));
  x=old.x+k*(x-old.x);y=old.y+k*(y-old.y);
  const vx=(x-old.x)/dt/unit,vy=(y-old.y)/dt/unit;
  return {x,y,t,vx,vy,sp:Math.hypot(vx,vy),px:old.x,py:old.y};
 }
 function gesture(p,other,shoulder,hip,u){
  if(!p||p.sp<.36||!shoulder)return;
  if(p.py<shoulder.y+.03*u&&p.vy>.52)return 'Spike';
  if(hip&&p.y>hip.y-.035*u&&Math.abs(p.vx)>.42&&Math.abs(p.x-hip.x)>.12*u)return 'Dive';
  if(other&&Math.hypot(other.x-p.x,other.y-p.y)<.16*u&&other.vy<-.1&&p.vy<-.24)return 'Bump';
  if(p.sp>.5)return 'Swing';
 }
 return {camera,release,model,point,gesture};
})();
