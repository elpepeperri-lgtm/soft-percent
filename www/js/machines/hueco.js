'use strict';
registerMachine({ name:'Hueco clásico', assist:true,
  build(){ const rb=.25,g=.22,x1=1.36; for(const s of [-1,1]) for(const y of [1.62,2.17,2.72]){ const xa=s*(g+rb); barX(Math.min(xa,s*x1),Math.max(xa,s*x1),y,0,rb,M.marbleBar); mcol(cCapsule(xa,y,0,s*x1,y,0,rb,{tag:'bar',fr:.8}));
      const r=mm(new THREE.TorusGeometry(rb*.86,.03,10,32),M.gold,s*(x1-.05),y,0); r.rotation.y=Math.PI/2; }
    for(const sx of [-1.66,1.66]) for(const sz of [-.3,.3]) post(sx,sz,3.15);
    this.zone={x:0,y:2.15,z:0,hx:.75,hy:1.05,hz:.9}; },
  slow(b){ return inZone(b,this.zone)&&b.machTouch>0&&b.speed()>.25; } });
