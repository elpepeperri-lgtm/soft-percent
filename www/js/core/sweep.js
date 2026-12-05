'use strict';
/* ====================== cambio de máquina y limpieza: nada se borra ======================
   1) la máquina vieja suelta lo que tenía adentro y baja dentro del pedestal como un ascensor (deja de chocar y de tapar el agujero);
   2) un brazo dorado con labio de goma sale del piso y barre en espiral todo lo que quedó (cuerpos, trozos, gotas, tiras, galletas,
      fluido y charco) hacia el agujero, con arrastre húmedo y háptica suave;
   3) sube la máquina nueva (o la misma, si fue una limpieza). */
const SWEEP={on:false,st:'',t:0,to:0,mode:'',th:0,th0:0,dt:0,hT:0,hit:0,cnt:0};
let MACH_DOWN=false; // la máquina está guardada en el pedestal: no colisiona, no se actualiza y no tapa el agujero
const SW_DEPTH=3.6, SW_R0=.72, SW_R1=PED_R-.1, SW_VIN=1.45;
const swPhi=r=>-(r-SW_R0)*.42; // la hoja va curvada hacia atrás: al girar empuja todo hacia el centro
const swArm=(()=>{ const g=new THREE.Group(); g.visible=false; scene.add(g); const gold=[],lip=[],N=16;
  const lipMat=new THREE.MeshStandardMaterial({color:0x2a2321,roughness:.55,metalness:0});
  for(const off of [0,Math.PI]) for(let k=0;k<N;k++){ const r0=SW_R0+(SW_R1-SW_R0)*k/N,r1=SW_R0+(SW_R1-SW_R0)*(k+1)/N,a0=swPhi(r0)+off,a1=swPhi(r1)+off;
    const x0=Math.cos(a0)*r0,z0=Math.sin(a0)*r0,x1=Math.cos(a1)*r1,z1=Math.sin(a1)*r1,len=Math.hypot(x1-x0,z1-z0)+.012,ry=-Math.atan2(z1-z0,x1-x0),cx=(x0+x1)/2,cz=(z0+z1)/2;
    const a=new THREE.BoxGeometry(len,.09,.05); a.rotateY(ry); a.translate(cx,.105,cz); gold.push(a);
    const t=new THREE.CylinderGeometry(.018,.018,len,8); t.rotateZ(Math.PI/2); t.rotateY(ry); t.translate(cx,.16,cz); gold.push(t); // canto redondo arriba
    const l=new THREE.BoxGeometry(len,.055,.034); l.rotateY(ry); l.translate(cx,.03,cz); lip.push(l); // labio de goma que toca el piso
    if(k===N-1){ const c=new THREE.SphereGeometry(.06,16,10); c.translate(x1,.12,z1); gold.push(c); } }
  const hub=new THREE.TorusGeometry(SW_R0,.04,10,64); hub.rotateX(Math.PI/2); hub.translate(0,.13,0); gold.push(hub); // aro central: el agujero queda libre
  const mg=new THREE.Mesh(mergeGeometries(gold.map(x=>x.toNonIndexed())),M.gold),ml=new THREE.Mesh(mergeGeometries(lip.map(x=>x.toNonIndexed())),lipMat);
  for(const m of [mg,ml]){ m.castShadow=true; m.receiveShadow=true; g.add(m); } return g; })();
const machPhaseMap={idle:'IDLE',in:'RECIBIENDO',go:'RECIBIENDO',settle:'RECIBIENDO',down:'PROCESANDO',press:'PROCESANDO',xfer:'PROCESANDO',sroll:'PROCESANDO',hold:'PROCESANDO',lift:'PROCESANDO',
  cutdown:'PROCESANDO',rest:'PROCESANDO',peel:'EXPULSANDO',eject:'EXPULSANDO',cutup:'EXPULSANDO',spat:'EXPULSANDO',crumple:'EXPULSANDO',away:'EXPULSANDO',up:'EXPULSANDO',out:'EXPULSANDO',open:'EXPULSANDO',close:'LIMPIO'};
