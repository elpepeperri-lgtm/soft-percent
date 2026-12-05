'use strict';
/* ====================== charco: heightfield sobre el pedestal ======================
   Lo que se queda quieto (gotas de fluido, gotitas, lo que se derrite) se deposita aquí con el 100 % de su volumen.
   El charco se desparrama según su viscosidad y se arrastra despacio hacia el aro (pendiente leve del plato), donde se
   escurre al agujero con remolino y llena el frasco. Nada se borra: sale por el aro. */
const PUD=(()=>{ const N=112,c=.064,x0=-N*c/2,z0=-N*c/2;
  return {N,c,x0,z0,H:new Float32Array(N*N),D:new Float32Array(N*N),B:new Float32Array(N*N),S:new Float32Array(N*N),vm:new Float32Array(8),tot:0,mi:0,
    i0:N,i1:-1,j0:N,j1:-1,mesh:null,geo:null,idx:null,dirty:false,drainAcc:new Float32Array(8),still:0}; })();
// altura del piso donde puede apoyarse el charco (pedestal, tapa de la máquina o lo que la máquina diga); null = agujero abierto
function pudFloor(x,z){ const m=MACH_DOWN?null:machine; let y=0; if(m&&m.floorAt){ const f=m.floorAt(x,z); if(f!==undefined) return f; }
  if(m&&m.lid){ const lx=m.lid.cx||0; if(Math.hypot(x-lx,z)<.82) return .09; }
  if(Math.hypot(x-HOLE.x,z-HOLE.z)<HOLE.r) return null; return y; }
// el aro: zona donde el charco se escurre al agujero (canal alrededor del hueco)
function pudDrainZone(x,z){ const r=Math.hypot(x-HOLE.x,z-HOLE.z); if(r<HOLE.r) return pudFloor(x,z)===null?2:0; return r<HOLE.r+.34?1:0; }
function pudDeposit(x,z,v,mi){ if(!(v>0)) return; const P=PUD,N=P.N,c=P.c; let i=Math.floor((x-P.x0)/c),j=Math.floor((z-P.z0)/c); i=clamp(i,1,N-2); j=clamp(j,1,N-2);
  const h=v/(c*c); const W=[.5,.125,.125,.125,.125]; const D=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
  for(let k=0;k<5;k++){ const ii=i+D[k][0],jj=j+D[k][1]; P.H[jj*N+ii]+=h*W[k]; P.i0=Math.min(P.i0,ii); P.i1=Math.max(P.i1,ii); P.j0=Math.min(P.j0,jj); P.j1=Math.max(P.j1,jj); }
  P.vm[mi]+=v; P.tot+=v; P.still=0; P.dirty=true; let best=0; for(let k=1;k<8;k++) if(P.vm[k]>P.vm[best]) best=k; if(best!==P.mi){ P.mi=best; if(P.mesh) P.mesh.material=bodyMat(best); } }
function pudStep(dt){ const P=PUD; if(P.tot<=1e-7){ if(P.tot!==0){ P.tot=0; P.H.fill(0); P.vm.fill(0); P.i1=-1; } if(P.mesh) P.mesh.visible=false; return; }
  const N=P.N,c=P.c,H=P.H,D=P.D,B=P.B,m=MATS[P.mi]; P.still+=dt;
  const i0=Math.max(1,P.i0-1),i1=Math.min(N-2,P.i1+1),j0=Math.max(1,P.j0-1),j1=Math.min(N-2,P.j1+1);
  const film=lerp(.006,.03,m.visc||.3), mob=lerp(.9,.18,m.visc||.3), creep=lerp(.24,.09,m.visc||.3)*dt/c*(1+(P.boost||0)*6); let drained=0;
  // piso de cada celda (y un anillo más): el borde de la grilla y el labio del pedestal son paredes, nada se sale
  for(let j=j0-1;j<=j1+1;j++) for(let i=i0-1;i<=i1+1;i++){ const k=j*N+i,x=P.x0+(i+.5)*c,z=P.z0+(j+.5)*c; if(i<1||j<1||i>N-2||j>N-2||x*x+z*z>(PED_R-.07)**2){ B[k]=99; continue; } const f=pudFloor(x,z); B[k]=f===null?-.2:f; }
  D.fill(0,j0*N,(j1+1)*N);
  for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const k=j*N+i,h=H[k]; if(h<=0) continue; const mov=Math.max(0,h-film); if(mov<=0) continue; const s=B[k]+h;
    // se desparrama hacia los vecinos más bajos
    let out=0; const nb=[k+1,k-1,k+N,k-N],fl=[0,0,0,0]; for(let q=0;q<4;q++){ const d=s-(B[nb[q]]+H[nb[q]]); if(d>0){ fl[q]=d*mob*.25; out+=fl[q]; } }
    const lim=Math.min(1,mov*.5/(out||1)); for(let q=0;q<4;q++) if(fl[q]>0){ const a=fl[q]*lim; D[k]-=a; D[nb[q]]+=a; }
    // se arrastra despacio hacia el aro
    const x=P.x0+(i+.5)*c,z=P.z0+(j+.5)*c,dx=x-HOLE.x,dz=z-HOLE.z,r=Math.hypot(dx,dz)||1,rr=HOLE.r+.17,sg=r>rr?-1:1,ux=dx/r*sg,uz=dz/r*sg;
    const a=mov*Math.min(.45,creep*Math.min(1,Math.abs(r-rr)*4+.15)); const ax=a*Math.abs(ux)/(Math.abs(ux)+Math.abs(uz)),az=a-ax;
    const kx=k+(ux>0?1:-1),kz=k+(uz>0?N:-N); if(B[kx]<50&&B[kz]<50){ D[k]-=a; D[kx]+=ax; D[kz]+=az; } }
  let ni0=N,ni1=-1,nj0=N,nj1=-1,tot=0;
  for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const k=j*N+i; let h=H[k]+D[k]; if(h<1e-6){ H[k]=0; continue; }
    const z_=pudDrainZone(P.x0+(i+.5)*c,P.z0+(j+.5)*c); if(z_){ const t=Math.min(h,(z_===2?h*6:.012+h*1.4)*dt); h-=t; drained+=t; }
    H[k]=h; if(h>1e-6){ tot+=h; if(i<ni0) ni0=i; if(i>ni1) ni1=i; if(j<nj0) nj0=j; if(j>nj1) nj1=j; } else H[k]=0; }
  P.i0=ni0; P.i1=ni1; P.j0=nj0; P.j1=nj1;
  const vd=drained*c*c; if(vd>0&&P.tot>0){ const f=vd/P.tot; for(let k=0;k<8;k++){ const t=P.vm[k]*f; P.vm[k]-=t; P.drainAcc[k]+=t; } holeSwirl(P.mi,.45); if(AU.thr('pdr',380)) AU.bubble(0,.06); }
  P.tot=Math.max(0,tot*c*c); let s=0; for(let k=0;k<8;k++) s+=P.vm[k]; if(s>0) for(let k=0;k<8;k++) P.vm[k]*=P.tot/s;
  for(let k=0;k<8;k++) if(P.drainAcc[k]>.002){ jarAdd(k,P.drainAcc[k],.5); P.drainAcc[k]=0; }
  P.dirty=true; }
