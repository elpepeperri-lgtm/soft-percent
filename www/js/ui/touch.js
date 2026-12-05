'use strict';
/* ====================== tacto ====================== */
const TCH={mode:null,body:null,idx:null,w:null,off:null,target:new V3(),plane:new THREE.Plane(),hit:new V3(),t0:0,ptrs:new Map(),pressDepth:0,pressDir:new V3(),pinch:null,cutDone:null,lastStretch:0};
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),_w1=new V3(),_w2=new V3(),PTS=[null,null];
function setRay(x,y){ ndc.set(x/innerWidth*2-1,-(y/innerHeight)*2+1); ray.setFromCamera(ndc,camera); }
function pickNear(x,y){ setRay(x,y); const live=bodies.filter(b=>b.state==='free'||b.state==='hold'); const hits=ray.intersectObjects(live.map(b=>b.mesh),false);
  if(hits.length){ return {b:live.find(b=>b.mesh===hits[0].object),point:hits[0].point.clone()}; }
  let best=null,bd=1e9; for(const b of live){ _v.set(b.c[0],b.c[1],b.c[2]).project(camera); const sx=(_v.x+1)/2*innerWidth,sy=(1-_v.y)/2*innerHeight; const rpx=b.radMax/(_v.z>0?1:1)*projScale(b.c);
    const d=Math.hypot(sx-x,sy-y); if(d<rpx*1.25+22&&d<bd){ bd=d; best=b; } }
  if(!best) return null; let bi=0,bd2=1e9; for(let i=0;i<best.n;i++){ _v.set(best.x[3*i],best.x[3*i+1],best.x[3*i+2]); const d=ray.ray.distanceSqToPoint(_v); if(d<bd2){bd2=d;bi=i;} }
  return {b:best,point:new V3(best.x[3*bi],best.x[3*bi+1],best.x[3*bi+2])}; }
function projScale(c){ const d=camera.position.distanceTo(_d.set(c[0],c[1],c[2])); return innerHeight/(2*Math.tan(camera.fov*Math.PI/360)*d); }
function selectAround(b,pt,sigma){ const idx=[],w=[],off=[]; for(let i=0;i<b.n;i++){ const dx=b.x[3*i]-pt.x,dy=b.x[3*i+1]-pt.y,dz=b.x[3*i+2]-pt.z,d2=dx*dx+dy*dy+dz*dz,ww=Math.exp(-d2/(sigma*sigma)); if(ww>.05){ idx.push(i); w.push(ww); off.push(dx,dy,dz); } } return {idx,w,off}; }
function applyTouch(b){ if(TCH.body!==b) return; const p=b.p;
  if(TCH.mode==='drag'){ const t=TCH.target,k=.2; for(let j=0;j<TCH.idx.length;j++){ const i3=3*TCH.idx[j],w=TCH.w[j]*k; p[i3]+=(t.x+TCH.off[3*j]*.85-p[i3])*w; p[i3+1]+=(t.y+TCH.off[3*j+1]*.85-p[i3+1])*w; p[i3+2]+=(t.z+TCH.off[3*j+2]*.85-p[i3+2])*w; } }
  else if(TCH.mode==='press'){ const d=TCH.pressDepth,D=TCH.pressDir,hx=TCH.hit.x+D.x*d,hy=TCH.hit.y+D.y*d,hz=TCH.hit.z+D.z*d,R=.55*b.scale;
    for(let i=0;i<b.n;i++){ const i3=3*i,ex=p[i3]-hx,ey=p[i3+1]-hy,ez=p[i3+2]-hz,s=ex*D.x+ey*D.y+ez*D.z; if(s<0){ const lx=ex-D.x*s,ly=ey-D.y*s,lz=ez-D.z*s,l2=lx*lx+ly*ly+lz*lz,w=Math.exp(-l2/(R*R)); p[i3]-=D.x*s*w*.5; p[i3+1]-=D.y*s*w*.5; p[i3+2]-=D.z*s*w*.5; } } }
  else if(TCH.mode==='pinch'&&TCH.pinch){ const P=TCH.pinch,a=P.axis,m=P.mid,hd=P.hd;
    for(let i=0;i<b.n;i++){ const i3=3*i,ex=p[i3]-m.x,ey=p[i3+1]-m.y,ez=p[i3+2]-m.z,t=ex*a.x+ey*a.y+ez*a.z,lx=ex-a.x*t,ly=ey-a.y*t,lz=ez-a.z*t,w=Math.exp(-(lx*lx+ly*ly+lz*lz)/.3);
      if(t>hd){ const k=(t-hd)*w*.45; p[i3]-=a.x*k;p[i3+1]-=a.y*k;p[i3+2]-=a.z*k; } else if(t<-hd){ const k=(-hd-t)*w*.45; p[i3]+=a.x*k;p[i3+1]+=a.y*k;p[i3+2]+=a.z*k; } } } }
