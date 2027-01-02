// Car City's own textures and car shapes, copied for the three new games
window.CC=(()=>{
const pick=a=>a[Math.random()*a.length|0];
function ccSpeckle(g,w,h,colors,n,size){ for(let i=0;i<n;i++){ g.fillStyle = pick(colors); g.fillRect(Math.random()*w,Math.random()*h,size,size); } }
  function paintParts(parts){ const P_=[], N=[], C_=[]; for(const [g0,hex] of parts){ const g=g0.index?g0.toNonIndexed():g0, c=new THREE.Color(hex), p=g.attributes.position.array, n=g.attributes.normal.array;
      for(let k=0;k<p.length;k++){ P_.push(p[k]); N.push(n[k]); } for(let k=0;k<p.length;k+=3) C_.push(c.r,c.g,c.b); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P_,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C_,3)); return g; }
  const solid=(w,h,d,x,y,z,c)=>[new THREE.BoxGeometry(w,h,d).translate(x,y,z),c];
  const STYLE=[['Sedan',4.6,1.45,0.9,[-0.3,-0.17,0.08,0.24]],['Hatch',4.0,1.5,0.92,[-0.47,-0.38,0.08,0.27]],['SUV',4.7,1.8,1.08,[-0.47,-0.43,0.08,0.23]],['Sport',4.4,1.25,0.8,[-0.27,-0.1,0.02,0.22]],['Pickup',5.3,1.85,1.08,[-0.1,-0.07,0.14,0.27]],['Van',5.0,2.0,1.1,[-0.48,-0.45,0.24,0.38]]];
  const prism=(pts,w,b)=>{ const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1]))); return new THREE.ExtrudeGeometry(sh,{depth:w-2*b,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2}).translate(0,0,b-w/2).rotateY(-Math.PI/2); };
  const wheelG=()=>paintParts([[new THREE.CylinderGeometry(0.34,0.34,0.24,14).rotateZ(Math.PI/2),0x1c1c1f],[new THREE.CylinderGeometry(0.2,0.2,0.26,8).rotateZ(Math.PI/2),0xcfd3d8],[new THREE.BoxGeometry(0.28,0.34,0.06),0x55585e]]);
  const made={};
  function shape(t,col,noWheels){ const key=t+':'+col+':'+!!noWheels; if(made[key]) return made[key]; const [,L,h,belt,c]=STYLE[t], X=v=>v*L;
    const arch=cx=>Array.from({length:7},(_,i)=>{ const a=Math.PI*(1-i/6); return [cx+0.42*Math.cos(a),0.34+0.42*Math.sin(a)]; }),
      parts=[[prism([[X(-0.5),0.4],...arch(X(-0.31)),...arch(X(0.31)),[X(0.48),0.36],[X(0.5),0.55],[X(0.47),0.72],[X(0.3),belt-0.05],[X(0.18),belt],[X(-0.47),belt],[X(-0.5),belt-0.18]],1.82,0.1),col],
      [prism([[X(c[0]),belt],[X(c[3]),belt],[X(c[2]),h-0.07],[(X(c[1])+X(c[2]))/2,h-0.02],[X(c[1]),h-0.07]],1.66,0.08),0x2b3a4a],[prism([[X(c[1])-0.03,h-0.1],[X(c[2])+0.03,h-0.1],[X(c[2])-0.1,h],[X(c[1])+0.1,h]],1.62,0.04),col]];
    for(const x of [-0.6,0.6]) parts.push(solid(0.4,0.12,0.06,x,0.68,L/2-0.07,0xfff2c0),solid(0.4,0.12,0.06,x,belt-0.16,-L/2,0xd9261c),solid(0.18,0.12,0.2,x*1.6,belt+0.05,X(c[3])-0.15,col));
    if(t===3) parts.push(solid(1.7,0.07,0.3,0,belt+0.22,-L/2+0.2,col),solid(0.08,0.22,0.1,-0.6,belt+0.1,-L/2+0.2,col),solid(0.08,0.22,0.1,0.6,belt+0.1,-L/2+0.2,col));
    if(t===4) for(const x of [-0.84,0.84]) parts.push(solid(0.1,0.22,L*0.36,x,belt+0.08,-L*0.3,col));
    if(!noWheels) for(const x of [-0.82,0.82]) for(const z of [-0.31,0.31]) parts.push([wheelG().translate(x,0.34,X(z)),null]);
    const flat=[]; for(const [g,hex] of parts){ if(hex!==null){ flat.push(paintParts([[g,hex]])); } else flat.push(g); }
    const out=new THREE.BufferGeometry(); for(const n of ['position','normal','color']) out.setAttribute(n,new THREE.Float32BufferAttribute(flat.flatMap(g=>Array.from(g.attributes[n].array)),3)); return made[key]=out; }
