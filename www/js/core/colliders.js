'use strict';
/* ====================== colisionadores SDF ====================== */
const COL=[]; const O={nx:0,ny:1,nz:0,vx:0,vy:0,vz:0};
const mkCol=o=>Object.assign({on:true,fr:1,tag:'',m:false},o);
function cGround(){ return mkCol({tag:'ground',bb:[-PED_R-.1,-12,-PED_R-.1,PED_R+.1,.05,PED_R+.1],ev(px,py,pz,o){
  let d=py,nx=0,ny=1,nz=0; const hx=px-HOLE.x,hz=pz-HOLE.z,dh=Math.sqrt(hx*hx+hz*hz)||1e-6,t1=HOLE.r-dh;
  if(t1>d){d=t1;nx=-hx/dh;ny=0;nz=-hz/dh;} const dO=Math.sqrt(px*px+pz*pz)||1e-6,t2=dO-PED_R; if(t2>d){d=t2;nx=px/dO;ny=0;nz=pz/dO;}
  o.nx=nx;o.ny=ny;o.nz=nz; return d; }}); }
function cTorusY(cx,cy,cz,R,r,o={}){ return mkCol({...o,bb:[cx-R-r,cy-r,cz-R-r,cx+R+r,cy+r,cz+R+r],ev(px,py,pz,O_){
  const dx=px-cx,dz=pz-cz,l=Math.sqrt(dx*dx+dz*dz)||1e-6,qx=l-R,qy=py-cy,q=Math.sqrt(qx*qx+qy*qy)||1e-6;
  O_.nx=dx/l*qx/q; O_.ny=qy/q; O_.nz=dz/l*qx/q; return q-r; }}); }
function cCapsule(ax,ay,az,bx,by,bz,r,o={}){ const abx=bx-ax,aby=by-ay,abz=bz-az,L2=Math.max(1e-9,abx*abx+aby*aby+abz*abz),inv=1/L2,L=Math.sqrt(L2),ux=abx/L,uy=aby/L,uz=abz/L,w=o.w||0;
  return mkCol({...o,bb:[Math.min(ax,bx)-r,Math.min(ay,by)-r,Math.min(az,bz)-r,Math.max(ax,bx)+r,Math.max(ay,by)+r,Math.max(az,bz)+r],ev(px,py,pz,O_){
    const pax=px-ax,pay=py-ay,paz=pz-az; let h=(pax*abx+pay*aby+paz*abz)*inv; h=h<0?0:h>1?1:h;
    const dx=pax-abx*h,dy=pay-aby*h,dz=paz-abz*h,l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9;
    O_.nx=dx/l;O_.ny=dy/l;O_.nz=dz/l; if(w){O_.vx=w*(uy*dz-uz*dy);O_.vy=w*(uz*dx-ux*dz);O_.vz=w*(ux*dy-uy*dx);} return l-r; }}); }
function cBox(cx,cy,cz,hx,hy,hz,rr=.02,o={}){ const c=mkCol({...o,cx,cy,cz,hx,hy,hz,rr,vx:0,vy:0,vz:0,ev(px,py,pz,O_){
    const sx=px>=this.cx?1:-1,sy=py>=this.cy?1:-1,sz=pz>=this.cz?1:-1;
    const qx=Math.abs(px-this.cx)-this.hx+this.rr,qy=Math.abs(py-this.cy)-this.hy+this.rr,qz=Math.abs(pz-this.cz)-this.hz+this.rr;
    const mx=qx>0?qx:0,my=qy>0?qy:0,mz=qz>0?qz:0,out=Math.sqrt(mx*mx+my*my+mz*mz); let d;
    if(out>0){O_.nx=mx/out*sx;O_.ny=my/out*sy;O_.nz=mz/out*sz;d=out-this.rr;}
    else if(qx>qy&&qx>qz){O_.nx=sx;O_.ny=0;O_.nz=0;d=qx-this.rr;} else if(qy>qz){O_.nx=0;O_.ny=sy;O_.nz=0;d=qy-this.rr;} else {O_.nx=0;O_.ny=0;O_.nz=sz;d=qz-this.rr;}
    O_.vx=this.vx;O_.vy=this.vy;O_.vz=this.vz; return d; }});
  c.upd=()=>{c.bb=[c.cx-c.hx,c.cy-c.hy,c.cz-c.hz,c.cx+c.hx,c.cy+c.hy,c.cz+c.hz];}; c.upd(); return c; }
