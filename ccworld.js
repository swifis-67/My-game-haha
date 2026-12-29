// Car City huge world: 20 x 20 km, built in 400 m tiles around the player
window.ccWorld = (cars,{THREE,pos,camera,ccHeight,ccCar,paints,sfx,remote,online})=>{
  const HALF=10000, T=400, CORE=1200, RINGS=[2500,5500,8500], tiles=new Map();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const river=x=>1900+700*Math.sin(x/1400);
  const roadDist=(x,z)=>{ const r=Math.hypot(x,z); let d=Math.min(...RINGS.map(R=>Math.abs(r-R)));
    if(Math.abs(x)>332) d=Math.min(d,Math.abs(z)); if(Math.abs(z)>345) d=Math.min(d,Math.abs(x)); return d; };
  const H=(x,z)=>{
    const out=Math.max(Math.abs(x),Math.abs(z))-CORE;
    if(out<=0) return ccHeight(x,z);
    const m=smooth((Math.hypot(x,z)-3000)/2500);
    const n=Math.sin(x/610)*Math.cos(z/530)+0.5*Math.sin((x+z)/233)+0.25*Math.cos((x-2*z)/97);
    const flat=smooth((roadDist(x,z)-30)/220)*smooth((Math.abs(z-river(x))-120)/250);
    const far=Math.max(0,n)**1.6*230*m*flat;
    const k=smooth(out/500); return ccHeight(x,z)*(1-k)+far*k;
  };
  const canvas=(draw)=>{ const c=document.createElement('canvas'); c.width=c.height=128; draw(c.getContext('2d'));
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };
  const tar=canvas(g=>{ g.fillStyle='#383b40'; g.fillRect(0,0,128,128); g.fillStyle='#eee'; g.fillRect(4,0,3,128); g.fillRect(121,0,3,128); g.fillRect(32,0,2,60); g.fillRect(95,0,2,60); g.fillStyle='#f2c230'; g.fillRect(61,0,6,128); });
  const win=canvas(g=>{ g.fillStyle='#8d8f94'; g.fillRect(0,0,128,128); for(let y=8;y<128;y+=24) for(let x=8;x<128;x+=24){ g.fillStyle=Math.random()<0.3?'#ffd98a':'#2c3e55'; g.fillRect(x,y,14,16); } });
  const ground=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95});
  const roadM=new THREE.MeshStandardMaterial({map:tar,roughness:0.75,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3});
  const houseM=new THREE.MeshStandardMaterial({map:win,roughness:0.6,metalness:0.2});
  const treeM=new THREE.MeshStandardMaterial({color:0x2e6136,flatShading:true});
  const box=new THREE.BoxGeometry(1,1,1), cone=new THREE.ConeGeometry(3,9,6);
  function make(i,j){
    const g=new THREE.Group(), x0=i*T, z0=j*T, blocks=[], points=[];
    let seed=(i*73856093^j*19349663)>>>0||1; const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const geo=new THREE.PlaneGeometry(T,T,32,32); geo.rotateX(-Math.PI/2); geo.translate(x0+T/2,0,z0+T/2);
    const p=geo.attributes.position, col=[], c=new THREE.Color();
    for(let k=0;k<p.count;k++){ const x=p.getX(k), z=p.getZ(k), h=H(x,z), water=Math.abs(z-river(x))<90&&h<2;
      p.setY(k,h); c.set(water?0x2f78b7:h>150?0xf1f4f7:h>55?0x77716a:0x5d8a45); col.push(c.r,c.g,c.b); }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo,ground));
    const ribbon=(pts)=>{ const v=[],uv=[],ix=[];
      pts.forEach(([x,z,dx,dz],k)=>{ points.push({x,z}); for(const s of [-1,1]){ const a=x-dz*s*14, b=z+dx*s*14; v.push(a,H(a,b)+0.35,b); uv.push((s+1)/2,k*0.5); }
        if(k<pts.length-1){ const q=k*2; ix.push(q,q+1,q+2,q+1,q+3,q+2); } });
      const r=new THREE.BufferGeometry(); r.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); r.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); r.setIndex(ix); r.computeVertexNormals(); g.add(new THREE.Mesh(r,roadM)); };
    const steps=[...Array(41)].map((_,k)=>k*10);
    if((j===0||j===-1) && (x0>=400||x0<=-800) && j===0) ribbon(steps.map(s=>[x0+s,0,1,0]));
    if(i===0 && (z0>=400||z0<=-800)) ribbon(steps.map(s=>[0,z0+s,0,1]));
    for(const Rr of RINGS){
      const near=Math.hypot(clamp(0,x0,x0+T),clamp(0,z0,z0+T)), farthest=Math.hypot(Math.max(Math.abs(x0),Math.abs(x0+T)),Math.max(Math.abs(z0),Math.abs(z0+T)));
      if(Rr<near||Rr>farthest) continue;
      let run=[]; const mid=Math.atan2(z0+T/2,x0+T/2), span=500/Rr;
      for(let a=mid-span;a<=mid+span;a+=10/Rr){ const x=Math.cos(a)*Rr, z=Math.sin(a)*Rr;
        if(x>=x0&&x<x0+T&&z>=z0&&z<z0+T) run.push([x,z,-Math.sin(a),Math.cos(a)]); }
      if(run.length>1) ribbon(run);
    }
    const town=Math.hypot(x0,z0)<3600, o=new THREE.Object3D();
    const homes=new THREE.InstancedMesh(box,houseM,24), trees=new THREE.InstancedMesh(cone,treeM,60); let nh=0,nt=0;
    for(let k=0;k<90;k++){ const x=x0+20+R()*(T-40), z=z0+20+R()*(T-40), h=H(x,z);
      if(roadDist(x,z)<40||Math.abs(z-river(x))<120) continue;
      if(town&&nh<24&&h<3){ const w=16+R()*16, t=10+R()*R()*70; if(blocks.some(b=>Math.abs(b.x-x)<30&&Math.abs(b.z-z)<30)) continue;
        o.position.set(x,h+t/2,z); o.scale.set(w,t,w); o.updateMatrix(); homes.setMatrixAt(nh++,o.matrix); blocks.push({x,z,w,d:w,h:t}); }
      else if(nt<60&&h<120){ o.position.set(x,h+4,z); o.scale.setScalar(0.8+R()); o.updateMatrix(); trees.setMatrixAt(nt++,o.matrix); } }
    homes.count=nh; trees.count=nt; g.add(homes,trees);
    cars.scene.add(g); cars.blocks.push(...blocks); cars.extra.push(...points);
    return {g,blocks:new Set(blocks),points:new Set(points)};
  }
  function drop(t){ cars.scene.remove(t.g); t.g.traverse(m=>{ if(m.isInstancedMesh) m.dispose(); else if(m.isMesh) m.geometry.dispose(); });
    cars.blocks=cars.blocks.filter(b=>!t.blocks.has(b)); cars.extra=cars.extra.filter(p=>!t.points.has(p)); }
  function stream(limit){ const ci=Math.floor(pos.x/T), cj=Math.floor(pos.z/T);
    for(const [k,t] of tiles){ const [i,j]=k.split(',').map(Number); if(Math.abs(i-ci)>4||Math.abs(j-cj)>4){ drop(t); tiles.delete(k); } }
    for(let d=0;d<=3;d++) for(let i=ci-d;i<=ci+d;i++) for(let j=cj-d;j<=cj+d;j++){
      const k=i+','+j; if(tiles.has(k)||(i>=-3&&i<3&&j>=-3&&j<3)||i*T<-HALF||j*T<-HALF||i*T>=HALF||j*T>=HALF) continue;
      tiles.set(k,make(i,j)); if(--limit<=0) return; } }
  const map=document.createElement('canvas'); map.width=map.height=200;
  map.style.cssText='position:fixed;right:8px;top:38%;width:110px;height:110px;border-radius:50%;pointer-events:none;z-index:5;display:none';
  document.body.append(map);
  function minimap(){ const g=map.getContext('2d'), S=200/(HALF*2), P=v=>100+v*S;
    g.fillStyle='#2f4a33'; g.fillRect(0,0,200,200); g.lineWidth=5; g.strokeStyle='#3f8fd0'; g.beginPath(); for(let x=-HALF;x<=HALF;x+=500) g.lineTo(P(x),P(river(x))); g.stroke();
    g.lineWidth=2; g.strokeStyle='#f2c230'; for(const r of RINGS){ g.beginPath(); g.arc(100,100,r*S,0,7); g.stroke(); }
    g.beginPath(); g.moveTo(0,100); g.lineTo(200,100); g.moveTo(100,0); g.lineTo(100,200); g.stroke();
    const dot=(x,z,c)=>{ g.fillStyle=c; g.beginPath(); g.arc(P(x),P(z),5,0,7); g.fill(); };
    dot(pos.x,pos.z,'#fff'); if(online()) dot(remote().x,remote().z,'#4cf'); }
  const build=cars.build, update=cars.update, leave=cars.leave; let far, shown='';
  cars.build=function(){ build.call(this); this.height=H; far ??= camera.far; camera.far=2500; camera.updateProjectionMatrix(); map.style.display='block'; };
  cars.leave=function(){ leave.call(this); map.style.display='none'; if(far){ camera.far=far; camera.updateProjectionMatrix(); far=undefined; } };
  cars.wall=function(){ for(const b of this.blocks){ const ex=b.w/2+2, ez=b.d/2+2, dx=pos.x-b.x, dz=pos.z-b.z;
      if(Math.abs(dx)>=ex||Math.abs(dz)>=ez) continue;
      if(ex-Math.abs(dx)<ez-Math.abs(dz)) pos.x=b.x+Math.sign(dx)*ex; else pos.z=b.z+Math.sign(dz)*ez;
      if(Math.abs(this.v)>10) sfx('hit'); this.v*=0.8; this.vl*=0.5; }
    pos.x=clamp(pos.x,-HALF+20,HALF-20); pos.z=clamp(pos.z,-HALF+20,HALF-20); };
  cars.update=function(dt){ stream(2); update.call(this,dt);
    const s=this.sun; if(s){ s.position.set(pos.x+60,pos.y+70,pos.z+40); s.target.position.copy(pos); s.target.updateMatrixWorld(); }
    if(online()){ const r=remote(), key=(r.cp||0)+':'+(r.cc??1);
      if(key!==shown){ shown=key; this.friend.clear(); this.friend.add(ccCar(paints[r.cc??1],r.cp||0,this.env)); } }
    minimap(); };
};