let carM;
  function model(t,col){ carM??=new THREE.MeshLambertMaterial({vertexColors:true}); const g=new THREE.Group(), L=STYLE[t][1]; g.userData={spins:[],fronts:[]}; g.add(new THREE.Mesh(shape(t,col,true),carM));
    for(const x of [-0.82,0.82]) for(const z of [0.31,-0.31]){ const turn=new THREE.Group(), w=new THREE.Mesh(wheelG(),carM); turn.position.set(x,0.34,z*L); turn.add(w); g.add(turn); g.userData.spins.push(w); if(z>0) g.userData.fronts.push(turn); } return g; }
function tex(kind,color){const c=document.createElement('canvas');c.width=c.height=256;({
    grass:(g,w,h)=>{ g.fillStyle = '#56763a'; g.fillRect(0,0,w,h); ccSpeckle(g,w,h,['#4a6a30','#628644','#6f8f48','#45602c'],5000,3); },
    asphalt:(g,w,h)=>{ g.fillStyle = '#3a3d42'; g.fillRect(0,0,w,h); ccSpeckle(g,w,h,['#33363a','#43464b','#4c4f54','#2e3135'],4000,3); },
    walk:(g,w,h)=>{ g.fillStyle = '#a8a49b'; g.fillRect(0,0,w,h); ccSpeckle(g,w,h,['#9b978e','#b5b1a8'],1200,2); g.strokeStyle = '#86827a'; g.lineWidth = 3; for(const x of [0,128]) for(const y of [0,128]) g.strokeRect(x,y,128,128); },
    bark:(g,w,h)=>{ g.fillStyle = '#5b4330'; g.fillRect(0,0,w,h); for(let i=0;i<180;i++){ g.fillStyle = i%2?'#47331f':'#6e5440'; g.fillRect(Math.random()*w,Math.random()*h,6,30); } },
    facade:(g,w,h)=>{ g.fillStyle = color; g.fillRect(0,0,w,h); ccSpeckle(g,w,h,['rgba(0,0,0,0.08)','rgba(255,255,255,0.06)'],1200,4);
      for(let y=0;y<4;y++) for(let x=0;x<4;x++){ g.fillStyle = '#20262c'; g.fillRect(x*64+12,y*64+10,40,44); g.fillStyle = Math.random()<0.2?'#f4d28a':'#7fa6bf'; g.fillRect(x*64+15,y*64+13,34,38); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x*64+15,y*64+13,12,38); g.fillStyle = '#d9d6ce'; g.fillRect(x*64+10,y*64+54,44,4); } }
  })[kind](c.getContext('2d'),256,256);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const T={};const get=(k,c)=>T[k+c]||=tex(k,c);