function cCylY(cx,cy,cz,r,hh,o={}){ const c=mkCol({...o,cx,cy,cz,r,hh,ev(px,py,pz,O_){
    const dx=px-this.cx,dz=pz-this.cz,l=Math.sqrt(dx*dx+dz*dz)||1e-6,ax=l-this.r,ay=Math.abs(py-this.cy)-this.hh,sy=py>=this.cy?1:-1;
    const mx=ax>0?ax:0,my=ay>0?ay:0,out=Math.sqrt(mx*mx+my*my);
    O_.vx=this.vx||0;O_.vy=this.vy||0;O_.vz=this.vz||0;
    if(out>0){O_.nx=dx/l*mx/out;O_.ny=sy*my/out;O_.nz=dz/l*mx/out;return out;}
    if(ax>ay){O_.nx=dx/l;O_.ny=0;O_.nz=dz/l;return ax;} O_.nx=0;O_.ny=sy;O_.nz=0;return ay; }});
  c.upd=()=>{c.bb=[c.cx-c.r,c.cy-c.hh,c.cz-c.r,c.cx+c.r,c.cy+c.hh,c.cz+c.r];}; c.upd(); return c; }
// tubo vertical hueco (pared de grosor t): el barril de la extrusora
function cTubeY(cx,cy,cz,rIn,t,hh,o={}){ const rm=rIn+t/2,R=rIn+t; return mkCol({...o,bb:[cx-R,cy-hh,cz-R,cx+R,cy+hh,cz+R],ev(px,py,pz,O_){
    const dx=px-cx,dz=pz-cz,l=Math.sqrt(dx*dx+dz*dz)||1e-6,sr=l>=rm?1:-1,ax=Math.abs(l-rm)-t/2,ay=Math.abs(py-cy)-hh,sy=py>=cy?1:-1;
    const mx=ax>0?ax:0,my=ay>0?ay:0,out=Math.sqrt(mx*mx+my*my); O_.vx=0;O_.vy=0;O_.vz=0;
    if(out>0){O_.nx=sr*dx/l*mx/out;O_.ny=sy*my/out;O_.nz=sr*dz/l*mx/out;return out;}
    if(ax>ay){O_.nx=sr*dx/l;O_.ny=0;O_.nz=sr*dz/l;return ax;} O_.nx=0;O_.ny=sy;O_.nz=0;return ay; }}); }
function cHalfTube(){ const T=TUBE; return mkCol({tag:'tube',fr:.8,bb:[-T.R-T.t,T.y0,T.cz-T.R-T.t,T.R+T.t,T.y1,T.cz+.05],ev(px,py,pz,O_){
    const dz=pz-T.cz,l=Math.sqrt(px*px+dz*dz)||1e-6,a=Math.abs(l-T.R)-T.t,s=l>=T.R?1:-1; let d=a; O_.nx=px/l*s;O_.ny=0;O_.nz=dz/l*s;
    if(dz>d){d=dz;O_.nx=0;O_.ny=0;O_.nz=1;} if(T.y0-py>d){d=T.y0-py;O_.nx=0;O_.ny=-1;O_.nz=0;} if(py-T.y1>d){d=py-T.y1;O_.nx=0;O_.ny=1;O_.nz=0;} return d; }}); }