function worldOnPlane(x,y,out){ setRay(x,y); return ray.ray.intersectPlane(TCH.plane,out); }
function startGrab(h,pt){ const b=h.b; TCH.mode='grab'; TCH.body=b; TCH.hit.copy(h.point); TCH.t0=performance.now();
  camera.getWorldDirection(_d); TCH.plane.setFromNormalAndCoplanarPoint(_d.clone().negate(),h.point); const s=selectAround(b,h.point,.24*b.scale); TCH.idx=s.idx; TCH.w=s.w; TCH.off=s.off; TCH.target.copy(h.point);
  if(b.state==='hold'){ b.state='free'; b.toy=false; if(cur===b) REC.start(); }
  b.wake(); b.params();
  AU.boop(screenPan(h.point.x,h.point.y,h.point.z),.12); AU.squelch(.2,b.P?b.P.s:.5,b.m,0,2); H.light(); }
function poke(b,pt){ b.wake(); const s=selectAround(b,pt,.16*b.scale); camera.getWorldDirection(_d); const am=(.05+.1*(b.P?b.P.s:.5))*b.scale;
  for(let j=0;j<s.idx.length;j++){ const i=s.idx[j],w=s.w[j]; b.dent[i]=Math.min(b.dent[i]+am*w,.22*b.scale); b.v[3*i]+=_d.x*2.2*w; b.v[3*i+1]+=_d.y*2.2*w; b.v[3*i+2]+=_d.z*2.2*w; }
  const pan=screenPan(pt.x,pt.y,pt.z); AU.boop(pan); AU.squelch(.4,b.P?b.P.s:.5,b.m,pan,4); if(b.m.snd.crunch) AU.crunch(.4,pan,5); H.light(); if(b.bub.length) popBubble(b); }
function endGesture(){ if(TCH.mode==='wipe') AU.ragStop(); if(TCH.mode==='press') AU.creak(.3,0); TCH.mode=null; TCH.body=null; TCH.pinch=null; H.selEnd(); }
function velOf(pt){ const h=pt.hist; if(h.length<2) return [0,0]; const a=h[0],b=h[h.length-1],dt=Math.max(16,b[2]-a[2]); return [(b[0]-a[0])/dt*1000,(b[1]-a[1])/dt*1000]; }
function cleanAt(x,y){ setRay(x,y); const t=-ray.ray.origin.y/ray.ray.direction.y; if(t>0){ const gx=ray.ray.origin.x+ray.ray.direction.x*t,gz=ray.ray.origin.z+ray.ray.direction.z*t; eraseSplat(gx,gz,.55); }
  const near=(px,py,pz,r=60)=>{ _v.set(px,py,pz).project(camera); return Math.hypot((_v.x+1)/2*innerWidth-x,(1-_v.y)/2*innerHeight-y)<r; };
  // el dedo empuja las cosas hacia el agujero (nada se borra; solo las manchas)
  const toH=(px,pz,k)=>{ const dx=HOLE.x-px,dz=HOLE.z-pz,l=Math.hypot(dx,dz)||1; return [dx/l*k,dz/l*k]; };
  let n=0; for(const d of DEB) if(!d.dead&&near(d.x,d.y,d.z)){ const u=toH(d.x,d.z,2.4); d.vx=u[0]; d.vz=u[1]; d.vy=Math.max(d.vy,.4); d.sleep=false; n++; }
  for(const d of DROPS) if(!d.dead&&near(d.x,d.y,d.z)){ const u=toH(d.x,d.z,2); d.st=0; d.vx=u[0]; d.vz=u[1]; d.vy=.5; n++; }
  for(let i=ROPES.length-1;i>=0;i--){ const r=ROPES[i]; if(r.pin) continue; for(let j=0;j<r.N;j+=4) if(near(r.x[3*j],r.x[3*j+1],r.x[3*j+2],70)){ const u=toH(r.x[3*j],r.x[3*j+2],.035); for(let q=0;q<r.N;q++){ r.o[3*q]-=u[0]; r.o[3*q+2]-=u[1]; } r.still=0; n+=3; break; } }
  for(let i=0;i<STR.length;i++){ const s=STR[i]; if(!s.dead&&near(s.ax,s.ay,s.az,70)){ s.b.strands--; s.dead=true; } }
  for(const b of bodies) if(b.toy&&b.state==='free'&&near(b.c[0],b.c[1],b.c[2],80)){ const u=toH(b.c[0],b.c[2],2.2); b.wake(); for(let i=0;i<b.n;i++){ b.v[3*i]+=u[0]; b.v[3*i+2]+=u[1]; } n+=4; }
  if(n&&AU.thr('cl',60)){ H.light(); sparks(0,0,0,0); } }