function pudRender(){ const P=PUD; if(P.tot<=1e-7||P.i1<0){ if(P.mesh) P.mesh.visible=false; return; } const N=P.N,c=P.c;
  if(!P.mesh){ const g=P.geo=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*N*3),3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N*N*3),3).setUsage(THREE.DynamicDrawUsage));
    P.idx=new THREE.BufferAttribute(new Uint32Array((N-1)*(N-1)*6),1).setUsage(THREE.DynamicDrawUsage); g.setIndex(P.idx); P.mesh=new THREE.Mesh(g,bodyMat(P.mi)); P.mesh.receiveShadow=true; P.mesh.castShadow=false; P.mesh.frustumCulled=false; P.mesh.renderOrder=1; scene.add(P.mesh); }
  if(!P.dirty) return; P.dirty=false; const H=P.H,S=P.S,B=P.B,pos=P.geo.attributes.position.array,nor=P.geo.attributes.normal.array,ix=P.idx.array;
  const i0=Math.max(1,P.i0-2),i1=Math.min(N-2,P.i1+2),j0=Math.max(1,P.j0-2),j1=Math.min(N-2,P.j1+2);
  for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const k=j*N+i; S[k]=(H[k]*4+H[k+1]+H[k-1]+H[k+N]+H[k-N])/8; } // alturas suavizadas (bordes redondos)
  for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const k=j*N+i,o=3*k; let x=P.x0+(i+.5)*c,z=P.z0+(j+.5)*c; const f=pudFloor(x,z),b=f===null?-.02:f,h=S[k];
    if(h<.0015){ let sx=0,sz=0,n=0; for(const q of [k+1,k-1,k+N,k-N]) if(S[q]>=.0015){ sx+=(q%N)-i; sz+=((q/N)|0)-j; n++; } if(n){ x+=sx/n*c*.45; z+=sz/n*c*.45; } } // el borde se encoge hacia el líquido
    pos[o]=x; pos[o+1]=b+h*1.0+.002; pos[o+2]=z;
    const hx=(S[k+1]-S[k-1])/(2*c),hz=(S[k+N]-S[k-N])/(2*c),l=1/Math.hypot(hx,1,hz); nor[o]=-hx*l; nor[o+1]=l; nor[o+2]=-hz*l; }
  let n=0; for(let j=j0;j<j1;j++) for(let i=i0;i<i1;i++){ const a=j*N+i,b=a+1,d=a+N,e=d+1; if(S[a]<.0015&&S[b]<.0015&&S[d]<.0015&&S[e]<.0015) continue; ix[n++]=a; ix[n++]=d; ix[n++]=b; ix[n++]=b; ix[n++]=d; ix[n++]=e; }
  P.idx.needsUpdate=true; P.geo.setDrawRange(0,n); P.geo.attributes.position.needsUpdate=true; P.geo.attributes.normal.needsUpdate=true; P.mesh.visible=n>0; }
