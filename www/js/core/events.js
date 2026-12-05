'use strict';
/* ====================== eventos: impacto, fractura, corte, dados ====================== */
const camPos=new V3();
function screenPan(x,y,z){ _v.set(x,y,z).project(camera); return clamp(_v.x*.9,-1,1); }
let hitStop=0,shake=0,flash=0;
function onImpact(b,app){ const P=b.P,m=b.m,v=clamp((app-1)/6,0,1),pan=screenPan(b.ix,b.iy,b.iz);
  if((P.rigid&&app>2.2)||(m.glass&&app>2.4)){ shatter(b,v); return; }
  AU.thump(v,P.s,m,pan); AU.squelch(v,P.s,m,pan); if(m.snd.crunch) AU.crunch(v,pan,8+Math.round(v*10)); if(m.snd.ring&&P.s<.5) AU.ring(v,pan,m);
  if(v>.55) H.heavy(); else if(v>.22) H.medium(); else H.light();
   shake=Math.max(shake,.05*v+.01);
  if(m.metal&&v>.5) sparks(b.ix,b.iy,b.iz,Math.round(2+6*v),1.5+2*v);
  if(b.iy<.25&&Math.hypot(b.ix,b.iz)<PED_R-.1&&P.s>.3) paintSplat(b.ix,b.iz,(.1+.2*P.s)*b.scale*(.6+.6*v),m.splat,.5+.5*v);
  if(m.snd.wet>.4&&P.s>.4&&v>.12){ const nd=Math.round(v*P.s*(m.metal?2.5:4)); for(let i=0;i<nd;i++){ const a=Math.random()*TAU,sp=rnd(.8,2.6)*v; spawnDrop(b.ix,b.iy+.05,b.iz,Math.cos(a)*sp,rnd(1,3)*v,Math.sin(a)*sp,rnd(.02,.05)*b.scale,b.mi,false,0,1,0,b); } }
  if(b.bub.length&&v>.3) popBubble(b); }
function shatter(b,v=.8){ const n=Math.round(clamp(20+b.V0*b.sc**3*40,18,40)),vs=bodyVol(b)/n,cx=b.c[0],cy=b.c[1],cz=b.c[2],ix=b.ix??cx,iy=b.iy??cy-b.rad,iz=b.iz??cz;
  for(let i=0;i<n;i++){ const j=Math.floor(Math.random()*b.n)*3,f=rnd(.25,1),x=cx+(b.x[j]-cx)*f,y=cy+(b.x[j+1]-cy)*f,z=cz+(b.x[j+2]-cz)*f;
    let dx=x-ix,dy=y-iy+.1,dz=z-iz; const l=Math.hypot(dx,dy,dz)||1,sp=rnd(1,3)*(.6+v*.5);
    const d=addDebris('shard'); d.mi=b.mi; d.vol=vs; d.x=x;d.y=y;d.z=z; d.vx=b.vc[0]*.3+dx/l*sp; d.vy=Math.abs(b.vc[1])*.1+dy/l*sp+rnd(.2,1.3); d.vz=b.vc[2]*.3+dz/l*sp;
    d.r=rnd(.05,.12)*b.scale*Math.cbrt(b.sc**3+.1); d.sx=rnd(.6,1.4); d.sy=rnd(.5,1.2); d.sz=rnd(.6,1.4); d.qt.random(); d.wx=rnd(-14,14); d.wy=rnd(-14,14); d.wz=rnd(-14,14); }
  const pan=screenPan(cx,cy,cz); AU.crack(pan); AU.tinkle(m_(b).glass?26:18,pan,1); AU.thump(.7,0,b.m,pan); H.heavy(); H.burst(7,26);
   shake=Math.max(shake,.09); flash=1; sparks(ix,iy,iz,16,3.5,b.m.glass?SPK_GLASS:SPK_GOLD); b.dispose(); next.t=.6; }
