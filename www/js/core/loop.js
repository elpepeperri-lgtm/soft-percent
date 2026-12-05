'use strict';
/* ====================== bucle principal ====================== */
let last=performance.now(),acc=0,started=false;
function physics(h){ if(machine.update&&!MACH_DOWN) machine.update(h);
  for(let i=0;i<bodies.length;i++){ const b=bodies[i]; if((b.state!=='free'&&b.state!=='melt')||b.asleep) continue; b.ax=b.ay=b.az=0;
    if(b.state==='melt'){ b.ax=(HOLE.x-b.c[0])*5-b.vc[0]*1.5; b.az=(HOLE.z-b.c[2])*5-b.vc[2]*1.5; b.stuck=0; }
    else { if(machine.force) machine.force(b);
      if(machine.assist&&machine.zone&&inZone(b,machine.zone)&&b.machTouch>0&&b.speed()<.35) b.stuck=Math.min(b.stuck+h,4); else b.stuck=Math.max(0,b.stuck-h*3); }
    b.step(h); }
  for(let i=0;i<ROPES.length;i++) ROPES[i].step(h,machine.nozzle||NOZ0); }
function canSleep(b){ if(b===cur||TCH.body===b||TILT.on||b.stuck>0||(machine.busy&&machine.busy())) return false; const z=machine.zone;
  if(z&&inZone(b,z)&&(machine.rolls||(machine.hd&&machine.hd.st!=='idle'))) return false; if(machine.lid&&machine.ot>=0) return false; return true; }