canvas.addEventListener('pointerdown',e=>{ AU.init(); closePopups(); if(REPLAY.on){ REPLAY.stop(); return; } if(!started) return;
  try{canvas.setPointerCapture(e.pointerId);}catch(_){} const now=performance.now(); const pt={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t0:now,hist:[[e.clientX,e.clientY,now]]}; TCH.ptrs.set(e.pointerId,pt);
  const N=TCH.ptrs.size;
  if(N>=3){ if(ZEN.on) ZEN.exit(); endGesture(); return; }
  if(N===2){ const pts=[...TCH.ptrs.values()]; const h=pickNear(pt.x,pt.y);
    if(TCH.body&&(TCH.mode==='grab'||TCH.mode==='drag'||TCH.mode==='press')&&h&&h.b===TCH.body){ TCH.mode='pinch'; const b=TCH.body; const w1=new V3(),w2=new V3(); worldOnPlane(pts[0].x,pts[0].y,w1); worldOnPlane(pts[1].x,pts[1].y,w2);
      TCH.pinch={axis:w2.clone().sub(w1).normalize(),mid:w1.clone().add(w2).multiplyScalar(.5),hd:Math.max(.15,w1.distanceTo(w2)*.5),d0:w1.distanceTo(w2)}; H.medium(); AU.squelch(.3,b.P.s,b.m,0,3); }
    else { endGesture(); TCH.mode='wipe'; AU.ragStart(); } return; }
  if(valveHit(pt.x,pt.y)){ TCH.mode='valve'; H.light(); return; } // girar la válvula del frasco
  const h=pickNear(pt.x,pt.y); if(h) startGrab(h,pt); else { TCH.mode='swipe'; TCH.cutDone=new Set(); TCH.machUsed=false; } });
canvas.addEventListener('pointermove',e=>{ const pt=TCH.ptrs.get(e.pointerId); if(!pt) return; const now=performance.now(),px=pt.x,py=pt.y,dt=Math.max(1,now-pt.hist[pt.hist.length-1][2]);
  pt.x=e.clientX; pt.y=e.clientY; pt.hist.push([pt.x,pt.y,now]); while(pt.hist.length>2&&now-pt.hist[0][2]>90) pt.hist.shift();
  const moved=Math.hypot(pt.x-pt.x0,pt.y-pt.y0), sp=Math.hypot(pt.x-px,pt.y-py)/dt;
  if((TCH.mode==='grab'||TCH.mode==='press')&&moved>12){ if(TCH.mode==='press') TCH.pressDepth=0; TCH.mode='drag'; H.selStart(); }
  if(TCH.mode==='drag'&&TCH.body){ worldOnPlane(pt.x,pt.y,TCH.target); const st=TCH.target.distanceTo(TCH.hit)/TCH.body.scale; const q=Math.floor(st/.12);
    if(q!==TCH.lastStretch){ TCH.lastStretch=q; H.sel(); if(AU.thr('cr',45)) AU.creak(clamp(st/2,0,1),screenPan(TCH.target.x,TCH.target.y,TCH.target.z)); if(Math.random()<.4) AU.squelch(.15,TCH.body.P.s,TCH.body.m,0,2); } }
  else if(TCH.mode==='pinch'&&TCH.pinch&&TCH.ptrs.size>=2){ let k=0; for(const q of TCH.ptrs.values()){ PTS[k++]=q; if(k>1) break; } const w1=_w1,w2=_w2; worldOnPlane(PTS[0].x,PTS[0].y,w1); worldOnPlane(PTS[1].x,PTS[1].y,w2); const P=TCH.pinch;
    P.axis.copy(w2).sub(w1).normalize(); P.mid.copy(w1).add(w2).multiplyScalar(.5); const nh=Math.max(.05,w1.distanceTo(w2)*.5); if(Math.abs(nh-P.hd)>.03&&AU.thr('pin',60)){ H.sel(); AU.squelch(.2,TCH.body.P.s,TCH.body.m,0,2); } P.hd=nh; }
  else if(TCH.mode==='valve'){ valveTurn(pt.x,pt.y); }
  else if(TCH.mode==='wipe'){ cleanAt(pt.x,pt.y); AU.ragSet(sp*.6); if(AU.thr('wh',90)) H.light(); }
  else if(TCH.mode==='swipe'&&machine.onTouch&&machine.onTouch('move',pt.x-px,pt.y-py)){ TCH.machUsed=true; } // la máquina usa el gesto (p. ej. empujar el émbolo)
  else if(TCH.mode==='swipe'&&sp>1.3){ for(const b of bodies){ if((b.state!=='free'&&b.state!=='hold')||TCH.cutDone.has(b)) continue; _v.set(b.c[0],b.c[1],b.c[2]).project(camera);
      const cx=(_v.x+1)/2*innerWidth,cy=(1-_v.y)/2*innerHeight,R=b.radMax*projScale(b.c)*.75; const ax=px,ay=py,bx=pt.x,by=pt.y,abx=bx-ax,aby=by-ay,t=clamp(((cx-ax)*abx+(cy-ay)*aby)/(abx*abx+aby*aby||1),0,1);
      if(Math.hypot(ax+abx*t-cx,ay+aby*t-cy)<R){ TCH.cutDone.add(b); setRay(ax,ay); const d1=ray.ray.direction.clone(); setRay(bx,by); const d2=ray.ray.direction.clone(); const N=d1.cross(d2).normalize();
        if(b.state==='hold'){ b.state='free'; } cutBody(b,N,camera.position.clone()); break; } } } });
