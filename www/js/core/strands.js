'use strict';
/* ====================== hilos elásticos (queso estirado) ====================== */
const STR_MAX=16,STR_SEG=10,STR_RAD=6; const STR=[], STRPOOL=[];
for(let i=0;i<STR_MAX;i++) STRPOOL.push({b:null,i:0,ax:0,ay:0,az:0,maxL:.5,r:.02,cr:1,cg:1,cb:1,dead:false});
const strGeo=new THREE.BufferGeometry(); { const nv=STR_MAX*(STR_SEG+1)*STR_RAD; strGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(nv*3),3).setUsage(THREE.DynamicDrawUsage));
  strGeo.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nv*3),3).setUsage(THREE.DynamicDrawUsage));
  strGeo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(nv*3),3).setUsage(THREE.DynamicDrawUsage)); const idx=[];
  for(let s=0;s<STR_MAX;s++) for(let i=0;i<STR_SEG;i++) for(let j=0;j<STR_RAD;j++){ const b=s*(STR_SEG+1)*STR_RAD,a0=b+i*STR_RAD+j,a1=b+i*STR_RAD+(j+1)%STR_RAD,b0=a0+STR_RAD,b1=a1+STR_RAD; idx.push(a0,b0,a1,a1,b0,b1); }
  strGeo.setIndex(idx); strGeo.setDrawRange(0,0); }
const strMesh=new THREE.Mesh(strGeo,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.1,clearcoat:1,metalness:.3})); strMesh.frustumCulled=false; strMesh.castShadow=true; scene.add(strMesh);
function spawnStrand(b,i,ax,ay,az){ if(b.strands>=6) return; const s=STRPOOL.pop(); if(!s) return; b.strands++; _c.set(b.m.color);
  s.b=b;s.i=i;s.ax=ax;s.ay=ay;s.az=az;s.maxL=.35+b.P.stick*1.3*(.5+b.P.s);s.r=.022*b.scale*(.6+b.P.s*.6);s.cr=_c.r;s.cg=_c.g;s.cb=_c.b;s.dead=false; STR.push(s); }
function clearStrands(){ for(const s of STR){ if(s.b) s.b.strands=0; STRPOOL.push(s); } STR.length=0; }
function strandsStep(){ for(let k=0;k<STR.length;k++){ const s=STR[k],b=s.b; if(s.dead) continue; if(b.state!=='free'){ s.dead=true; continue; }
    const i3=3*s.i,px=b.x[i3],py=b.x[i3+1],pz=b.x[i3+2],L=Math.hypot(px-s.ax,py-s.ay,pz-s.az);
    if(L>s.maxL){ s.dead=true; b.strands--; if(Math.random()<.5) spawnDrop(s.ax,s.ay,s.az,0,0,0,s.r*1.6,b.mi,true,0,1,0,b); if(AU.thr('thw',60)) AU.thwip(screenPan(px,py,pz)); H.light(); continue; }
    const k2=.004*b.P.stick*(1-L/s.maxL); b.x[i3]+=(s.ax-px)*k2; b.x[i3+1]+=(s.ay-py)*k2; b.x[i3+2]+=(s.az-pz)*k2; }
  let j=0; for(let k=0;k<STR.length;k++){ const s=STR[k]; if(s.dead){ s.b=null; STRPOOL.push(s); } else STR[j++]=s; } STR.length=j; }
const _a=new V3(),_b=new V3(),_d=new V3(),_n1=new V3(),_n2=new V3(),_up=new V3(0,1,0),_pt=new V3();
function strandsRender(){ if(!STR.length){ if(strGeo.drawRange.count) strGeo.setDrawRange(0,0); return; }
  const pos=strGeo.attributes.position.array,nor=strGeo.attributes.normal.array,col=strGeo.attributes.color.array;
  for(let k=0;k<STR.length;k++){ const s=STR[k],b=s.b,i3=3*s.i; _a.set(s.ax,s.ay,s.az); _b.set(b.x[i3],b.x[i3+1],b.x[i3+2]); _d.subVectors(_b,_a); let L=_d.length(); if(L<1e-4){ _d.set(0,1,0); L=1e-4; } else _d.divideScalar(L);
    _n1.crossVectors(_d,Math.abs(_d.y)>.9?_n2.set(1,0,0):_up).normalize(); _n2.crossVectors(_d,_n1).normalize(); const thin=Math.max(.12,1-L/s.maxL);
    for(let i=0;i<=STR_SEG;i++){ const t=i/STR_SEG,sag=4*t*(1-t)*L*.18*(1-thin*.5); _pt.lerpVectors(_a,_b,t); _pt.y-=sag; const r=s.r*thin*(.3+.7*Math.pow(Math.abs(t-.5)*2,1.6))+.002;
      for(let j=0;j<STR_RAD;j++){ const an=j/STR_RAD*TAU,c=Math.cos(an),si=Math.sin(an),o=((k*(STR_SEG+1)+i)*STR_RAD+j)*3,nx=_n1.x*c+_n2.x*si,ny=_n1.y*c+_n2.y*si,nz=_n1.z*c+_n2.z*si;
        pos[o]=_pt.x+nx*r; pos[o+1]=_pt.y+ny*r; pos[o+2]=_pt.z+nz*r; nor[o]=nx;nor[o+1]=ny;nor[o+2]=nz; col[o]=s.cr;col[o+1]=s.cg;col[o+2]=s.cb; } } }
  strGeo.attributes.position.needsUpdate=true; strGeo.attributes.normal.needsUpdate=true; strGeo.attributes.color.needsUpdate=true; strGeo.setDrawRange(0,STR.length*STR_SEG*STR_RAD*6); }