function frame(now){ const w0=performance.now(); let dtR=(now-last)/1000; last=now; if(dtR>.1) dtR=.1; if(dtR<=0) dtR=.001;
  renderer.info.reset(); stepSquish(dtR); stepUI(dtR); H.flush();
  if(sl.pend!==null){ const v=sl.pend; sl.pend=null; setSoft(v,true); } // el slider se procesa una vez por frame
  // inclinación
  const gx=TILT.on?TILT.x:0,gz=TILT.on?TILT.z:0; G[0]+=(gx-G[0])*.1; G[2]+=(gz-G[2])*.1; G[1]=-Math.sqrt(Math.max(.2,1-G[0]*G[0]-G[2]*G[2]));
  if(REPLAY.on){ REPLAY.frame(dtR); }
  else if(started){
    if(cur&&!SLOW.on&&cur.state==='free'&&machine.slow&&!cur.slowUsed&&machine.slow(cur)){ SLOW.on=true; SLOW.t=0; SLOW.b=cur; cur.slowUsed=true; AU.tone({f0:420,f1:160,dur:.5,gain:.05,send:.6}); }
    if(SLOW.on){ SLOW.t+=dtR; if(SLOW.t>.9||SLOW.b.state!=='free'||(SLOW.t>.5&&!machine.slow(SLOW.b))) SLOW.on=false; }
    if(cur&&cur.stuck>.8) cur.slowUsed=false;
    const tgt=SLOW.on?.72:1; ts+=(tgt-ts)*(1-Math.exp(-dtR*(SLOW.on?8:6))); zoomK+=((SLOW.on?1:0)-zoomK)*(1-Math.exp(-dtR*(SLOW.on?3.2:1.8)));
    let simDt=dtR*ts*SIM_SPEED*(ZEN.on?.6:1); if(hitStop>0){ hitStop-=dtR*1000; simDt=0; }
    flowFrame(dtR*(ZEN.on?.6:1)); touchFrame(dtR);
    for(let i=0;i<bodies.length;i++){ const b=bodies[i]; b.machTouch=0; b.wireT=0; b.headT=0; b.wallT=-1; if(b.state==='free'||b.state==='melt') b.params(); } // parámetros: una vez por frame
    // paso fijo: subpasos de 1/240 (4 por cada 1/60); máximo 3 pasos de 1/60 por frame (2 si el equipo va justo)
    // subpasos que cubren EXACTAMENTE el tiempo del frame (sin acumulador que salte entre 5, 6 y 7 pasos)
    if(simDt>0){ const maxSub=Math.ceil(SUBS*SIM_SPEED)*(Q.level>=2?3:2); const ns=Math.min(maxSub,Math.max(1,Math.ceil(simDt/HSTEP-.01))); const hh=Math.min(simDt,maxSub*HSTEP)/ns; for(let k=0;k<ns;k++) physics(hh); }
    if(simDt>0){ debrisStep(simDt); dropsStep(simDt); sparksStep(simDt); strandsStep(); fluidStep(simDt); pudStep(simDt); flatsStep(simDt); }
    for(let i=bodies.length-1;i>=0;i--){ const b=bodies[i]; if(!b) continue;
      if(b.state==='hold'){ if(b.retract!=null){ b.retract+=dtR; b.home[1]+=dtR*(3+b.retract*22); if(b.retract>.5){ VOL.made-=bodyVol(b); b.dispose(); continue; } } b.hold(dtR); b.frame(); continue; } // al retraerse vuelve al dispensador
      if(b.state==='dying'){ b.sc=Math.max(.02,b.sc-dtR*1.6); const s=b.sc; for(let j=0;j<b.n;j++){ b.x[3*j]=b.c[0]+(b.x[3*j]-b.c[0])*.94; b.x[3*j+1]=b.c[1]+(b.x[3*j+1]-b.c[1])*.94; b.x[3*j+2]=b.c[2]+(b.x[3*j+2]-b.c[2])*.94; } b.frame(); if(s<=.05){ b.dispose(); } continue; }
      if(b.state==='melt'){ b.meltT+=dtR; const s0=b.sc; b.sc=Math.max(.5,b.sc-simDt*.2); const dv=b.V0*(s0**3-b.sc**3); if(dv>0) pudDeposit(b.c[0],b.c[2],dv,b.mi); b.frame(); // lo que se derrite queda como charco // se derrite y se escurre por el agujero
        if(!b.plopped&&b.c[1]<-.15&&Math.hypot(b.c[0]-HOLE.x,b.c[2]-HOLE.z)<HOLE.r+.1){ b.plopped=true; AU.plop(screenPan(b.c[0],0,b.c[2])); holeGlup(b.mi); }
        if(b.c[1]<-1.1){ jarAdd(b.mi,bodyVol(b)); b.dispose(); } continue; }
      if(b.state!=='free'||b.asleep) continue; b.frame();
      if(b.maxApp>1.2&&now-(b.tImp||0)>70){ b.tImp=now; onImpact(b,b.maxApp); } b.maxApp=0; if(b.state!=='free') continue;
      if(machine.onBody&&!MACH_DOWN) machine.onBody(b); if(b.state!=='free') continue;
      const P=b.P; if(machine.zone&&inZone(b,machine.zone)&&b.machTouch>3&&b.speed()>.04&&now-(b.tSq||0)>70){ b.tSq=now; H.light(); AU.squelch(.18+.2*Math.min(1,b.machTouch/80),P.s,b.m,screenPan(b.c[0],b.c[1],b.c[2]),2); if(Math.random()<.3) AU.creak(.4,0); if(b.bub.length&&Math.random()<.35) popBubble(b); }
      if(b.stuck>.4) b.wasStuck=true; if(b.wasStuck&&b.stuck===0&&b.c[1]<(machine.zone?machine.zone.y-machine.zone.hy*.3:1)){ b.wasStuck=false; AU.bubble(0,.18); AU.tone({f0:500,f1:900,dur:.08,gain:.12}); H.medium(); sparks(b.c[0],b.c[1],b.c[2],10,1.5); }
      if(b.wallT>=0&&P.s>.45&&!b.m.metal&&b.m.snd.wet>.4&&Math.random()<.012*P.stick+.002){ const i3=3*b.wallT; spawnDrop(b.x[i3],b.x[i3+1],b.x[i3+2],0,0,0,rnd(.02,.04)*b.scale,b.mi,true,b.cn[i3],b.cn[i3+1],b.cn[i3+2],b); }
      if(!b.plopped&&b.c[1]<-.15&&Math.hypot(b.c[0]-HOLE.x,b.c[2]-HOLE.z)<HOLE.r+.1){ b.plopped=true; AU.plop(screenPan(b.c[0],0,b.c[2])); holeGlup(b.mi); for(let k=0;k<4;k++) spawnDrop(rnd(-.3,.3),.1,rnd(-.3,.3),rnd(-1,1),rnd(1.5,3),rnd(-1,1),rnd(.02,.035)*b.scale,b.mi,false,0,1,0,b); if(cur===b){ cur=null; next.t=1.0; } }
      if(b.speed()<.05&&canSleep(b)){ b.sleepT+=dtR; if(b.sleepT>1.2){ b.asleep=true; b.v.fill(0,0,3*b.n); } } else b.sleepT=0; // los quietos se duermen
      if(b.c[1]<-1.6){ jarAdd(b.mi,bodyVol(b)); b.dispose(); } }
    for(let i=ROPES.length-1;i>=0;i--){ if(ROPES[i].dead) ROPES[i].dispose(); }
    REC.frame(simDt); }
  for(let i=0;i<ROPES.length;i++) ROPES[i].render();
  if(WARM.n===0){ if(!REPLAY.on){ debrisRender(); fluidRender(); pudRender(); } bubblesRender(clock); shadowsFrame(); }
  strandsRender(); wetFrame(dtR); jarFrame(dtR); sweepFrame(dtR);
  for(let i=0;i<rays.length;i++) rays[i].material.opacity=.045+Math.sin(clock*.4+i*1.7)*.018;
  flash*=Math.exp(-dtR*7); bloom.strength=.22+flash*.8;
  updateCamera(dtR);
  bokeh.enabled=(SLOW.on&&zoomK>.35&&Q.level>=5)||WARM.n>0;
  if(++Q.fc%Q.shadowEvery===0||WARM.n>0) renderer.shadowMap.needsUpdate=true;
  outPass.uniforms.uTime.value=clock%60;
  composer.render(); CLIP.frame();
  if(WARM.n>0&&--WARM.n===0) warmEnd();
  qualityFrame(dtR,performance.now()-w0); dbgFrame(dtR); }