function ptrUp(e){ const pt=TCH.ptrs.get(e.pointerId); if(!pt) return; TCH.ptrs.delete(e.pointerId); const now=performance.now();
  if(TCH.mode==='grab'&&TCH.body&&now-TCH.t0<280) poke(TCH.body,TCH.hit);
  else if(TCH.mode==='drag'&&TCH.body){ const [vx,vy]=velOf(pt),b=TCH.body,k=1/projScale(b.c),cr=new V3(),cu=new V3(); camera.matrixWorld.extractBasis(cr,cu,_d);
    let wv=cr.multiplyScalar(vx*k).add(cu.multiplyScalar(-vy*k)); if(wv.length()>14) wv.setLength(14); if(wv.length()>.6){ for(let i=0;i<b.n;i++){ b.v[3*i]+=wv.x*.9;b.v[3*i+1]+=wv.y*.9;b.v[3*i+2]+=wv.z*.9; } AU.swish(screenPan(b.c[0],b.c[1],b.c[2])); H.medium(); }
    else AU.squelch(.2,b.P.s,b.m,0,3); b.toy=b!==cur; }
  else if(TCH.mode==='press'&&TCH.body){ AU.squelch(.4,TCH.body.P.s,TCH.body.m,0,4); H.light(); }
  else if(TCH.mode==='swipe'&&TCH.ptrs.size===0&&!TCH.cutDone.size&&!TCH.machUsed){ const dx=pt.x-pt.x0,dy=pt.y-pt.y0,dt=now-pt.t0;
    if(Math.hypot(dx,dy)<10&&dt<300) dropNow(); // tocar la escena vacía suelta
    else if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy)&&dt<600){ setMachine(S.machine+(dx<0?1:-1)); AU.swish(dx<0?.5:-.5); H.medium(); toast(MACH[S.machine].name); } } // deslizar a los lados cambia de máquina
  if(TCH.ptrs.size===0||TCH.mode==='pinch'||TCH.mode==='wipe') endGesture(); }
canvas.addEventListener('pointerup',ptrUp); canvas.addEventListener('pointercancel',ptrUp);
function touchFrame(dt){ if(TCH.mode==='grab'&&TCH.body&&performance.now()-TCH.t0>280){ TCH.mode='press'; TCH.pressDepth=0; camera.getWorldDirection(_d); TCH.pressDir.set(_d.x,_d.y-1.4,_d.z).normalize(); H.medium(); AU.squelch(.35,TCH.body.P.s,TCH.body.m,0,3); }
  if(TCH.mode==='press'&&TCH.body){ const b=TCH.body,mx=.6*b.Req; const d0=TCH.pressDepth; TCH.pressDepth=Math.min(mx,TCH.pressDepth+dt*.35*b.Req*1.5); const f=TCH.pressDepth/mx;
    if(Math.floor(d0*40)!==Math.floor(TCH.pressDepth*40)){ if(f>.6) H.medium(); else H.light(); if(Math.random()<.6) AU.squelch(.25+f*.4,b.P.s,b.m,0,2); if(AU.thr('pc',110)) AU.creak(f,0); } } }
