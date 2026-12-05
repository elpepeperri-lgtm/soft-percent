'use strict';
/* ====================== fluido (prensa): PBF ligero con 400 partículas + hash espacial, superficie con MarchingCubes ======================
   Cada partícula es un poquito del volumen que la prensa exprimió. Se separan si se acercan demasiado, se atraen un poco (cohesión),
   comparten velocidad (viscosidad XSPH) y chocan con todo. Al quedarse quietas se vuelven charco y desaparecen. */
const FL={max:400,n:0,x:new Float32Array(1200),v:new Float32Array(1200),p:new Float32Array(1200),dv:new Float32Array(1200),nb:new Float32Array(400),t:new Float32Array(400),rest:new Float32Array(400),pv:new Float32Array(400),
  mi:0,mc:null,res:0,r:.05,d0:.095,visc:.3,coh:.35,hash:new Int32Array(4096),nxt:new Int32Array(400),C:{x:0,y:.55,z:0,s:1.3},tmp:{x:0,y:0,z:0}};
function flMat(mi){ FL.mi=mi; const m=MATS[mi]; FL.visc=clamp(.15+(m.visc||.3)*.6,.15,.75); FL.coh=.3+(m.sticky||0)*.3; if(FL.mc) FL.mc.material=bodyMat(mi); }
function flEmit(x,y,z,vx,vy,vz,mi,vol=0){ if(FL.n>=FL.max) return false; if(FL.n===0||mi!==FL.mi) flMat(mi); const i=FL.n++,i3=3*i; FL.x[i3]=x;FL.x[i3+1]=y;FL.x[i3+2]=z; FL.v[i3]=vx;FL.v[i3+1]=vy;FL.v[i3+2]=vz; FL.t[i]=0; FL.rest[i]=0; FL.pv[i]=vol; return true; }
function flKill(i){ const j=--FL.n; if(i!==j){ for(let c=0;c<3;c++){ FL.x[3*i+c]=FL.x[3*j+c]; FL.v[3*i+c]=FL.v[3*j+c]; } FL.t[i]=FL.t[j]; FL.rest[i]=FL.rest[j]; FL.pv[i]=FL.pv[j]; } }
function flVol(){ let v=0; for(let i=0;i<FL.n;i++) v+=FL.pv[i]; return v; }
function flClear(){ FL.n=0; if(FL.mc) FL.mc.visible=false; }
const flH=(ix,iy,iz)=>((ix*73856093)^(iy*19349663)^(iz*83492791))&4095;
function flHash(P){ const H=FL.hash,N=FL.nxt,cs=FL.d0*1.5; H.fill(-1); for(let i=0;i<FL.n;i++){ const h=flH(Math.floor(P[3*i]/cs),Math.floor(P[3*i+1]/cs),Math.floor(P[3*i+2]/cs)); N[i]=H[h]; H[h]=i; } }
function fluidStep(dt){ if(!FL.n) return; const subs=2,h=dt/subs,X=FL.x,V=FL.v,P=FL.p,DV=FL.dv,NB=FL.nb,H=FL.hash,N=FL.nxt,d0=FL.d0,R2=(d0*1.5)**2,cs=d0*1.5,tmp=FL.tmp,g=9.8;
  for(let s=0;s<subs;s++){ const n=FL.n;
    for(let i=0;i<n;i++){ const i3=3*i; V[i3]+=G[0]*g*h; V[i3+1]+=G[1]*g*h; V[i3+2]+=G[2]*g*h; P[i3]=X[i3]+V[i3]*h; P[i3+1]=X[i3+1]+V[i3+1]*h; P[i3+2]=X[i3+2]+V[i3+2]*h; }
    for(let it=0;it<2;it++){ flHash(P); // densidad: separa lo que está demasiado junto, junta un poco lo cercano
      for(let i=0;i<n;i++){ const i3=3*i,cx=Math.floor(P[i3]/cs),cy=Math.floor(P[i3+1]/cs),cz=Math.floor(P[i3+2]/cs);
        for(let ax=-1;ax<=1;ax++) for(let ay=-1;ay<=1;ay++) for(let az=-1;az<=1;az++){ for(let j=H[flH(cx+ax,cy+ay,cz+az)];j>=0;j=N[j]){ if(j<=i) continue; const j3=3*j,dx=P[j3]-P[i3],dy=P[j3+1]-P[i3+1],dz=P[j3+2]-P[i3+2],d2=dx*dx+dy*dy+dz*dz; if(d2>=R2||d2<1e-12) continue;
          const d=Math.sqrt(d2); let k; if(d<d0) k=(d0-d)/d*.5; else k=-(d-d0)/d*.5*FL.coh*.15; P[i3]-=dx*k;P[i3+1]-=dy*k;P[i3+2]-=dz*k; P[j3]+=dx*k;P[j3+1]+=dy*k;P[j3+2]+=dz*k; } } } }
    for(let i=0;i<n;i++){ const i3=3*i; tmp.x=P[i3];tmp.y=P[i3+1];tmp.z=P[i3+2]; if(pushOut(tmp,FL.r)){ P[i3]=tmp.x;P[i3+1]=tmp.y;P[i3+2]=tmp.z; } }
    for(let i=0;i<n;i++){ const i3=3*i; let vx=(P[i3]-X[i3])/h,vy=(P[i3+1]-X[i3+1])/h,vz=(P[i3+2]-X[i3+2])/h; const sp=Math.hypot(vx,vy,vz); if(sp>9){ vx*=9/sp;vy*=9/sp;vz*=9/sp; } V[i3]=vx;V[i3+1]=vy;V[i3+2]=vz; X[i3]=P[i3];X[i3+1]=P[i3+1];X[i3+2]=P[i3+2]; }
    flHash(X); DV.fill(0,0,3*n); NB.fill(0,0,n); // viscosidad XSPH: los vecinos se mueven juntos (miel lenta, agua suelta)
    for(let i=0;i<n;i++){ const i3=3*i,cx=Math.floor(X[i3]/cs),cy=Math.floor(X[i3+1]/cs),cz=Math.floor(X[i3+2]/cs);
      for(let ax=-1;ax<=1;ax++) for(let ay=-1;ay<=1;ay++) for(let az=-1;az<=1;az++){ for(let j=H[flH(cx+ax,cy+ay,cz+az)];j>=0;j=N[j]){ if(j<=i) continue; const j3=3*j,dx=X[j3]-X[i3],dy=X[j3+1]-X[i3+1],dz=X[j3+2]-X[i3+2]; if(dx*dx+dy*dy+dz*dz>=R2) continue;
        for(let c=0;c<3;c++){ const dvc=V[j3+c]-V[i3+c]; DV[i3+c]+=dvc; DV[j3+c]-=dvc; } NB[i]++; NB[j]++; } } }
    for(let i=0;i<n;i++){ if(!NB[i]) continue; const i3=3*i,k=FL.visc/NB[i]; V[i3]+=DV[i3]*k; V[i3+1]+=DV[i3+1]*k; V[i3+2]+=DV[i3+2]*k; } }
  for(let i=FL.n-1;i>=0;i--){ const i3=3*i; FL.t[i]+=dt; const sp=Math.abs(V[i3])+Math.abs(V[i3+1])+Math.abs(V[i3+2]); if(sp<.25) FL.rest[i]+=dt; else FL.rest[i]=Math.max(0,FL.rest[i]-dt);
    if(X[i3+1]<-2.2){ jarAdd(FL.mi,FL.pv[i]); if(AU.thr('fh',250)) holeSwirl(FL.mi,.6); flKill(i); continue; }
    if(FL.rest[i]>.45){ const x=X[i3],z=X[i3+2],f=pudFloor(x,z); if(f!==null&&X[i3+1]-f<.25){ pudDeposit(x,z,FL.pv[i],FL.mi); flKill(i); continue; } // quieta en el piso → charco (100 % del volumen)
      if(FL.rest[i]>3){ V[i3]+=rnd(-.6,.6); V[i3+1]-=.3; V[i3+2]+=rnd(-.6,.6); FL.rest[i]=.5; } } } } // atascada arriba de algo: resbala → se vuelve charco