function cFunnel(pts,t,o={}){ let rmax=0,y0=1e9,y1=-1e9; for(const p of pts){rmax=Math.max(rmax,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);}
  return mkCol({...o,bb:[-rmax-t,y0-t,-rmax-t,rmax+t,y1+t,rmax+t],ev(px,py,pz,O_){
    const r=Math.sqrt(px*px+pz*pz); let best=1e9,br=0,by=0;
    for(let k=0;k<pts.length-1;k++){ const ar=pts[k][0],ay=pts[k][1],er=pts[k+1][0]-ar,ey=pts[k+1][1]-ay; let h=((r-ar)*er+(py-ay)*ey)/(er*er+ey*ey); h=h<0?0:h>1?1:h;
      const dr=r-(ar+er*h),dy=py-(ay+ey*h),dd=dr*dr+dy*dy; if(dd<best){best=dd;br=dr;by=dy;} }
    const d=Math.sqrt(best)||1e-6, rx=r>1e-5?px/r:1, rz=r>1e-5?pz/r:0; O_.nx=br/d*rx;O_.ny=by/d;O_.nz=br/d*rz; return d-t; }}); }
function profAt(prof,ang,rot=0){ const N=prof.length; let f=((ang-rot+Math.PI)/TAU)*N; f=((f%N)+N)%N; const i=Math.floor(f),j=(i+1)%N,t=f-i; return prof[i]*(1-t)+prof[j]*t; }
function cPlate(cx,cy,cz,hx,hy,hz,holes,o={}){ const box=cBox(cx,cy,cz,hx,hy,hz,.03); return mkCol({...o,holes,bb:box.bb,ev(px,py,pz,O_){
    let d=box.ev(px,py,pz,O_); for(const h of this.holes){ const dx=px-h.x,dz=pz-h.z,r=Math.sqrt(dx*dx+dz*dz)||1e-6,R=profAt(h.prof,Math.atan2(dz,dx)),dh=R-r;
      if(dh>d){d=dh;O_.nx=-dx/r;O_.ny=0;O_.nz=-dz/r;} } O_.vx=O_.vy=O_.vz=0; return d; }}); }

COL.push(cGround(), cTorusY(HOLE.x,.06,HOLE.z,HOLE.r+.14,.11,{tag:'ring',fr:.7}), cTorusY(0,.015,0,PED_R-.02,.085,{tag:'rim',fr:.6}), cHalfTube());

// empuje genérico para partículas sueltas (escombros, gotas, tiras)
const PO={nx:0,ny:1,nz:0,d:0,hit:false};
function pushOut(o,r){ PO.hit=false; let px=o.x,py=o.y,pz=o.z;
  for(let c=0;c<COL.length;c++){ const C=COL[c]; if(!C.on||C.bodyOnly) continue; const b=C.bb; if(px<b[0]-r||px>b[3]+r||py<b[1]-r||py>b[4]+r||pz<b[2]-r||pz>b[5]+r) continue;
    O.vx=O.vy=O.vz=0; const d=C.ev(px,py,pz,O); if(d<r){ const pen=r-d; px+=O.nx*pen;py+=O.ny*pen;pz+=O.nz*pen; PO.hit=true;PO.nx=O.nx;PO.ny=O.ny;PO.nz=O.nz;PO.d=d;PO.tag=C.tag; } }
  o.x=px;o.y=py;o.z=pz; return PO.hit; }
function sdfNear(x,y,z,r){ let best=1e9; for(let c=0;c<COL.length;c++){ const C=COL[c]; if(!C.on||C.bodyOnly) continue; const b=C.bb; if(x<b[0]-r||x>b[3]+r||y<b[1]-r||y>b[4]+r||z<b[2]-r||z>b[5]+r) continue;
  O.vx=O.vy=O.vz=0; const d=C.ev(x,y,z,O); if(d<best){best=d;PO.nx=O.nx;PO.ny=O.ny;PO.nz=O.nz;} } return best; }
