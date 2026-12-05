'use strict';
/* Extrusora tipo Play-Doh: barril redondo opaco, émbolo con manivela, boquilla intercambiable (estrella/corazón/flor/espiral).
   Lo que entra al barril sale como UNA tira continua (barrido del perfil sobre una cuerda verlet) que se hincha al salir y se enrolla. */
const GOLD_IN=M.goldDk.clone(); GOLD_IN.side=THREE.BackSide;
function mkPlunger(yTop){ const g=new THREE.Group(); MG.add(g); const R=.56,hy=.09;
  mm(new THREE.CylinderGeometry(R,R,hy*2,64),M.gold,0,0,0,g); mm(new THREE.CylinderGeometry(R+.012,R+.012,.035,64),M.goldDk,0,-hy+.018,0,g); mm(new THREE.CylinderGeometry(.15,.2,.08,32),M.goldDk,0,hy+.04,0,g);
  const rod=mm(new THREE.CylinderGeometry(.06,.06,1,24),M.gold,0,0,0); rod.userData.noMerge=true;
  const wh=new THREE.Group(); MG.add(wh); const ring=mm(new THREE.TorusGeometry(.3,.032,12,48),M.gold,0,0,0,wh); ring.rotation.x=Math.PI/2; mm(new THREE.CylinderGeometry(.08,.08,.09,24),M.goldDk,0,0,0,wh);
  for(let k=0;k<3;k++){ const s=mm(new THREE.CylinderGeometry(.022,.022,.3,10),M.gold,0,0,0,wh); const a=k/3*TAU; s.rotation.set(0,-a,Math.PI/2); s.position.set(Math.cos(a)*.15,0,Math.sin(a)*.15); }
  mm(new THREE.CylinderGeometry(.045,.045,.22,16),M.goldDk,.3,.11,0,wh); mm(new THREE.SphereGeometry(.065,20,14),M.goldDk,.3,.24,0,wh); // manivela
  const col=mcol(cCylY(0,yTop,-1.95,R,hy,{tag:'head',fr:1}));
  const housing=mm(new THREE.BoxGeometry(1.3,.7,.9),M.marble,0,yTop+.55,-2.05); mm(new THREE.BoxGeometry(1.34,.06,.94),M.gold,0,yTop+.92,-2.05);
  const arm=mm(new THREE.CylinderGeometry(.07,.07,1,24),M.gold,0,yTop+.55,-1.4); arm.rotation.x=Math.PI/2; arm.userData.noMerge=true;
  return {g,col,arm,rod,wh,hy,yTop,y:yTop,z:-1.95,st:'idle',t:0,set(y,z,h){ const vy=(y-this.y)/h,vz=(z-this.z)/h; this.y=y;this.z=z; col.cy=y;col.cz=z;col.vy=vy;col.vz=vz;col.vx=0;col.upd(); g.position.set(0,y,z);
    const len=Math.max(.05,(-1.6)-z),top=this.yTop+.55; arm.scale.y=len+.001; arm.position.set(0,top,-1.6-len/2);
    const L=Math.max(.05,top-(y+hy)); rod.scale.y=L; rod.position.set(0,y+hy+L/2,z); wh.position.set(0,top+.05,z); wh.rotation.y=(this.yTop-y)*5; } }; }