function fluidRender(){ if(!FL.n){ if(FL.mc) FL.mc.visible=false; return; } const res=Q.mcRes||28;
  if(!FL.mc||FL.res!==res){ if(FL.mc){ scene.remove(FL.mc); FL.mc.geometry.dispose(); } FL.res=res; FL.mc=new MarchingCubes(res,bodyMat(FL.mi),false,false,40000); FL.mc.isolation=80; FL.mc.castShadow=true; FL.mc.receiveShadow=true; FL.mc.frustumCulled=false;
    FL.mc.position.set(FL.C.x,FL.C.y,FL.C.z); FL.mc.scale.setScalar(FL.C.s); scene.add(FL.mc); }
  const mc=FL.mc,C=FL.C,k=1/(2*C.s),rn=.098*k,str=88*rn*rn,sub=14; mc.visible=true; mc.reset();
  for(let i=0;i<FL.n;i++){ const i3=3*i,u=(FL.x[i3]-C.x)*k+.5,v=(FL.x[i3+1]-C.y)*k+.5,w=(FL.x[i3+2]-C.z)*k+.5; if(u<.02||u>.98||v<.02||v>.98||w<.02||w>.98) continue; const f=FL.t[i]<.12?FL.t[i]/.12:1; mc.addBall(u,v,w,str*(.4+.6*f),sub); }
  mc.update(); }
