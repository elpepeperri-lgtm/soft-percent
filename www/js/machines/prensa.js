'use strict';
/* Prensa hidráulica: base de acero oscuro con pernos, pistón de cromo y manómetro. Al aplastar, lo que ya no cabe sale por los lados
   como FLUIDO (partículas PBF + MarchingCubes) que se vuelve charco. Lo rígido revienta y la aguja del manómetro salta. */
const M_STEEL=new THREE.MeshPhysicalMaterial({color:0x2b2f35,metalness:.85,roughness:.36,roughnessMap:roughTex,clearcoat:.2,clearcoatRoughness:.3});
const M_CHROME=new THREE.MeshPhysicalMaterial({color:0xeef2f6,metalness:1,roughness:.05});
registerMachine({ name:'Prensa hidráulica',
  build(){ this.lid=mcol(cCylY(0,.04,0,.82,.05,{tag:'lid',fr:.8})); this.lidM=mm(new THREE.CylinderGeometry(.82,.82,.1,64),M.gold,0,.04,0); this.lidM.userData.noMerge=true;
    const ring=mm(new THREE.RingGeometry(.86,1.18,72),M_STEEL,0,.012,0); ring.rotation.x=-Math.PI/2; const rimO=mm(new THREE.TorusGeometry(1.18,.03,12,72),M_STEEL,0,.012,0); rimO.rotation.x=Math.PI/2;
    for(let k=0;k<10;k++){ const a=k/10*TAU; mm(new THREE.CylinderGeometry(.045,.045,.035,6),M_CHROME,Math.cos(a)*1.03,.03,Math.sin(a)*1.03); } // pernos
    this.hd=mkHead(.92,.17,.92,2.88); this.hd.set(2.88,-1.95,1); this.hd.g.children[0].material=M_STEEL; this.hd.g.children[2].material=M_CHROME; // cabezal de acero, vástago de cromo
    for(let k=0;k<4;k++){ const sx=k%2?.78:-.78,sz=k<2?.78:-.78; mm(new THREE.CylinderGeometry(.05,.05,.03,6),M_CHROME,sx,.17+.015,sz,this.hd.g); }
    mm(new THREE.CylinderGeometry(.035,.05,.36,16),M_CHROME,1.36,.18,.3); const pipe=mm(new THREE.CylinderGeometry(.022,.022,.2,12),M_CHROME,1.25,.04,.26); pipe.rotation.z=Math.PI/2; // soporte y tubo hacia la base
    const gg=new THREE.Group(); MG.add(gg); gg.position.set(1.36,.5,.3); gg.rotation.set(-.12,-.4,0); gg.scale.setScalar(1.25); const face=new THREE.MeshStandardMaterial({color:0xf6f2ea,roughness:.4}); // manómetro
    const dial=mm(new THREE.CylinderGeometry(.17,.17,.05,40),face,0,0,0,gg); dial.rotation.x=Math.PI/2; const rim=mm(new THREE.TorusGeometry(.17,.022,10,40),M.gold,0,0,.02,gg);
    for(let k=0;k<=8;k++){ const a=-2.2+k/8*4.4,t=mm(new THREE.BoxGeometry(.008,.035,.006),k>6?new THREE.MeshBasicMaterial({color:0xd8342c}):M.black,Math.sin(a)*.13,Math.cos(a)*.13,.027,gg); t.rotation.z=-a; }
    this.ndl=new THREE.Group(); gg.add(this.ndl); this.ndl.position.z=.032; mm(new THREE.BoxGeometry(.012,.14,.006),new THREE.MeshBasicMaterial({color:0xc8261e}),0,.055,0,this.ndl); mm(new THREE.CylinderGeometry(.018,.018,.012,16),M.goldDk,0,0,0,this.ndl).rotation.x=Math.PI/2;
    for(const c of gg.children) c.userData.noMerge=true; this.pg=0; this.pv=0; this.pT=0;
    this.zone={x:0,y:.7,z:0,hx:1.1,hy:.9,hz:1.1}; this.lx=0; },
  // lo que ya no cabe sale por el borde del cuerpo, hacia afuera
  squeeze(b,h){ const s=b.P.s; if(b.P.rigid||b.m.glass||s<.3||b.sc<=.42||FL.n>FL.max-12) return; const rate=lerp(.25,.9,s); const sc0=b.sc; b.sc=Math.max(.42,b.sc-rate*h*.5); const dV=b.V0*(sc0**3-b.sc**3);
    this.acc=(this.acc||0)+dV; this.accMi=b.mi; const vp=b.V0/280; let rm=0; for(let i=0;i<b.n;i++){ const r=Math.hypot(b.x[3*i]-b.c[0],b.x[3*i+2]-b.c[2]); if(r>rm) rm=r; }
    let tries=0; while(this.acc>vp&&tries++<40){ const i=(Math.random()*b.n)|0,dx=b.x[3*i]-b.c[0],dz=b.x[3*i+2]-b.c[2],r=Math.hypot(dx,dz); if(r<rm*.8) continue; const ux=dx/(r||1),uz=dz/(r||1),sp=rnd(.25,.8)*lerp(.7,1.25,s);
      if(!flEmit(b.x[3*i]+ux*.06,Math.max(.12,Math.min(b.x[3*i+1],this.hd.y-this.hd.hy-.05)),b.x[3*i+2]+uz*.06,ux*sp,rnd(-.1,.15),uz*sp,b.mi,vp)) break; this.acc-=vp; }
    if(AU.thr('sq',90)){ AU.squelch(.5,s,b.m,0,3); H.light(); } },
  update(h){ const hd=this.hd; hd.t+=h; let y=hd.y,z=hd.z; let pT=0;
    if(hd.st==='idle'){ let b=null; for(const o of bodies) if(o.state==='free'&&!o.done&&Math.hypot(o.c[0],o.c[2])<.95&&o.c[1]<1.3&&o.speed()<.5){ b=o; break; } if(b){ this.settle=(this.settle||0)+h; if(this.settle>.35){ hd.st='in';hd.t=0;this.target=b;this.settle=0; } } else this.settle=0; }
    else if(hd.st==='in'){ z=lerp(-1.95,0,easeIO(Math.min(1,hd.t/.5))); if(hd.t>=.5){hd.st='down';hd.t=0;AU.hum(true);} }
    else if(hd.st==='down'){ y=Math.max(.09+.13+hd.hy,y-.55*h); const b=this.target; if(b&&b.state==='free'&&b.P&&b.P.rigid&&b.headT){ shatter(b); this.pv+=9; H.heavy&&H.heavy(); }
      if(b&&b.state==='free'&&b.headT){ pT=b.P.rigid?1:lerp(.95,.35,b.P.s); this.squeeze(b,h); if(AU.thr('press',220)){ H.medium(); AU.squelch(.45,b.P?b.P.s:.5,b.m,0,3); AU.creak(.6,0); } }
      if(y<=.09+.13+hd.hy+1e-4){ hd.st='hold';hd.t=0; } }
    else if(hd.st==='hold'){ const b=this.target; if(b&&b.state==='free'){ pT=.7; this.squeeze(b,h); } if(hd.t>.8){ hd.st='up';hd.t=0; AU.hum(false); AU.tone({f0:180,f1:90,dur:.3,gain:.12}); } }
    else if(hd.st==='up'){ y=Math.min(2.88,y+1.7*h); if(y>=2.88){hd.st='out';hd.t=0;} }
    else if(hd.st==='out'){ z=lerp(0,-1.95,easeIO(Math.min(1,hd.t/.45))); if(hd.t>=.45){hd.st='open';hd.t=0; AU.tone({type:'triangle',f0:300,f1:500,dur:.12,gain:.1});} }
    else if(hd.st==='open'){ this.lx=lerp(0,1.75,easeIO(Math.min(1,hd.t/.35))); if(hd.t>1.6){hd.st='close';hd.t=0;} }
    else if(hd.st==='close'){ this.lx=lerp(1.75,0,easeIO(Math.min(1,hd.t/.35))); if(hd.t>=.35){hd.st='idle';hd.t=0;} }
    this.pv+=((pT-this.pg)*140-this.pv*11)*h; this.pg+=this.pv*h; this.ndl.rotation.z=2.2-clamp(this.pg,-.05,1.25)*4.4; // aguja con resorte (salta al reventar)
    hd.set(y,z,h); this.lid.cx=this.lx; this.lid.upd(); this.lidM.position.x=this.lx; },
  busy(){ return this.hd.st!=='idle'; },
  vol(){ return this.acc||0; },
  expel(){ if(this.acc>0){ pudDeposit(.95,0,this.acc,this.accMi||0); this.acc=0; } if(this.target) this.target.done=true; },
  slow(b){ return this.hd.st==='down'&&b===this.target&&b.headT; } });