const car=(type,color)=>{const g=new THREE.Group(),m=model(type,color);m.rotation.y=Math.PI;g.add(m);const s=m.userData.spins;g.wheels=[s[2],s[0],s[3],s[1]];return g};
function skin(root,map){root.traverse(o=>{if(!o.isMesh||!o.material.color||o.material.map)return;const e=map[o.material.color.getHex()];if(!e)return;const [kind,tint]=e,geo=o.geometry;
 if(kind!=='facade'){const p=geo.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push((p.getX(i)+o.position.x)/8,(p.getZ(i)+o.position.z)/8);geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))}
 o.material.map=get(kind,'#'+o.material.color.getHexString());if(!tint)o.material.color.set(0xffffff);o.material.needsUpdate=true})}
  const REST=[[0,1.68],[-0.2,1.43],[0.2,1.43],[-0.11,0.94],[0.11,0.94],[-0.28,1.14],[-0.31,0.86],[0.28,1.14],[0.31,0.86],[-0.12,0.52],[-0.12,0.08],[0.12,0.52],[0.12,0.08]];
  const V3=()=>new THREE.Vector3(), UP=new THREE.Vector3(0,1,0), X_=V3(), Y_=V3(), Z_=V3(), mx=new THREE.Matrix4();
  let G_;
  function person(n){ G_??={limb:new THREE.CylinderGeometry(0.8,1,1,8),ball:new THREE.SphereGeometry(1,10,8),hair:new THREE.SphereGeometry(1,10,6,0,6.283,0,1.5),box:new THREE.BoxGeometry(1,1,1),torso:new THREE.CylinderGeometry(1,0.78,1,10)};
    const mat=c=>new THREE.MeshLambertMaterial({color:c}), skin=mat([0xc68642,0x8d5524,0xe0ac69,0xf1c27d][n%4]), top=mat([0xc9543a,0x3d5fa8,0x3f7d54,0xe8c372,0x7a4f8c,0xeeeeee,0x2f3440][n%7]), legs=mat([0x2c3550,0x3a3a3e,0x8a7a5c][n%3]), black=mat([0x161210,0x3b2a1a,0x6b4a2a][n%3]);
    const g=new THREE.Group(), add=(geo,m)=>{ const o=new THREE.Mesh(geo,m); g.add(o); return o; };
    const limbs=[[1,5,0.065,top],[5,6,0.048,skin],[2,7,0.065,top],[7,8,0.048,skin],[3,9,0.095,legs],[9,10,0.07,legs],[4,11,0.095,legs],[11,12,0.07,legs]].map(([a,b,r,m])=>({a,b,r,o:add(G_.limb,m)}));
    const dots=[[6,0.055,skin],[8,0.055,skin],[1,0.075,top],[2,0.075,top],[9,0.07,legs],[11,0.07,legs]].map(([i,r,m])=>{ const o=add(G_.ball,m); o.scale.setScalar(r); return {i,o}; });
    const torso=add(G_.torso,top), head=add(G_.ball,skin), hair=add(G_.hair,black), shoes=[10,12].map(i=>({i,o:add(G_.box,black)}));
    for(const x of [-0.35,0.35]){ const eye=new THREE.Mesh(G_.ball,black); eye.position.set(x,0.1,0.93); eye.scale.setScalar(0.11); head.add(eye); }
    head.scale.set(0.125,0.15,0.13); hair.scale.set(0.135,0.16,0.142); 
    return {g,limbs,dots,torso,head,hair,shoes,p:REST.map(V3),old:REST.map(V3),q:V3(),yaw:0,wait:0,down:0}; }
  function draw_(m){ const p=m.p;
    for(const l of m.limbs){ const a=p[l.a], b=p[l.b]; Y_.subVectors(b,a); const len=Y_.length()||0.01; l.o.position.addVectors(a,b).multiplyScalar(0.5); l.o.scale.set(l.r,len,l.r); l.o.quaternion.setFromUnitVectors(UP,Y_.negate().divideScalar(len)); }
    for(const d of m.dots) d.o.position.copy(p[d.i]);
    const top=V3().addVectors(p[1],p[2]).multiplyScalar(0.5), low=V3().addVectors(p[3],p[4]).multiplyScalar(0.5);
    X_.subVectors(p[2],p[1]).normalize(); Y_.subVectors(top,low); const len=Y_.length(); Y_.normalize(); Z_.crossVectors(X_,Y_).normalize(); X_.crossVectors(Y_,Z_); mx.makeBasis(X_,Y_,Z_);
    m.torso.position.addVectors(top,low).multiplyScalar(0.5); m.torso.quaternion.setFromRotationMatrix(mx); m.torso.scale.set(0.21,len+0.08,0.12);
    m.head.position.copy(p[0]); m.head.quaternion.copy(m.torso.quaternion); m.hair.position.copy(p[0]).addScaledVector(Z_,-0.012); m.hair.quaternion.copy(m.torso.quaternion);
    for(const f of m.shoes){ f.o.quaternion.copy(m.torso.quaternion); f.o.position.copy(p[f.i]).addScaledVector(Z_,0.06); f.o.scale.set(0.12,0.08,0.26); } }
  function pose(m,swing){ const c=Math.cos(m.yaw), s=Math.sin(m.yaw);
    REST.forEach(([x,y],i)=>{ let z=0, yy=y; if(i===10||i===9){ z=swing*(i===10?0.36:0.2); yy+=Math.max(0,swing)*0.08; } if(i===12||i===11){ z=-swing*(i===12?0.36:0.2); yy+=Math.max(0,-swing)*0.08; } if(i===6||i===5) z=-swing*(i===6?0.28:0.12); if(i===8||i===7) z=swing*(i===8?0.28:0.12);
      m.p[i].set(m.q.x+x*c+z*s,m.q.y+yy,m.q.z-x*s+z*c); }); }
