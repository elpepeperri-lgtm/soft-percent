'use strict';
registerMachine({ name:'Rodillo de amasar',
  // un rodillo de mármol baja sobre el objeto y lo amasa de lado a lado. Lo blando queda como una tortilla; lo firme vuelve a su forma; lo rígido se rompe.
  build(){ this.board=.22; this.R=.22; this.rs='idle'; this.px=0; this.py=2.4; this.t=0;
    mm(new THREE.BoxGeometry(2.6,this.board,1.6),M.marbleTop,0,this.board/2,0); mm(new THREE.BoxGeometry(2.66,.04,1.66),M.gold,0,.02,0); const lip=(w,d)=>{ const y=this.board+.07; for(const k of [-1,1]){ mm(new THREE.BoxGeometry(w+.1,.14,.05),M.gold,0,y,k*(d/2+.025)); mcol(cBox(0,y,k*(d/2+.025),w/2+.05,.07,.025,.012,{tag:'lip',fr:.8})); mm(new THREE.BoxGeometry(.05,.14,d),M.gold,k*(w/2+.025),y,0); mcol(cBox(k*(w/2+.025),y,0,.025,.07,d/2,.012,{tag:'lip',fr:.8})); } }; lip(2.6,1.6);
    mcol(cBox(0,this.board/2,0,1.3,this.board/2,.8,.02,{tag:'board',fr:1.6})); aoSpot(0,0,2.1,.3);
    const g=new THREE.Group(); MG.add(g); this.pg=g; const rg=new THREE.Group(); g.add(rg); this.rg=rg; const L=.95,R=this.R,bv=.05,pts=[new THREE.Vector2(0,-L)];
    for(let i=0;i<=6;i++){ const a=i/6*Math.PI/2; pts.push(new THREE.Vector2(R-bv+Math.sin(a)*bv,-L+bv-Math.cos(a)*bv)); } for(let i=0;i<=6;i++){ const a=i/6*Math.PI/2; pts.push(new THREE.Vector2(R-bv+Math.cos(a)*bv,L-bv+Math.sin(a)*bv)); } pts.push(new THREE.Vector2(0,L));
    mm(new THREE.LatheGeometry(pts,64),M.marbleBar,0,0,0,rg).rotation.x=Math.PI/2;
    for(const ez of [-1,1]){ const hd=mm(new THREE.CylinderGeometry(.06,.07,.42,24),M.gold,0,0,ez*(L+.21),g); hd.rotation.x=Math.PI/2; mm(new THREE.SphereGeometry(.075,20,14),M.gold,0,0,ez*(L+.43),g); mm(new THREE.CylinderGeometry(.09,.09,.03,24),M.goldDk,0,0,ez*(L+.015),g).rotation.x=Math.PI/2; }
    mergeStatic(g);
    this.pc=mcol(cBox(0,this.py,0,R,R,L,R,{tag:'head',fr:1.2}));
    this.zone={x:0,y:.6,z:0,hx:1.2,hy:.7,hz:.8}; this.setP(-2.25,this.R,1); },
  setP(x,y,h){ const c=this.pc; c.vx=(x-this.px)/h; c.vy=(y-this.py)/h; c.vz=0; this.rg.rotation.z-=(x-this.px)/this.R; this.px=x; this.py=y; c.cx=x; c.cy=y; c.upd(); this.pg.position.set(x,y,0); },
  reset(){ this.rs='idle'; this.t=0; this.target=null; this.setP(-2.25,this.R,1); },
  busy(){ return this.rs!=='idle'; },
  update(h){ this.t+=h; let x=this.px,y=this.py; let b=this.target;
    if(this.rs==='idle'){ const c=cur&&cur.state==='free'?cur:null; if(c&&c.c[1]<this.board+1.2&&Math.abs(c.c[0])<1.1&&Math.abs(c.c[2])<.7&&c.speed()<.4){ this.settle=(this.settle||0)+h; if(this.settle>.35){ this.rs='go'; this.t=0; this.target=c; this.settle=0; this.pass=0; } } else this.settle=0;
    }
    else if(!b||b.state!=='free'){ this.rs='away'; }
    b=this.target; if(!b&&this.rs!=='idle') this.rs='away';
    if(this.rs==='go'){ let top=-1e9; for(let i=0;i<b.n;i++) top=Math.max(top,b.x[3*i+1]); this.h0=top-this.board; // se acerca por encima del objeto
      const up=top+this.R+.08; if(x<b.c[0]-.3&&y<up-.02){ y=Math.min(up,y+1.6*h); } else { x=lerp(x,b.c[0],1-Math.exp(-h*6)); y=lerp(y,up,1-Math.exp(-h*6)); } if(Math.abs(x-b.c[0])<.05&&this.t>.5){ this.rs='press'; this.t=0; this.cx=b.c[0]; AU.hum(true); } }
    else if(this.rs==='press'||this.rs==='roll'){ const s=b.P.s, th=Math.max(.1,this.h0*Math.pow(.55,this.pass+1)), yt=this.board+th+this.R;
      if(b.P.rigid&&b.headT){ shatter(b,.6); this.rs='away'; AU.hum(false); }
      else if(this.rs==='press'){ y=Math.max(yt,y-lerp(.35,.9,s)*h); if(y<=yt+.002){ this.rs='roll'; this.t=0; this.dir=this.pass%2?-1:1; } }
      else { const sp=lerp(.45,.9,s); x+=this.dir*sp*h; y=yt; const lim=clamp(this.cx+this.dir*.55,-.95,.95);
        if(b.headT&&AU.thr('roll',120)){ AU.squelch(.25,s,b.m,screenPan(x,y,0),2); H.light(); }
        if((this.dir>0&&x>=lim)||(this.dir<0&&x<=lim)){ this.pass++; this.dir=-this.dir; this.cx=x+this.dir*.55; if(this.pass>=3){ this.rs='away'; AU.hum(false); } } }
      if(b&&b.state==='free'){ b.xp=s>.25&&!b.m.glass?.02*(s-.2):0; b.wake(); } }
    if(this.rs==='away'){ if(b) b.xp=0; if(x>-1.9){ y=Math.min(1.5,y+1.4*h); if(y>1.2) x-=1.8*h; } else { x=lerp(x,-2.25,1-Math.exp(-h*6)); y=Math.max(this.R,y-1.4*h); } if(x<-2.2&&y<=this.R+.001){ this.rs='idle'; this.target=null; if(cur&&cur.state==='free'){ cur.toy=true; cur=null; next.t=.6; } } }
    this.setP(x,y,h); },
  slow(b){ return false; } });