function machPhase(){ if(SWEEP.on) return 'LIMPIANDO ('+SWEEP.st+')'; const m=machine; if(!m) return '—'; const st=m.phase?m.phase():(m.rs||m.ws||(m.hd&&m.hd.st)||'idle'); return (machPhaseMap[st]||st.toUpperCase())+' · '+st; }
// el cuerpo que esperaba en el tubo vuelve a subir al dispensador (su volumen vuelve a la reserva)
function retractHold(b){ if(!b||b.state!=='hold'||b.retract!=null) return; b.retract=0; if(cur===b) cur=null; }
// un cuerpo que ya no cabe se parte en bolitas (volumen exacto) en vez de esfumarse
function bodyToBlobs(b,n=6){ const V=bodyVol(b),v=V/n,r=Math.cbrt(v*3/(4*Math.PI)); for(let i=0;i<n;i++){ const j=(Math.random()*b.n)|0,d=addDebris('blob'); d.mi=b.mi; d.vol=v; d.x=b.x[3*j]; d.y=b.x[3*j+1]; d.z=b.x[3*j+2];
    d.vx=(d.x-b.c[0])*2+rnd(-.3,.3); d.vy=rnd(.3,1); d.vz=(d.z-b.c[2])*2+rnd(-.3,.3); d.r=r; d.wx=rnd(-2,2); d.wz=rnd(-2,2); } AU.squelch(.4,b.P?b.P.s:.5,b.m,screenPan(b.c[0],b.c[1],b.c[2]),4); b.dispose(); }
function ropeToBlobs(rp){ const N=rp.N; if(N<2||!(rp.vol>0)){ rp.dispose(); return; } const K=Math.max(2,Math.min(8,Math.round(N/7))),v=rp.vol/K,r=Math.cbrt(v*3/(4*Math.PI));
  for(let k=0;k<K;k++){ const j=Math.min(N-1,Math.round((k+.5)/K*(N-1))),d=addDebris('blob'); d.mi=rp.mi; d.vol=v; d.x=rp.x[3*j]; d.y=rp.x[3*j+1]; d.z=rp.x[3*j+2]; d.vx=rnd(-.2,.2); d.vy=rnd(0,.4); d.vz=rnd(-.2,.2); d.r=Math.min(r,.09); d.wx=rnd(-2,2); d.wz=rnd(-2,2); }
  rp.vol=0; rp.dispose(); sweepReq('ropes'); }
function machineChange(i,mode='change'){ i=((i%MACH.length)+MACH.length)%MACH.length; S.machine=i; SWEEP.to=i; updMachUI(); if(SWEEP.on) return;
  Object.assign(SWEEP,{on:true,st:'down',t:0,mode,hit:0}); const m=machine; if(m.expel) m.expel(); else if(m.rope) m.rope.pin=false; // lo que había adentro sale físicamente
  for(const r of ROPES){ r.pin=false; r.still=0; } if(m.cols) for(const c of m.cols){ const k=COL.indexOf(c); if(k>=0) COL.splice(k,1); } activeCols=null; MACH_DOWN=true; AU.hum(true); AU.tone({f0:150,f1:90,dur:.5,gain:.08});
  for(const b of [...bodies]){ if(b.state==='hold') retractHold(b); else { b.wake(); b.toy=true; } } if(cur&&cur.state!=='hold') cur=null; for(const d of DEB) d.sleep=false; for(const d of DROPS) if(d.st>0) d.st=0; for(const f of FLATS) f.sleep=false; H.medium(); }
function sweepStart(){ machineChange(S.machine,'clean'); }
// empuje de la hoja: si el punto está justo delante (o la hoja ya lo alcanzó) queda pegado al frente y resbala hacia el centro
function swPush(x,z,rad,out){ const r=Math.hypot(x,z); if(r<HOLE.r-.04||r>PED_R+.25) return false; const rr=clamp(r,SW_R0,SW_R1),a=Math.atan2(z,x),w=SWEEP.w*r*SWEEP.dt+.04;
  for(let o=0;o<2;o++){ const ab=SWEEP.th+o*Math.PI+swPhi(rr); let d=a-ab; d-=Math.round(d/TAU)*TAU; const s=d*r,front=rad+.045;
    if(s>-w&&s<front){ const nr=Math.max(HOLE.r*.55,r-SW_VIN*SWEEP.dt*(r>HOLE.r+.1?1:.6)),na=ab+front/Math.max(r,.3); out[0]=Math.cos(na)*nr; out[1]=Math.sin(na)*nr; return true; } }
  return false; }