function npc(n){const m=person(n);return {g:m.g,m,walk(x,y,z,yaw,t){m.q.set(x,y,z);m.yaw=yaw;pose(m,Math.sin(t*6+n));draw_(m)}}}
const M=c=>new THREE.MeshLambertMaterial({color:c}), add=(g,geo,c,x,y,z)=>{const o=new THREE.Mesh(geo,M(c));o.position.set(x,y,z);g.add(o);return o};
const tube=(g,a,b,r,c)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),o=add(g,new THREE.CylinderGeometry(r,r,A.distanceTo(B),8),c,0,0,0);o.position.addVectors(A,B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize())};
function bike(color){const g=new THREE.Group(),tilt=new THREE.Group(),b=new THREE.Group();g.add(tilt);tilt.add(b);tilt.position.set(0,.36,.72);b.position.set(0,-.36,-.72);g.tilt=tilt;
 g.wheels=[-.75,.72].map(z=>{const w=new THREE.Group();w.position.set(0,.36,z);b.add(w);add(w,new THREE.TorusGeometry(.29,.075,10,24),0x111111,0,0,0).rotation.y=Math.PI/2;add(w,new THREE.TorusGeometry(.21,.018,6,24),0xcfd3d8,0,0,0).rotation.y=Math.PI/2;for(let i=0;i<4;i++)add(w,new THREE.BoxGeometry(.02,.43,.025),0xaaaaaa,0,0,0).rotation.x=i*Math.PI/4;return w});
 for(const s of [-.11,.11]){tube(b,[s,.36,-.75],[s,1.02,-.48],.028,0xcfd3d8);tube(b,[s,.36,.72],[s,.55,.05],.03,0x222222)}
 tube(b,[0,.95,-.48],[0,.55,.05],.045,0x222222);tube(b,[0,.9,-.45],[0,.82,.65],.045,0x222222);const bar=new THREE.Group();bar.position.set(0,1.08,-.46);b.add(bar);g.bar=bar;tube(bar,[-.36,0,0],[.36,0,0],.022,0x222222);for(const s of [-.36,.36])tube(bar,[s*.75,0,0],[s*1.15,0,0],.035,0x111111);
 add(b,new THREE.SphereGeometry(.2,16,12),color,0,.9,-.14).scale.set(.85,.8,1.6);add(b,new THREE.BoxGeometry(.24,.1,.72),0x151515,0,.86,.38);add(b,new THREE.BoxGeometry(.28,.3,.36),0x666a70,0,.52,-.08);for(let i=0;i<4;i++)add(b,new THREE.BoxGeometry(.34,.025,.4),0x999999,0,.43+i*.07,-.08);
 tube(b,[.17,.42,-.1],[.19,.4,.85],.05,0xbbbbbb);add(b,new THREE.SphereGeometry(.11,12,10),0xfff2c0,0,1,-.62);add(b,new THREE.BoxGeometry(.2,.05,.4),color,0,.76,-.78);add(b,new THREE.BoxGeometry(.2,.08,.35),color,0,.86,.78);add(b,new THREE.BoxGeometry(.12,.07,.05),0xd9261c,0,.86,.97);
 const r=person(1),seat=[[0,1.62,-.06],[-.2,1.42,.04],[.2,1.42,.04],[-.11,.96,.34],[.11,.96,.34],[-.31,1.22,-.2],[-.3,1.1,-.45],[.31,1.22,-.2],[.3,1.1,-.45],[-.2,.82,-.1],[-.2,.42,-.04],[.2,.82,-.1],[.2,.42,-.04]];
 seat.forEach((v,i)=>r.p[i].set(v[0],v[1],-v[2]));draw_(r);r.g.rotation.y=Math.PI;b.add(r.g);g.rider=r.g;g.person=r;return g}
