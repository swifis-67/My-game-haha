// Draws the 2-player games. Used by the phone (two.html) and by the TV (tv.html).
function drawTwo(g,W,H,s){
  var R = Math.round, U = H*0.045;
  function box(c,x,y,w,h){ g.fillStyle = c; g.fillRect(x,y,w,h); }
  function dot(c,x,y,r){ g.fillStyle = c; g.beginPath(); g.arc(x,y,Math.max(0,r),0,6.283); g.fill(); }
  function line(c,w,x1,y1,x2,y2){ g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); }
  function text(t,x,y,size,max){ g.textAlign = 'center'; g.font = 'bold '+R(size)+'px system-ui'; g.lineWidth = 4; g.strokeStyle = '#000'; g.fillStyle = '#fff'; g.strokeText(t,x,y,max||W); g.fillText(t,x,y,max||W); }
  var SHIRT = ['#1565c0','#e8590c'];
  // a stick person standing on (x,y). o: low, swing(0..1 of legs), arms [[dx,dy],[dx,dy]] in units
  function man(i,x,y,u,o){
    o = o||{}; var low = o.low||1, sw = o.swing||0, a = o.arms||[[-1.3,2.8+sw],[1.3,2.8-sw]];
    function seg(x1,y1,x2,y2){ line(SHIRT[i],u*0.55,x+x1*u,y-y1*u*low,x+x2*u,y-y2*u*low); }
    seg(0,2.2,-0.6,Math.max(0,sw)); seg(0,2.2,0.6,Math.max(0,-sw)); seg(0,2.2,0,4.2);
    seg(0,3.9,a[0][0],a[0][1]); seg(0,3.9,a[1][0],a[1][1]);
    dot('#f2c29b',x,y-u*5.1*low,u*0.8);
  }
  function split(){ box('#ffd93d',W/2-2,0,4,H); }
  function each(draw){
    s.p.forEach(function(p,i){ var x0 = i*W/2; g.save(); g.beginPath(); g.rect(x0,0,W/2,H); g.clip(); draw(p,i,x0,x0+W/4,W/2); g.restore(); });
    split();
  }
  function head(p,i,info){
    var cx = i*W/2+W/4;
    text('PLAYER '+(i+1)+(p.seen?'':' - step into camera'),cx,H*0.08,H*0.055,W/2-10);
    if(info!==undefined) text(info,cx,H*0.16,H*0.05,W/2-10);
    if(p.noteT>0) text(p.note,cx,H*0.3,H*0.08,W/2-10);
  }
  function bar(x0,v){ box('#0008',x0+W*0.05,H*0.19,W*0.4,H*0.025); box('#2ecc71',x0+W*0.05,H*0.19,W*0.4*Math.max(0,Math.min(1,v)),H*0.025); }
  function ball(x,y,r,c){ dot(c,x,y,r); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); }

  box('#101735',0,0,W,H);
  if(s.phase==='menu' || !s.game){ text('👥 2 PLAYERS',W/2,H*0.45,H*0.12); text('Pick a game on the phone',W/2,H*0.6,H*0.06); return; }
  var game = s.game;

  // ---------- road games ----------
  if(game==='dodge'||game==='hurdles'||game==='ski'||game==='wake'||game==='gridiron'){
    var look = {dodge:['#8fd3ff','#4a7a3a','#44474f'],hurdles:['#ffb38a','#4a7a3a','#b5462f'],ski:['#bfe3ff','#dfefff','#f7fbff'],wake:['#8fd3ff','#155e75','#1f7fa6'],gridiron:['#8fd3ff','#2e6b2e','#3f8f3a']}[game];
    each(function(p,i,x0,cx,half){
      var top = H*0.3, floor = H*0.93;
      box(look[0],x0,0,half,top); box(look[1],x0,top,half,H-top);
      function y(k){ return top+(floor-top)*k; }
      function wide(k){ return half*(0.08+0.82*k); }
      function lane(l,k){ return cx+l*wide(k)/3; }
      g.fillStyle = look[2]; g.beginPath(); g.moveTo(cx-wide(0)/2,y(0)); g.lineTo(cx+wide(0)/2,y(0)); g.lineTo(cx+wide(1.15)/2,y(1.15)); g.lineTo(cx-wide(1.15)/2,y(1.15)); g.fill();
      [-0.5,0.5].forEach(function(l){ for(var n=0;n<8;n++){ var a = ((n+s.scroll)%8)/8, b = a+0.06; line(game==='ski'?'#90a4ae':'#fffa',3,lane(l,a*a),y(a*a),lane(l,b*b),y(b*b)); } });
      var list = (p.obs||[]).slice().sort(function(a,b){ return b.z-a.z; });
      function obstacle(o){
        var k = Math.max(0,1-o.z); k = k*k; if(k>1.12) return;
        var w = wide(k)/3, h = H*(0.03+0.27*k), yy = y(k), ox = lane(o.lane,k);
        if(o.type==='wall'){ box('#d63031',ox-w*0.45,yy-h,w*0.9,h); box('#fff',ox-w*0.45,yy-h*0.65,w*0.9,h*0.18); }
        else if(o.type==='jump'||o.type==='duck'){
          var full = wide(k), by = o.type==='jump' ? yy-h*0.3 : yy-h*0.95;
          box('#555',cx-full/2,by,full*0.03,yy-by); box('#555',cx+full*0.47,by,full*0.03,yy-by); box(o.type==='jump'?'#ffd32a':'#e056fd',cx-full/2,by,full,h*0.2);
          if(k>0.15) text(o.type==='jump'?'JUMP':'DUCK',cx,by-4,8+H*0.04*k);
        }
        else if(o.type==='gate'){ box('#ff6d00',ox-w*0.45,yy-h,w*0.07,h); box('#ff6d00',ox+w*0.38,yy-h,w*0.07,h); box('#ffd93d',ox-w*0.45,yy-h,w*0.9,h*0.15); }
        else if(o.type==='tree'){ box('#6b4423',ox-w*0.07,yy-h*0.3,w*0.14,h*0.3); g.fillStyle = '#1b5e20'; g.beginPath(); g.moveTo(ox-w*0.4,yy-h*0.25); g.lineTo(ox+w*0.4,yy-h*0.25); g.lineTo(ox,yy-h*1.2); g.fill(); }
        else if(o.type==='ramp'){ g.fillStyle = '#8d6e63'; g.beginPath(); g.moveTo(ox-w*0.45,yy); g.lineTo(ox+w*0.45,yy); g.lineTo(ox+w*0.3,yy-h*0.35); g.lineTo(ox-w*0.3,yy-h*0.35); g.fill(); }
        else if(o.type==='tackle') man(1-i,ox,yy,h/5.5,{arms:[[-2,3.5],[2,3.5]]});
        else dot(game==='wake'?'#e53935':'#7b6c5f',ox,yy-h*0.25,Math.min(w*0.3,h*0.4));
      }
      list.filter(function(o){ return o.z>0.02; }).forEach(obstacle);
      var k = 0.92, px = lane(p.lane||0,k), feet = y(k)-(p.jump?H*0.14:0);
      dot('#0004',px,y(k),U*0.8);
      if(game==='ski') { line('#c62828',U*0.3,px-U,feet+U*0.4,px-U*0.5,feet-U*0.4); line('#c62828',U*0.3,px+U,feet+U*0.4,px+U*0.5,feet-U*0.4); }
      if(game==='wake') box('#ffd600',px-U*1.3,feet-U*0.2,U*2.6,U*0.4);
      man(i,px,feet,U,{low:p.duck?0.55:1,swing:Math.sin((p.step||0)*3.14159)*0.6});
      list.filter(function(o){ return o.z<=0.02; }).forEach(obstacle);
      var info = game==='dodge' ? '❤ '.repeat(Math.max(0,p.lives))+' score '+p.score : (game==='ski'||game==='wake') ? 'score '+p.score+'   ⏱ '+Math.max(0,Math.ceil(s.time)) : Math.floor(p.dist)+(game==='gridiron'?' / 100 yards':' / 100 m');
      head(p,i,info);
      if(game==='hurdles'||game==='gridiron') bar(x0,p.dist/100);
    });
  }
  // ---------- races ----------
  else if(game==='sprint'||game==='swim'||game==='climb'){
    each(function(p,i,x0,cx,half){
      var d = p.dist||0;
      if(game==='climb'){
        box('#9fc9e8',x0,0,half,H); box('#7b6c5f',x0+half*0.12,0,half*0.76,H);
        for(var n=0;n<26;n++){ var yy = ((n*H*0.13+d*H*0.11)%(H*1.3))-H*0.15; dot(['#ff5252','#ffd600','#42a5f5','#66bb6a'][n%4],cx+((n*97)%100-50)/100*half*0.66,yy,U*0.35); }
        man(i,cx,H*0.85,U*1.3,{arms:[[-1.3,4+(p.arm?p.arm[1]:0)*1.6],[1.3,4+(p.arm?p.arm[0]:0)*1.6]]});
      } else if(game==='swim'){
        box('#1496c8',x0,0,half,H);
        for(var m=0;m<12;m++){ var wy = ((m*H*0.1+d*H*0.12)%(H*1.2))-H*0.1; line('#ffffff66',3,x0+half*0.1,wy,x0+half*0.9,wy); }
        var by = H*0.65; box('#f2c29b',cx-U,by-U,U*2,U*3.5); dot(SHIRT[i],cx,by-U*1.8,U*0.9);
        [1,0].forEach(function(n,k){ var sx = k?U:-U, a = p.arm?p.arm[n]:0; line('#f2c29b',U*0.6,cx+sx,by-U*0.5,cx+sx*2.2,by-U*0.5-a*U*2); });
      } else {
        box('#8fd3ff',x0,0,half,H*0.45); box('#b5462f',x0,H*0.45,half,H*0.55);
        for(var t=0;t<6;t++){ var px = x0+((t*half/5-d*half*0.12)%(half*1.2)+half*1.2)%(half*1.2)-half*0.1; line('#fff',4,px,H*0.5,px-half*0.12,H); }
        man(i,cx,H*0.85,U*1.4,{swing:Math.sin(d*2)*0.9*Math.min(1,p.speed/4)});
      }
      head(p,i,Math.floor(d)+' / '+s.goal+' m'); bar(x0,d/s.goal);
    });
  }
  // ---------- long jump, javelin, discus ----------
  else if(game==='longjump'||game==='javelin'||game==='discus'){
    each(function(p,i,x0,cx,half){
      var fy = H*0.82, line0 = x0+half*0.55;
      box('#8fd3ff',x0,0,half,fy); box('#3f8f3a',x0,fy,half,H-fy); box(game==='longjump'?'#d7b98c':'#4aa043',line0,fy,half*0.45,H*0.05); box('#fff',line0-3,fy-4,6,H*0.08);
      var fly = p.fly||0, px = x0+half*0.08+Math.min(1,(p.run||0)/20)*half*0.47, far = Math.min(1,(p.last||0)/60);
      if(game==='discus') px = x0+half*0.2;
      if(game==='longjump' && fly && p.last){ var k = fly; man(i,px+k*far*half*2.5,fy-Math.sin(k*3.14)*H*0.22,U,{swing:0.6}); }
      else {
        man(i,px,fy,U,{swing:Math.sin((p.run||0)*2.5)*0.8});
        if(game!=='longjump' && p.wait>0 && p.last){ var ox = px+fly*(x0+half*0.95-px)*Math.min(1,(p.last)/70), oy = fy-U*4-Math.sin(fly*3.14)*H*0.3+fly*U*4;
          if(game==='javelin') line('#eceff1',5,ox-U*1.5,oy+(fly-0.5)*U*-1,ox+U*1.5,oy+(fly-0.5)*U); else dot('#546e7a',ox,oy,U*0.6); }
      }
      head(p,i,'best '+(p.best||0).toFixed(1)+' m   tries '+p.tries);
      if(game==='discus') bar(x0,(p.power||0)/100);
    });
  }
  // ---------- aiming games ----------
  else if(game==='fruit'||game==='shooting'||game==='darts'){
    each(function(p,i,x0,cx,half){
      var cy = H*0.6, sx = half*0.44, sy = H*0.34;
      function X(v){ return cx+v*sx; } function Y(v){ return cy-v*sy; }
      box({fruit:'#3b2a20',shooting:'#8d6e63',darts:'#5d4037',keeper:'#3f9142'}[game],x0,0,half,H);
      var R0 = Math.min(sx,sy);
      if(game==='darts'){ [[0.8,'#222'],[0.6,'#eee'],[0.4,'#2e7d32'],[0.22,'#c62828'],[0.1,'#2e7d32']].forEach(function(r){ dot(r[1],cx,cy,r[0]*R0); }); (p.marks||[]).forEach(function(m){ dot('#ffd600',cx+m.x*R0,cy-m.y*R0,U*0.25); }); }
      if(game==='keeper'){ line('#fff',8,X(-1),Y(1),X(1),Y(1)); line('#fff',8,X(-1),Y(1),X(-1),Y(-0.9)); line('#fff',8,X(1),Y(1),X(1),Y(-0.9)); man(i,X(p.body||0),Y(-0.9),U,{}); }
      (p.items||[]).forEach(function(q){
        if(game==='fruit'){ ball(X(q.x),Y(q.y),U*1.1,q.bad?'#111':'hsl('+q.hue+',80%,55%)'); if(q.bad) text('💣',X(q.x),Y(q.y)+U*0.4,U); }
        else if(game==='shooting'){ var r = U*1.5; dot(q.bad?'#1565c0':'#c62828',X(q.x),Y(q.y),r); dot('#fff',X(q.x),Y(q.y),r*0.6); dot(q.bad?'#1565c0':'#c62828',X(q.x),Y(q.y),r*0.3); }
        else { var k = Math.min(1,q.age/1.7); g.strokeStyle = '#ffeb3b'; g.lineWidth = 4; g.beginPath(); g.arc(X(q.x),Y(q.y),U*1.2,0,6.283); g.stroke(); ball(cx+(X(q.x)-cx)*k,H*0.4+(Y(q.y)-H*0.4)*k,U*(0.2+k*0.9),'#fff'); }
      });
      if(game==='fruit'||game==='keeper') (p.hands||[]).forEach(function(h){ dot(game==='keeper'?'#ff8a00':'#29b6f6',X(h.x),Y(h.y),U*(game==='keeper'?1:0.7)); });
      else { var a = p.aim||{x:0,y:0}, ax = game==='darts'?cx+a.x*R0:X(a.x), ay = game==='darts'?cy-a.y*R0:Y(a.y); g.strokeStyle = '#0f6'; g.lineWidth = 4; g.beginPath(); g.arc(ax,ay,U*0.8,0,6.283); g.stroke(); line('#0f6',2,ax-U*1.2,ay,ax+U*1.2,ay); line('#0f6',2,ax,ay-U*1.2,ax,ay+U*1.2); }
      head(p,i,game==='darts'?'score '+p.score+'   darts '+p.left:game==='keeper'?'saves '+p.score+'   shot '+s.shots+'/10':'score '+p.score+'   ⏱ '+Math.max(0,Math.ceil(s.time)));
    });
  }
  // ---------- bowling, golf, baseball ----------
  else if(game==='bowling'||game==='golf'||game==='baseball'){
    each(function(p,i,x0,cx,half){
      var k = Math.min(1,p.t||0);
      if(game==='bowling'){
        box('#231733',x0,0,half,H); box('#c9975b',cx-half*0.28,H*0.22,half*0.56,H*0.78);
        var n = 0, down = !p.flying && p.wait>0 && p.noteT>0 ? 10-p.pins : 0;
        for(var row=0;row<4;row++) for(var c=0;c<=row;c++){ if(n++>=down) ball(cx+(c-row/2)*half*0.09,H*0.42-row*H*0.045,U*0.45,'#fff'); }
        var bx = cx+(p.x||0)*half*0.27;
        ball(p.flying?bx+(cx+(p.x||0)*half*0.2-bx)*k:bx,p.flying?H*0.86-k*H*0.5:H*0.86,U*(1-(p.flying?k*0.4:0)),SHIRT[i]);
        head(p,i,'score '+p.score+'   balls '+p.left);
      } else if(game==='golf'){
        box('#8fd3ff',x0,0,half,H*0.7); box('#3f9142',x0,H*0.7,half,H*0.3);
        function gx(m){ return x0+half*0.1+m/140*half*0.85; }
        line('#eee',4,gx(p.far),H*0.7,gx(p.far),H*0.52); box('#e53935',gx(p.far),H*0.52,U*1.5,U);
        man(i,x0+half*0.08,H*0.7,U*0.8,{});
        ball(gx(p.flying?p.hit*k:0),H*0.69-(p.flying?Math.sin(k*3.14)*H*0.3:0),U*0.35,'#fff');
        head(p,i,'hole at '+p.far+' m   score '+p.score+'   left '+p.left);
      } else {
        box('#8fd3ff',x0,0,half,H*0.55); box('#c9975b',x0,H*0.55,half,H*0.45);
        man(1-i,cx,H*0.55,U*0.6,{}); man(i,cx-half*0.18,H*0.92,U*1.3,{});
        if(p.flying){ if(p.hit) ball(cx+k*half*0.3,H*0.75-k*H*0.55,U*(1-k*0.7),'#fff'); else ball(cx,H*0.45+(H*0.3)*p.t,U*(0.2+p.t*0.8),'#fff'); }
        if(p.flying && !p.hit && p.t>0.8 && p.t<1.2) text('SWING!',cx,H*0.42,H*0.09);
        head(p,i,'score '+p.score+'   pitches '+p.left);
      }
    });
  }
  // ---------- tennis, table tennis, volleyball (one court) ----------
  else if(game==='tennis'||game==='pingpong'||game==='volley'){
    var fy = H*0.82;
    box(game==='pingpong'?'#1d2b4a':'#8fd3ff',0,0,W,fy); box({tennis:'#c1663a',pingpong:'#263238',volley:'#e0c39a'}[game],0,fy,W,H-fy);
    var netH = {tennis:H*0.13,pingpong:H*0.04,volley:H*0.36}[game], table = game==='pingpong'?H*0.2:0;
    if(table){ box('#0d47a1',W*0.22,fy-table,W*0.56,H*0.035); box('#222',W*0.27,fy-table,6,table); box('#222',W*0.73,fy-table,6,table); }
    line('#fff',5,W/2,fy-table,W/2,fy-table-netH);
    var xs = [W*0.16,W*0.84];
    s.p.forEach(function(p,i){
      var x = xs[i]+(p.x||0)*W*0.1, d = i?-1:1, sw = p.swing||0, y = fy-(p.jump?H*0.14:0);
      var hand = [d*(1.6+sw*0.9),2.6+sw*2.2], other = [-d*1.2,2.8];
      man(i,x,y,U,{arms:i?[hand,other]:[other,hand]});
      if(game!=='volley'){ var hx = x+hand[0]*U, hy = y-hand[1]*U; line('#222',5,hx,hy,hx+d*U*0.6,hy-U*0.6); dot(game==='pingpong'?'#d32f2f':'#1565c0',hx+d*U*1.1,hy-U*1.1,U*(game==='pingpong'?0.55:0.8)); }
      text('PLAYER '+(i+1)+(p.seen?'':' - step in'),i?W*0.75:W*0.25,H*0.08,H*0.055,W/2-10);
      text(String(p.score||0),i?W*0.62:W*0.38,H*0.2,H*0.12);
      if(p.noteT>0) text(p.note,i?W*0.75:W*0.25,H*0.3,H*0.075,W/2-10);
    });
    var b = s.ball;
    if(b && b.live){
      var k2 = b.k, hy2 = fy-U*3-table*0.4, from = xs[b.from]+(b.from?-U*3:U*3), to = xs[b.to]+(b.to?-U*3:U*3);
      var arc = {tennis:H*0.25,pingpong:H*0.16,volley:H*0.48}[game]*(b.smash?0.5:1);
      var bx2 = from+(to-from)*k2, by2 = hy2-Math.sin(Math.min(1,k2)*3.14159)*arc+Math.max(0,k2-1)*H*0.5;
      ball(bx2,by2,U*(game==='pingpong'?0.3:game==='volley'?0.85:0.45),game==='tennis'?'#d4ff3a':'#fff');
      if(k2>0.72) text('SWING!',to,fy+H*0.1,H*0.07);
    }
  }
  // ---------- boxing ----------
  else if(game==='boxing'){
    var by3 = H*0.85;
    box('#1a1030',0,0,W,by3); box('#2f6fb0',0,by3,W,H-by3);
    [0.45,0.58,0.71].forEach(function(f){ line('#fff6',3,0,H*f,W,H*f); });
    s.p.forEach(function(p,i){
      var d = i?-1:1, x = W*(i?0.62:0.38)+(p.x||0)*W*0.1-(p.hurt||0)*d*U, low = p.duck?0.65:1, pu = p.punch||0, u = U*1.6;
      var a = p.guard ? [[d*0.7,4.8],[d*1.1,4.3]] : [[d*(1.2+pu*2.6),3.6+pu*0.4],[d*0.9,3.2]];
      man(i,x,by3,u,{low:low,arms:a});
      a.forEach(function(h){ dot(i?'#d32f2f':'#1e88e5',x+h[0]*u,by3-h[1]*u*low,u*0.55); });
      var cx = i?W*0.75:W*0.25;
      text('PLAYER '+(i+1)+(p.seen?'':' - step in'),cx,H*0.08,H*0.055,W/2-10);
      box('#0008',cx-W*0.18,H*0.12,W*0.36,H*0.035); box(p.hp>30?'#2ecc71':'#e53935',cx-W*0.18,H*0.12,W*0.36*Math.max(0,p.hp)/100,H*0.035);
      if(p.noteT>0) text(p.note,cx,H*0.26,H*0.08,W/2-10);
    });
  }
  // ---------- penalty and goalkeeper, in 3D ----------
  else if(game==='penalty'||game==='keeper'){
    var k3 = s.k||0, kick = s.kicker||0, keeper = 1-kick;
    function P(x,y,d){ var m = H*1.1/d; return [W/2+x*m, H*0.35+(2.2-y)*m, m]; }
    function quad(c,pts){ g.fillStyle = c; g.beginPath(); pts.forEach(function(q,n){ var v = P(q[0],q[1],q[2]); n?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]); }); g.closePath(); g.fill(); }
    function rod(c,w,a,b){ var u = P(a[0],a[1],a[2]), v = P(b[0],b[1],b[2]); line(c,w*u[2],u[0],u[1],v[0],v[1]); }
    function shadow(x,d,r){ var v = P(x,0,d); g.fillStyle = '#0005'; g.beginPath(); g.ellipse(v[0],v[1],r*v[2],r*v[2]*0.3,0,0,6.283); g.fill(); }
    box('#8fd3ff',0,0,W,H); box('#3f9142',0,H*0.35,W,H);
    for(var d=3;d<20;d+=2) quad('#378238',[[-30,0,d],[30,0,d],[30,0,d+1],[-30,0,d+1]]);
    rod('#fff',0.08,[-7,0,8],[7,0,8]);
    for(var x=-2.6;x<=2.61;x+=0.4){ rod('#fff6',0.01,[x,0,9.3],[x,2.2,9.3]); rod('#fff6',0.01,[x,2.2,9.3],[x,2.2,8]); }
    for(var y=0;y<=2.2;y+=0.44) rod('#fff6',0.01,[-2.6,y,9.3],[2.6,y,9.3]);
    [-2.6,2.6].forEach(function(px){ rod('#ccc',0.14,[px,0,8],[px,2.2,8]); rod('#fff',0.07,[px,0,8],[px,2.2,8]); });
    rod('#fff',0.12,[-2.6,2.2,8],[2.6,2.2,8]);
    var kz = s.flying ? s.dive : s.p[keeper].zone||0, f = s.flying ? Math.min(1,k3*2) : 1;
    var kx = kz*1.8*f, a = P(kx,0,8);
    shadow(kx,8,0.6);
    g.save(); g.translate(a[0],a[1] - (s.flying&&kz ? a[2]*0.4*f : 0)); g.rotate(s.flying ? kz*1.1*f : 0);
    man(keeper,0,0,a[2]*0.3,{arms:[[-2,4.8],[2,4.8]]}); g.restore();
    if(!s.flying){ var m = P((s.aim||0)*1.8,1.1,8); g.strokeStyle = '#ffeb3b'; g.lineWidth = 4; g.beginPath(); g.arc(m[0],m[1],m[2]*0.3,0,6.283); g.stroke(); }
    var k = s.flying ? k3 : 0, bx = (s.aim||0)*1.8*k, bd = 4.5+3.5*k, by = 0.22+0.9*k+Math.sin(k*Math.PI)*0.5;
    shadow(bx,bd,0.22);
    var v = P(bx,by,bd), r = v[2]*0.22, shade = g.createRadialGradient(v[0]-r/3,v[1]-r/3,r/8,v[0],v[1],r);
    shade.addColorStop(0,'#fff'); shade.addColorStop(1,'#999'); ball(v[0],v[1],r,shade);
    var me = P(-0.8,0,4); shadow(-0.8,4,0.5); man(kick,me[0],me[1],me[2]*0.3,{});
    s.p.forEach(function(p,i){
      var score = s.fixed && i===keeper ? (s.p[kick].shots||0)-(s.p[kick].score||0) : p.score||0;
      text('PLAYER '+(i+1)+(i===kick?' ⚽ ':' 🧤 ')+score,i?W*0.75:W*0.25,H*0.09,H*0.055,W/2-10);
      if(!p.seen) text('step into camera',i?W*0.75:W*0.25,H*0.16,H*0.04,W/2-10);
    });
  }

  if(s.msg) s.msg.split('\n').forEach(function(t,n){ text(t,W/2,H*0.42+n*H*0.09,H*0.07,W-20); });
}