const _sw=[0,0];
function sweepItems(dt){ let n=0; const P=_sw,ih=1/Math.max(dt,1e-3);
  for(const b of bodies){ if(b.state!=='free'&&b.state!=='melt') continue; if(b.c[1]>.9) continue; const rad=(b.radMax||.3)*.8;
    if(swPush(b.c[0],b.c[2],rad,P)){ const dx=P[0]-b.c[0],dz=P[1]-b.c[2]; for(let i=0;i<b.n;i++){ b.x[3*i]+=dx; b.x[3*i+2]+=dz; b.v[3*i]=dx*ih*.6; b.v[3*i+2]=dz*ih*.6; } b.c[0]+=dx; b.c[2]+=dz; if(Math.hypot(P[0],P[1])<HOLE.r+.5) for(let i=0;i<b.n;i++) b.v[3*i+1]=Math.max(b.v[3*i+1],1.3); b.wake(); n+=3; } } // salta el aro del agujero
  for(const d of DEB){ if(d.dead||d.y>.7) continue; if(swPush(d.x,d.z,d.r||.05,P)){ d.vx=(P[0]-d.x)*ih*.5; d.vz=(P[1]-d.z)*ih*.5; d.x=P[0]; d.z=P[1]; d.sleep=false; if(Math.hypot(P[0],P[1])<HOLE.r+.42&&d.y<.3) d.vy=Math.max(d.vy,1.5); n++; } }
  for(const d of DROPS){ if(d.dead||d.y>.6) continue; if(swPush(d.x,d.z,d.r,P)){ d.x=P[0]; d.z=P[1]; d.st=0; d.vx=d.vz=0; if(Math.hypot(P[0],P[1])<HOLE.r+.42) d.vy=1.4; n++; } }
  for(const f of FLATS){ if(f.held||f.y>.6) continue; if(swPush(f.x,f.z,.3,P)){ f.vx=(P[0]-f.x)*ih*.5; f.vz=(P[1]-f.z)*ih*.5; f.x=P[0]; f.z=P[1]; f.sleep=false; if(Math.hypot(P[0],P[1])<HOLE.r+.55&&f.y<.3) f.vy=Math.max(f.vy,1.5); n+=2; } }
  for(const rp of ROPES){ for(let j=0;j<rp.N;j++){ const j3=3*j; if(rp.x[j3+1]>.6) continue; if(swPush(rp.x[j3],rp.x[j3+2],.04,P)){ const dx=P[0]-rp.x[j3],dz=P[1]-rp.x[j3+2]; rp.x[j3]+=dx; rp.x[j3+2]+=dz; rp.o[j3]+=dx*.7; rp.o[j3+2]+=dz*.7; rp.still=0; n+=.2; } } }
  const X=FL.x,V=FL.v; for(let i=0;i<FL.n;i++){ const i3=3*i; if(X[i3+1]>.6) continue; if(swPush(X[i3],X[i3+2],.05,P)){ if(Math.hypot(P[0],P[1])<HOLE.r+.42&&X[i3+1]<.3) V[i3+1]=Math.max(V[i3+1],1.4); V[i3]=(P[0]-X[i3])*ih*.5; V[i3+2]=(P[1]-X[i3+2])*ih*.5; X[i3]=P[0]; X[i3+2]=P[1]; FL.rest[i]=0; n+=.3; } }
  // lo que quedó trabado sobre la boca del agujero se va al centro y cae
  for(const d of DEB){ if(d.dead||d.y<-.6||d.y>.7) continue; const r=Math.hypot(d.x-HOLE.x,d.z-HOLE.z); if(r<HOLE.r+.3){ d.sleep=false; d.vx-=(d.x-HOLE.x)*dt*6; d.vz-=(d.z-HOLE.z)*dt*6; if(r<HOLE.r+.02) d.vy=Math.min(d.vy,-1.2); } }
  for(const b of bodies){ if(b.state!=='free'||b.c[1]<-.6||b.c[1]>.9) continue; const r=Math.hypot(b.c[0]-HOLE.x,b.c[2]-HOLE.z); if(r<HOLE.r+.05){ b.wake(); for(let i=0;i<b.n;i++){ b.v[3*i]-=(b.c[0]-HOLE.x)*dt*4; b.v[3*i+1]=Math.min(b.v[3*i+1],-1); b.v[3*i+2]-=(b.c[2]-HOLE.z)*dt*4; } } }
  for(let o=0;o<2;o++) for(const r of [1.1,1.9,2.7]){ const a=SWEEP.th+o*Math.PI+swPhi(r); eraseSplat(Math.cos(a)*r,Math.sin(a)*r,.4); } // la goma también limpia las manchas
  return n; }