const walls=[];
function house(scene,x,y,z,ry,color,w=8){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;scene.add(g);const d=8,c=Math.round(Math.cos(ry)),s=Math.round(Math.sin(ry));
 const wall=(sx,sz,px,pz)=>{add(g,new THREE.BoxGeometry(sx,3,sz),color,px,1.5,pz);const wx=x+c*px+s*pz,wz=z-s*px+c*pz,hx=Math.abs(c*sx+s*sz)/2,hz=Math.abs(c*sz-s*sx)/2;walls.push([wx-hx-.3,wx+hx+.3,wz-hz-.3,wz+hz+.3])};
 wall(w,.25,0,-d/2);wall(.25,d,-w/2,0);wall(.25,d,w/2,0);const side=(w-1.8)/2;for(const k of [-1,1]){wall(side,.25,k*(.9+side/2),d/2);add(g,new THREE.BoxGeometry(1.3,1.1,.3),0x9fd0e8,k*(.9+side/2),1.7,d/2);add(g,new THREE.BoxGeometry(.08,1.1,.34),0xffffff,k*(.9+side/2),1.7,d/2)}
 add(g,new THREE.BoxGeometry(1.8,.6,.25),color,0,2.7,d/2);add(g,new THREE.BoxGeometry(w,.08,d),0x8a6a4a,0,.04,0);const door=add(g,new THREE.BoxGeometry(.08,2.35,1.7),0x5a3520,-.95,1.18,d/2+.85);
 const len=Math.hypot(d/2+.5,1.6);for(const k of [-1,1])add(g,new THREE.BoxGeometry(w+.6,.18,len),0x8c3b2a,0,3.8,k*(d/4+.25)).rotation.x=k*Math.atan2(1.6,d/2+.5);
 for(const k of [-1,1]){const t=new THREE.Shape();t.moveTo(-d/2,0);t.lineTo(d/2,0);t.lineTo(0,1.5);add(g,new THREE.ShapeGeometry(t),color,k*w/2,3,0).rotation.y=k*Math.PI/2}
 add(g,new THREE.BoxGeometry(1.6,.45,2.4),0x3d5fa8,-w/2+1.1,.3,-2.4);add(g,new THREE.BoxGeometry(1.4,.1,.8),0x6b4a2a,w/2-1.2,.8,-2.6);add(g,new THREE.BoxGeometry(.1,.8,.1),0x6b4a2a,w/2-1.2,.4,-2.6);return g}
const free=(x,z)=>!walls.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
const q=new URLSearchParams(location.search).get('code'),box=document.getElementById('code');if(q&&box)box.value=q;
return {draw:draw_,car,skin,npc,bike,house,free}})();

CC.indie=(scene,sunset)=>{const sun=new THREE.DirectionalLight(0xffc48a,.9);sun.position.set(-60,40,20);scene.add(sun);
 for(const o of scene.children)if(o.isHemisphereLight){o.color.set(0xbcd8ff);o.groundColor.set(0xc9a27a)}
 if(sunset){const c=document.createElement('canvas');c.width=2;c.height=256;const g=c.getContext('2d'),l=g.createLinearGradient(0,0,0,256);[[0,'#3b4a86'],[.35,'#b0719a'],[.55,'#ffb477'],[1,'#ffd9a0']].forEach(s=>l.addColorStop(...s));g.fillStyle=l;g.fillRect(0,0,2,256);
  scene.background=new THREE.CanvasTexture(c);scene.fog=new THREE.FogExp2(0xe9a985,.006)}};

CC.full=()=>{const b=document.createElement('button');b.textContent='⛶';b.style.cssText='position:fixed;right:8px;top:30%;z-index:9999;font-size:22px;padding:8px 12px';document.body.append(b);
 b.onclick=()=>{const d=document,e=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement)(d.exitFullscreen||d.webkitExitFullscreen).call(d);else{(e.requestFullscreen||e.webkitRequestFullscreen).call(e);screen.orientation?.lock?.('landscape')?.catch(()=>{})}}};
CC.air=(scene,cam)=>{const n=300,a=new Float32Array(n*3).map((v,i)=>i%3===1?Math.random()*5:(Math.random()-.5)*60),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));
 const dust=new THREE.Points(g,new THREE.PointsMaterial({color:0xe0bd85,size:.09,transparent:true,opacity:.7}));dust.frustumCulled=false;scene.add(dust);
 const clouds=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,fog:false}),ball=new THREE.SphereGeometry(1,8,6);scene.add(clouds);
 for(let i=0;i<14;i++){const c=new THREE.Group();c.position.set((Math.random()-.5)*400,55+Math.random()*30,(Math.random()-.5)*400);for(let k=0;k<4;k++){const s=new THREE.Mesh(ball,m);s.position.set(k*7-10,Math.random()*3,Math.random()*5);s.scale.set(9,4,6);c.add(s)}clouds.add(c)}
 let last=0;const tick=t=>{requestAnimationFrame(tick);const dt=Math.min(.05,(t-last)/1000);last=t;dust.position.set(cam.position.x,cam.position.y-2,cam.position.z);for(let i=0;i<n*3;i+=3){a[i]+=dt*5;if(a[i]>30)a[i]=-30}g.attributes.position.needsUpdate=true;
  clouds.position.set(cam.position.x,0,cam.position.z);for(const c of clouds.children){c.position.x+=dt*2;if(c.position.x>200)c.position.x=-200}};requestAnimationFrame(tick)};
