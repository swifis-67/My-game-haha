// Car City = island map (14 x 14 km world), traced from the owner's 1672 x 941 design.
window.ccWorld=(cars,{THREE,renderer,pos,camera,ccCar,paints,sfx,remote,online})=>{
  const HALF=7000, T=500, W=([x,y])=>[(x-836)*8,(y-470)*13], line=s=>s.split(' ').map(p=>W(p.split(',').map(Number)));
  const LAND=['225,140 420,30 660,12 830,120 990,55 1200,30 1420,75 1545,150 1500,260 1600,390 1500,410 1640,470 1650,600 1540,610 1610,700 1500,790 1330,800 1180,730 1060,660 1010,540 900,520 700,515 560,560 520,640 420,680 280,740 150,690 55,520 180,420 200,300 290,190','590,780 640,700 700,610 850,580 960,620 1040,720 1000,800 900,850 760,860 640,830','418,815 460,798 490,830 440,842','25,572 62,565 66,592 30,595'].map(line);
  const ROADS=['300,620 420,590 560,540 640,490 760,472 900,478 1050,495 1180,540 1330,590 1500,630','630,500 622,420 640,330 700,262 780,225 840,160 900,105 990,70','700,262 760,250 900,235 1040,262 1120,320 1135,352 1040,440 960,492 820,475','640,420 720,388 820,380 960,400 1050,345 1120,352 1300,365 1520,390','1420,215 1400,300 1330,420 1270,500 1250,545','690,330 830,320 1000,330 1090,380 1060,440','700,430 850,440 990,440','760,270 755,470','900,240 905,480','1140,420 1420,460','1140,500 1380,530','1190,390 1170,520','630,420 500,420 380,400 340,350 420,290 560,275 650,245 690,225','640,330 520,330 420,350 300,330 290,260 380,200 500,170 600,190 660,245','640,490 500,480 400,500 300,480 210,420 240,330 290,260','300,620 290,520 300,430 340,350','300,620 230,660 150,650 160,590 240,580 330,590 450,600 520,600 560,540','990,70 1100,120 1230,150 1330,190 1420,215 1380,280 1250,290 1150,250 1040,200 990,130 990,70','420,620 470,690 560,700 640,705','890,490 860,590 840,620','640,705 700,640 780,625 840,620 920,640 990,700 960,790 880,830 780,815 700,835 640,800 660,740 640,705','990,700 1070,740 1180,755 1260,700 1340,745 1450,720 1500,630 1400,600 1270,640 1180,600 1050,495','640,800 560,815 450,818'].map(line);
  const RACE='700,262 900,235 1040,262 1120,320 1135,352 1040,440 960,492 820,475 640,490 622,420 640,330';
  const Z={city:W([870,370]),ind:W([1290,470]),snow:W([480,75]),desert:W([1260,190]),bay:W([300,640])};
  const PLACES=[['Snowy Peaks',548,120],['Desert Valley',1220,178],['Pine Forest',398,360],['Downtown',860,372],['Industrial Zone',1230,435],['Coastal Bay',400,622],['Hillside Ridge',836,733]];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const segD=(x,z,pts)=>{ let m=1e9; for(let i=1;i<pts.length;i++){ const [ax,az]=pts[i-1],[bx,bz]=pts[i], dx=bx-ax,dz=bz-az, k=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1); m=Math.min(m,Math.hypot(x-ax-dx*k,z-az-dz*k)); } return m; };
  const roadD=(x,z)=>Math.min(...ROADS.map(p=>segD(x,z,p)));
  const inPoly=(x,z,p)=>{ let c=false; for(let i=0,j=p.length-1;i<p.length;j=i++){ const [a,b]=p[i],[d,e]=p[j]; if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a) c=!c; } return c; };
  const land=(x,z)=>LAND.some(p=>inPoly(x,z,p)), lake=(x,z)=>((x+360)/520)**2+((z+4000)/420)**2<1;
  const near=(x,z,k,rx,rz)=>((x-Z[k][0])/rx)**2+((z-Z[k][1])/rz)**2<1;
  const zone=(x,z)=>near(x,z,'city',2100,1900)?'city':near(x,z,'ind',1800,1200)?'ind':near(x,z,'desert',2600,2100)?'desert':near(x,z,'snow',2600,1300)?'snow':near(x,z,'bay',1500,1100)?'bay':'forest';
  const H=(x,z)=>{ if(!land(x,z)||lake(x,z)) return 0; const zn=zone(x,z); if(zn==='city'||zn==='ind') return 0;
    const n=Math.abs(Math.sin(x/420)*Math.cos(z/370)+0.5*Math.sin((x-z)/170)), k=clamp((roadD(x,z)-70)/300,0,1);
    const mesa=Math.max(0,1-Math.hypot(x-3000,z+4900)/500);
    return k*(zn==='snow'?430*n+90:zn==='desert'?25*n+Math.min(1,mesa*2.5)*380:zn==='bay'?0:65*n); };
  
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
    const geo=new THREE.PlaneGeometry(HALF*2,HALF*2,320,320).rotateX(-Math.PI/2), p=geo.attributes.position, col=[], c=new THREE.Color();
    const tint={city:0x8d8980,ind:0x7f7c74,desert:0xc08a52,snow:0x6d6a66,bay:0x6d9a48,forest:0x3f6e2e};
    for(let k=0;k<p.count;k++){ const x=p.getX(k), z=p.getZ(k), dry=land(x,z)&&!lake(x,z), h=H(x,z); p.setY(k,dry?h-0.05:-6);
      const beach=dry&&h<3&&(!land(x+110,z)||!land(x-110,z)||!land(x,z+110)||!land(x,z-110));
      c.set(!dry?0x1c4f6e:beach?0xd9c08a:zone(x,z)==='snow'&&h>110?0xf2f5f8:tint[zone(x,z)]); c.offsetHSL(0,0,(Math.sin(x*0.013)*Math.cos(z*0.017))*0.04); col.push(c.r,c.g,c.b); }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); geo.computeVertexNormals();
    const grain=tex(g=>speck(g,'#e8e8e8',5000),350,350);
    mesh(geo,std({vertexColors:true,map:grain,normalMap:normal(grain,2),roughness:0.95}),0,0,0).receiveShadow=true;
    mesh(new THREE.PlaneGeometry(40000,40000).rotateX(-Math.PI/2),M.water,0,-1.2,0);
    ROADS.forEach((r,i)=>cars.extra.push(...ribbon(r,i<2?36:24,0.25+i*0.008,M.road)));
    cars.roadPts=cars.extra.slice();
    const [fx,fz]=W([218,615]), ring=new THREE.TorusGeometry(90,3,8,48);
    mesh(ring,M.red,fx,105,fz); for(let a=0;a<12;a++){ mesh(box,M.trim,fx,105,fz,2,180,2).rotation.z=a*Math.PI/12; } for(const d of [-30,30]) mesh(box,M.metal,fx+d,50,fz,6,110,6).rotation.z=d/100;
    for(const [px,py,len] of [[1575,575,260],[1470,525,200],[1615,500,170],[690,597,60],[440,720,80]]){ const [x,z]=W([px,py]); mesh(box,M.red,x,5,z,len,12,46); mesh(box,M.trim,x-len*0.3,20,z,30,20,30); }
  }
  function tile(i,j){ const g=new THREE.Group(), blocks=[], walls=[[],[],[],[]], trees=[]; let seed=((i+99)*7919+(j+99)*104729)%2147483647; const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let cx=0;cx<5;cx++) for(let cz=0;cz<5;cz++){ const x=i*T+cx*100+65, z=j*T+cz*100+65;
      if(!land(x,z)||lake(x,z)||roadD(x,z)<50) continue;
      const zn=zone(x,z);
      if(zn==='forest'||zn==='snow'||zn==='desert'){ for(let k=0;k<(zn==='forest'?5:1);k++){ const a=x+R()*80-40, b=z+R()*80-40, y=H(a,b); if(y<120&&roadD(a,b)>24) trees.push([a,b,(zn==='desert'?0.3:0.8)+R()*0.8,y]); } continue; }
      if(zn==='bay'&&R()<0.6) continue;
      const h=zn==='city'?(near(x,z,'city',900,900)?60+R()*190:20+R()*50):zn==='ind'?9+R()*9:7+R()*8, w=(zn==='bay'?24:48)+R()*14, d=(zn==='bay'?24:48)+R()*14;
      walls[zn==='ind'?3:R()*4|0].push([x,h,z,w,d]); blocks.push({x,z,w,d,h}); }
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
    here.forEach((p,k)=>{ const q=here[k+1]||here[k-1]; if(!q) return; const a=Math.atan2(q.z-p.z,q.x-p.x), s=k%2?1:-1, x=p.x-Math.sin(a)*16*s, z=p.z+Math.cos(a)*16*s; if(roadD(x,z)>14&&land(x,z)) side.push([x,z,k]); });
    const every=(n,m)=>side.filter(p=>p[2]%n===m);
    part(pole,M.metal,every(4,0),([x,z])=>[x,4.5,z,0.35,9,0.35],true);
    part(pole,M.lamp,every(4,0),([x,z])=>[x,9.3,z,1.1,0.7,1.1]);
    part(block,M.red,every(23,5),([x,z])=>[x,1.8,z,1.5,3.6,1.5],true);
    part(block,M.wood,every(11,2),([x,z])=>[x,0.7,z,3,0.5,1],true);
    part(pole,M.metal,every(9,3),([x,z])=>[x,0.8,z,1,1.6,1],true);
    part(flat,M.manhole,here.filter((p,k)=>k%9===4),p=>[p.x+4,0.2,p.z,3,1,3]);
    part(flat,M.crack,here.filter((p,k)=>k%5===1),p=>[p.x-5,0.2,p.z+2,9,1,9]);
    many(new THREE.IcosahedronGeometry(5,1),M.leaf,trees,([x,z,k,y])=>{ o.position.set(x,y+4+4*k,z); o.scale.setScalar(k); });
    many(new THREE.CylinderGeometry(0.6,0.8,8,6),M.roof,trees,([x,z,k,y])=>{ o.position.set(x,y+4,z); o.scale.setScalar(1); });
    group.add(g); cars.blocks.push(...blocks); return {g,blocks:new Set(blocks)}; }
  function stream(n){ const ci=Math.floor(pos.x/T), cj=Math.floor(pos.z/T);
    for(const [k,t] of tiles){ const [i,j]=k.split(',').map(Number); if(Math.abs(i-ci)>3||Math.abs(j-cj)>3){ group.remove(t.g); t.g.children.forEach(m=>m.dispose()); cars.blocks=cars.blocks.filter(b=>!t.blocks.has(b)); tiles.delete(k); } }
    for(let d=0;d<=2;d++) for(let i=ci-d;i<=ci+d;i++) for(let j=cj-d;j<=cj+d;j++){ const k=i+','+j; if(tiles.has(k)) continue; tiles.set(k,tile(i,j)); if(--n<=0) return; } }
  // ---- map drawing: small round map, full map and dashboard screen ----
  function draw(g,size,view,cx,cz,labels){ const k=size/view, X=x=>size/2+(x-cx)*k, Y=z=>size/2+(z-cz)*k;
    const path=(p,col,w)=>{ g.strokeStyle=col; g.lineWidth=w; g.lineJoin='round'; g.beginPath(); p.forEach(([x,z])=>g.lineTo(X(x),Y(z))); g.stroke(); };
    g.fillStyle='#14466b'; g.fillRect(0,0,size,size);
    const fill=(p,col)=>{ g.fillStyle=col; g.beginPath(); p.forEach(([x,z])=>g.lineTo(X(x),Y(z))); g.fill(); };
    LAND.forEach(p=>{ path([...p,p[0]],'#d9c08a',Math.max(3,120*k)); fill(p,'#3f6e2e'); });
    for(const [n,rx,rz,col] of [['desert',2300,1800,'#c08a52'],['snow',2300,1100,'#eef1f4'],['city',2100,1900,'#8d8980'],['ind',1800,1200,'#77746c']]){ g.fillStyle=col; g.beginPath(); g.ellipse(X(Z[n][0]),Y(Z[n][1]),rx*k,rz*k,0,0,7); g.fill(); }
    ROADS.forEach(p=>path(p,'#f4f4f4',Math.max(2,30*k)));
    if(labels){ g.textAlign='center'; g.font='bold '+size/45+'px sans-serif'; g.lineWidth=5; g.strokeStyle='#000'; PLACES.forEach(([n,x,y])=>{ const p=W([x,y]); g.strokeText(n.toUpperCase(),X(p[0]),Y(p[1])); g.fillStyle='#fff'; g.fillText(n.toUpperCase(),X(p[0]),Y(p[1])); }); }
    const me=(x,z,col)=>{ g.fillStyle=col; g.beginPath(); g.arc(X(x),Y(z),size/70+2,0,7); g.fill(); }; me(pos.x,pos.z,'#d0142c'); if(online()) me(remote().x,remote().z,'#1565c0'); }
  const el=(css,tag='canvas')=>{ const e=document.createElement(tag); e.style.cssText='position:fixed;display:none;'+css; document.body.append(e); return e; };
  const mini=el('right:8px;top:36%;width:110px;height:110px;border-radius:50%;border:2px solid #fff;z-index:40'), big=el('left:50%;top:50%;transform:translate(-50%,-50%);width:96vmin;height:96vmin;border-radius:12px;border:3px solid #fff;z-index:90'), close=el('right:12px;top:12px;z-index:91;padding:12px 18px;font-size:16px;border-radius:10px','button');
  mini.width=mini.height=220; big.width=big.height=1200; close.textContent='✕ Close map';
  const open=on=>{ big.style.display=close.style.display=on?'block':'none'; if(on) draw(big.getContext('2d'),1200,HALF*2,0,0,true); };
  mini.onclick=()=>open(true); close.onclick=()=>open(false);
  // ---- richer cockpit: live cluster, map screen, mirror, vents, light strip ----
  function interior(){ const g=cars.cab.g, cv=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return {c:c.getContext('2d'),t}; };
    const a=cv(384,128), b=cv(256,256), trim=std({color:0x15161a,roughness:0.4,metalness:0.4}), glow=new THREE.MeshBasicMaterial({color:0x2fd8ff});
    const c=cars.cab, skin=c.hands[0].h.children[0].material, keep=new Set(c.hands.flatMap(q=>[q.arm,q.wrist]));
    g.children.forEach(o=>{ if(o.isMesh&&!keep.has(o)) o.visible=false; });
    c.lever.position.x=-0.36;
    const cap=(m,r,l,x,y,z,p,rz=0,rx=0)=>{ const o=mesh(new THREE.CapsuleGeometry(r,l,4,10),m,x,y,z,1,1,1,p); o.rotation.set(rx,0,rz); return o; };
    for(const q of c.hands){ q.h.clear(); const n=q.right?-1:1; mesh(new THREE.SphereGeometry(1,16,12),skin,0,0,0.022,0.032,0.046,0.022,q.h);
      for(let f=0;f<4;f++){ const y=0.031-f*0.021; cap(skin,0.01,0.028,n*0.028,y,0.008,q.h,1.2*n); cap(skin,0.0095,0.022,n*0.036,y,-0.016,q.h,0,1.57); cap(skin,0.009,0.018,n*0.015,y,-0.027,q.h,1.57); }
      cap(skin,0.012,0.035,-n*0.022,0.042,0.024,q.h,0.7*n); cap(skin,0.011,0.022,-n*0.008,0.06,0.006,q.h,0,1.2); }
    const body=std({color:0x0d0e10,roughness:0.55,metalness:0.2}), shell=std({color:c.paint.color,metalness:0.6,roughness:0.22,envMap:cars.env});
    const R=(m,x,y,z,w,h,d,rz=0,rx=0)=>{ const o=mesh(block,m,x,y,z,w,h,d,g); o.rotation.set(rx,0,rz); return o; };
    body.vertexColors=shell.vertexColors=true;
    R(body,-0.45,-0.57,-0.95,1.98,0.24,0.34); R(body,-0.45,-0.43,-0.98,2,0.05,0.42);
    R(body,0.57,0.04,-0.96,0.07,1.3,0.08,0.34); R(body,-1.47,0.04,-0.96,0.09,1.3,0.08,-0.34);
    R(body,-0.45,0.63,-0.75,1.8,0.1,0.4); R(body,-0.45,0.72,-0.2,1.8,0.08,0.9);
    for(const x of [0.6,-1.5]){ R(body,x,-0.58,-0.35,0.12,0.42,1.4); R(body,x,0.1,0.05,0.07,1.2,0.1); R(body,x*1.13+0.05,-0.36,-0.9,0.17,0.11,0.12); mesh(new THREE.PlaneGeometry(0.14,0.085),std({color:0xaac4da,metalness:1,roughness:0.1,envMap:cars.env}),x*1.13+0.05,-0.36,-0.835,1,1,1,g); }
    R(shell,-0.45,-0.68,-1.75,1.75,0.1,1.35,0,-0.03); R(shell,-0.45,-0.665,-1.75,0.6,0.11,1.3,0,-0.03);
    R(shell,-0.45,-0.72,-2.5,1.85,0.18,0.22); R(body,-0.45,-0.72,-2.62,1.2,0.07,0.05);
    R(body,-0.36,-0.66,-0.55,0.22,0.12,0.5);
    const P=(w,h,m,x,y,z)=>mesh(new THREE.PlaneGeometry(w,h),m,x,y,z,1,1,1,g), B=(m,x,y,z,w,h,d)=>mesh(box,m,x,y,z,w,h,d,g);
    B(trim,0,-0.385,-0.79,0.34,0.13,0.02); P(0.31,0.105,new THREE.MeshBasicMaterial({map:a.t}),0,-0.385,-0.775);
    B(trim,-0.43,-0.37,-0.79,0.24,0.2,0.02); P(0.22,0.18,new THREE.MeshBasicMaterial({map:b.t}),-0.43,-0.37,-0.775);
    B(glow,-0.45,-0.455,-0.745,2,0.006,0.006); for(const x of [-1.2,-0.75,0.36]) for(let i=0;i<4;i++) B(trim,x,-0.49-i*0.022,-0.765,0.2,0.008,0.02);
    B(trim,-0.45,0.47,-0.87,0.3,0.11,0.02); P(0.27,0.085,std({color:0x9fc4e0,metalness:1,roughness:0.08,envMap:cars.env}),-0.45,0.47,-0.855);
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
      this.curve=new THREE.CatmullRomCurve3(line(RACE).map(([x,z])=>new THREE.Vector3(x,0,z)),true,'catmullrom',0.1);
      this.length=this.curve.getLength(); this.line=this.curve.getSpacedPoints(Math.ceil(this.length/10));
      this.coins.forEach((m,i)=>{ const p=this.spot((i+0.5)/this.coins.length,(i%3-1)*4.5); m.position.set(p.x,1.4,p.z); });
      this.sun.color.set(0xffc58a); this.scene.fog.color.set(0xd9b9a0); this.scene.fog.near=350; this.scene.fog.far=1300; this.grid(-4,10); }
    this.height=H; this.sun.shadow.mapSize.set(2048,2048); this.sun.shadow.map?.dispose(); this.sun.shadow.map=null; far??=camera.far; camera.far=2600; camera.updateProjectionMatrix();
    tone=[renderer.toneMapping,renderer.toneMappingExposure]; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap; this.sun.castShadow=true; this.sun.shadow.radius=4; this.sun.shadow.bias=-0.0005; const sc=this.sun.shadow.camera; sc.left=sc.bottom=-110; sc.right=sc.top=110; sc.far=400; sc.updateProjectionMatrix(); mini.style.display='block'; };
  cars.leave=function(){ leave.call(this); mini.style.display='none'; open(false); if(tone){ [renderer.toneMapping,renderer.toneMappingExposure]=tone; camera.far=far; camera.updateProjectionMatrix(); far=undefined; tone=undefined; } };
  cars.wall=function(){ for(const b of this.blocks){ const ex=b.w/2+2, ez=b.d/2+2, dx=pos.x-b.x, dz=pos.z-b.z; if(Math.abs(dx)>=ex||Math.abs(dz)>=ez) continue;
        if(ex-Math.abs(dx)<ez-Math.abs(dz)) pos.x=b.x+Math.sign(dx)*ex; else pos.z=b.z+Math.sign(dz)*ez; if(Math.abs(this.v)>10) sfx('hit'); this.v*=0.8; this.vl*=0.5; }
    pos.x=clamp(pos.x,20-HALF,HALF-20); pos.z=clamp(pos.z,20-HALF,HALF-20);
    if((!land(pos.x,pos.z)||lake(pos.x,pos.z))&&roadD(pos.x,pos.z)>15&&this.dry){ pos.x=this.dry[0]; pos.z=this.dry[1]; this.v*=-0.3; } else this.dry=[pos.x,pos.z]; };
  cars.update=function(dt){ stream(2); update.call(this,dt); refresh(dt);
    this.sun.position.set(pos.x+60,pos.y+70,pos.z+40); this.sun.target.position.copy(pos); this.sun.target.updateMatrixWorld();
    if(online()){ const r=remote(), key=(r.cp||0)+':'+(r.cc??1); if(key!==shown){ shown=key; this.friend.clear(); this.friend.add(ccCar(paints[r.cc??1],r.cp||0,this.env)); } } };
};
