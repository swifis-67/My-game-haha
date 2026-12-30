// Car City = London-style map (about 12 x 12 km). Coordinates below are on a 1200 x 1200 map grid.
window.ccWorld=(cars,{THREE,renderer,pos,camera,ccCar,paints,sfx,remote,online})=>{
  const S=10, HALF=6000, T=500, W=([x,y])=>[(x-600)*S,(y-600)*S], line=s=>s.split(' ').map(p=>W(p.split(',').map(Number)));
  const RIVER=line('0,1170 90,1070 200,1040 320,1055 430,1085 540,1055 610,980 660,880 680,790 665,720 660,660 690,590 750,555 850,545 940,565 1030,600 1100,660 1200,755');
  const ROADS=[['Oxford Street','0,380 210,408 400,430 560,445 660,420'],['Euston Road','0,400 230,390 450,330 640,290 830,250 1000,160 1100,0'],['The Strand','625,590 660,560 720,530 800,490 880,480 960,520'],['Whitehall','625,590 615,660 620,730'],['Park Lane','300,400 310,510 290,640 380,700'],['Knightsbridge','0,740 150,720 290,645 430,600 520,540 625,590'],['City Road','560,445 640,430 800,400 1000,330 1200,400'],['Vauxhall Road','380,700 450,830 520,920 620,990 760,1060 900,1200'],['South Bank','1200,880 1000,800 860,720 760,720 680,790'],['Kensington Road','0,900 200,860 380,700'],['Camden Road','480,0 540,140 540,330 560,445 625,590'],['Waterloo','720,530 750,590 760,720 800,900 900,1200'],['Tower Road','1120,400 1130,600 1100,690 1000,800'],['Westminster Bridge','620,730 700,730 760,720'],['Embankment','620,730 640,640 690,565 770,525 890,520 1030,560 1120,600']].map(([n,p])=>({n,p:line(p)}));
  const PARKS=[['Hyde Park',170,610,160,80],['Regent’s Park',390,240,95,95],['Green Park',475,645,55,40],['St James’s',560,680,50,45]].map(([n,x,y,a,b])=>({n,c:W([x,y]),a:a*S,b:b*S}));
  const PLACES=[['Camden',480,80],['Soho',545,415],['Mayfair',210,520],['Covent Garden',670,500],['City of London',910,325],['Westminster',485,797],['Southwark',882,708],['Lambeth',738,928],['Vauxhall',665,1090],['Kensington',135,692]];
  const MARKS=[['Big Ben',628,725,'ben'],['Parliament',600,775,'hall'],['St Paul’s',955,480,'dome'],['The Gherkin',1132,425,'gherkin'],['Tower Bridge',1130,690,'bridge'],['Buckingham Palace',418,697,'hall'],['British Museum',600,352,'hall'],['Albert Hall',110,762,'drum'],['Tower of London',1125,590,'fort']];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const segD=(x,z,pts)=>{ let m=1e9; for(let i=1;i<pts.length;i++){ const [ax,az]=pts[i-1],[bx,bz]=pts[i], dx=bx-ax,dz=bz-az, k=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1); m=Math.min(m,Math.hypot(x-ax-dx*k,z-az-dz*k)); } return m; };
  const roadD=(x,z)=>Math.min(...ROADS.map(r=>segD(x,z,r.p)));
  const parkAt=(x,z)=>PARKS.some(p=>((x-p.c[0])/p.a)**2+((z-p.c[1])/p.b)**2<1);
  const tex=(draw,rx=1,ry=1)=>{ const c=document.createElement('canvas'); c.width=c.height=256; draw(c.getContext('2d')); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rx,ry); t.anisotropy=8; return t; };
  const speck=(g,base,n)=>{ g.fillStyle=base; g.fillRect(0,0,256,256); for(let i=0;i<n;i++){ g.fillStyle=Math.random()<0.5?'#0002':'#fff1'; g.fillRect(Math.random()*256,Math.random()*256,3,3); } };
  const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:0.8},o));
  const box=new THREE.BoxGeometry(1,1,1), tiles=new Map(); let M, far, tone, group, dash;
  const mesh=(geo,m,x,y,z,sx=1,sy=1,sz=1,parent=group)=>{ const o=new THREE.Mesh(geo,m); o.position.set(x,y,z); o.scale.set(sx,sy,sz); parent.add(o); return o; };
  function ribbon(pts,width,y,m){ const c=new THREE.CatmullRomCurve3(pts.map(([x,z])=>new THREE.Vector3(x,0,z))), n=Math.ceil(c.getLength()/12), v=[],uv=[],ix=[],out=[];
    for(let i=0;i<=n;i++){ const p=c.getPointAt(i/n), d=c.getTangentAt(i/n); out.push({x:p.x,z:p.z}); for(const s of [-1,1]){ v.push(p.x-d.z*s*width/2,y,p.z+d.x*s*width/2); uv.push((s+1)/2,i*0.5); } if(i<n){ const q=i*2; ix.push(q,q+1,q+2,q+1,q+3,q+2); } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); mesh(g,m,0,0,0).receiveShadow=true; return out; }
  // 5: normal map made from a texture's brightness (procedural)
  const normal=(src,k)=>{ const w=256, d=src.image.getContext('2d').getImageData(0,0,w,w).data, t=tex(g=>{ const out=g.createImageData(w,w), h=(x,y)=>d[(((y+w)%w)*w+(x+w)%w)*4]/255;
      for(let y=0;y<w;y++) for(let x=0;x<w;x++){ const nx=(h(x-1,y)-h(x+1,y))*k, ny=(h(x,y+1)-h(x,y-1))*k, l=Math.hypot(nx,ny,1), i=(y*w+x)*4; out.data.set([128+127*nx/l,128+127*ny/l,128+127/l,255],i); }
      g.putImageData(out,0,0); },src.repeat.x,src.repeat.y); t.colorSpace=THREE.NoColorSpace; return t; };
  const data=(draw,rx,ry)=>{ const t=tex(draw,rx,ry); t.colorSpace=THREE.NoColorSpace; return t; };
  // 1 + 7: unit block with chamfered corners and top edge, darker near the ground
  function chamfer(){ const c=0.06, ring=e=>[[-0.5+c,0.5],[0.5-c,0.5],[0.5,0.5-c],[0.5,-0.5+c],[0.5-c,-0.5],[-0.5+c,-0.5],[-0.5,-0.5+c],[-0.5,0.5-c]].map(([x,z])=>[x*e,z*e]);
    const v=[],uv=[],col=[], add=(p,u,w)=>{ v.push(...p); uv.push(u,w); const a=Math.min(1,0.45+(p[1]+0.5)*2.5); col.push(a,a,a); };
    const levels=[[-0.5,1],[-0.3,1],[0.47,1],[0.5,0.94]];
    for(let l=0;l<3;l++){ const [y0,e0]=levels[l],[y1,e1]=levels[l+1], A=ring(e0), B=ring(e1);
      for(let i=0;i<8;i++){ const j=(i+1)%8, uw=i%2?0.08:1, p=[A[i][0],y0,A[i][1]], q=[A[j][0],y0,A[j][1]], r=[B[j][0],y1,B[j][1]], t=[B[i][0],y1,B[i][1]];
        add(p,0,y0+0.5); add(q,uw,y0+0.5); add(r,uw,y1+0.5); add(p,0,y0+0.5); add(r,uw,y1+0.5); add(t,0,y1+0.5); } }
    const top=ring(0.94); for(let i=1;i<7;i++) for(const k of [0,i,i+1]) add([top[k][0],0.5,top[k][1]],0.02,0.02);
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); return g; }
  const block=chamfer(), flat=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2), pole=new THREE.CylinderGeometry(0.5,0.5,1,8);
  function world(){
    const brick=['#9a5a45','#c9b99a','#6f7f91','#d8d4cc'];
    M={walls:brick.map(col=>{ const lit=[]; const map=tex(g=>{ speck(g,col,900); g.fillStyle='#0003'; for(let y=0;y<256;y+=8){ g.fillRect(0,y,256,1); for(let x=(y%16)*2;x<256;x+=32) g.fillRect(x,y,1,8); } for(let y=12;y<256;y+=42) for(let x=12;x<256;x+=42){ g.fillStyle='#e8e2d4'; g.fillRect(x-3,y-3,28,32); g.fillStyle='#24364a'; g.fillRect(x,y,22,26); if(Math.random()<0.3) lit.push([x,y]); } for(let i=0;i<45;i++){ const x=Math.random()*256,y=Math.random()*220,f=g.createLinearGradient(0,y,0,y+60); f.addColorStop(0,'#2a201844'); f.addColorStop(1,'#2a201800'); g.fillStyle=f; g.fillRect(x,y,3+Math.random()*7,60); } });
        const rough=data(g=>{ speck(g,'#d0d0d0',1500); g.fillStyle='#303030'; for(let y=12;y<256;y+=42) for(let x=12;x<256;x+=42) g.fillRect(x,y,22,26); });
        const glow=tex(g=>{ g.fillStyle='#000'; g.fillRect(0,0,256,256); g.fillStyle='#ffc46b'; for(const [x,y] of lit) g.fillRect(x,y,22,26); });
        return std({map,emissiveMap:glow,emissive:0xffffff,emissiveIntensity:0.7,roughness:1,roughnessMap:rough,normalMap:normal(map,3),vertexColors:true}); }),
      road:std({side:2,roughness:0.55,map:tex(g=>{ speck(g,'#34373c',2500); g.fillStyle='#eee'; g.fillRect(12,0,6,256); g.fillRect(238,0,6,256); g.fillStyle='#f2c230'; g.fillRect(124,0,8,140); })}),
      metal:std({color:0x2b2f34,metalness:0.7,roughness:0.4}), red:std({color:0xb3141c,roughness:0.35}), wood:std({color:0x7a5230}), lamp:new THREE.MeshBasicMaterial({color:0xffe2a0}),
      shop:std({color:0x2a3542,roughness:0.2,metalness:0.5,envMap:cars.env,vertexColors:true}), trim:std({color:0xe4ddcd,vertexColors:true}),
      water:std({color:0x24628f,metalness:0.6,roughness:0.15,envMap:cars.env,side:2}), grass:std({map:tex(g=>speck(g,'#4f7a35',3000),40,40)}),
      stone:std({color:0xc2a878}), glass:std({color:0x2f6f86,metalness:0.8,roughness:0.15,envMap:cars.env}), roof:std({color:0x3b424c}), leaf:std({color:0x356b2f,flatShading:true})};
    M.road.normalMap=normal(M.road.map,1.5); M.road.roughness=1;
    M.road.roughnessMap=data(g=>{ speck(g,'#c0c0c0',2000); g.fillStyle='#38383899'; for(let i=0;i<9;i++){ g.beginPath(); g.ellipse(Math.random()*256,Math.random()*256,12+Math.random()*30,8+Math.random()*16,0,0,7); g.fill(); } });
    const decal=(draw,o=1)=>new THREE.MeshBasicMaterial({map:tex(draw),transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6});
    M.ao=decal(g=>{ g.shadowColor='#000'; g.shadowBlur=40; g.fillStyle='#000'; g.fillRect(40,40,176,176); },0.6);
    M.manhole=decal(g=>{ g.fillStyle='#222'; g.beginPath(); g.arc(128,128,110,0,7); g.fill(); g.strokeStyle='#777'; g.lineWidth=12; for(const r of [105,70,35]){ g.beginPath(); g.arc(128,128,r,0,7); g.stroke(); } });
    M.crack=decal(g=>{ g.strokeStyle='#111'; g.lineWidth=4; for(let i=0;i<6;i++){ let x=128,y=128; g.beginPath(); g.moveTo(x,y); for(let k=0;k<6;k++){ x+=Math.random()*50-25; y+=Math.random()*50-25; g.lineTo(x,y); } g.stroke(); } },0.8);
    const solidWalls=M.walls.map(m=>{ const c=m.clone(); c.vertexColors=false; return c; });
    const plane=new THREE.PlaneGeometry(HALF*2,HALF*2).rotateX(-Math.PI/2);
    mesh(plane,std({map:tex(g=>{ speck(g,'#8d8980',2500); g.fillStyle='#55575b'; g.fillRect(0,0,256,30); g.fillRect(0,0,30,256); },HALF*2/100,HALF*2/100)}),0,-0.05,0).receiveShadow=true;
    ribbon(RIVER,180,0.02,M.water);
    for(const p of PARKS) mesh(new THREE.CircleGeometry(1,48).rotateX(-Math.PI/2),M.grass,p.c[0],0.04,p.c[1],p.a,1,p.b);
    ROADS.forEach((r,i)=>cars.extra.push(...ribbon(r.p,26,0.1+i*0.004,M.road)));
    cars.roadPts=cars.extra.slice();
    for(const [n,px,py,kind] of MARKS){ const [x,z]=W([px,py]), B=(m,dx,y,dz,a,b,c)=>mesh(box,m,x+dx,y,z+dz,a,b,c), solid=(w,d)=>cars.blocks.push({x,z,w,d,h:40});
      if(kind==='ben'){ B(M.stone,0,30,0,12,60,12); B(solidWalls[1],0,66,0,15,12,15); mesh(new THREE.ConeGeometry(10,26,4),M.roof,x,85,z).rotation.y=0.785; for(const s of [-1,1]) mesh(new THREE.CircleGeometry(5,24),new THREE.MeshBasicMaterial({color:0xfff3c4}),x,66,z+s*7.6).rotation.y=s<0?Math.PI:0; solid(14,14); }
      else if(kind==='dome'){ B(M.stone,0,12,0,60,24,40); mesh(new THREE.CylinderGeometry(15,15,18,24),M.stone,x,32,z); mesh(new THREE.SphereGeometry(17,24,12,0,6.29,0,1.57),M.roof,x,41,z); B(M.stone,0,64,0,3,14,3); solid(60,40); }
      else if(kind==='gherkin'){ mesh(new THREE.SphereGeometry(1,20,24),M.glass,x,55,z,18,70,18); solid(34,34); }
      else if(kind==='bridge'){ for(const s of [-1,1]){ B(M.stone,0,30,s*40,30,60,12); mesh(new THREE.ConeGeometry(14,18,4),M.roof,x,69,z+s*40); } B(M.glass,0,45,0,8,5,80); }
      else if(kind==='drum'){ mesh(new THREE.CylinderGeometry(35,35,26,32),solidWalls[0],x,13,z); mesh(new THREE.SphereGeometry(35,32,8,0,6.29,0,1.57),M.roof,x,26,z,1,0.4,1); solid(68,68); }
      else { B(solidWalls[1],0,11,0,70,22,34); B(M.roof,0,23,0,72,3,36); for(const s of [-1,1]) B(M.stone,s*35,18,0,10,36,10); solid(80,36); } }
    for(let i=0;i<40;i++){ const a=i/40*6.283, h=300+(i*97%380); mesh(new THREE.ConeGeometry(700,h,9),std({color:i%2?0x55705a:0x66757c,flatShading:true}),Math.cos(a)*(HALF+650),h/2,Math.sin(a)*(HALF+650)); }
  }
  function tile(i,j){ const g=new THREE.Group(), blocks=[], walls=[[],[],[],[]], trees=[]; let seed=((i+99)*7919+(j+99)*104729)%2147483647; const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let cx=0;cx<5;cx++) for(let cz=0;cz<5;cz++){ const x=i*T+cx*100+65, z=j*T+cz*100+65;
      if(Math.max(Math.abs(x),Math.abs(z))>HALF-60||segD(x,z,RIVER)<150) continue;
      if(parkAt(x,z)){ for(let k=0;k<3;k++){ const a=x+R()*60-30, b=z+R()*60-30; if(roadD(a,b)>22) trees.push([a,b,0.8+R()]); } continue; }
      if(roadD(x,z)<52||MARKS.some(m=>Math.hypot(x-W([m[1],m[2]])[0],z-W([m[1],m[2]])[1])<90)) continue;
      const tall=Math.hypot(x-4000,z+2500)<1300, h=tall?30+R()*90:12+R()*18, w=46+R()*14, d=46+R()*14; walls[R()*4|0].push([x,h,z,w,d]); blocks.push({x,z,w,d,h}); }
    const o=new THREE.Object3D(), many=(geo,m,list,set)=>{ if(!list.length) return; const im=new THREE.InstancedMesh(geo,m,list.length); list.forEach((s,k)=>{ set(s); o.updateMatrix(); im.setMatrixAt(k,o.matrix); }); g.add(im); return im; };
    const part=(geo,m,l,f,cast)=>{ const im=many(geo,m,l,s=>{ o.rotation.set(0,0,0); o.position.set(...f(s).slice(0,3)); o.scale.set(...f(s).slice(3)); }); if(im){ im.castShadow=!!cast; im.receiveShadow=true; } };
    walls.forEach((l,k)=>part(block,M.walls[k],l,([x,h,z,w,d])=>[x,h/2,z,w,h,d],true));
    const all=walls.flat();
    part(block,M.shop,all,([x,h,z,w,d])=>[x,3,z,w+0.6,6,d+0.6]);
    part(block,M.trim,all,([x,h,z,w,d])=>[x,6.4,z,w+2,0.9,d+2]);
    part(block,M.trim,all,([x,h,z,w,d])=>[x,h,z,w+2.4,1.6,d+2.4]);
    part(block,M.metal,all,([x,h,z,w,d])=>[x+w*0.2,h+2.5,z-d*0.15,8,4,6],true);
    part(flat,M.ao,all,([x,h,z,w,d])=>[x,0.03,z,w*1.45,1,d*1.45]);
    // 6 + 9: street props and road decals beside this part of the road
    const here=cars.roadPts.filter(p=>Math.floor(p.x/T)===i&&Math.floor(p.z/T)===j), side=[];
    here.forEach((p,k)=>{ const q=here[k+1]||here[k-1]; if(!q) return; const a=Math.atan2(q.z-p.z,q.x-p.x), s=k%2?1:-1, x=p.x-Math.sin(a)*16*s, z=p.z+Math.cos(a)*16*s; if(roadD(x,z)>14&&segD(x,z,RIVER)>95) side.push([x,z,k]); });
    const every=(n,m)=>side.filter(p=>p[2]%n===m);
    part(pole,M.metal,every(4,0),([x,z])=>[x,4.5,z,0.35,9,0.35],true);
    part(pole,M.lamp,every(4,0),([x,z])=>[x,9.3,z,1.1,0.7,1.1]);
    part(block,M.red,every(23,5),([x,z])=>[x,1.8,z,1.5,3.6,1.5],true);
    part(block,M.wood,every(11,2),([x,z])=>[x,0.7,z,3,0.5,1],true);
    part(pole,M.metal,every(9,3),([x,z])=>[x,0.8,z,1,1.6,1],true);
    part(flat,M.manhole,here.filter((p,k)=>k%9===4),p=>[p.x+4,0.2,p.z,3,1,3]);
    part(flat,M.crack,here.filter((p,k)=>k%5===1),p=>[p.x-5,0.2,p.z+2,9,1,9]);
    many(new THREE.IcosahedronGeometry(5,1),M.leaf,trees,([x,z,k])=>{ o.position.set(x,4+4*k,z); o.scale.setScalar(k); });
    many(new THREE.CylinderGeometry(0.6,0.8,8,6),M.roof,trees,([x,z])=>{ o.position.set(x,4,z); o.scale.setScalar(1); });
    group.add(g); cars.blocks.push(...blocks); return {g,blocks:new Set(blocks)}; }
  function stream(n){ const ci=Math.floor(pos.x/T), cj=Math.floor(pos.z/T);
    for(const [k,t] of tiles){ const [i,j]=k.split(',').map(Number); if(Math.abs(i-ci)>3||Math.abs(j-cj)>3){ group.remove(t.g); t.g.children.forEach(m=>m.dispose()); cars.blocks=cars.blocks.filter(b=>!t.blocks.has(b)); tiles.delete(k); } }
    for(let d=0;d<=2;d++) for(let i=ci-d;i<=ci+d;i++) for(let j=cj-d;j<=cj+d;j++){ const k=i+','+j; if(tiles.has(k)) continue; tiles.set(k,tile(i,j)); if(--n<=0) return; } }
  // ---- map drawing: small round map, full map and dashboard screen ----
  function draw(g,size,view,cx,cz,labels){ const k=size/view, X=x=>size/2+(x-cx)*k, Y=z=>size/2+(z-cz)*k;
    const path=(p,col,w)=>{ g.strokeStyle=col; g.lineWidth=w; g.lineJoin='round'; g.beginPath(); p.forEach(([x,z])=>g.lineTo(X(x),Y(z))); g.stroke(); };
    g.fillStyle='#e9e3d3'; g.fillRect(0,0,size,size);
    for(const p of PARKS){ g.fillStyle='#a9cf8f'; g.beginPath(); g.ellipse(X(p.c[0]),Y(p.c[1]),p.a*k,p.b*k,0,0,7); g.fill(); }
    path(RIVER,'#6fb2e0',180*k); ROADS.forEach(r=>path(r.p,'#e8a91c',Math.max(2,26*k)));
    if(labels){ g.textAlign='center'; const t=(s,x,z,col,f)=>{ g.font=f+'px sans-serif'; g.fillStyle=col; g.fillText(s,X(x),Y(z)); };
      PLACES.forEach(([n,x,y])=>t(n.toUpperCase(),...W([x,y]),'#5b2a7a',size/55)); PARKS.forEach(p=>t(p.n,...p.c,'#24521f',size/70));
      ROADS.slice(0,4).forEach(r=>t(r.n,...r.p[1],'#333',size/75)); MARKS.forEach(([n,x,y])=>{ const p=W([x,y]); g.fillStyle='#8a1c1c'; g.fillRect(X(p[0])-3,Y(p[1])-3,6,6); t(n,p[0],p[1]-110,'#111',size/70); }); }
    const me=(x,z,col)=>{ g.fillStyle=col; g.beginPath(); g.arc(X(x),Y(z),size/70+2,0,7); g.fill(); }; me(pos.x,pos.z,'#d0142c'); if(online()) me(remote().x,remote().z,'#1565c0'); }
  const el=(css,tag='canvas')=>{ const e=document.createElement(tag); e.style.cssText='position:fixed;display:none;'+css; document.body.append(e); return e; };
  const mini=el('right:8px;top:36%;width:110px;height:110px;border-radius:50%;border:2px solid #fff;z-index:40'), big=el('left:50%;top:50%;transform:translate(-50%,-50%);width:96vmin;height:96vmin;border-radius:12px;border:3px solid #fff;z-index:90'), close=el('right:12px;top:12px;z-index:91;padding:12px 18px;font-size:16px;border-radius:10px','button');
  mini.width=mini.height=220; big.width=big.height=1200; close.textContent='✕ Close map';
  const open=on=>{ big.style.display=close.style.display=on?'block':'none'; if(on) draw(big.getContext('2d'),1200,HALF*2,0,0,true); };
  mini.onclick=()=>open(true); close.onclick=()=>open(false);
  // ---- richer cockpit: live cluster, map screen, mirror, vents, light strip ----
  function interior(){ const g=cars.cab.g, cv=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return {c:c.getContext('2d'),t}; };
    const a=cv(384,128), b=cv(256,256), trim=std({color:0x15161a,roughness:0.4,metalness:0.4}), glow=new THREE.MeshBasicMaterial({color:0x2fd8ff});
    const P=(w,h,m,x,y,z)=>mesh(new THREE.PlaneGeometry(w,h),m,x,y,z,1,1,1,g), B=(m,x,y,z,w,h,d)=>mesh(box,m,x,y,z,w,h,d,g);
    B(trim,0,-0.385,-0.79,0.34,0.13,0.02); P(0.31,0.105,new THREE.MeshBasicMaterial({map:a.t}),0,-0.385,-0.775);
    B(trim,0.43,-0.37,-0.79,0.24,0.2,0.02); P(0.22,0.18,new THREE.MeshBasicMaterial({map:b.t}),0.43,-0.37,-0.775);
    B(glow,0,-0.455,-0.745,2,0.006,0.006); for(const x of [-0.75,-0.35,0.7]) for(let i=0;i<4;i++) B(trim,x,-0.49-i*0.022,-0.765,0.2,0.008,0.02);
    B(trim,0,0.47,-0.87,0.3,0.11,0.02); P(0.27,0.085,std({color:0x9fc4e0,metalness:1,roughness:0.08,envMap:cars.env}),0,0.47,-0.855);
    dash={a,b,cab:cars.cab,t:0}; }
  function refresh(dt){ if(!dash||dash.cab!==cars.cab) interior(); if((dash.t-=dt)>0) return; dash.t=0.15;
    const {c,t}=dash.a; c.fillStyle='#05080d'; c.fillRect(0,0,384,128); c.textAlign='center'; c.fillStyle='#fff'; c.font='bold 70px sans-serif'; c.fillText(Math.round(Math.abs(cars.v)*4.3),192,80); c.font='20px sans-serif'; c.fillStyle='#8fd8ff'; c.fillText('km/h',192,112); c.font='bold 48px sans-serif'; c.fillText(cars.v<-0.5?'R':cars.gear,330,82); c.fillStyle='#ffb13d'; c.fillText(cars.boostWait>0?'…':'⚡',56,82); t.needsUpdate=true;
    draw(dash.b.c,256,1200,pos.x,pos.z); dash.b.t.needsUpdate=true; draw(mini.getContext('2d'),220,1600,pos.x,pos.z); }
  // ---- swap the old city for the new one ----
  const build=cars.build, update=cars.update, leave=cars.leave; let shown='';
  cars.build=function(){ const fresh=!this.scene; build.call(this);
    if(fresh){ const keep=new Set([this.me,this.friend,this.gate,this.cab.g,this.sun,this.sun.target,...this.coins,...this.rivals.map(r=>r.m),...this.traffic.map(t=>t.m),...this.smoke.map(s=>s.s)]);
      for(const o of [...this.scene.children]) if(!keep.has(o)&&!o.isLight) this.scene.remove(o);
      group=new THREE.Group(); this.scene.add(group); this.blocks=[]; this.extra=[]; world();
      this.curve=new THREE.CatmullRomCurve3(line('625,590 660,560 720,530 750,590 760,720 700,730 620,730 615,660').map(([x,z])=>new THREE.Vector3(x,0,z)),true,'catmullrom',0.1);
      this.length=this.curve.getLength(); this.line=this.curve.getSpacedPoints(Math.ceil(this.length/10));
      this.coins.forEach((m,i)=>{ const p=this.spot((i+0.5)/this.coins.length,(i%3-1)*4.5); m.position.set(p.x,1.4,p.z); });
      this.sun.color.set(0xffc58a); this.scene.fog.color.set(0xd9b9a0); this.scene.fog.near=350; this.scene.fog.far=1300; this.grid(-4,10); }
    this.height=()=>0; far??=camera.far; camera.far=2600; camera.updateProjectionMatrix();
    tone=[renderer.toneMapping,renderer.toneMappingExposure]; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap; this.sun.castShadow=true; this.sun.shadow.radius=4; this.sun.shadow.bias=-0.0005; const sc=this.sun.shadow.camera; sc.left=sc.bottom=-110; sc.right=sc.top=110; sc.far=400; sc.updateProjectionMatrix(); mini.style.display='block'; };
  cars.leave=function(){ leave.call(this); mini.style.display='none'; open(false); if(tone){ [renderer.toneMapping,renderer.toneMappingExposure]=tone; camera.far=far; camera.updateProjectionMatrix(); far=undefined; tone=undefined; } };
  cars.wall=function(){ for(const b of this.blocks){ const ex=b.w/2+2, ez=b.d/2+2, dx=pos.x-b.x, dz=pos.z-b.z; if(Math.abs(dx)>=ex||Math.abs(dz)>=ez) continue;
        if(ex-Math.abs(dx)<ez-Math.abs(dz)) pos.x=b.x+Math.sign(dx)*ex; else pos.z=b.z+Math.sign(dz)*ez; if(Math.abs(this.v)>10) sfx('hit'); this.v*=0.8; this.vl*=0.5; }
    pos.x=clamp(pos.x,20-HALF,HALF-20); pos.z=clamp(pos.z,20-HALF,HALF-20);
    if(segD(pos.x,pos.z,RIVER)<92&&roadD(pos.x,pos.z)>15&&this.dry){ pos.x=this.dry[0]; pos.z=this.dry[1]; this.v*=-0.3; } else this.dry=[pos.x,pos.z]; };
  cars.update=function(dt){ stream(2); update.call(this,dt); refresh(dt);
    this.sun.position.set(pos.x+60,70,pos.z+40); this.sun.target.position.copy(pos); this.sun.target.updateMatrixWorld();
    if(online()){ const r=remote(), key=(r.cp||0)+':'+(r.cc??1); if(key!==shown){ shown=key; this.friend.clear(); this.friend.add(ccCar(paints[r.cc??1],r.cp||0,this.env)); } } };
};
