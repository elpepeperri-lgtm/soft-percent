'use strict';
/* ====================== cuerpo blando: shape matching + presión (PBD) ====================== */
// paso fijo de 1/60 resuelto en 4 subpasos de 1/240; máximo 3 pasos de 1/60 por frame
const HSTEP=1/240, SUBS=4, SIM_DETAIL=4, SIM_SPEED=1.5; // la escena es miniatura: el tiempo físico corre 1,5× para que no parezca cámara lenta              // ~250 partículas de física por objeto
const MAXN=300, MAXT=600, MAXE=900, MAXRV=MAXN+MAXE, MAXRT=MAXT*4;
let G=[0,-1,0], BID=0;
const bodies=[];
function extractRot(A,q,iters){ // Müller et al. 2016
  for(let it=0;it<iters;it++){ const x=q[0],y=q[1],z=q[2],w=q[3];
    const r00=1-2*(y*y+z*z),r01=2*(x*y-z*w),r02=2*(x*z+y*w),r10=2*(x*y+z*w),r11=1-2*(x*x+z*z),r12=2*(y*z-x*w),r20=2*(x*z-y*w),r21=2*(y*z+x*w),r22=1-2*(x*x+y*y);
    const a00=A[0],a01=A[1],a02=A[2],a10=A[3],a11=A[4],a12=A[5],a20=A[6],a21=A[7],a22=A[8];
    let ox=(r10*a20-r20*a10)+(r11*a21-r21*a11)+(r12*a22-r22*a12);
    let oy=(r20*a00-r00*a20)+(r21*a01-r01*a21)+(r22*a02-r02*a22);
    let oz=(r00*a10-r10*a00)+(r01*a11-r11*a01)+(r02*a12-r12*a02);
    const den=Math.abs(r00*a00+r10*a10+r20*a20+r01*a01+r11*a11+r21*a21+r02*a02+r12*a12+r22*a22)+1e-9;
    ox/=den;oy/=den;oz/=den; const om=Math.sqrt(ox*ox+oy*oy+oz*oz); if(om<1e-9) break;
    const s=Math.sin(om/2)/om,c=Math.cos(om/2),dx=ox*s,dy=oy*s,dz=oz*s;
    const nx=c*x+dx*w+dy*z-dz*y,ny=c*y-dx*z+dy*w+dz*x,nz=c*z+dx*y-dy*x+dz*w,nw=c*w-dx*x-dy*y-dz*z,l=Math.hypot(nx,ny,nz,nw);
    q[0]=nx/l;q[1]=ny/l;q[2]=nz/l;q[3]=nw/l; } }
const AP=new Float64Array(9);

// topología compartida por forma: aristas y malla teselada (se calcula una sola vez por forma)
const topoCache={};
function topo(k){ const key='t'+k; if(topoCache[key]) return topoCache[key];
  const sh=buildShape(k,SIM_DETAIL),P=sh.pos,n=P.length/3,tri=Uint16Array.from(sh.idx);
  let V=0; for(let f=0;f<tri.length;f+=3){ const a=tri[f]*3,b=tri[f+1]*3,c=tri[f+2]*3; V+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])+P[a+1]*(P[b+2]*P[c]-P[b]*P[c+2])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c]); }
  if(V<0) for(let f=0;f<tri.length;f+=3){ const t=tri[f+1]; tri[f+1]=tri[f+2]; tri[f+2]=t; }
  const map=new Map(),ea=[],eb=[],te=new Uint16Array(tri.length);
  for(let f=0;f<tri.length;f+=3) for(let e=0;e<3;e++){ const u=tri[f+e],w=tri[f+(e+1)%3],a=Math.min(u,w),b=Math.max(u,w),kk=a*n+b; let id=map.get(kk); if(id===undefined){ id=ea.length; map.set(kk,id); ea.push(a); eb.push(b); } te[f+e]=id; }
  const ri=new Uint16Array(tri.length*4); let o=0;
  for(let f=0;f<tri.length;f+=3){ const a=tri[f],b=tri[f+1],c=tri[f+2],ab=n+te[f],bc=n+te[f+1],ca=n+te[f+2];
    ri[o++]=a;ri[o++]=ab;ri[o++]=ca; ri[o++]=ab;ri[o++]=b;ri[o++]=bc; ri[o++]=ca;ri[o++]=bc;ri[o++]=c; ri[o++]=ab;ri[o++]=bc;ri[o++]=ca; }
  return topoCache[key]={k,pos:P,n,tri,ea:Uint16Array.from(ea),eb:Uint16Array.from(eb),E:ea.length,ri}; }
// forma de reposo centrada (para huellas de la placa de formas), sin crear cuerpos
function restQ(k,sc,rot){ const T=topo(k),P=T.pos,n=T.n,q=new Float32Array(3*n); let cx=0,cy=0,cz=0;
  for(let i=0;i<n;i++){ let x=P[3*i]*sc,y=P[3*i+1]*sc,z=P[3*i+2]*sc; if(rot){const X=rot[0]*x+rot[1]*y+rot[2]*z,Y=rot[3]*x+rot[4]*y+rot[5]*z,Z=rot[6]*x+rot[7]*y+rot[8]*z;x=X;y=Y;z=Z;} q[3*i]=x;q[3*i+1]=y;q[3*i+2]=z;cx+=x;cy+=y;cz+=z; }
  cx/=n;cy/=n;cz/=n; for(let i=0;i<n;i++){q[3*i]-=cx;q[3*i+1]-=cy;q[3*i+2]-=cz;} return q; }