// ¿queda algo sobre el pedestal?
function sweepLeft(){ let n=0; const on=(x,y,z)=>y<.8&&y>-.4&&Math.hypot(x,z)<PED_R+.1;
  for(const b of bodies) if((b.state==='free'||b.state==='melt')&&on(b.c[0],b.c[1],b.c[2])) n++; for(const d of DEB) if(!d.dead&&on(d.x,d.y,d.z)) n++; for(const f of FLATS) if(on(f.x,f.y,f.z)) n++;
  for(const rp of ROPES) if(rp.N&&on(rp.x[0],rp.x[1],rp.x[2])) n++; if(PUD.tot>.004) n++; return n; }
function sweepFrame(dt){
  if(!SWEEP.on){ if(SWEEP_REQ&&started&&!REPLAY.on&&!(machine.busy&&machine.busy())&&!TCH.body&&!(cur&&cur.state==='free')){ SWEEP_REQ=null; sweepStart(); } return; }
  next.t=Math.max(next.t,.35); SWEEP.t+=dt; SWEEP.dt=dt; const t=SWEEP.t,m=machine;
  if(SWEEP.st==='down'){ const k=Math.min(1,t/.85); m.grp.position.y=-SW_DEPTH*k*k*(3-2*k);
    if(k>=1){ m.grp.visible=false; m.grp.position.y=0; resetMachine(m); AU.hum(false); AU.tone({f0:110,f1:70,dur:.25,gain:.1}); SWEEP.st='arm'; SWEEP.t=0; SWEEP.th=SWEEP.th0=Math.random()*TAU; swArm.visible=true; AU.ragStart(); } }
  else if(SWEEP.st==='arm'){ const k=Math.min(1,t/.3); swArm.position.y=-.24*(1-k); swArm.rotation.y=-SWEEP.th; if(k>=1){ SWEEP.st='sweep'; SWEEP.t=0; } }
  else if(SWEEP.st==='sweep'){ const T=2.7,e=Math.min(1,t/T),w=TAU*1.15/T; SWEEP.w=w*(e<.15?e/.15:e>.85?(1-e)/.15+.25:1); SWEEP.th+=SWEEP.w*dt; swArm.rotation.y=-SWEEP.th; swArm.position.y=0;
    const n=sweepItems(dt); PUD.boost=1; SWEEP.hit=lerp(SWEEP.hit,Math.min(1,n/6),1-Math.exp(-dt*8)); AU.ragSet(.25+SWEEP.hit*.6);
    SWEEP.hT+=dt; if(n>0&&SWEEP.hT>.16){ SWEEP.hT=0; H.light(); }
    if(t>T&&(sweepLeft()===0||t>T+1.6)){ SWEEP.st='armdown'; SWEEP.t=0; AU.ragStop(); } }
  else if(SWEEP.st==='armdown'){ const k=Math.min(1,t/.3); swArm.position.y=-.24*k; SWEEP.th+=SWEEP.w*.4*dt; swArm.rotation.y=-SWEEP.th; PUD.boost=0;
    if(k>=1){ swArm.visible=false; SWEEP.st='up'; SWEEP.t=0; setMachineNow(SWEEP.to); const n=machine; for(const c of n.cols){ const q=COL.indexOf(c); if(q>=0) COL.splice(q,1); } activeCols=null; MACH_DOWN=true; n.grp.position.y=-SW_DEPTH; AU.hum(true); } }
  else if(SWEEP.st==='up'){ const k=Math.min(1,t/.85),e=1-(1-k)**3; m.grp.position.y=-SW_DEPTH*(1-e);
    if(k>=1){ m.grp.position.y=0; for(const c of m.cols) if(COL.indexOf(c)<0) COL.push(c); activeCols=m.cols; MACH_DOWN=false; AU.hum(false); AU.tone({type:'triangle',f0:420,f1:620,dur:.14,gain:.1}); H.medium(); wakeAll(); next.t=.45; SWEEP.on=false; SWEEP.st='';
      if(MACH[S.machine]!==machine) machineChange(S.machine); } } }
