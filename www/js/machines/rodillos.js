'use strict';
registerMachine({ name:'Rodillos dorados', assist:true,
  build(){ const rr=.42,zc=rr+.09,y=2.3,L=1.1; this.rolls=[];
    for(const s of [-1,1]){ const g=new THREE.Group(); g.position.set(s*zc,y,0); MG.add(g);
      const bv=.05,pts=[new THREE.Vector2(0,-L)]; for(let i=0;i<=6;i++){ const a=i/6*Math.PI/2; pts.push(new THREE.Vector2(rr-bv+Math.sin(a)*bv,-L+bv-Math.cos(a)*bv)); } for(let i=0;i<=6;i++){ const a=i/6*Math.PI/2; pts.push(new THREE.Vector2(rr-bv+Math.cos(a)*bv,L-bv+Math.sin(a)*bv)); } pts.push(new THREE.Vector2(0,L));
      mm(new THREE.LatheGeometry(pts,96),M.roller,0,0,0,g).rotation.x=Math.PI/2;
      for(const ez of [-1,1]){ mm(new THREE.CylinderGeometry(.12,.12,.04,40),M.goldDk,0,0,ez*(L+.012),g).rotation.x=Math.PI/2;
        for(let a=0;a<6;a++){ const an=a/6*TAU+.3,sw=mm(new THREE.SphereGeometry(.03,16,8,0,TAU,0,Math.PI/2),M.gold,Math.cos(an)*rr*.68,Math.sin(an)*rr*.68,ez*L,g); sw.rotation.x=ez*Math.PI/2; } }
      mergeStatic(g); this.rolls.push({g,w:s*2.6}); mcol(cCapsule(s*zc,y,-L,s*zc,y,L,rr,{tag:'roll',fr:1.8,w:s*2.6})); }
    mm(new THREE.BoxGeometry(2.4,1.3,.3),M.marble,0,y-.05,-L-.2); mm(new THREE.BoxGeometry(2.44,.06,.34),M.gold,0,y+.62,-L-.2); mcol(cBox(0,y-.05,-L-.2,1.2,.65,.15,.03,{tag:'block'}));
    for(const sx of [-1.15,1.15]) post(sx,-L-.2,y-.7,.06);
    this.zone={x:0,y:2.3,z:0,hx:.8,hy:.85,hz:1}; },
  update(h){ for(const r of this.rolls) r.g.rotation.z+=r.w*h; },
  slow(b){ return inZone(b,this.zone)&&b.machTouch>0&&b.speed()>.15; } });