// malla de render: más fina que la física (teselado de Phong) + suavizado laplaciano + normales suavizadas.
// Buffers preasignados: nunca se crea geometría durante el juego.
class View{
  constructor(){ this.rs=new Float32Array(MAXN*3); this.nr=new Float32Array(MAXN*3); this.acc=new Float32Array(MAXN*3); this.cnt=new Float32Array(MAXN);
    const g=this.geo=new THREE.BufferGeometry(); this.pa=new THREE.BufferAttribute(new Float32Array(MAXRV*3),3).setUsage(THREE.DynamicDrawUsage); this.na=new THREE.BufferAttribute(new Float32Array(MAXRV*3),3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position',this.pa); g.setAttribute('normal',this.na); this.ia=new THREE.BufferAttribute(new Uint16Array(MAXRT*3),1).setUsage(THREE.DynamicDrawUsage); g.setIndex(this.ia); g.setDrawRange(0,0); g.boundingSphere=new THREE.Sphere(new V3(),1);
    this.mesh=new THREE.Mesh(g,bodyMat(0)); this.mesh.castShadow=true; this.mesh.receiveShadow=true; this.mesh.frustumCulled=false; this.mesh.visible=false; scene.add(this.mesh); this.T=null; this.mi=-1; }
  bind(T,mi){ if(this.T!==T){ this.T=T; this.ia.array.set(T.ri); this.ia.clearUpdateRanges(); this.ia.addUpdateRange(0,T.ri.length); this.ia.needsUpdate=true; this.geo.setDrawRange(0,T.ri.length); }
    if(this.mi!==mi){ this.mi=mi; this.mesh.material=bodyMat(mi); } this.mesh.visible=true; }
  draw(x,lam,cb){ const T=this.T,n=T.n,ea=T.ea,eb=T.eb,E=T.E,tri=T.tri,rs=this.rs,nr=this.nr,acc=this.acc,cnt=this.cnt,pos=this.pa.array,nor=this.na.array;
    acc.fill(0,0,3*n); cnt.fill(0,0,n);
    for(let e=0;e<E;e++){ const a=ea[e]*3,b=eb[e]*3; acc[a]+=x[b];acc[a+1]+=x[b+1];acc[a+2]+=x[b+2]; acc[b]+=x[a];acc[b+1]+=x[a+1];acc[b+2]+=x[a+2]; cnt[ea[e]]++; cnt[eb[e]]++; }
    const cn=cb?cb.cutn:null,cw=cb?cb.cutw:null; for(let i=0;i<n;i++){ const i3=3*i,c=1/cnt[i],lam_=cn?lam*(1-.85*cw[i]):lam; rs[i3]=x[i3]+(acc[i3]*c-x[i3])*lam_; rs[i3+1]=x[i3+1]+(acc[i3+1]*c-x[i3+1])*lam_; rs[i3+2]=x[i3+2]+(acc[i3+2]*c-x[i3+2])*lam_; }
    nr.fill(0,0,3*n);
    for(let f=0;f<tri.length;f+=3){ const a=tri[f]*3,b=tri[f+1]*3,c=tri[f+2]*3,ux=rs[b]-rs[a],uy=rs[b+1]-rs[a+1],uz=rs[b+2]-rs[a+2],vx=rs[c]-rs[a],vy=rs[c+1]-rs[a+1],vz=rs[c+2]-rs[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      nr[a]+=nx;nr[a+1]+=ny;nr[a+2]+=nz; nr[b]+=nx;nr[b+1]+=ny;nr[b+2]+=nz; nr[c]+=nx;nr[c+1]+=ny;nr[c+2]+=nz; }
    if(cn){ const q=cb.quat,qx=q[0],qy=q[1],qz=q[2],qw=q[3]; for(let i=0;i<n;i++){ const i3=3*i,vx=cn[i3],vy=cn[i3+1],vz=cn[i3+2],w=cw[i]; if(!w) continue; // normal de la cara de corte (girada con el cuerpo)
        const tx=2*(qy*vz-qz*vy),ty=2*(qz*vx-qx*vz),tz=2*(qx*vy-qy*vx),l=Math.sqrt(nr[3*i]**2+nr[3*i+1]**2+nr[3*i+2]**2)||1; nr[i3]=nr[i3]*(1-w)+(vx+qw*tx+(qy*tz-qz*ty))*l*w; nr[i3+1]=nr[i3+1]*(1-w)+(vy+qw*ty+(qz*tx-qx*tz))*l*w; nr[i3+2]=nr[i3+2]*(1-w)+(vz+qw*tz+(qx*ty-qy*tx))*l*w; } }
    for(let i=0;i<n;i++){ const i3=3*i,l=1/(Math.sqrt(nr[i3]*nr[i3]+nr[i3+1]*nr[i3+1]+nr[i3+2]*nr[i3+2])||1); nr[i3]*=l;nr[i3+1]*=l;nr[i3+2]*=l;
      pos[i3]=rs[i3];pos[i3+1]=rs[i3+1];pos[i3+2]=rs[i3+2]; nor[i3]=nr[i3];nor[i3+1]=nr[i3+1];nor[i3+2]=nr[i3+2]; }
    for(let e=0;e<E;e++){ const a=ea[e]*3,b=eb[e]*3,o=3*(n+e),mx=(rs[a]+rs[b])*.5,my=(rs[a+1]+rs[b+1])*.5,mz=(rs[a+2]+rs[b+2])*.5;
      const da=(mx-rs[a])*nr[a]+(my-rs[a+1])*nr[a+1]+(mz-rs[a+2])*nr[a+2], db=(mx-rs[b])*nr[b]+(my-rs[b+1])*nr[b+1]+(mz-rs[b+2])*nr[b+2];
      pos[o]=mx-(da*nr[a]+db*nr[b])*.375; pos[o+1]=my-(da*nr[a+1]+db*nr[b+1])*.375; pos[o+2]=mz-(da*nr[a+2]+db*nr[b+2])*.375;
      const nx=nr[a]+nr[b],ny=nr[a+1]+nr[b+1],nz=nr[a+2]+nr[b+2],l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1); nor[o]=nx*l;nor[o+1]=ny*l;nor[o+2]=nz*l; }
    const c3=3*(n+E); this.pa.clearUpdateRanges(); this.pa.addUpdateRange(0,c3); this.pa.needsUpdate=true; this.na.clearUpdateRanges(); this.na.addUpdateRange(0,c3); this.na.needsUpdate=true; }
  hide(){ this.mesh.visible=false; } }

// pool de cuerpos: arreglos de física preasignados (3 activos + los que se están derritiendo)
const SLOTS=[];
function mkSlot(){ const N3=MAXN*3; return {x:new Float32Array(N3),p:new Float32Array(N3),v:new Float32Array(N3),gr:new Float32Array(N3),q:new Float32Array(N3),rn:new Float32Array(N3),dent:new Float32Array(MAXN),contact:new Uint8Array(MAXN),
  cn:new Float32Array(N3),ca:new Float32Array(N3),sm:new Float32Array(N3),smc:new Float32Array(MAXN),el0:new Float32Array(MAXE),el:new Float32Array(MAXE),aqi:new Float64Array(9),cutn:new Float32Array(N3),cutw:new Float32Array(MAXN),cand:new Array(48).fill(null),view:new View(),busy:false}; }
function getSlot(){ for(const s of SLOTS) if(!s.busy) return s;
  sweepReq('slots'); const mv=bodies.find(b=>b.state==='melt'); // sin espacio: lo que se derrite termina de volverse charco; si no, el más viejo se parte en bolitas
  if(mv){ pudDeposit(mv.c[0],mv.c[2],bodyVol(mv),mv.mi); mv.dispose(); return getSlot(); }
  const fv=bodies.find(b=>b.state==='free'&&b!==cur&&TCH.body!==b); if(fv){ bodyToBlobs(fv); return getSlot(); }
  const hv=bodies[0]; if(hv.state==='hold') VOL.made-=bodyVol(hv); else bodyToBlobs(hv); if(hv.state!=='gone') hv.dispose(); return getSlot(); }

class Soft{
  constructor(k,mi,scale,pos,o={}){
    this.id=++BID; this.k=k; this.mi=mi; this.m=MATS[mi]; this.scale=scale; this.softO=o.soft;
    const T=this.T=topo(o.sphere||o.clip?1:k), P=T.pos, n=this.n=T.n, sl=this.slot=getSlot(); sl.busy=true;
    this.x=sl.x; this.p=sl.p; this.v=sl.v; this.gr=sl.gr; this.q=sl.q; this.rn=sl.rn; this.dent=sl.dent; this.contact=sl.contact; this.cn=sl.cn; this.ca=sl.ca;
    this.cutn=sl.cutn; this.cutw=sl.cutw; this.hasCut=false; this.clip=null; this.sm=sl.sm; this.smc=sl.smc; this.el0=sl.el0; this.el=sl.el; this.aqi=sl.aqi; this.cand=sl.cand; this.nc=0; this.tri=T.tri; this.ea=T.ea; this.eb=T.eb;
    const s=o.clip?o.clip.R/.5:o.sphere?o.sphere/.5:scale, rot=o.rot||null, q=this.q;
    let cx=0,cy=0,cz=0;
    for(let i=0;i<n;i++){ let x=P[3*i]*s,y=P[3*i+1]*s,z=P[3*i+2]*s; if(rot){const X=rot[0]*x+rot[1]*y+rot[2]*z,Y=rot[3]*x+rot[4]*y+rot[5]*z,Z=rot[6]*x+rot[7]*y+rot[8]*z;x=X;y=Y;z=Z;}
      q[3*i]=x;q[3*i+1]=y;q[3*i+2]=z;cx+=x;cy+=y;cz+=z; }
    if(o.clip){ const PL=o.clip.planes,cn=this.cutn; cn.fill(0,0,3*n); let px=0,py=0,pz=0,m=0; // trozo cortado: esfera recortada por TODOS sus planos de corte (forma de reposo real)
      for(let i=0;i<n;i++){ let ok=true; for(const L of PL) if(q[3*i]*L[0]+q[3*i+1]*L[1]+q[3*i+2]*L[2]>L[3]){ ok=false; break; } if(ok){ px+=q[3*i];py+=q[3*i+1];pz+=q[3*i+2];m++; } }
      if(m){ px/=m;py/=m;pz/=m; } cx=cy=cz=0;
      for(let i=0;i<n;i++){ const i3=3*i; let t=1,best=null; for(const L of PL){ const sd=q[i3]*L[0]+q[i3+1]*L[1]+q[i3+2]*L[2]-L[3]; if(sd>0){ const den=(q[i3]-px)*L[0]+(q[i3+1]-py)*L[1]+(q[i3+2]-pz)*L[2]; if(den>1e-9){ const tj=(L[3]-(px*L[0]+py*L[1]+pz*L[2]))/den; if(tj<t){ t=Math.max(0,tj); best=L; } } } }
        if(best){ q[i3]=px+(q[i3]-px)*t; q[i3+1]=py+(q[i3+1]-py)*t; q[i3+2]=pz+(q[i3+2]-pz)*t; cn[i3]=best[0]; cn[i3+1]=best[1]; cn[i3+2]=best[2]; this.hasCut=true; } // proyección radial: sin puntos encimados
        cx+=q[i3];cy+=q[i3+1];cz+=q[i3+2]; } }
    cx/=n;cy/=n;cz/=n;
    if(this.hasCut){ const cn=this.cutn,cw=this.cutw,deg=new Float32Array(n),c0=new Float32Array(n); for(let i=0;i<n;i++){ c0[i]=cn[3*i]||cn[3*i+1]||cn[3*i+2]?1:0; cw[i]=c0[i]; deg[i]=1; } // peso de la cara: suave en el borde (sin dientes de sierra)
      for(let e=0;e<T.E;e++){ const a=T.ea[e],b2=T.eb[e]; cw[a]+=c0[b2]; cw[b2]+=c0[a]; deg[a]++; deg[b2]++; } for(let i=0;i<n;i++){ const u=c0[i]?clamp((cw[i]/deg[i]-.4)/.6,0,1):0; cw[i]=u*u*(3-2*u); } }
    if(o.clip){ this.clip={R:o.clip.R,o:[-cx,-cy,-cz],planes:o.clip.planes.map(L=>[L[0],L[1],L[2],L[3]-(L[0]*cx+L[1]*cy+L[2]*cz)])}; pos={x:pos.x+cx,y:pos.y+cy,z:pos.z+cz}; } for(let i=0;i<n;i++){q[3*i]-=cx;q[3*i+1]-=cy;q[3*i+2]-=cz;}
    this.V0=Math.abs(this.volOf(q)); this.Req=Math.cbrt(3*this.V0/(4*Math.PI));
    this.v.fill(0,0,3*n); this.dent.fill(0,0,n); this.contact.fill(0,0,n);
    for(let i=0;i<n;i++){ this.x[3*i]=pos.x+q[3*i]; this.x[3*i+1]=pos.y+q[3*i+1]; this.x[3*i+2]=pos.z+q[3*i+2]; }
    if(o.flat){ const N=o.flat; for(let i=0;i<n;i++){ const d=q[3*i]*N.x+q[3*i+1]*N.y+q[3*i+2]*N.z; if(d>0){ this.x[3*i]-=N.x*d*.9; this.x[3*i+1]-=N.y*d*.9; this.x[3*i+2]-=N.z*d*.9; } } }
    if(o.vel) for(let i=0;i<n;i++){ this.v[3*i]=o.vel.x; this.v[3*i+1]=o.vel.y; this.v[3*i+2]=o.vel.z; }
    let a00=0,a01=0,a02=0,a11=0,a12=0,a22=0; for(let i=0;i<n;i++){const x=q[3*i],y=q[3*i+1],z=q[3*i+2]; a00+=x*x;a01+=x*y;a02+=x*z;a11+=y*y;a12+=y*z;a22+=z*z;}
    const c00=a11*a22-a12*a12,c01=a02*a12-a01*a22,c02=a01*a12-a02*a11,det=a00*c00+a01*c01+a02*c02,id=1/det,I=this.aqi;
    I[0]=c00*id;I[1]=c01*id;I[2]=c02*id; I[3]=c01*id;I[4]=(a00*a22-a02*a02)*id;I[5]=(a01*a02-a00*a12)*id; I[6]=c02*id;I[7]=(a01*a02-a00*a12)*id;I[8]=(a00*a11-a01*a01)*id;
    const ea=this.ea,eb=this.eb; for(let e=0;e<T.E;e++){ const a=ea[e]*3,b=eb[e]*3; this.el0[e]=Math.hypot(q[b]-q[a],q[b+1]-q[a+1],q[b+2]-q[a+2]); this.el[e]=this.el0[e]; }
    const tri=this.tri,rn=this.rn; rn.fill(0,0,3*n);
    for(let f=0;f<tri.length;f+=3){ const a=tri[f]*3,b=tri[f+1]*3,c=tri[f+2]*3;
      const ux=q[b]-q[a],uy=q[b+1]-q[a+1],uz=q[b+2]-q[a+2],vx=q[c]-q[a],vy=q[c+1]-q[a+1],vz=q[c+2]-q[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      rn[a]+=nx;rn[a+1]+=ny;rn[a+2]+=nz; rn[b]+=nx;rn[b+1]+=ny;rn[b+2]+=nz; rn[c]+=nx;rn[c+1]+=ny;rn[c+2]+=nz; }
    for(let i=0;i<n;i++){const l=Math.hypot(rn[3*i],rn[3*i+1],rn[3*i+2])||1; rn[3*i]/=l;rn[3*i+1]/=l;rn[3*i+2]/=l;}
    this.quat=[0,0,0,1]; this.sc=1; this.c=[pos.x,pos.y,pos.z]; this.vc=[0,0,0]; this.rad=this.Req; this.radMax=this.Req; this.ax=0;this.ay=0;this.az=0;
    this.home=[pos.x,pos.y,pos.z]; this.state='hold'; this.t=0; this.freeT=0; this.stuck=0; this.machTouch=0; this.maxApp=0; this.lowT=0; this.slowUsed=false; this.strands=0;
    this.asleep=false; this.sleepT=0; this.meltT=0;
    this.view=sl.view; this.view.bind(T,mi); this.mesh=this.view.mesh;
    this.bub=[]; if(this.m.bub){ const nb=Math.round(6+scale*4); for(let i=0;i<nb;i++) this.bub.push({i:Math.floor(Math.random()*n),f:rnd(.15,.7),ph:rnd(0,TAU),r:rnd(.018,.05)*scale,alive:true,re:0}); }
    this.frame();
  }
  volOf(p){ const t=this.tri; let V=0; for(let f=0;f<t.length;f+=3){ const a=t[f]*3,b=t[f+1]*3,c=t[f+2]*3;
      V+=p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])+p[a+1]*(p[b+2]*p[c]-p[b]*p[c+2])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c]); } return V/6; }
  params(){ const m=this.m, s=this.softO!=null?this.softO:S.soft/100, el=(S.elast/50)*m.elast, rigid=s<=.02;
    const P=this.P||(this.P={});
    P.s=s; P.rigid=rigid;
    P.alpha=rigid?1:clamp((.55*Math.pow(1-s,2.6)+.009)*el,.007,1); // tensión superficial mínima: nunca queda en forma de cuerno
    P.beta=rigid?0:clamp(.3+.6*s-(s>.75?(s-.75)*1.2:0),0,.75);
    const visc=S.visc/100*.6+m.visc*.4; P.damp=.0004+visc*.0065+(s>.8?(s-.8)*.03:0);
    P.kE=rigid?0:lerp(.5,.12,s);
    P.plastic=Math.max(0,(s-.72)*.03)+(m.plastic?.012*s:0)+(this.xp||0); P.yieldR=lerp(.35,.1,s);
    P.stick=this.state==='melt'?0:clamp(S.stick/100*.55+m.sticky*.6,0,1)*(.25+.75*s);
    P.fr=m.fr*(.6+P.stick*.6);
    P.g=9.8*(.6+S.weight/100*.9)*Math.pow(m.weight,.35);
    P.tens=s>.4?(s-.4)*.22+m.visc*.02:0;
    P.kV=rigid?0:.95; P.lock=MACH[S.machine].lock&&this.c[1]>1.2?.12:0;
    P.dentK=m.plastic?.0015:.006+P.alpha*.05;
    P.lam=.28+.32*s; // suavizado de la malla de render
    return P; }
  match(alpha,beta,lock){
    const n=this.n,p=this.p,q=this.q,sc=this.sc,dn=this.dent,rn=this.rn; let cx=0,cy=0,cz=0;
    for(let i=0;i<n;i++){cx+=p[3*i];cy+=p[3*i+1];cz+=p[3*i+2];} cx/=n;cy/=n;cz/=n;
    let a00=0,a01=0,a02=0,a10=0,a11=0,a12=0,a20=0,a21=0,a22=0;
    for(let i=0;i<n;i++){ const i3=3*i,px=p[i3]-cx,py=p[i3+1]-cy,pz=p[i3+2]-cz,qx=q[i3]*sc,qy=q[i3+1]*sc,qz=q[i3+2]*sc;
      a00+=px*qx;a01+=px*qy;a02+=px*qz;a10+=py*qx;a11+=py*qy;a12+=py*qz;a20+=pz*qx;a21+=pz*qy;a22+=pz*qz; }
    AP[0]=a00;AP[1]=a01;AP[2]=a02;AP[3]=a10;AP[4]=a11;AP[5]=a12;AP[6]=a20;AP[7]=a21;AP[8]=a22;
    const qt=this.quat; extractRot(AP,qt,4);
    if(lock>0){ const w=qt[3]<0?-1:1; qt[0]*=1-lock;qt[1]*=1-lock;qt[2]*=1-lock;qt[3]=lerp(qt[3],w,lock); const l=Math.hypot(qt[0],qt[1],qt[2],qt[3]); qt[0]/=l;qt[1]/=l;qt[2]/=l;qt[3]/=l; }
    const x=qt[0],y=qt[1],z=qt[2],w=qt[3];
    let t00=1-2*(y*y+z*z),t01=2*(x*y-z*w),t02=2*(x*z+y*w),t10=2*(x*y+z*w),t11=1-2*(x*x+z*z),t12=2*(y*z-x*w),t20=2*(x*z-y*w),t21=2*(y*z+x*w),t22=1-2*(x*x+y*y);
    if(beta>0){ const I=this.aqi,k=1/(sc*sc);
      let b00=(a00*I[0]+a01*I[3]+a02*I[6])*k,b01=(a00*I[1]+a01*I[4]+a02*I[7])*k,b02=(a00*I[2]+a01*I[5]+a02*I[8])*k,
          b10=(a10*I[0]+a11*I[3]+a12*I[6])*k,b11=(a10*I[1]+a11*I[4]+a12*I[7])*k,b12=(a10*I[2]+a11*I[5]+a12*I[8])*k,
          b20=(a20*I[0]+a21*I[3]+a22*I[6])*k,b21=(a20*I[1]+a21*I[4]+a22*I[7])*k,b22=(a20*I[2]+a21*I[5]+a22*I[8])*k;
      const det=b00*(b11*b22-b12*b21)-b01*(b10*b22-b12*b20)+b02*(b10*b21-b11*b20);
      if(det>.05){ const s=1/Math.cbrt(det),bb=beta*s,ib=1-beta; // det>0: la malla nunca se invierte
        t00=bb*b00+ib*t00;t01=bb*b01+ib*t01;t02=bb*b02+ib*t02;t10=bb*b10+ib*t10;t11=bb*b11+ib*t11;t12=bb*b12+ib*t12;t20=bb*b20+ib*t20;t21=bb*b21+ib*t21;t22=bb*b22+ib*t22; } }
    for(let i=0;i<n;i++){ const i3=3*i,d=dn[i],qx=(q[i3]-rn[i3]*d)*sc,qy=(q[i3+1]-rn[i3+1]*d)*sc,qz=(q[i3+2]-rn[i3+2]*d)*sc;
      p[i3]+=(cx+t00*qx+t01*qy+t02*qz-p[i3])*alpha; p[i3+1]+=(cy+t10*qx+t11*qy+t12*qz-p[i3+1])*alpha; p[i3+2]+=(cz+t20*qx+t21*qy+t22*qz-p[i3+2])*alpha; }
    this.c[0]=cx;this.c[1]=cy;this.c[2]=cz; }
  edges(P){ const p=this.p,ea=this.ea,eb=this.eb,el=this.el,el0=this.el0,k=P.kE*.5,pl=P.plastic,yr=P.yieldR,rk=pl>0?0:.02,sc=this.sc,E=this.T.E;
    for(let e=0;e<E;e++){ const a=ea[e]*3,b=eb[e]*3,dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2],L=Math.sqrt(dx*dx+dy*dy+dz*dz); if(L<1e-9) continue;
      const r=el[e],e0=el0[e]*sc; let f=(L-r)/L*k; const Lmax=e0*2.5; if(L>Lmax) f+=(L-Lmax)/L*.5; // estiramiento máximo 2,5x
      p[a]+=dx*f;p[a+1]+=dy*f;p[a+2]+=dz*f; p[b]-=dx*f;p[b+1]-=dy*f;p[b+2]-=dz*f;
      if(pl>0){ const ratio=L/r; if(ratio>1+yr) el[e]+=(L-r*(1+yr))*pl; else if(ratio<1-yr) el[e]-=(r*(1-yr)-L)*pl; el[e]+=(e0-el[e])*.006; if(el[e]>e0*1.5) el[e]=e0*1.5; else if(el[e]<e0*.5) el[e]=e0*.5; }
      else el[e]+=(e0-el[e])*rk; } }
  smooth(k){ const p=this.p,ea=this.ea,eb=this.eb,n=this.n,acc=this.sm,cnt=this.smc,E=this.T.E; acc.fill(0,0,3*n); cnt.fill(0,0,n);
    for(let e=0;e<E;e++){ const a=ea[e]*3,b=eb[e]*3; acc[a]+=p[b];acc[a+1]+=p[b+1];acc[a+2]+=p[b+2]; acc[b]+=p[a];acc[b+1]+=p[a+1];acc[b+2]+=p[a+2]; cnt[ea[e]]++; cnt[eb[e]]++; }
    for(let i=0;i<n;i++){ const c=cnt[i]; if(!c) continue; const i3=3*i; p[i3]+=(acc[i3]/c-p[i3])*k; p[i3+1]+=(acc[i3+1]/c-p[i3+1])*k; p[i3+2]+=(acc[i3+2]/c-p[i3+2])*k; } }
  volume(kV){ const p=this.p,t=this.tri,g=this.gr,n=this.n,cx=this.c[0],cy=this.c[1],cz=this.c[2]; g.fill(0,0,3*n); let V=0;
    for(let f=0;f<t.length;f+=3){ const a=t[f]*3,b=t[f+1]*3,c=t[f+2]*3;
      const ax=p[a]-cx,ay=p[a+1]-cy,az=p[a+2]-cz,bx=p[b]-cx,by=p[b+1]-cy,bz=p[b+2]-cz,qx=p[c]-cx,qy=p[c+1]-cy,qz=p[c+2]-cz;
      const x1=by*qz-bz*qy,y1=bz*qx-bx*qz,z1=bx*qy-by*qx; V+=ax*x1+ay*y1+az*z1;
      g[a]+=x1;g[a+1]+=y1;g[a+2]+=z1; g[b]+=qy*az-qz*ay;g[b+1]+=qz*ax-qx*az;g[b+2]+=qx*ay-qy*ax; g[c]+=ay*bz-az*by;g[c+1]+=az*bx-ax*bz;g[c+2]+=ax*by-ay*bx; }
    V/=6; const C=V-this.V0*this.sc*this.sc*this.sc; let s=0; for(let i=0;i<3*n;i++) s+=g[i]*g[i]/36; if(s<1e-12) return;
    const lam=-C/s*kV/6; for(let i=0;i<3*n;i++) p[i]+=g[i]*lam; this.V=V; }
  limit(){ // ninguna partícula se aleja más de 2,5x el radio original del centro
    const p=this.p,n=this.n,cx=this.c[0],cy=this.c[1],cz=this.c[2],R=this.Req*this.sc*2,R2=R*R;
    for(let i=0;i<n;i++){ const i3=3*i,dx=p[i3]-cx,dy=p[i3+1]-cy,dz=p[i3+2]-cz,d2=dx*dx+dy*dy+dz*dz; if(d2>R2){ const k=(1-R/Math.sqrt(d2))*.5; p[i3]-=dx*k;p[i3+1]-=dy*k;p[i3+2]-=dz*k; } } }
  bodyPush(){ const p=this.p,n=this.n;
    for(let j=0;j<bodies.length;j++){ const o=bodies[j]; if(o===this||(o.state!=='free'&&o.state!=='hold')) continue; const r=o.rad*.82,ox=o.c[0],oy=o.c[1],oz=o.c[2];
      const dx=this.c[0]-ox,dy=this.c[1]-oy,dz=this.c[2]-oz,R=r+this.rad*1.2; if(dx*dx+dy*dy+dz*dz>R*R) continue; if(o.asleep) o.wake();
      for(let i=0;i<n;i++){ const i3=3*i,ex=p[i3]-ox,ey=p[i3+1]-oy,ez=p[i3+2]-oz,d2=ex*ex+ey*ey+ez*ez; if(d2<r*r){ const d=Math.sqrt(d2)||1e-6,k=(r-d)/d*.5; p[i3]+=ex*k;p[i3+1]+=ey*k;p[i3+2]+=ez*k; } } } }
  broad(skin){ // fase amplia: solo los colisionadores cuya caja toca la caja del cuerpo
    const p=this.p,n=this.n; let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
    for(let i=0;i<n;i++){ const x=p[3*i],y=p[3*i+1],z=p[3*i+2]; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; if(z<z0)z0=z; if(z>z1)z1=z; }
    const pad=skin+.03,cand=this.cand,melt=this.state==='melt'; let nc=0;
    for(let c=0;c<COL.length;c++){ const C=COL[c]; if(!C.on||(melt&&(C.m||C.tag==='ring'))) continue; const bb=C.bb;
      if(x1<bb[0]-pad||x0>bb[3]+pad||y1<bb[1]-pad||y0>bb[4]+pad||z1<bb[2]-pad||z0>bb[5]+pad) continue; if(nc<48) cand[nc++]=C; }
    this.nc=nc; }
  collide(h,P){ const n=this.n,p=this.p,x=this.x,v=this.v,skin=.022*this.scale+.006,stick=P.stick,cand=this.cand,nc=this.nc; let mt=0,maxApp=0;
    for(let i=0;i<n;i++){ const i3=3*i; let px=p[i3],py=p[i3+1],pz=p[i3+2],hit=null,hx=0,hy=0,hz=0;
      for(let c=0;c<nc;c++){ const C=cand[c],b=C.bb; if(px<b[0]-skin||px>b[3]+skin||py<b[1]-skin||py>b[4]+skin||pz<b[2]-skin||pz>b[5]+skin) continue;
        O.vx=O.vy=O.vz=0; const d=C.ev(px,py,pz,O);
        if(d<skin){ const pen=skin-d; px+=O.nx*pen;py+=O.ny*pen;pz+=O.nz*pen;
          const k=Math.min(.95,P.fr*C.fr*.22); let dx=px-x[i3]-O.vx*h,dy=py-x[i3+1]-O.vy*h,dz=pz-x[i3+2]-O.vz*h; const dn=dx*O.nx+dy*O.ny+dz*O.nz;
          dx-=dn*O.nx;dy-=dn*O.ny;dz-=dn*O.nz; px-=dx*k;py-=dy*k;pz-=dz*k; hit=C;hx=O.nx;hy=O.ny;hz=O.nz; } }
      if(hit){ if(hit.m) mt++; if(hit.tag==='wire') this.wireT=1; else if(hit.tag==='head') this.headT=1; else if(hit.tag==='tube'||hit.tag==='bar') this.wallT=i;
        if(!this.contact[i]){ const app=-(v[i3]*hx+v[i3+1]*hy+v[i3+2]*hz); if(app>maxApp){maxApp=app;this.ix=px;this.iy=py;this.iz=pz;this.itag=hit.tag;} }
        this.contact[i]=1; this.cn[i3]=hx;this.cn[i3+1]=hy;this.cn[i3+2]=hz; this.ca[i3]=px-hx*skin;this.ca[i3+1]=py-hy*skin;this.ca[i3+2]=pz-hz*skin; }
      else if(this.contact[i]){ if(stick>.05){ const nx=this.cn[i3],ny=this.cn[i3+1],nz=this.cn[i3+2],ax=this.ca[i3],ay=this.ca[i3+1],az=this.ca[i3+2];
          const dd=(px-ax)*nx+(py-ay)*ny+(pz-az)*nz;
          if(dd<.02+stick*.07){ const pull=(dd-skin*.5)*stick*.3; if(pull>0){px-=nx*pull;py-=ny*pull;pz-=nz*pull;} }
          else { this.contact[i]=0; if(stick>.3&&Math.random()<stick*.06) spawnStrand(this,i,ax,ay,az); } }
        else this.contact[i]=0; }
      p[i3]=px;p[i3+1]=py;p[i3+2]=pz; }
    if(maxApp>this.maxApp) this.maxApp=maxApp; if(mt>this.machTouch) this.machTouch=mt; }
  step(h){ const P=this.P||this.params(),n=this.n,x=this.x,v=this.v,p=this.p;
    const gm=P.g*(1+Math.min(this.stuck*3,6)),gx=G[0]*gm+this.ax,gy=G[1]*gm+this.ay,gz=G[2]*gm+this.az;
    let vx=0,vy=0,vz=0; for(let i=0;i<n;i++){vx+=v[3*i];vy+=v[3*i+1];vz+=v[3*i+2];} vx/=n;vy/=n;vz/=n;
    const kd=1-P.damp,air=.99985;
    for(let i=0;i<n;i++){ const i3=3*i;
      v[i3]=(vx+(v[i3]-vx)*kd)*air+gx*h; v[i3+1]=(vy+(v[i3+1]-vy)*kd)*air+gy*h; v[i3+2]=(vz+(v[i3+2]-vz)*kd)*air+gz*h;
      p[i3]=x[i3]+v[i3]*h; p[i3+1]=x[i3+1]+v[i3+1]*h; p[i3+2]=x[i3+2]+v[i3+2]*h; }
    applyTouch(this);
    this.match(P.alpha/(1+this.stuck*2.5),P.beta,P.lock);
    if(P.kE>0) this.edges(P);
    if(P.tens>0) this.smooth(P.tens);
    if(P.kV>0) this.volume(P.kV);
    if(!P.rigid) this.limit();
    this.bodyPush();
    const skin=.022*this.scale+.006; this.broad(skin); this.collide(h,P);
    const ih=1/h, VM=12; // velocidad máxima por partícula
    for(let i=0;i<3*n;i++){ let u=(p[i]-x[i])*ih; if(u>VM)u=VM;else if(u<-VM)u=-VM; v[i]=u; x[i]=p[i]; } }
  hold(dt){ const n=this.n,x=this.x,q=this.q,t=this.t; const tr=this.t>this.holdT-.75?sstep(this.holdT-.75,this.holdT-.1,t):0;
    const jx=(Math.sin(t*61)*.6+Math.sin(t*97))*.012*tr, jz=Math.cos(t*73)*.01*tr, sq=1+Math.sin(t*40)*.02*tr;
    for(let i=0;i<n;i++){ x[3*i]=this.home[0]+q[3*i]*sq+jx; x[3*i+1]=this.home[1]+q[3*i+1]/sq; x[3*i+2]=this.home[2]+q[3*i+2]*sq+jz; this.v[3*i]=0;this.v[3*i+1]=0;this.v[3*i+2]=0; } }
  release(vy=-1.2,vz=0,vx=0){ this.state='free'; for(let i=0;i<this.n;i++){this.v[3*i]=vx;this.v[3*i+1]=vy;this.v[3*i+2]=vz;} }
  wake(){ this.asleep=false; this.sleepT=0; }
  melt(){ if(this.state!=='free') return; this.state='melt'; this.softO=1; this.meltT=0; this.toy=true; this.asleep=false; if(cur===this) cur=null; if(TCH.body===this) endGesture(); }
  frame(){ const n=this.n,x=this.x; let cx=0,cy=0,cz=0,vx=0,vy=0,vz=0; for(let i=0;i<n;i++){cx+=x[3*i];cy+=x[3*i+1];cz+=x[3*i+2];vx+=this.v[3*i];vy+=this.v[3*i+1];vz+=this.v[3*i+2];}
    cx/=n;cy/=n;cz/=n; this.c[0]=cx;this.c[1]=cy;this.c[2]=cz; this.vc[0]=vx/n;this.vc[1]=vy/n;this.vc[2]=vz/n;
    let r=0,rm=0; for(let i=0;i<n;i++){ const dx=x[3*i]-cx,dy=x[3*i+1]-cy,dz=x[3*i+2]-cz,d=Math.sqrt(dx*dx+dy*dy+dz*dz); r+=d; if(d>rm) rm=d; } this.rad=r/n; this.radMax=rm;
    this.view.draw(x,this.P?this.P.lam:.35,this.hasCut?this:null); this.view.geo.boundingSphere.center.set(cx,cy,cz); this.view.geo.boundingSphere.radius=rm+.05;
    if(this.P) for(let i=0;i<n;i++) if(this.dent[i]>0) this.dent[i]*=1-this.P.dentK; }
  speed(){ return Math.hypot(this.vc[0],this.vc[1],this.vc[2]); }
  dispose(){ if(this.state==='gone') return; this.view.hide(); this.slot.busy=false; this.state='gone'; for(const s of STR) if(s.b===this) s.dead=true; const i=bodies.indexOf(this); if(i>=0) bodies.splice(i,1); if(cur===this) cur=null; if(TCH.body===this) endGesture(); }
}
for(let i=0;i<6;i++) SLOTS.push(mkSlot());
// máximo 3 objetos activos: el más viejo se derrite y se escurre por el agujero
function enforceLimit(){ let act=0; for(const b of bodies) if(b.state==='free'||(b.state==='hold'&&b.retract==null)) act++;
  for(let i=0;i<bodies.length&&act>3;i++){ const b=bodies[i]; if(b.state==='free'&&b!==cur&&TCH.body!==b){ b.melt(); act--; } } }
