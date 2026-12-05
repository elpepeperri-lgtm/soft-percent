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
    const cg=new THREE.BoxGeometry(1,1,1,4,8,4),ca=cg.attributes.position.array; for(let i=0;i<ca.length;i+=3){ const yy=ca[i+1]+.5,k=yy<.3?Math.sqrt(Math.max(0,yy/.3)):1; // columna: arriba recta, punta de abajo redondeada
      const ex=Math.abs(ca[i])>.49?1:0,ez=Math.abs(ca[i+2])>.49?1:0; ca[i]*=lerp(.78,1,k)-(ex&&ez?.04:0); ca[i+2]*=lerp(.78,1,k)-(ex&&ez?.04:0); ca[i+1]=lerp(-.5+.06,ca[i+1],1)+(yy<.02?.04*(1-k):0); }
    cg.translate(0,-.5,0); cg.computeVertexNormals(); this.colIM=new THREE.InstancedMesh(cg,bodyMat(0),36); this.colIM.count=0; this.colIM.castShadow=true; this.colIM.frustumCulled=false; this.colIM.userData.noMerge=true; MG.add(this.colIM);
    this.thr=new Float32Array(36).map(()=>this.cs*rnd(.95,1.3)); this.jit=new Float32Array(72).map(()=>rnd(-1,1));
    this.len=new Float32Array(36); this.act=new Uint8Array(36); this.zone={x:0,y:y+.45,z:0,hx:1.1,hy:.8,hz:1.1}; },
  update(h){ lidCycle(this,h,2.2); const hd=this.hd; hd.t+=h; let y=hd.y,z=hd.z; const bot=this.y+.05+hd.hy;
    if(hd.st==='idle'){ let b=null; for(const o of bodies) if(o.state==='free'&&!o.done&&Math.abs(o.c[0])<.95&&Math.abs(o.c[2])<.95&&o.c[1]>this.y&&o.c[1]<this.y+1.1&&(!b||o.c[1]<b.c[1])) b=o;
      if(b&&Math.abs(b.c[0])<.95&&Math.abs(b.c[2])<.95&&b.c[1]>this.y&&b.c[1]<this.y+1.1&&b.speed()<.6){ this.settle=(this.settle||0)+h; if(this.settle>.3){ hd.st='in';hd.t=0;this.target=b;this.settle=0; if(this.mi!==b.mi) this.flush(null); this.colIM.material=bodyMat(b.mi); } } else this.settle=0;
      if(b&&b.P&&b.P.s>.78&&b.wireT) this.push(b,h,b.P.s,false); }
    else if(hd.st==='in'){ z=lerp(-1.95,0,easeIO(Math.min(1,hd.t/.45))); if(hd.t>=.45){hd.st='down';hd.t=0;AU.hum(true);} }
    else if(hd.st==='down'){ const b=this.target;
      if(!b||b.state!=='free'||Math.abs(b.c[0])>1.1||Math.abs(b.c[2])>1.1||b.c[1]<this.y-.15){ this.flush(b); if(b) b.done=true; hd.st='up'; AU.hum(false); } // se salió de la rejilla: suelta lo que colgaba
      else if(b.P.rigid){ y=Math.max(bot,y-.6*h); if(b.headT){ shatter(b); hd.st='up'; AU.hum(false); this.ot=0; } }
      else { const s=b.P.s; y=Math.max(bot,y-lerp(.2,.55,s)*h); this.push(b,h,s,b.headT||y<=bot+.001); } }
    else if(hd.st==='up'){ y=Math.min(2.9,y+1.6*h); if(y>=2.9){hd.st='out';hd.t=0;} }
    else if(hd.st==='out'){ z=lerp(0,-1.95,easeIO(Math.min(1,hd.t/.45))); if(hd.t>=.45){hd.st='idle';hd.t=0;} }
    if(this.liq) this.drip(h); hd.set(y,z,h); this.drawCols(); },
  flush(b){ const L=this.len,cs=this.cs,mi=b?b.mi:this.mi; for(let k=0;k<36;k++) if(L[k]>1e-5) this.cube({mi},-.9+(Math.floor(k/6)+.5)*cs,-.9+(k%6+.5)*cs,!b||!b.P||b.P.s<.38,clamp(L[k]/cs,.25,1.3),this.y-.02-L[k],L[k]*cs*cs); L.fill(0); },
  vol(){ let v=0; if(this.len) for(let k=0;k<36;k++) v+=this.len[k]; return v*this.cs*this.cs; }, // lo que cuelga de la rejilla también es materia
  drip(h){ const L=this.len,cs=this.cs; for(let k=0;k<36;k++){ if(L[k]<=.04||Math.random()>h*6) continue; const cx=-.9+(Math.floor(k/6)+.5)*cs,cz=-.9+(k%6+.5)*cs; const d=spawnDrop(cx+rnd(-.05,.05),this.y-.06,cz+rnd(-.05,.05),rnd(-.08,.08),-rnd(.2,.5),rnd(-.08,.08),rnd(.025,.04),this.mi,false); if(d){ d.vol=.04*cs*cs; L[k]-=.04; } } },
  drawCols(){ const L=this.len,cs=this.cs,J=this.jit; let n=0; for(let k=0;k<36;k++){ if(L[k]<.006||this.liq) continue; const cx=-.9+(Math.floor(k/6)+.5)*cs,cz=-.9+(k%6+.5)*cs;
    _v.set(cx,this.y-.02,cz); _q.setFromEuler(_e.set(0,J[2*k]*.06,0)); _s.set(cs*(.93+J[2*k+1]*.03),Math.min(L[k],cs*1.6),cs*(.93-J[2*k+1]*.03)); _m4.compose(_v,_q,_s); this.colIM.setMatrixAt(n++,_m4); }
    this.colIM.count=n; this.colIM.instanceMatrix.needsUpdate=true; },
  push(b,h,s,pressed){ const cs=this.cs,gy=this.y,x=b.x,n=b.n,L=this.len,act=this.act; act.fill(0); let na=0;
    for(let i=0;i<n;i++){ if(x[3*i+1]>gy+.14) continue; const ix=Math.floor((x[3*i]+.9)/cs),iz=Math.floor((x[3*i+2]+.9)/cs); if(ix<0||ix>5||iz<0||iz>5) continue; const k=ix*6+iz; if(!act[k]){act[k]=1;na++;} }
    if(!na) return;
    const A=na*cs*cs, rate=pressed?A*lerp(.22,.6,s):(s>.78?A*(s-.7)*.8:0); if(rate<=0) return;
    const V=b.V0*b.sc**3, dV=Math.min(V*.5,rate*h); b.sc=Math.cbrt(Math.max(V-dV,1e-6)/b.V0); const dl=dV/A, liquid=s>.78, firm=s<.38; this.liq=liquid;
    for(let k=0;k<36;k++){ if(!act[k]) continue; L[k]+=dl; const cx=-.9+(Math.floor(k/6)+.5)*cs,cz=-.9+(k%6+.5)*cs;
      if(liquid){ if(L[k]>.04){ const d=spawnDrop(cx+rnd(-.05,.05),gy-.06,cz+rnd(-.05,.05),rnd(-.08,.08),-rnd(.2,.5),rnd(-.08,.08),rnd(.025,.04)*b.scale,b.mi,false); if(d){ d.vol=.04*cs*cs; L[k]-=.04; } } }
      else if(L[k]>=this.thr[k]){ this.cube(b,cx,cz,firm,1,gy-.02-L[k],cs*cs*cs); L[k]-=cs; this.thr[k]=cs*rnd(.95,1.3); // la punta de la columna se desprende como un cubito
        if(AU.thr('cub',55)){ AU.squelch(firm?.22:.4,s,b.m,screenPan(cx,gy,cz),firm?1:3); if(firm) AU.tick(false); H.light(); } } }
    if(AU.thr('grid',300)) AU.creak(firm?.6:.3,0);
    this.mi=b.mi; if(b.sc<=.16){ const vr=bodyVol(b)/(na*cs*cs); for(let k=0;k<36;k++) if(act[k]) L[k]+=vr; // el resto (ya escondido bajo el pisón) pasa a las columnas
      if(!liquid) this.flush(b);
      AU.plop(0); H.medium(); b.dispose(); this.hd.st='up'; AU.hum(false); this.ot=0; next.t=.7; } },
  cube(b,cx,cz,firm,f,yb,vol){ const cs=this.cs,m=MATS[b.mi],y=yb+cs*f*.5;
    if(m.sheen&&m.rough>.9){ for(let i=0;i<5;i++){ const d=addDebris('blob'); d.mi=b.mi; d.vol=vol/5; d.x=cx+rnd(-.1,.1); d.y=y+rnd(-.08,.08); d.z=cz+rnd(-.1,.1); d.vx=rnd(-.3,.3); d.vy=-rnd(.1,.4); d.vz=rnd(-.3,.3); d.r=rnd(.035,.06); d.wx=rnd(-2,2); d.wz=rnd(-2,2); } return; } // la arena se desmorona
    const d=addDebris('chunk'); CHUNK_MI=b.mi; d.mi=b.mi; d.vol=vol; d.x=cx; d.y=y; d.z=cz; d.vx=rnd(-.06,.06); d.vy=-rnd(.05,.25); d.vz=rnd(-.06,.06); d.r=cs*.47;
    d.sx=rnd(.86,1.02); d.sy=f*rnd(.9,1.04); d.sz=rnd(.86,1.02); d.qt.setFromEuler(_e.set(rnd(-.08,.08),rnd(-.15,.15),rnd(-.08,.08)));
    d.wx=firm?rnd(-.6,.6):rnd(-.15,.15); d.wy=rnd(-.3,.3); d.wz=firm?rnd(-.6,.6):rnd(-.15,.15); d.sq=firm?0:rnd(.15,.3); d.sqv=0; },
  reset(){ if(this.len&&this.vol()>1e-6) this.flush(null); }, // lo que colgaba cae como cubos, nunca se borra
  expel(){ if(this.len) this.flush(null); },
  slow(b){ return false; } });
