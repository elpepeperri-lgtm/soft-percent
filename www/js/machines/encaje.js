'use strict';
registerMachine({ name:'Encaje de formas', lock:true,
  build(){ this.y=1.9; this.plate=null; this.rebuild(S.shape,sizeScale()); for(const sx of [-1,1]) for(const sz of [-1,1]) post(sx*1.45,sz*.82,this.y-.12,.06); },
  rebuild(k,sc){ const G_=this.grp||MG,C_=this.cols||MC; for(const r of this.rims||[]){ G_.remove(r); r.geometry.dispose(); } this.rims=[]; if(this.plate){ G_.remove(this.plate); this.plate.geometry.dispose(); const i=COL.indexOf(this.pc); if(i>=0) COL.splice(i,1); C_.splice(C_.indexOf(this.pc),1); }
    const pM=MG,pC=MC; MG=G_; MC=C_;
    this.key=k+'_'+sc.toFixed(3); const fp=footprint(restQ(k,sc,needsFlat(k)?ROT_FLAT:null));
    const holes=[{x:0,z:0,prof:fp.map(r=>r*1.06+.03)}]; const deco=[[-1.12,k===2?1:2],[1.12,k===3?1:3]];
    for(const [dx,kk] of deco){ holes.push({x:dx,z:0,prof:footprint(restQ(kk,.5,needsFlat(kk)?ROT_FLAT:null)).map(r=>r*1.05+.02)}); }
    const W=1.55,D=.95,sh=new THREE.Shape(); const R=.18; sh.moveTo(-W+R,-D); sh.lineTo(W-R,-D); sh.quadraticCurveTo(W,-D,W,-D+R); sh.lineTo(W,D-R); sh.quadraticCurveTo(W,D,W-R,D); sh.lineTo(-W+R,D); sh.quadraticCurveTo(-W,D,-W,D-R); sh.lineTo(-W,-D+R); sh.quadraticCurveTo(-W,-D,-W+R,-D);
    for(const h of holes){ const p=new THREE.Path(),N=h.prof.length; for(let i=0;i<N;i++){ const a=-Math.PI+(i+.5)/N*TAU,r=h.prof[i]; const x=h.x+Math.cos(a)*r,z=h.z+Math.sin(a)*r; if(i===0) p.moveTo(x,-z); else p.lineTo(x,-z); } p.closePath(); sh.holes.push(p); }
    this.plate=mm(new THREE.ExtrudeGeometry(sh,{depth:.24,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:3,curveSegments:8}),M.marbleTop,0,this.y-.12,0); this.plate.rotation.x=-Math.PI/2; this.plate.userData.noMerge=true;
    for(const h of holes){ const pts=[],N=h.prof.length; for(let i=0;i<N;i+=2){ const a=-Math.PI+(i+.5)/N*TAU,r=h.prof[i]+.012; pts.push(new V3(h.x+Math.cos(a)*r,this.y+.145,h.z+Math.sin(a)*r)); }
      const rim=mm(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),120,.022,8,true),M.gold,0,0,0); rim.userData.noMerge=true; this.rims.push(rim); }
    this.pc=mcol(cPlate(0,this.y,0,W,.12,D,holes,{tag:'plate',fr:.6})); this.zone={x:0,y:this.y,z:0,hx:.8,hy:.7,hz:.8}; MG=pM; MC=pC; },
  cam:{up:3.1,dist:4.9},
  force(b){ if(b.c[1]>this.y-.2&&b.c[1]<this.y+3){ b.ax=-b.c[0]*10-b.vc[0]*4; b.az=-b.c[2]*10-b.vc[2]*4; } else { b.ax=b.az=0; }
    if(!b.sorted&&b.c[1]<this.y-.15){ b.sorted=true; AU.click(); H.medium(); sparks(0,this.y+.14,0,18,1.6,[3,2.4,1.2]); } },
  slow(b){ return inZone(b,this.zone)&&!b.sorted; } });