let EXT_HINT=false;
registerMachine({ name:'Extrusora', variants:true, cam:{up:1.05,dist:5.9},
  build(){ const inner=.6,t=.07,y0=1.32,y1=2.75,mid=(y0+y1)/2,hh=(y1-y0)/2,Ro=inner+t;
    mm(new THREE.CylinderGeometry(Ro,Ro,hh*2,72,1,true),M.gold,0,mid,0); mm(new THREE.CylinderGeometry(inner,inner,hh*2,72,1,true),GOLD_IN,0,mid,0).castShadow=false;
    const lip=mm(new THREE.TorusGeometry(inner+t/2,t*.62,16,72),M.gold,0,y1,0); lip.rotation.x=Math.PI/2;
    for(const yb of [y0+.22,y1-.26]){ const b=mm(new THREE.TorusGeometry(Ro,.028,12,72),M.goldDk,0,yb,0); b.rotation.x=Math.PI/2;
      for(let k=0;k<8;k++){ const a=k/8*TAU+.2,s=mm(new THREE.CylinderGeometry(.034,.034,.03,16),M.goldDk,Math.cos(a)*(Ro+.03),yb,Math.sin(a)*(Ro+.03)); s.rotation.set(0,-a,-Math.PI/2); } } // tornillos
    mcol(cTubeY(0,mid,0,inner,t,hh,{tag:'wall'}));
    this.prof=MOLDP[S.mold%MOLDP.length]; const polar=profToPolar(this.prof,1,0); let rm=0; for(let i=0;i<this.prof.length;i+=2) rm=Math.max(rm,Math.hypot(this.prof[i],this.prof[i+1]));
    const W=Ro+.05,sh=new THREE.Shape(); sh.absarc(0,0,W,0,TAU,false);
    const hp=new THREE.Path(); for(let i=0;i<this.prof.length/2;i++){ const x=this.prof[2*i],y=this.prof[2*i+1]; if(i===0) hp.moveTo(x,y); else hp.lineTo(x,y); } hp.closePath(); sh.holes.push(hp);
    const pl=mm(new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:2,curveSegments:48}),M_CHROME,0,y0-.12,0); pl.rotation.x=-Math.PI/2; // disco de molde de acero pulido: se ve la forma
    for(let k=0;k<36;k++){ const a=k/36*TAU,n=mm(new THREE.BoxGeometry(.028,.1,.03),M.goldDk,Math.cos(a)*(W+.012),y0-.06,Math.sin(a)*(W+.012)); n.rotation.y=-a; } // canto moleteado
    const rimM=mm(new THREE.TorusGeometry(W+.004,.018,8,72),M.gold,0,y0+.005,0); rimM.rotation.x=Math.PI/2;
    const col=mm(new THREE.TorusGeometry(rm+.05,.035,12,48),M.goldDk,0,y0-.15,0); col.rotation.x=Math.PI/2; // collar de la boquilla
    mcol(cPlate(0,y0-.06,0,W,.06,W,[{x:0,z:0,prof:polar}],{tag:'mold',fr:1}));
    for(let k=0;k<4;k++){ const a=k/4*TAU+Math.PI/4; post(Math.cos(a)*(Ro-.02),Math.sin(a)*(Ro-.02),y0-.12,.055); }
    // manivela lateral: engranaje, brazo y perilla; gira mientras baja el émbolo
    const cr=this.crank=new THREE.Group(); MG.add(cr); cr.position.set(Ro+.06,mid+.1,0); const nm=o=>{ o.userData.noMerge=true; return o; };
    const gear=nm(mm(new THREE.CylinderGeometry(.2,.2,.05,24),M.goldDk,.03,0,0,cr)); gear.rotation.z=Math.PI/2; for(let k=0;k<16;k++){ const a=k/16*TAU,tth=nm(mm(new THREE.BoxGeometry(.05,.05,.045),M.goldDk,.03,Math.cos(a)*.215,Math.sin(a)*.215,cr)); tth.rotation.x=a; }
    nm(mm(new THREE.CylinderGeometry(.05,.05,.12,16),M.gold,.1,0,0,cr)).rotation.z=Math.PI/2; const arm=nm(mm(new THREE.BoxGeometry(.04,.38,.07),M.gold,.17,.16,0,cr)); arm.geometry.translate(0,0,0);
    const kn=nm(mm(new THREE.CylinderGeometry(.045,.05,.18,16),M_WOOD||M.goldDk,.27,.32,0,cr)); kn.rotation.z=Math.PI/2; nm(mm(new THREE.SphereGeometry(.05,16,10),M.gold,.37,.32,0,cr));
    mm(new THREE.CylinderGeometry(.06,.07,.08,16),M.gold,Ro+.02,mid+.1,0).rotation.z=Math.PI/2; // buje en el barril
    mkLid(this); this.hd=mkPlunger(2.98); this.hd.set(2.98,-1.95,1); this.nozzle=new V3(0,y0-.16,0); this.y0=y0; this.zone={x:0,y:2,z:0,hx:.7,hy:.9,hz:.7}; this.rope=null; this.push=0; },
  onTouch(type,dx,dy){ if(this.hd.st!=='down'||!(dy>0)) return this.hd.st==='down'; this.push=Math.min(.6,this.push+dy*.0045); return true; }, // deslizar hacia abajo empuja el émbolo
  update(h){ lidCycle(this,h,2.4); const hd=this.hd; hd.t+=h; let y=hd.y,z=hd.z;
    if(hd.st==='idle'){ let b=null; for(const o of bodies) if(o.state==='free'&&!o.done&&Math.hypot(o.c[0],o.c[2])<.6&&o.c[1]<2.9&&o.speed()<.7&&(!b||o.c[1]<b.c[1])) b=o;
      if(b){ this.settle=(this.settle||0)+h; if(this.settle>.3){ hd.st='in';hd.t=0;this.settle=0; } } else this.settle=0; }
    else if(hd.st==='in'){ z=lerp(-1.95,0,easeIO(Math.min(1,hd.t/.45))); if(hd.t>=.45){ hd.st='down';hd.t=0;AU.hum(true); this.push=0; this.tg=bodies.filter(o=>o.state==='free'&&Math.hypot(o.c[0],o.c[2])<.66&&o.c[1]<3.1); this.vt0=this.tg.reduce((a,o)=>a+bodyVol(o),0)||1; // todo lo que quedó dentro del barril
        if(!EXT_HINT){ EXT_HINT=true; toast('Desliza hacia abajo para empujar'); } } }
    else if(hd.st==='down'){ const tg=this.tg=this.tg.filter(o=>o.state==='free'); if(!tg.length){ hd.st='up'; AU.hum(false); }
      else { const rig=tg.find(o=>o.P&&o.P.rigid&&o.headT); if(rig){ shatter(rig); }
        else { const b=tg[0],s=b.P.s, yb=this.y0+.12+hd.hy, p=Math.min(this.push,1.5*h); this.push-=p; y=Math.max(yb,y-lerp(.1,.3,s)*h-p*lerp(.5,1,s)); // baja solo despacio; el dedo lo empuja (lo firme opone más resistencia)
          const Vc=Math.PI*.36*Math.max(0,(y-hd.hy)-this.y0); let Vb=0; for(const o of tg) Vb+=o.V0*o.sc**3; // barril redondo: cuando ya no cabe, sale por la boquilla
          if(Vc<Vb*1.5||y<=yb+1e-4){ let k=Math.min(1,Math.cbrt(Vc/1.5/Vb)); if(y<=yb+1e-4) k=Math.min(k,1-.35*h); let Vn=0; for(const o of tg) Vn+=bodyVol(o); const fr=Vn/this.vt0; if(y<=yb+1e-4&&fr<.12) k=Math.min(k,1-2.4*h); let dV=0; /* la cola sale más rápido */
            for(const o of tg){ const sc0=o.sc; o.sc=Math.max(.03,o.sc*k); dV+=o.V0*(sc0**3-o.sc**3); }
            if(!this.rope||!this.rope.pin){ this.rope=getRope(b.mi,S.mold%MOLDP.length); this.rope.soft(s); }
            const r=this.rope; r.tsCur=fr<.12?Math.max(.22,Math.sqrt(fr/.12)):1; const A=r.area*(r.ps*r.swell*r.tsCur)**2; r.feed+=dV/A; r.vol+=dV; /* cola: la tira se adelgaza al final */ while(r.feed>RSP){ r.feed-=RSP; if(r.N>=r.brkN||!r.insert(this.nozzle.x,this.nozzle.y,this.nozzle.z)){ r.pin=false; if(AU.thr('snap',120)){ AU.thwip(0); H.light(); } break; } }
            if(r.N>1){ r.o[4]=r.x[4]+.006; }
            if(dV>0&&AU.thr('ext',90)){ H.light(); AU.squelch(.35,.8,b.m,0,2); }
            for(const o of tg) if(o.sc<=.031){ this.rope.vol+=bodyVol(o); o.dispose(); if(o===cur) next.t=.8; } /* lo último ya salió por la boquilla: el barril queda vacío */
            if(tg.every(o=>o.state!=='free')){ AU.noise({type:'highpass',f0:2600,f1:700,dur:.28,gain:.14}); AU.thwip(0); H.medium(); if(this.rope) this.rope.pin=false; /* "pff" de aire y la cola se corta sola */ hd.st='up'; AU.hum(false); this.ot=0; } } } } }
    else if(hd.st==='up'){ y=Math.min(2.98,y+1.6*h); if(y>=2.98){hd.st='out';hd.t=0;} }
    else if(hd.st==='out'){ z=lerp(0,-1.95,easeIO(Math.min(1,hd.t/.45))); if(hd.t>=.45){hd.st='idle';hd.t=0;} }
    hd.set(y,z,h); this.crank.rotation.x=(hd.yTop-y)*7; },
  busy(){ return this.hd.st!=='idle'; },
  slow(b){ return this.hd.st==='down'&&this.tg&&this.tg[0]===b&&b.sc<.97&&b.sc>.82; } });