const SPK_GLASS=[2,2.6,3],SPK_GOLD2=[3,2.4,1.2];
const m_=b=>b.m;
function dice(b,gy){ const cs=.3,out=[]; const x=b.x,n=b.n; const cells={};
  for(let i=0;i<n;i++){ const cx=Math.round((x[3*i]-.15)/cs)*cs+.15,cz=Math.round((x[3*i+2]-.15)/cs)*cs+.15,k=cx.toFixed(2)+','+cz.toFixed(2); const c=cells[k]||(cells[k]={x:cx,z:cz,y0:1e9,y1:-1e9,n:0}); c.n++; c.y0=Math.min(c.y0,x[3*i+1]); c.y1=Math.max(c.y1,x[3*i+1]); }
  for(const k in cells){ const c=cells[k]; if(c.n<2||Math.abs(c.x)>1||Math.abs(c.z)>1) continue; for(let y=Math.max(c.y0,gy+.16)+.12;y<=Math.max(c.y1,gy+.3)&&out.length<44;y+=cs) out.push([c.x,y,c.z]); }
  if(!out.length) out.push([.15,gy+.3,.15]);
  const vc_=bodyVol(b)/out.length; for(const [px,py,pz] of out){ const d=addDebris('cube'); d.mi=b.mi; d.vol=vc_; d.x=px;d.y=py;d.z=pz; d.vx=rnd(-.2,.2); d.vy=Math.min(b.vc[1],-.5)+rnd(-.3,0); d.vz=rnd(-.2,.2); d.r=.12; d.wx=rnd(-1,1); d.wy=rnd(-1,1); d.wz=rnd(-1,1); d.sq=rnd(-.2,.2); d.sqv=rnd(-4,4); }
  const pan=screenPan(b.c[0],b.c[1],b.c[2]); AU.zing(pan); AU.squelch(.8,.7,b.m,pan,12); H.burst(5,35); shake=Math.max(shake,.04); sparks(b.c[0],gy,b.c[2],14,1.5,SPK_GOLD2); b.dispose(); next.t=.6; }
function cutBody(b,N,camO,push=1.6,lift=.6){ const P=b.P; if(P.rigid||b.m.glass){ shatter(b,.6); return; }
  let np=0,cp=[0,0,0],cm=[0,0,0]; for(let i=0;i<b.n;i++){ const s=(b.x[3*i]-camO.x)*N.x+(b.x[3*i+1]-camO.y)*N.y+(b.x[3*i+2]-camO.z)*N.z; const t=s>=0?cp:cm; if(s>=0) np++; t[0]+=b.x[3*i];t[1]+=b.x[3*i+1];t[2]+=b.x[3*i+2]; }
  const frac=np/b.n; if(frac<.1||frac>.9) return false;
  // corte real: cada mitad es la esfera madre recortada por TODOS los planos (los de antes + este) → se puede rebanar cada vez más fino
  const sc=b.sc,qt=b.quat,rot=(v)=>{ const qx=qt[0],qy=qt[1],qz=qt[2],qw=qt[3],tx=2*(qy*v[2]-qz*v[1]),ty=2*(qz*v[0]-qx*v[2]),tz=2*(qx*v[1]-qy*v[0]); return [v[0]+qw*tx+(qy*tz-qz*ty),v[1]+qw*ty+(qz*tx-qx*tz),v[2]+qw*tz+(qx*ty-qy*tx)]; };
  const cl=b.clip||{R:b.Req,o:[0,0,0],planes:[]}, R=cl.R*sc, ow=rot(cl.o), S=[b.c[0]+ow[0]*sc,b.c[1]+ow[1]*sc,b.c[2]+ow[2]*sc];
  const PL=cl.planes.map(L=>{ const nw=rot(L); return [nw[0],nw[1],nw[2],(L[3]-(L[0]*cl.o[0]+L[1]*cl.o[1]+L[2]*cl.o[2]))*sc]; });
  const nl=Math.hypot(N.x,N.y,N.z)||1, nx=N.x/nl,ny=N.y/nl,nz=N.z/nl, d0=nx*(camO.x-S[0])+ny*(camO.y-S[1])+nz*(camO.z-S[2]);
  const bk=b.k,bmi=b.mi,bsc=b.scale,bso=b.softO,vc=[b.vc[0],b.vc[1],b.vc[2]],cc=[b.c[0],b.c[1],b.c[2]],bm=b.m;
  b.dispose(); // libera su espacio del pool antes de crear las dos mitades
  const make=(sign)=>{ const planes=PL.concat([[-nx*sign,-ny*sign,-nz*sign,-d0*sign]]);
    const s=new Soft(bk,bmi,bsc,{x:S[0],y:S[1],z:S[2]},{clip:{R,planes},vel:{x:vc[0]+nx*sign*push,y:vc[1]+ny*sign*push+lift,z:vc[2]+nz*sign*push},soft:bso}); s.state='free'; s.toy=true; bodies.push(s); return s; };
  const Vp=bodyVol(b)+0; const c1=make(1),c2=make(-1),kv=Math.cbrt(Vp/Math.max(1e-6,bodyVol(c1)+bodyVol(c2))); c1.sc*=kv; c2.sc*=kv; // volumen exacto: las mitades suman lo que había
  const pan=screenPan(cc[0],cc[1],cc[2]); AU.swish(pan); AU.squelch(.7,P.s,bm,pan,10); H.medium(); shake=Math.max(shake,.03);
  if(bm.metal) sparks(cc[0],cc[1],cc[2],16,2.5); for(let i=0;i<6;i++) spawnDrop(cc[0],cc[1],cc[2],rnd(-1.5,1.5),rnd(.5,2),rnd(-1.5,1.5),rnd(.02,.04)*bsc,bmi,false,0,1,0,i%2?c1:c2);
  enforceLimit(); next.t=.5; return [c1,c2]; }
