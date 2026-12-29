// real 3D drones, cover crates and balls for MR. One unit = one screen pixel.
window.MR3D = async (root,W,H) => {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  const r = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  r.setPixelRatio(Math.min(devicePixelRatio,1.25)); r.setSize(W,H);
  r.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1'; root.insertBefore(r.domElement,root.querySelector('canvas'));
  const scene = new T.Scene(), dist = 1200, cam = new T.PerspectiveCamera(2*Math.atan(H/2/dist)*180/Math.PI,W/H,10,4000);
  cam.position.set(W/2,H/2,dist);
  scene.add(new T.HemisphereLight(0xffffff,0x334455,2)); const sun = new T.DirectionalLight(0xffffff,2); sun.position.set(-1,2,2); scene.add(sun);
  const mat = (color,metal=.6,rough=.35) => new T.MeshStandardMaterial({color,metalness:metal,roughness:rough});
  const dark = mat(0x22262e), steel = mat(0x8d99a8,.8,.25), glow = new T.MeshBasicMaterial({color:0xff1744}), blur = new T.MeshBasicMaterial({color:0xaaccff,transparent:true,opacity:.22,side:T.DoubleSide});
  const mesh = (g,m,parent,x=0,y=0,z=0) => { const o = new T.Mesh(g,m); o.position.set(x,y,z); parent.add(o); return o; };
  const ball = new T.SphereGeometry(1,24,16), arm = new T.BoxGeometry(80,4,6), motor = new T.CylinderGeometry(6,7,10,12), disc = new T.CircleGeometry(18,20), blade = new T.BoxGeometry(34,1,4), crateGeo = new T.BoxGeometry(1,1,1);
  function drone(){
    const d = new T.Group(); mesh(ball,steel,d).scale.set(20,13,20); mesh(ball,dark,d,0,8,0).scale.set(13,8,13); d.eye = mesh(ball,glow,d,0,-2,19); d.eye.scale.setScalar(5); d.rotors = [];
    for(const a of [.6,-.6]) mesh(arm,dark,d).rotation.y = a;
    for(const sx of [-1,1]) for(const sz of [-1,1]){ const x = sx*33, z = sz*22; mesh(motor,steel,d,x,3,z); mesh(disc,blur,d,x,10,z).rotation.x = -Math.PI/2; d.rotors.push(mesh(blade,dark,d,x,10,z)); }
    return d;
  }
  const crateMat = mat(0x8a6a42,.1,.8), edge = new T.LineBasicMaterial({color:0x2e1f0f}), braceMat = mat(0x5d4327,.1,.8);
  function crate(){
    const c = new T.Group(); mesh(crateGeo,crateMat,c); c.add(new T.LineSegments(new T.EdgesGeometry(crateGeo),edge));
    for(const a of [.78,-.78]){ const b = mesh(crateGeo,braceMat,c,0,0,.52); b.scale.set(1.3,.09,.03); b.rotation.z = a; }
    for(const [x,y,w,h] of [[0,.45,1,.1],[0,-.45,1,.1],[.45,0,.1,1],[-.45,0,.1,1]]) mesh(crateGeo,braceMat,c,x,y,.52).scale.set(w,h,.04);
    return c;
  }
  const things = {ball:()=>{ const g = new T.Group(); mesh(ball,mat(0xc6ff00,.1,.6),g); return g; },
    shuttle:()=>{ const g = new T.Group(); mesh(new T.ConeGeometry(.9,1.6,14,1,true),new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide}),g,0,.5,0).rotation.x = Math.PI; mesh(ball,mat(0xd7a36a),g,0,-.35,0).scale.setScalar(.45); return g; },
    football:()=>{ const g = new T.Group(); mesh(ball,mat(0xf5f5f5,.1,.5),g); const dot = mat(0x111111); for(const v of [[0,0,1],[0,1,0],[1,0,0],[-1,0,0],[0,-1,0],[0,0,-1]]) mesh(ball,dot,g,v[0]*.82,v[1]*.82,v[2]*.82).scale.setScalar(.3); return g; },
    drone,crate};
  const live = new Map(), used = new Set();
  return {
    // place an object (made once per key) at a screen position
    put(key,kind,x,y){ let o = live.get(key); if(!o){ o = things[kind](); o.kind = kind; o.seen = performance.now(); live.set(key,o); scene.add(o); }
      o.position.set(x,H-y,0); used.add(key); return o; },
    render(){ const now = performance.now();
      for(const [k,o] of live){ o.visible = used.has(k); if(o.visible) o.seen = now;
        else if(now-o.seen>2000){ scene.remove(o); o.traverse(c=>{ if(c.isLineSegments) c.geometry.dispose(); }); live.delete(k); } }   // old objects no longer pile up
      used.clear(); r.render(scene,cam); },
    stop(){ r.dispose(); r.forceContextLoss(); r.domElement.remove(); }
  };
};
