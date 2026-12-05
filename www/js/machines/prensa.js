'use strict';
registerMachine({ name:'Prensa hidráulica',
  build(){ this.lid=mcol(cCylY(0,.04,0,.82,.05,{tag:'lid',fr:.8})); this.lidM=mm(new THREE.CylinderGeometry(.82,.82,.1,64),M.gold,0,.04,0); this.lidM.userData.noMerge=true;
    this.hd=mkHead(.92,.17,.92,2.88); this.hd.set(2.88,-1.95,1); this.zone={x:0,y:.7,z:0,hx:1.1,hy:.9,hz:1.1}; this.lx=0; },
  update(h){ const hd=this.hd; hd.t+=h; let y=hd.y,z=hd.z;
    if(hd.st==='idle'){ const b=cur&&cur.state==='free'?cur:null; if(b&&Math.hypot(b.c[0],b.c[2])<.95&&b.c[1]<1.3&&b.speed()<.5){ this.settle=(this.settle||0)+h; if(this.settle>.35){ hd.st='in';hd.t=0;this.target=b;this.settle=0; } } else this.settle=0; }
    else if(hd.st==='in'){ z=lerp(-1.95,0,easeIO(Math.min(1,hd.t/.5))); if(hd.t>=.5){hd.st='down';hd.t=0;AU.hum(true);} }
    else if(hd.st==='down'){ y=Math.max(.09+.13+hd.hy,y-.55*h); const b=this.target; if(b&&b.state==='free'&&b.P&&b.P.rigid&&b.headT){ shatter(b); }
      if(b&&b.headT&&AU.thr('press',220)){ H.medium(); AU.squelch(.45,b.P?b.P.s:.5,b.m,0,3); AU.creak(.6,0); }
      if(y<=.09+.13+hd.hy+1e-4){ hd.st='hold';hd.t=0; } }
    else if(hd.st==='hold'){ if(hd.t>.55){ hd.st='up';hd.t=0; AU.hum(false); AU.tone({f0:180,f1:90,dur:.3,gain:.12}); } }
    else if(hd.st==='up'){ y=Math.min(2.88,y+1.7*h); if(y>=2.88){hd.st='out';hd.t=0;} }
    else if(hd.st==='out'){ z=lerp(0,-1.95,easeIO(Math.min(1,hd.t/.45))); if(hd.t>=.45){hd.st='open';hd.t=0; AU.tone({type:'triangle',f0:300,f1:500,dur:.12,gain:.1});} }
    else if(hd.st==='open'){ this.lx=lerp(0,1.75,easeIO(Math.min(1,hd.t/.35))); if(hd.t>1.6){hd.st='close';hd.t=0;} }
    else if(hd.st==='close'){ this.lx=lerp(1.75,0,easeIO(Math.min(1,hd.t/.35))); if(hd.t>=.35){hd.st='idle';hd.t=0;} }
    hd.set(y,z,h); this.lid.cx=this.lx; this.lid.upd(); this.lidM.position.x=this.lx; },
  slow(b){ return this.hd.st==='down'&&b===this.target&&b.headT; } });