let SHN=0;
function shPut(x,y,z,s,k){ _v.set(x,y,z); _q.identity(); _s.set(s,1,s); _m4.compose(_v,_q,_s); shdIM.setMatrixAt(SHN,_m4); shdIM.setColorAt(SHN,_c.setRGB(k,k,k)); SHN++; }
function shList(L){ for(let i=0;i<L.length&&SHN<SHD_MAX;i+=5) shPut(L[i],L[i+1],L[i+2],L[i+3],L[i+4]); }
function shadowsFrame(){ SHN=0; shList(AO_PED); if(machine.ao) shList(machine.ao);
  for(let i=0;i<bodies.length&&SHN<SHD_MAX;i++){ const b=bodies[i]; if(b.state==='gone'||!b.mesh.visible) continue; const h=b.c[1]-b.radMax*.55; if(h>4.5||b.c[1]<-.1) continue;
    const rr=Math.hypot(b.c[0],b.c[2]); if(rr>PED_R-.1||rr<HOLE.r*.7) continue; const k=clamp(.6-h*.13,0,.6); if(k<.03) continue; shPut(b.c[0],.008,b.c[2],b.radMax*2.5*(1+h*.22),k); }
  shdIM.count=SHN; shdIM.instanceMatrix.needsUpdate=true; if(shdIM.instanceColor) shdIM.instanceColor.needsUpdate=true; }
// precompilación: todos los materiales y variantes se compilan detrás de la intro, nunca durante el juego
const WARM={n:0,objs:[]};
async function warmup(){ const g=new THREE.IcosahedronGeometry(.02,0); g.deleteAttribute('uv'); const bx=new THREE.BoxGeometry(.02,.02,.02);
  const put=o=>{ o.position.copy(lookBase); o.frustumCulled=false; o.castShadow=true; o.receiveShadow=true; scene.add(o); WARM.objs.push(o); };
  for(let i=0;i<MATS.length;i++) put(new THREE.Mesh(g,bodyMat(i)));
  for(const k in M) put(new THREE.Mesh(bx,M[k]));
  _m4.compose(lookBase,_q.identity(),_s.set(.02,.02,.02));
  for(const im of [shardIM,cubeIM,dropIM,bubIM]){ im.setMatrixAt(0,_m4); im.count=1; im.instanceMatrix.needsUpdate=true; }
  sparks(lookBase.x,lookBase.y,lookBase.z,1,0); strGeo.setDrawRange(0,6); for(const r of RPOOL){ r.mesh.visible=true; r.geo.setDrawRange(0,6); }
  for(const v of REPLAY.views){ v.bind(topo(1),0); v.draw(SLOTS[0].x,.3); }
  try{ if(renderer.compileAsync) await renderer.compileAsync(scene,camera); else renderer.compile(scene,camera); }catch(e){}
  WARM.n=3; }
function warmEnd(){ for(const o of WARM.objs) scene.remove(o); WARM.objs.length=0; for(const r of RPOOL) if(!r.used){ r.mesh.visible=false; r.geo.setDrawRange(0,0); }
  strGeo.setDrawRange(0,0); for(const im of [shardIM,cubeIM,dropIM,bubIM]) im.count=0; for(const v of REPLAY.views) v.hide(); }
