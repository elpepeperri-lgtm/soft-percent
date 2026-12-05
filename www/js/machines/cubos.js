'use strict';
registerMachine({ name:'Cortador de cubos',
  // como un cortador de papas real: un pisón empuja el objeto contra una rejilla de alambre; lo que pasa por debajo sale en cubos.
  // firme → cubos de bordes vivos · medio → cubos blandos que tiemblan · líquido → se escurre en gotas aunque nadie lo apriete
  build(){ const y=1.55,hs=1.05; this.y=y; this.cs=.3;
    for(const s of [-1,1]){ barX(-hs,hs,y,s*hs,.05,M.gold); mcol(cCapsule(-hs,y,s*hs,hs,y,s*hs,.05,{tag:'frame'})); const m=mm(new THREE.CapsuleGeometry(.05,hs*2,6,12),M.gold,s*hs,y,0); m.rotation.x=Math.PI/2; mcol(cCapsule(s*hs,y,-hs,s*hs,y,hs,.05,{tag:'frame'})); }
    for(let k=-3;k<=3;k++){ const c=k*.3; barX(-hs,hs,y,c,.012,M.goldDk); mcol(cCapsule(-hs,y,c,hs,y,c,.016,{tag:'wire',fr:.2})); const m=mm(new THREE.CapsuleGeometry(.012,hs*2,4,8),M.goldDk,c,y,0); m.rotation.x=Math.PI/2; mcol(cCapsule(c,y,-hs,c,y,hs,.016,{tag:'wire',fr:.2})); }
    mcol(cBox(0,y,0,.93,.02,.93,.012,{tag:'wire',fr:.3,bodyOnly:true})); // la rejilla sostiene el cuerpo (los cubos sí caen entre los alambres)
    for(const sx of [-1,1]) for(const sz of [-1,1]) post(sx*hs,sz*hs,y,.05);
    mkLid(this); this.hd=mkHead(.97,.14,.97,2.9); this.hd.set(2.9,-1.95,1);
    this.len=new Float32Array(36); this.act=new Uint8Array(36); this.zone={x:0,y:y+.45,z:0,hx:1.1,hy:.8,hz:1.1}; },
  update(h){ lidCycle(this,h,2.2); const hd=this.hd; hd.t+=h; let y=hd.y,z=hd.z; const bot=this.y+.05+hd.hy;
    if(hd.st==='idle'){ const b=cur&&cur.state==='free'?cur:null;
      if(b&&Math.abs(b.c[0])<.95&&Math.abs(b.c[2])<.95&&b.c[1]>this.y&&b.c[1]<this.y+1.1&&b.speed()<.6){ this.settle=(this.settle||0)+h; if(this.settle>.3){ hd.st='in';hd.t=0;this.target=b;this.settle=0;this.len.fill(0); } } else this.settle=0;
      if(b&&b.P&&b.P.s>.78&&b.wireT) this.push(b,h,b.P.s,false); }
    else if(hd.st==='in'){ z=lerp(-1.95,0,easeIO(Math.min(1,hd.t/.45))); if(hd.t>=.45){hd.st='down';hd.t=0;AU.hum(true);} }
    else if(hd.st==='down'){ const b=this.target;
      if(!b||b.state!=='free'){ hd.st='up'; AU.hum(false); }
      else if(b.P.rigid){ y=Math.max(bot,y-.6*h); if(b.headT){ shatter(b); hd.st='up'; AU.hum(false); this.ot=0; } }
      else { const s=b.P.s; y=Math.max(bot,y-lerp(.2,.55,s)*h); this.push(b,h,s,b.headT||y<=bot+.001); } }
    else if(hd.st==='up'){ y=Math.min(2.9,y+1.6*h); if(y>=2.9){hd.st='out';hd.t=0;} }
    else if(hd.st==='out'){ z=lerp(0,-1.95,easeIO(Math.min(1,hd.t/.45))); if(hd.t>=.45){hd.st='idle';hd.t=0;} }
    hd.set(y,z,h); },
  push(b,h,s,pressed){ const cs=this.cs,gy=this.y,x=b.x,n=b.n,L=this.len,act=this.act; act.fill(0); let na=0;
    for(let i=0;i<n;i++){ if(x[3*i+1]>gy+.14) continue; const ix=Math.floor((x[3*i]+.9)/cs),iz=Math.floor((x[3*i+2]+.9)/cs); if(ix<0||ix>5||iz<0||iz>5) continue; const k=ix*6+iz; if(!act[k]){act[k]=1;na++;} }
    if(!na) return;
    const A=na*cs*cs, rate=pressed?A*lerp(.22,.6,s):(s>.78?A*(s-.7)*.8:0); if(rate<=0) return;
    const V=b.V0*b.sc**3, dV=Math.min(V*.5,rate*h); b.sc=Math.cbrt(Math.max(V-dV,1e-6)/b.V0); const dl=dV/A, liquid=s>.78, firm=s<.38;
    for(let k=0;k<36;k++){ if(!act[k]) continue; L[k]+=dl; const cx=-.9+(Math.floor(k/6)+.5)*cs,cz=-.9+(k%6+.5)*cs;
      if(liquid){ if(L[k]>.04){ L[k]-=.04; spawnDrop(cx+rnd(-.05,.05),gy-.06,cz+rnd(-.05,.05),rnd(-.08,.08),-rnd(.2,.5),rnd(-.08,.08),rnd(.025,.04)*b.scale,b.mi,false); } }
      else if(L[k]>=cs*.85){ L[k]-=cs*.85; this.cube(b,cx,cz,firm,1);
        if(AU.thr('cub',70)){ AU.squelch(firm?.22:.4,s,b.m,screenPan(cx,gy,cz),firm?1:3); H.light(); } } }
    if(AU.thr('grid',300)) AU.creak(firm?.6:.3,0);
    if(b.sc<=.32){ if(!liquid) for(let k=0;k<36;k++) if(act[k]&&L[k]>cs*.25){ this.cube(b,-.9+(Math.floor(k/6)+.5)*cs,-.9+(k%6+.5)*cs,firm,Math.cbrt(Math.min(1,L[k]/cs))); }
      AU.plop(0); H.medium(); b.dispose(); this.hd.st='up'; AU.hum(false); this.ot=0; next.t=.7; } },
  cube(b,cx,cz,firm,f){ const d=addDebris(firm?'cube':'blob'); d.mi=b.mi; d.x=cx; d.y=this.y-.17; d.z=cz; d.vx=rnd(-.05,.05); d.vy=-rnd(.25,.55); d.vz=rnd(-.05,.05); d.r=.12*f;
    d.wx=firm?rnd(-.8,.8):rnd(-.2,.2); d.wy=rnd(-.4,.4); d.wz=firm?rnd(-.8,.8):rnd(-.2,.2); d.sq=firm?0:.35; d.sqv=0; },
  slow(b){ return false; } });