/* ====================== tiras de la extrusora (cuerdas con física, pool de 3) ====================== */
const ROPES=[]; const RSP=.055; const NOZ0=new V3(0,1,0);
function moldProfile(k){ const P=40,a=new Float32Array(P*2),K=1.3; // boquillas: 0 estrella · 1 corazón · 2 flor · 3 espiral
  for(let i=0;i<P;i++){ const t=i/P*TAU; let r,x,y;
    if(k===0){ const seg=TAU/5,u=((t%seg)+seg)%seg-seg/2; r=.07+.085*Math.pow(1-Math.abs(u)/(seg/2),1.5); x=Math.sin(t)*r; y=Math.cos(t)*r; }
    else if(k===1){ x=16*Math.pow(Math.sin(t),3)*.0095; y=(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*.0095+.02; }
    else if(k===2){ r=.085+.06*Math.pow(Math.abs(Math.cos(t*2.5)),.7); x=Math.sin(t)*r; y=Math.cos(t)*r; }
    else { r=.11+.04*Math.cos(t*3); x=Math.cos(t)*r; y=Math.sin(t)*r; }
    a[2*i]=x*K; a[2*i+1]=y*K; }
  return a; }
const MOLDP=[moldProfile(0),moldProfile(1),moldProfile(2),moldProfile(3)];
function profToPolar(pr,scale=1.12,pad=.02){ const N=72,out=new Float32Array(N); const P=pr.length/2;
  for(let k=0;k<N;k++){ const ang=-Math.PI+(k+.5)/N*TAU; let best=0; for(let i=0;i<P;i++){ const x=pr[2*i],z=-pr[2*i+1],a=Math.atan2(z,x); let da=Math.abs(a-ang); da=Math.min(da,TAU-da); if(da<TAU/P*1.2){ best=Math.max(best,Math.hypot(x,z)); } } out[k]=best*scale+pad; }
  return out; }
function profArea(pr){ let A=0; const P=pr.length/2; for(let i=0;i<P;i++){ const j=(i+1)%P; A+=pr[2*i]*pr[2*j+1]-pr[2*j]*pr[2*i+1]; } return Math.abs(A)/2; }
const hash2=(a,b)=>{ const s=Math.sin(a*12.9898+b*78.233)*43758.5453; return s-Math.floor(s); };
// tira continua: barrido del perfil de la boquilla sobre una cuerda verlet (≤60 nodos), con tapas redondas en las dos puntas
class Rope{ constructor(){ this.max=60; this.CAP=5; this.N=0; this.x=new Float32Array(this.max*3); this.o=new Float32Array(this.max*3); this.cf=new Float32Array(this.max); this.nid=new Float32Array(this.max); this.ts=new Float32Array(this.max).fill(1); this.F=new Float32Array(this.max*9);
    this.pin=false; this.feed=0; this.P=40; this.used=false; const R=this.max+2*this.CAP,nv=R*this.P;
    const g=this.geo=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(nv*3),3).setUsage(THREE.DynamicDrawUsage)); const idx=[];
    for(let i=0;i<R-1;i++) for(let j=0;j<this.P;j++){ const a0=i*this.P+j,a1=i*this.P+(j+1)%this.P,b0=a0+this.P,b1=a1+this.P; idx.push(a0,a1,b0,a1,b1,b0); } g.setIndex(idx); g.setDrawRange(0,0); g.computeVertexNormals();
    this.mesh=new THREE.Mesh(g,bodyMat(0)); this.mesh.castShadow=true; this.mesh.frustumCulled=false; this.mesh.visible=false; scene.add(this.mesh); }
  reset(mi,mold){ this.mi=mi; this.N=0; this.pin=true; this.feed=0; this.dead=false; this.used=true; this.still=0; this.cnt=0; this.vol=0; this.tsCur=1; this.ts.fill(1); this.prof=MOLDP[mold]; this.area=profArea(this.prof);
    let rm=0; for(let i=0;i<this.prof.length;i+=2) rm=Math.max(rm,Math.hypot(this.prof[i],this.prof[i+1])); this.rad=rm; this.twist=mold===3;
    this.stiff=.03; this.brkN=this.max; this.ps=1; this.swell=1.12; this.rough=0; this.flat=0; this.cf.fill(0);
    this.mesh.material=bodyMat(mi); this.mesh.visible=true; this.drawn=false; this.geo.setDrawRange(0,0); return this; }
  soft(s){ const k=Math.min(1,s/.8); this.stiff=lerp(.3,.02,k); this.brkN=Math.min(this.max,Math.round(lerp(10,80,k))); this.ps=s>.82?lerp(1,.6,(s-.82)/.18):1; if(s>.82) this.brkN=Math.round(lerp(this.max,30,(s-.82)/.18));
    this.swell=lerp(1.03,1.2,k); this.rough=s<.32?(.32-s)*.55:0; this.flat=s>.68?Math.min(.5,(s-.68)*1.6):0; return this; } // duro: tieso, rugoso y se parte en trozos · blando: se hincha al salir, se enrolla y se desparrama · líquido: hilo delgado
  insert(x,y,z){ if(this.N>=this.max) return false; this.x.copyWithin(3,0,this.N*3); this.o.copyWithin(3,0,this.N*3); this.cf.copyWithin(1,0,this.N); this.nid.copyWithin(1,0,this.N); this.ts.copyWithin(1,0,this.N); this.ts[0]=this.tsCur;
    this.x[0]=x;this.x[1]=y;this.x[2]=z; this.ang=(this.ang||Math.random()*TAU)+.35; this.o[0]=x-Math.cos(this.ang)*.004;this.o[1]=y+.012;this.o[2]=z-Math.sin(this.ang)*.004; this.cf[0]=0; this.nid[0]=++this.cnt; this.N++; this.still=0;
    if(this.N>2){ const k=.0052*(.7+Math.random()*.6); this.o[3]-=Math.cos(this.ang)*k; this.o[5]-=Math.sin(this.ang)*k; } return true; } // empujón lateral que gira: la tira se enrolla al apoyarse
  step(h,nozzle){ const N=this.N,x=this.x,o=this.o,g=9.8*h*h; if(this.still>1.5) return; let mv=0;
    for(let i=0;i<N;i++){ if(i===0&&this.pin){ x[0]=nozzle.x;x[1]=nozzle.y;x[2]=nozzle.z; o[0]=x[0];o[1]=x[1];o[2]=x[2]; continue; }
      const i3=3*i,vx=(x[i3]-o[i3])*.995,vy=(x[i3+1]-o[i3+1])*.995,vz=(x[i3+2]-o[i3+2])*.995; o[i3]=x[i3];o[i3+1]=x[i3+1];o[i3+2]=x[i3+2]; mv+=Math.abs(vx)+Math.abs(vy)+Math.abs(vz);
      x[i3]+=vx+G[0]*g; x[i3+1]+=vy+G[1]*g; x[i3+2]+=vz+G[2]*g; }
    for(let it=0;it<4;it++){ for(let i=0;i<N-1;i++){ const a=3*i,b=a+3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],L=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6,f=(L-RSP)/L*.5;
        const wa=(i===0&&this.pin)?0:1,wb=1,ws=wa+wb; x[a]+=dx*f*2*wa/ws;x[a+1]+=dy*f*2*wa/ws;x[a+2]+=dz*f*2*wa/ws; x[b]-=dx*f*2*wb/ws;x[b+1]-=dy*f*2*wb/ws;x[b+2]-=dz*f*2*wb/ws; }
      for(let i=1;i<N-1;i++){ const a=3*i; for(let c=0;c<3;c++) x[a+c]+=((x[a-3+c]+x[a+3+c])*.5-x[a+c])*this.stiff; } }
    const tmp=ROPE_TMP,rr=this.rad*this.ps*.8,cf=this.cf; for(let i=(this.pin?1:0);i<N;i++){ const i3=3*i; tmp.x=x[i3];tmp.y=x[i3+1];tmp.z=x[i3+2];
      if(pushOut(tmp,rr)){ x[i3]=tmp.x;x[i3+1]=tmp.y;x[i3+2]=tmp.z; o[i3]=lerp(o[i3],x[i3],.35); o[i3+2]=lerp(o[i3+2],x[i3+2],.35); cf[i]=Math.min(1,cf[i]+.2); } else cf[i]*=.97; }
    if(!this.pin&&mv<N*.0004) this.still+=h; else this.still=0;
    let below=0; for(let i=0;i<N;i++) if(x[3*i+1]<-1.2) below++; if(N>4&&below>N*.8&&!this.pin){ this.dead=true; jarAdd(this.mi,this.vol||0); this.vol=0; holeSwirl(this.mi,.7); } }
  ring(r,cx,cy,cz,fi,sc,i){ const P=this.P,pos=this.geo.attributes.position.array,F=this.F,f=9*fi,px=F[f+3],py=F[f+4],pz=F[f+5],bx=F[f+6],by=F[f+7],bz=F[f+8];
    const id=this.nid[i],tw=this.twist?id*.42:0,ct=Math.cos(tw),st=Math.sin(tw),fl=this.flat*this.cf[i],ro=this.rough,ps=this.ps*sc*this.ts[i];
    for(let j=0;j<P;j++){ const u0=this.prof[2*j]*ps,v0=this.prof[2*j+1]*ps; let k=1; if(ro) k+=ro*(hash2(id,j)-.5)+ro*.6*(hash2(id,(j>>2)+90)-.5);
      const u=(u0*ct-v0*st)*k,v=(u0*st+v0*ct)*k; let ox=px*u+bx*v,oy=py*u+by*v,oz=pz*u+bz*v; if(fl){ oy*=1-fl; ox*=1+fl*.6; oz*=1+fl*.6; } // blando: se aplasta donde se apoya
      const o=(r*P+j)*3; pos[o]=cx+ox; pos[o+1]=cy+oy; pos[o+2]=cz+oz; } }
  render(){ const N=this.N,x=this.x,F=this.F,C=this.CAP; if(N<2){ this.geo.setDrawRange(0,0); return; } if(this.still>1.6&&this.drawn) return; this.drawn=true;
    let px=0,py=0,pz=1;
    for(let i=0;i<N;i++){ const a=3*Math.max(0,i-1),b=3*Math.min(N-1,i+1); let tx=x[b]-x[a],ty=x[b+1]-x[a+1],tz=x[b+2]-x[a+2]; const tl=Math.hypot(tx,ty,tz)||1; tx/=tl;ty/=tl;tz/=tl;
      let d=px*tx+py*ty+pz*tz; px-=tx*d;py-=ty*d;pz-=tz*d; let pl=Math.hypot(px,py,pz); if(pl<1e-3){ px=1;py=0;pz=0; d=px*tx; px-=tx*d;py-=ty*d;pz-=tz*d; pl=Math.hypot(px,py,pz)||1; } px/=pl;py/=pl;pz/=pl;
      const f=9*i; F[f]=tx;F[f+1]=ty;F[f+2]=tz;F[f+3]=px;F[f+4]=py;F[f+5]=pz;F[f+6]=ty*pz-tz*py;F[f+7]=tz*px-tx*pz;F[f+8]=tx*py-ty*px; }
    const sw=i=>this.pin?1+(this.swell-1)*(1-Math.exp(-i*1.1)):this.swell; // die swell: se hincha al salir de la boquilla
    let r=0; const R0=this.rad*this.ps;
    for(let k=C;k>=1;k--){ const ph=k/C*Math.PI/2*.94,s=sw(0),e=Math.sin(ph)*R0*s*.75; this.ring(r++,x[0]-F[0]*e,x[1]-F[1]*e,x[2]-F[2]*e,0,s*Math.cos(ph),0); } // tapa redonda de atrás
    for(let i=0;i<N;i++) this.ring(r++,x[3*i],x[3*i+1],x[3*i+2],i,sw(i),i);
    const L=N-1,fl=9*L; for(let k=1;k<=C;k++){ const ph=k/C*Math.PI/2*.94,s=sw(L),e=Math.sin(ph)*R0*s*.8; this.ring(r++,x[3*L]+F[fl]*e,x[3*L+1]+F[fl+1]*e,x[3*L+2]+F[fl+2]*e,L,s*Math.cos(ph),L); } // punta redonda
    this.geo.attributes.position.needsUpdate=true; this.geo.setDrawRange(0,(r-1)*this.P*6); this.geo.computeVertexNormals(); }
  dispose(){ this.used=false; this.pin=false; this.N=0; this.mesh.visible=false; this.drawn=false; const i=ROPES.indexOf(this); if(i>=0) ROPES.splice(i,1); } }
const ROPE_TMP={x:0,y:0,z:0}, RPOOL=[new Rope(),new Rope(),new Rope()];
function getRope(mi,mold){ let r=RPOOL.find(r=>!r.used); if(!r){ r=ROPES.find(r=>!r.pin)||ROPES[0]; ropeToBlobs(r); } /* la tira más vieja se rompe en bolitas (no se esfuma) */ ROPES.push(r); return r.reset(mi,mold); }
