'use strict';
/* Prensa hidráulica de taller: dos columnas de acero atrás, travesaño, rieles y un carro con cilindro hidráulico que entra sobre
   el yunque. El yunque es un plato biselado con canal de goteo que nace dentro del agujero: lo exprimido sale por el borde del
   contacto, a la altura del plato y en horizontal, y cae al agujero. Ciclo sin bucle: entra → baja → sostiene 0,5 s con la aguja
   al máximo → el disco se pega al pistón y se despega con hilos → sube → sale → el yunque baja como expulsor y el disco cae al
   frasco → el yunque vuelve limpio. Lo que ya se prensó no se vuelve a prensar. */
const M_STEEL=new THREE.MeshPhysicalMaterial({color:0x2b2f35,metalness:.85,roughness:.36,roughnessMap:roughTex,clearcoat:.2,clearcoatRoughness:.3});
const M_CHROME=new THREE.MeshPhysicalMaterial({color:0xeef2f6,metalness:1,roughness:.05});
const PRS={PT:.36,PR:.54,HR:.6,HH:.09,TOP:2.7,ZB:-1.95,CYB:2.98,DROP:2.75}; MERGEABLE.add(M_STEEL); MERGEABLE.add(M_CHROME);
registerMachine({ name:'Prensa hidráulica',
  build(){ const P=PRS,nm=o=>{ o.userData.noMerge=true; return o; };
    // yunque: plato biselado con canal de goteo y muescas, sobre un cuello que sale del agujero
    const av=this.av=new THREE.Group(); MG.add(av); const pf=[[.001,-2.6],[.2,-2.6],[.2,-.16],[.33,-.11],[.5,-.075],[P.PR,-.05],[P.PR,-.02],[P.PR-.016,0],[.48,0],[.465,-.017],[.43,-.017],[.415,0],[.001,0]].map(([a,b])=>new THREE.Vector2(a,b));
    const ag=new THREE.LatheGeometry(pf,72); ag.computeVertexNormals(); nm(mm(ag,M_STEEL,0,0,0,av)).castShadow=true;
    const inl=nm(mm(new THREE.TorusGeometry(P.PR-.004,.011,8,72),M.gold,0,-.034,0,av)); inl.rotation.x=Math.PI/2;
    for(let k=0;k<6;k++){ const a=k/6*TAU+.26,s=nm(mm(new THREE.BoxGeometry(.075,.016,.07),M.gold,Math.cos(a)*(P.PR+.012),-.012,Math.sin(a)*(P.PR+.012),av)); s.rotation.y=-a; } // muescas de goteo
    this.avTop=mcol(cCylY(0,P.PT-.05,0,P.PR,.05,{tag:'anvil',fr:.8})); this.avNeck=mcol(cCylY(0,P.PT-1.4,0,.21,1.25,{tag:'anvil',fr:.6}));
    // estructura: columnas, travesaño, rieles
    for(const sx of [-1,1]){ const x=sx*1.05,z=-2.05; mm(new THREE.CylinderGeometry(.09,.09,4,24),M_STEEL,x,2,z); mm(new THREE.CylinderGeometry(.19,.22,.1,32),M.gold,x,.05,z); mm(new THREE.CylinderGeometry(.12,.12,.06,24),M.gold,x,1.2,z);
      mcol(cCapsule(x,0,z,x,4,z,.09,{tag:'post',fr:.6})); aoSpot(x,z,.6,.4);
      const r=mm(new THREE.CapsuleGeometry(.04,2.3,6,16),M_CHROME,sx*.9,3.86,-.9); r.rotation.x=Math.PI/2; }
    mm(new THREE.BoxGeometry(2.45,.34,.42),M_STEEL,0,4.02,-2.05); mm(new THREE.BoxGeometry(2.47,.05,.44),M.gold,0,3.83,-2.05); mm(new THREE.BoxGeometry(2.47,.05,.44),M.gold,0,4.21,-2.05);
    for(const sx of [-1,1]) mm(new THREE.BoxGeometry(.06,.06,.08),M.gold,sx*.9,3.86,.27); // topes de los rieles
    // carro con cilindro hidráulico
    const car=this.car=new THREE.Group(); MG.add(car); nm(mm(new THREE.BoxGeometry(1.95,.24,.56),M_STEEL,0,3.86,0,car)); nm(mm(new THREE.BoxGeometry(1.97,.04,.58),M.gold,0,3.99,0,car));
    nm(mm(new THREE.CylinderGeometry(.22,.22,.82,32),M_STEEL,0,P.CYB+.41,0,car)); for(const y of [P.CYB+.06,P.CYB+.76]) nm(mm(new THREE.CylinderGeometry(.235,.235,.05,32),M.gold,0,y,0,car));
    const hose=nm(mm(new THREE.TorusGeometry(.16,.025,8,24,Math.PI*1.3),M.black,.24,P.CYB+.62,0,car)); hose.rotation.y=Math.PI/2;
    this.rod=nm(mm(new THREE.CylinderGeometry(.085,.085,1,24),M_CHROME,0,0,0,car));
    // pistón (platina) biselada
    const pl=this.pl=new THREE.Group(); MG.add(pl); const pp=[[.001,.09],[P.HR-.03,.09],[P.HR,.06],[P.HR,-.06],[P.HR-.025,-.09],[.001,-.09]].map(([a,b])=>new THREE.Vector2(a,b));
    const pg=new THREE.LatheGeometry(pp,64); pg.computeVertexNormals(); nm(mm(pg,M_STEEL,0,0,0,pl)).castShadow=true; const pr=nm(mm(new THREE.TorusGeometry(P.HR+.003,.014,8,64),M.gold,0,0,0,pl)); pr.rotation.x=Math.PI/2;
    nm(mm(new THREE.CylinderGeometry(.16,.16,.05,24),M.gold,0,.11,0,pl)); for(let k=0;k<6;k++){ const a=k/6*TAU; nm(mm(new THREE.CylinderGeometry(.03,.03,.025,8),M_CHROME,Math.cos(a)*.42,.1,Math.sin(a)*.42,pl)); }
    this.col=mcol(cCylY(0,P.TOP,P.ZB,P.HR,P.HH,{tag:'head',fr:1}));
    // manómetro en la columna derecha
    const gg=new THREE.Group(); MG.add(gg); gg.position.set(1.05,1.55,-1.86); gg.rotation.set(0,-.18,0); gg.scale.setScalar(1.45); const face=new THREE.MeshStandardMaterial({color:0xf6f2ea,roughness:.4});
    const dial=nm(mm(new THREE.CylinderGeometry(.17,.17,.05,40),face,0,0,0,gg)); dial.rotation.x=Math.PI/2; nm(mm(new THREE.TorusGeometry(.17,.022,10,40),M.gold,0,0,.02,gg));
    for(let k=0;k<=8;k++){ const a=-2.2+k/8*4.4,t=nm(mm(new THREE.BoxGeometry(.008,.035,.006),k>6?new THREE.MeshBasicMaterial({color:0xd8342c}):M.black,Math.sin(a)*.13,Math.cos(a)*.13,.027,gg)); t.rotation.z=-a; }
    this.ndl=new THREE.Group(); gg.add(this.ndl); this.ndl.position.z=.032; nm(mm(new THREE.BoxGeometry(.012,.14,.006),new THREE.MeshBasicMaterial({color:0xc8261e}),0,.055,0,this.ndl)); nm(mm(new THREE.CylinderGeometry(.018,.018,.012,16),M.goldDk,0,0,0,this.ndl)).rotation.x=Math.PI/2;
    nm(mm(new THREE.CylinderGeometry(.02,.02,.2,10),M_CHROME,1.05,1.36,-1.95));
    this.pg=0; this.pv=0; this.zone={x:0,y:.95,z:0,hx:1.05,hy:.85,hz:1.05}; this.st='idle'; this.t=0; this.y=P.TOP; this.z=P.ZB; this.ay=P.PT; this.strs=[]; this.apply(1); },
  // posiciones de las piezas que se mueven (y velocidades de sus colisionadores, para que empujen bien)
  apply(h){ const P=PRS,c=this.col; c.vy=(this.y-c.cy)/h; c.vz=(this.z-c.cz)/h; c.vx=0; c.cy=this.y; c.cz=this.z; c.upd(); this.pl.position.set(0,this.y,this.z);
    const top=this.y+P.HH,len=Math.max(.02,P.CYB-top); this.rod.scale.y=len; this.rod.position.set(0,top+len/2,0); this.car.position.z=this.z;
    const vy=(this.ay-.05-this.avTop.cy)/h; this.avTop.cy=this.ay-.05; this.avTop.vy=vy; this.avTop.upd(); this.avNeck.cy=this.ay-1.4; this.avNeck.vy=vy; this.avNeck.upd(); this.av.position.y=this.ay; },
  // lo que ya no cabe sale por el perímetro del contacto, a ras del plato y en horizontal
  squeeze(b,h){ const s=b.P.s; if(b.P.rigid||b.m.glass||s<.3||b.sc<=.42||FL.n>FL.max-12) return; const rate=lerp(.25,.9,s); const sc0=b.sc; b.sc=Math.max(.42,b.sc-rate*h*.5); const dV=b.V0*(sc0**3-b.sc**3);
    this.acc=(this.acc||0)+dV; this.accMi=b.mi; const vp=b.V0/280,base=this.ay+.06; let rm=0; for(let i=0;i<b.n;i++){ if(b.x[3*i+1]>base+.16) continue; const r=Math.hypot(b.x[3*i]-b.c[0],b.x[3*i+2]-b.c[2]); if(r>rm) rm=r; }
    let tries=0; while(this.acc>vp&&tries++<40){ const i=(Math.random()*b.n)|0; if(b.x[3*i+1]>base+.16) continue; const dx=b.x[3*i]-b.c[0],dz=b.x[3*i+2]-b.c[2],r=Math.hypot(dx,dz); if(r<rm*.82) continue;
      const ux=dx/(r||1),uz=dz/(r||1),sp=rnd(.35,.75)*lerp(.75,1.2,s); if(!flEmit(b.x[3*i]+ux*.05,base,b.x[3*i+2]+uz*.05,ux*sp,rnd(0,.06),uz*sp,b.mi,vp)) break; this.acc-=vp; }
    if(AU.thr('sq',90)){ AU.squelch(.5,s,b.m,0,3); H.light(); } },
  update(h){ const P=PRS; this.t+=h; const t=this.t,b=this.target,live=b&&b.state==='free'; let pT=0; const minY=this.ay+.12+P.HH;
    if(this.st==='idle'){ let c=null; for(const o of bodies) if(o.state==='free'&&!o.done&&Math.hypot(o.c[0],o.c[2])<.62&&o.c[1]<P.PT+1.2&&o.c[1]>P.PT-.1&&o.speed()<.5){ c=o; break; }
      if(c){ this.settle=(this.settle||0)+h; if(this.settle>.35){ this.st='in'; this.t=0; this.target=c; this.settle=0; AU.tone({type:'triangle',f0:260,f1:330,dur:.1,gain:.07}); } } else this.settle=0; }
    else if(this.st==='in'){ this.z=lerp(P.ZB,0,easeIO(Math.min(1,t/.5))); if(t>=.5){ this.st='down'; this.t=0; AU.hum(true); } }
    else if(this.st==='down'){ this.y=Math.max(minY,this.y-.6*h);
      if(live&&b.headT){ if(b.P.rigid){ shatter(b); this.pv+=9; H.heavy&&H.heavy(); } else { pT=lerp(.95,.4,b.P.s); this.squeeze(b,h); if(AU.thr('press',220)){ H.medium(); AU.squelch(.45,b.P.s,b.m,0,3); AU.creak(.6,0); } } }
      if(this.y<=minY+1e-4){ this.st='hold'; this.t=0; } }
    else if(this.st==='hold'){ pT=1+Math.sin(t*38)*.02; if(live) this.squeeze(b,h); if(AU.thr('hiss',260)) AU.noise({type:'bandpass',f0:2400,f1:1800,q:2,dur:.18,gain:.04});
      if(t>=.5){ this.st='peel'; this.t=0; AU.hum(false); AU.noise({type:'highpass',f0:2600,f1:700,dur:.3,gain:.12}); H.medium(); // "pff" al soltar la presión
        if(live){ b.done=true; this.stick=[]; let my=-1e9; for(let i=0;i<b.n;i++) my=Math.max(my,b.x[3*i+1]); for(let i=0;i<b.n;i++) if(b.x[3*i+1]>my-.07) this.stick.push(i);
          this.strs=[]; if(b.P.s>.3&&!b.m.glass){ const n0=STR.length; for(let k=0;k<5&&this.stick.length;k++){ const i=this.stick[(Math.random()*this.stick.length)|0]; spawnStrand(b,i,b.x[3*i]+rnd(-.05,.05),this.y-P.HH,b.x[3*i+2]+rnd(-.05,.05)); }
            for(let k=n0;k<STR.length;k++){ const s=STR[k]; s.maxL=Math.min(s.maxL,rnd(.45,.9)); this.strs.push({s,oz:s.az-this.z}); } /* se estiran y revientan mientras sube */ } } else this.stick=null; } }
    else if(this.st==='peel'){ this.y+=.34*h; const w=Math.max(0,1-t/.6); // el disco se queda pegado al pistón y se despega de a poco
      if(live&&this.stick&&w>0){ const yb=this.y-P.HH-.012,k=Math.min(1,(.35+(b.P.stick||0)*.5)*w); for(const i of this.stick){ const i3=3*i; if(b.x[i3+1]<yb){ b.x[i3+1]+=(yb-b.x[i3+1])*k; b.v[i3+1]=Math.max(b.v[i3+1],.34*w); } } b.wake(); if(AU.thr('peel',140)) AU.squelch(.25,b.P.s,b.m,0,2); }
      if(t>=.6){ this.st='up'; this.t=0; if(live){ AU.thwip(0); H.light(); } } }
    else if(this.st==='up'){ this.y=Math.min(P.TOP,this.y+1.6*h); if(this.y>=P.TOP){ this.st='out'; this.t=0; } }
    else if(this.st==='out'){ this.z=lerp(0,P.ZB,easeIO(Math.min(1,t/.45))); if(live&&t>.8&&b.c[1]>P.PT+.5){ b.wake(); for(let i=0;i<b.n;i++) b.v[3*i+1]-=4*h; } /* si se quedó pegado arriba, termina de despegarse */ if(t>=.45&&(!live||b.c[1]<PRS.PT+.5||t>2.6)){ this.st='eject'; this.t=0; AU.hum(true); AU.tone({f0:140,f1:80,dur:.35,gain:.08}); for(const d of DEB) d.sleep=false; wakeAll(); } }
    else if(this.st==='eject'){ // el yunque baja dentro del agujero y lo que tenga encima cae al frasco
      const k=easeIO(Math.min(1,t/.7)); this.ay=P.PT-P.DROP*k; if(t>=1.25){ this.st='close'; this.t=0; }
      for(const q of STR) if(!q.dead&&Math.hypot(q.ax,q.az)<P.PR+.12&&Math.abs(q.ay-P.PT)<.2){ q.dead=true; q.b.strands--; if(AU.thr('thw',60)) AU.thwip(0); } /* los hilos pegados al yunque se sueltan al bajar */
      for(const o of bodies){ if(o.state!=='free'||o.c[1]>.8||o.c[1]<-1.2) continue; const r=Math.hypot(o.c[0],o.c[2]); if(r>1.05) continue; o.wake(); for(let i=0;i<o.n;i++){ o.v[3*i]-=o.c[0]*2.5*h; o.v[3*i+1]-=2*h; o.v[3*i+2]-=o.c[2]*2.5*h; } } /* el expulsor junta al centro lo que quedó en el aro */
      for(const d of DEB){ if(d.dead||d.y>.8||d.y<-1.2||Math.hypot(d.x,d.z)>1.05) continue; d.sleep=false; d.vx-=d.x*3*h; d.vz-=d.z*3*h; } }
    else if(this.st==='close'){ const k=easeIO(Math.min(1,t/.8)); this.ay=P.PT-P.DROP*(1-k); if(t>=.8){ this.ay=P.PT; this.st='idle'; this.t=0; if(live&&b.done) b.melt(); /* el sobrante que rebotó lejos se derrite y se escurre al agujero */ this.target=null; AU.hum(false); AU.tone({type:'triangle',f0:300,f1:500,dur:.12,gain:.1}); } }
    for(let k=this.strs.length-1;k>=0;k--){ const e=this.strs[k]; if(e.s.dead){ this.strs.splice(k,1); continue; } e.s.ay=this.y-P.HH; e.s.az=e.oz+this.z; } // los hilos siguen al pistón hasta reventar
    this.pv+=((pT-this.pg)*140-this.pv*11)*h; this.pg+=this.pv*h; this.ndl.rotation.z=2.2-clamp(this.pg,-.05,1.25)*4.4; this.apply(h); },
  reset(){ const P=PRS; this.st='idle'; this.t=0; this.y=P.TOP; this.z=P.ZB; this.ay=P.PT; this.strs=[]; this.stick=null; this.target=null; this.pg=0; this.pv=0; if(this.col) this.apply(1); },
  busy(){ return this.st!=='idle'; },
  phase(){ return this.st; },
  floorAt(x,z){ if(this.st!=='eject'&&this.st!=='close'&&Math.hypot(x,z)<PRS.PR) return this.ay; },
  vol(){ return this.acc||0; },
  expel(){ if(this.acc>0){ pudDeposit(.3,0,this.acc,this.accMi||0); this.acc=0; } if(this.target) this.target.done=true; },
  slow(b){ return this.st==='down'&&b===this.target&&b.headT; } });
