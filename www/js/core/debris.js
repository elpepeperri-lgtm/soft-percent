'use strict';
/* ====================== escombros: esquirlas y cubitos (pools fijos, un InstancedMesh por tipo) ====================== */
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_v=new V3(),_s=new V3(),_e=new THREE.Euler(),_c=new THREE.Color();
const SHARD_MAX=64, CUBE_MAX=44, DEB_LIFE=5.2;
// esquirla irregular (celda convexa tipo Voronoi): envolvente convexa de puntos al azar, caras planas = bordes afilados
const shardGeo=(()=>{ let sd=9137; const r=()=>(sd=(sd*16807)%2147483647)/2147483647; const pts=[];
  for(let i=0;i<11;i++){ const th=r()*TAU,ph=Math.acos(r()*2-1),rad=.55+r()*.5; pts.push([Math.sin(ph)*Math.cos(th)*rad*1.45,Math.cos(ph)*rad*.6,Math.sin(ph)*Math.sin(th)*rad]); }
  const N=pts.length,arr=[];
  for(let a=0;a<N;a++) for(let b=a+1;b<N;b++) for(let c=b+1;c<N;c++){ const A=pts[a],B=pts[b],C=pts[c],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    let pos=0,neg=0; for(let d=0;d<N;d++){ if(d===a||d===b||d===c) continue; const s_=(pts[d][0]-A[0])*nx+(pts[d][1]-A[1])*ny+(pts[d][2]-A[2])*nz; if(s_>1e-7) pos++; else if(s_<-1e-7) neg++; }
    if(pos===0||neg===0){ const f=pos>0?[a,c,b]:[a,b,c]; for(const i of f) arr.push(pts[i][0],pts[i][1],pts[i][2]); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3)); g.computeVertexNormals(); return g; })();
const cubeGeo=(()=>{ const g=new THREE.BoxGeometry(1,1,1,4,4,4),a=g.attributes.position.array,rr=.18,v=new V3(),c=new V3();
  for(let i=0;i<a.length;i+=3){ v.set(a[i],a[i+1],a[i+2]); c.copy(v).clampScalar(-.5+rr,.5-rr); v.sub(c).normalize().multiplyScalar(rr).add(c); a[i]=v.x;a[i+1]=v.y;a[i+2]=v.z; }
  g.computeVertexNormals(); return g; })();
// un solo material para escombros: color por instancia + metal por instancia (atributo iMetal)
const debMat=new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:1,roughness:.17,clearcoat:.7,clearcoatRoughness:.05});
debMat.onBeforeCompile=sh=>{ sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float iMetal; varying float vIMetal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvIMetal=iMetal;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vIMetal;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*vIMetal;').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.06,roughness,vIMetal);'); };
debMat.customProgramCacheKey=()=>'deb';
function mkIM(geo,max){ geo.setAttribute('iMetal',new THREE.InstancedBufferAttribute(new Float32Array(max),1)); const im=new THREE.InstancedMesh(geo,debMat,max); im.setColorAt(0,new THREE.Color(1,1,1)); im.count=0; im.castShadow=true; im.receiveShadow=true; im.frustumCulled=false; scene.add(im); return im; }
const BLOB_MAX=36; const blobGeo=(()=>{ const g=new THREE.BoxGeometry(1,1,1,6,6,6),a=g.attributes.position.array,rr=.36,v=new V3(),c=new V3();
  for(let i=0;i<a.length;i+=3){ v.set(a[i],a[i+1],a[i+2]); c.copy(v).clampScalar(-.5+rr,.5-rr); v.sub(c).normalize().multiplyScalar(rr).add(c); a[i]=v.x;a[i+1]=v.y;a[i+2]=v.z; }
  g.computeVertexNormals(); return g; })();
const shardIM=mkIM(shardGeo,SHARD_MAX), cubeIM=mkIM(cubeGeo,CUBE_MAX), blobIM=mkIM(blobGeo,BLOB_MAX);
// trozo cortado (cortador de cubos): caras laterales planas de alambre, arriba/abajo rasgadas; se dibuja con el material REAL del cuerpo
const CHUNK_MAX=36; let CHUNK_MI=0; const chunkGeo=(()=>{ const g=new THREE.BoxGeometry(1,1,1,6,6,6),a=g.attributes.position.array,rr=.12,v=new V3(),c=new V3();
  for(let i=0;i<a.length;i+=3){ v.set(a[i],a[i+1],a[i+2]); c.copy(v).clampScalar(-.5+rr,.5-rr); v.sub(c).normalize().multiplyScalar(rr).add(c);
    if(Math.abs(v.y)>.46){ const n=Math.sin(v.x*17.3+v.z*9.1)*.5+Math.sin(v.x*7.7-v.z*21.4)*.5; v.y+=Math.sign(v.y)*n*.035; } // rasgado
    a[i]=v.x;a[i+1]=v.y;a[i+2]=v.z; }
  g.computeVertexNormals(); return g; })();
const chunkIM=new THREE.InstancedMesh(chunkGeo,bodyMat(0),CHUNK_MAX); chunkIM.count=0; chunkIM.castShadow=true; chunkIM.receiveShadow=true; chunkIM.frustumCulled=false; scene.add(chunkIM);
const DEB=[], DPOOL=[];
for(let i=0;i<SHARD_MAX+CUBE_MAX+BLOB_MAX+CHUNK_MAX+4;i++) DPOOL.push({qt:new THREE.Quaternion(),kind:'shard',mi:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:.05,sx:1,sy:1,sz:1,wx:0,wy:0,wz:0,sq:0,sqv:0,t:0,sleep:false,dead:false});
function addDebris(kind){ const max=kind==='cube'?CUBE_MAX:kind==='blob'?BLOB_MAX:kind==='chunk'?CHUNK_MAX:SHARD_MAX; let cnt=0,old=-1; for(let i=0;i<DEB.length;i++) if(DEB[i].kind===kind){ cnt++; if(old<0) old=i; }
  if(cnt>=max-6) sweepReq('debris'); // casi lleno: el brazo limpiador manda todo al frasco
  if(cnt>=max){ const d=DEB[old]; for(let j=old;j<DEB.length-1;j++) DEB[j]=DEB[j+1]; DEB.length--; pudDeposit(d.x,d.z,d.vol||0,d.mi); DPOOL.push(d); } // último recurso: el más viejo se funde en el charco
  const d=DPOOL.pop(); d.kind=kind; d.t=0; d.sleep=false; d.dead=false; d.sq=0; d.sqv=0; d.sx=d.sy=d.sz=1; d.vol=0; d.glue=0; d.qt.identity(); DEB.push(d); return d; }
function compactDebris(){ let j=0; for(let i=0;i<DEB.length;i++){ const d=DEB[i]; if(d.dead) DPOOL.push(d); else DEB[j++]=d; } DEB.length=j; }
function clearDebris(){ for(const d of DEB) DPOOL.push(d); DEB.length=0; }
function debrisStep(dt){ const subs=2,h=dt/subs,g=9.8;
  for(let s=0;s<subs;s++){
    for(let i=0;i<DEB.length;i++){ const d=DEB[i]; if(d.sleep||d.dead) continue; if(d.glue>0){ d.glue-=h; if(d.glue<=0){ d.vx+=rnd(-.22,.22); d.vz+=rnd(-.22,.22); d.wx=rnd(-1.6,1.6); d.wz=rnd(-1.6,1.6); } } /* los cubos salen pegados y luego se separan */ d.vx+=G[0]*g*h; d.vy+=G[1]*g*h; d.vz+=G[2]*g*h; d.x+=d.vx*h; d.y+=d.vy*h; d.z+=d.vz*h;
      if(pushOut(d,d.r)){ const vn=d.vx*PO.nx+d.vy*PO.ny+d.vz*PO.nz;
        if(vn<0){ const e=d.kind==='shard'?.38:d.kind==='blob'?.04:.12; d.vx-=(1+e)*vn*PO.nx; d.vy-=(1+e)*vn*PO.ny; d.vz-=(1+e)*vn*PO.nz; const f=d.kind==='shard'?.08:d.kind==='blob'?.35:.2; d.vx*=1-f; d.vz*=1-f; d.vy*=1-f*.5;
          d.wx*=.8; d.wz*=.8; d.wx+=d.vz*.6; d.wz-=d.vx*.6;
          if(-vn>1.1&&AU.thr('tk',40)){ const pan=screenPan(d.x,d.y,d.z); if(d.kind!=='shard'){ AU.squelch(clamp(-vn/6,0,.6),d.kind==='blob'?.85:.5,MATS[d.mi],pan,2); d.sqv-=Math.min(-vn,6)*(d.kind==='blob'?2.4:1.4); }
            else AU.bell(rnd(2400,5600)/Math.sqrt(d.r*10),0,clamp(-vn/9,.01,.08),pan,rnd(.2,.6),1); }
          if(d.kind!=='shard'&&-vn>.5) d.sqv-=Math.min(-vn,5)*(d.kind==='blob'?1.6:.8); }
        if(d.t>.6&&Math.abs(d.vx)+Math.abs(d.vy)+Math.abs(d.vz)<.12&&PO.ny>.6){ d.sleep=true; d.vx=d.vy=d.vz=0; } }
      if(d.y<-2.2){ d.dead=true; jarAdd(d.mi,d.vol||0); if(AU.thr('dh',200)) holeSwirl(d.mi,.5); } }
    for(let i=0;i<DEB.length;i++){ const a=DEB[i]; if(a.kind==='shard'||a.dead) continue;
      for(let j=i+1;j<DEB.length;j++){ const b=DEB[j]; if(b.kind==='shard'||b.dead) continue; const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,R=a.r+b.r,d2=dx*dx+dy*dy+dz*dz; if(d2>=R*R||d2<1e-9) continue;
        const d=Math.sqrt(d2),k=(R-d)/d*.5; a.x-=dx*k;a.y-=dy*k;a.z-=dz*k; b.x+=dx*k;b.y+=dy*k;b.z+=dz*k; a.sleep=b.sleep=false; } } }
  for(let i=0;i<DEB.length;i++){ const d=DEB[i]; d.t+=dt; // se asientan y duermen; solo salen por el agujero
    if(d.kind!=='shard'){ const bl=d.kind==='blob'; d.sqv+=(-d.sq*(bl?110:260)-d.sqv*(bl?4.5:9))*dt; d.sq+=d.sqv*dt; d.sq=clamp(d.sq,bl?-.6:-.45,bl?.6:.45); }
    if(!d.sleep){ _q.setFromEuler(_e.set(d.wx*dt,d.wy*dt,d.wz*dt)); d.qt.premultiply(_q); } }
  compactDebris(); }
function debrisRender(){ let ns=0,nc=0,nb=0,nk=0; const ms=shardGeo.attributes.iMetal.array,mc=cubeGeo.attributes.iMetal.array,mb=blobGeo.attributes.iMetal.array;
  for(let i=0;i<DEB.length;i++){ const d=DEB[i]; if(d.dead) continue; const f=1; _v.set(d.x,d.y,d.z); const m=MATS[d.mi];
    if(d.kind==='blob'){ if(nb>=BLOB_MAX) continue; const s=d.r*2.1*f; _s.set(s*(1-d.sq*.5),s*(1+d.sq),s*(1-d.sq*.5)); _m4.compose(_v,d.qt,_s); blobIM.setMatrixAt(nb,_m4); blobIM.setColorAt(nb,_c.set(m.color)); mb[nb]=m.metal?1:0; nb++; }
    else if(d.kind==='chunk'){ if(nk>=CHUNK_MAX) continue; const s=d.r*2*f; _s.set(s*d.sx*(1-d.sq*.5),s*d.sy*(1+d.sq),s*d.sz*(1-d.sq*.5)); _m4.compose(_v,d.qt,_s); chunkIM.setMatrixAt(nk++,_m4); }
    else if(d.kind==='cube'){ if(nc>=CUBE_MAX) continue; const s=d.r*2.1*f; _s.set(s*(1-d.sq*.5),s*(1+d.sq),s*(1-d.sq*.5)); _m4.compose(_v,d.qt,_s); cubeIM.setMatrixAt(nc,_m4); cubeIM.setColorAt(nc,_c.set(m.color)); mc[nc]=m.metal?1:0; nc++; }
    else { if(ns>=SHARD_MAX) continue; _s.set(d.r*d.sx*f,d.r*d.sy*f,d.r*d.sz*f); _m4.compose(_v,d.qt,_s); shardIM.setMatrixAt(ns,_m4); shardIM.setColorAt(ns,_c.set(m.glass?0xe8f6ff:m.color)); ms[ns]=m.metal?1:0; ns++; } }
  chunkIM.count=nk; if(nk){ chunkIM.material=bodyMat(CHUNK_MI); chunkIM.instanceMatrix.needsUpdate=true; }
  shardIM.count=ns; cubeIM.count=nc; blobIM.count=nb; imUpd(shardIM); imUpd(cubeIM); imUpd(blobIM); }
function imUpd(im){ im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; im.geometry.attributes.iMetal.needsUpdate=true; }

/* ====================== gotas pegajosas (pool fijo) ====================== */
const DROP_MAX=72, DROPS=[], DRPOOL=[];
for(let i=0;i<DROP_MAX;i++) DRPOOL.push({x:0,y:0,z:0,vx:0,vy:0,vz:0,r:.03,mi:0,col:0,st:0,nx:0,ny:1,nz:0,t:0,dead:false});
const dropGeo=new THREE.IcosahedronGeometry(1,2); dropGeo.setAttribute('iMetal',new THREE.InstancedBufferAttribute(new Float32Array(DROP_MAX),1));
const dropIM=new THREE.InstancedMesh(dropGeo,debMat,DROP_MAX);
dropIM.setColorAt(0,new THREE.Color(1,1,1)); dropIM.count=0; dropIM.castShadow=true; dropIM.frustumCulled=false; scene.add(dropIM);
function takeVol(b,v){ const V=bodyVol(b); if(!(V>v*3)) return false; b.sc=Math.cbrt((V-v)/b.V0); return true; } // saca volumen de un cuerpo (lo que gotea sale de él)
function spawnDrop(x,y,z,vx,vy,vz,r,mi,stuck,nx=0,ny=1,nz=0,src=null){ if(DROPS.length>=DROP_MAX*Q.partMax||!DRPOOL.length) return null; const v=4.18879*r*r*r; if(src&&!takeVol(src,v)) return null; const d=DRPOOL.pop(); const m=MATS[mi]; d.vol=src?v:0;
  d.x=x;d.y=y;d.z=z;d.vx=vx;d.vy=vy;d.vz=vz;d.r=r;d.mi=mi;d.col=m.color;d.st=stuck?1:0;d.nx=nx;d.ny=ny;d.nz=nz;d.t=0;d.dead=false; DROPS.push(d); return d; }
function clearDrops(){ for(const d of DROPS) DRPOOL.push(d); DROPS.length=0; }
function dropsStep(dt){ const g=9.8;
  for(let i=0;i<DROPS.length;i++){ const d=DROPS[i]; d.t+=dt; if(d.st===1&&d.t>4){ d.st=0; d.vx=d.nx*.2; d.vy=0; d.vz=d.nz*.2; } // ninguna se queda pegada para siempre
    if(d.st===0){ d.vx+=G[0]*g*dt;d.vy+=G[1]*g*dt;d.vz+=G[2]*g*dt; d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt; if(pushOut(d,d.r*.7)){ d.st=1; d.nx=PO.nx;d.ny=PO.ny;d.nz=PO.nz; d.vx=d.vy=d.vz=0;
        if(PO.ny>.8&&d.y<.2&&Math.random()<.35) paintSplat(d.x,d.z,d.r*2.2,MATS[d.mi].splat,.6); } }
    if(d.st>0&&d.ny>.75&&d.t>.25){ const f=pudFloor(d.x,d.z); if(f!==null&&d.y-f<.1){ pudDeposit(d.x,d.z,d.vol||0,d.mi); d.dead=true; continue; } } // quieta en el piso: se une al charco
    else if(d.st===1){ const gn=G[0]*d.nx+G[1]*d.ny+G[2]*d.nz,tx=G[0]-gn*d.nx,ty=G[1]-gn*d.ny,tz=G[2]-gn*d.nz,tl=Math.hypot(tx,ty,tz);
      if(tl>.15){ const sp=.45*tl*(MATS[d.mi].visc>.6?.35:1); d.x+=tx/tl*sp*dt; d.y+=ty/tl*sp*dt; d.z+=tz/tl*sp*dt; const dist=sdfNear(d.x,d.y,d.z,d.r*3);
        if(dist>d.r*2.2){ d.st=0; d.vx=tx*.3;d.vy=ty*.3;d.vz=tz*.3; } else { d.x-=PO.nx*(dist-d.r*.45); d.y-=PO.ny*(dist-d.r*.45); d.z-=PO.nz*(dist-d.r*.45); d.nx=PO.nx;d.ny=PO.ny;d.nz=PO.nz; } }
      else d.st=2; }
    if(d.st===2&&(d.ny<.3||(d.t>6&&Math.random()<dt*.5))){ d.st=0; d.vx=d.nx*.3+rnd(-.25,.25); d.vy=d.ny<.3?-.15:.6; d.vz=d.nz*.3+rnd(-.25,.25); d.t=.3; } // colgando de un techo o quieta arriba de algo: cae
    if(d.y<-2.2){ d.dead=true; jarAdd(d.mi,d.vol||0); } }
  let j=0; for(let i=0;i<DROPS.length;i++){ const d=DROPS[i]; if(d.dead) DRPOOL.push(d); else DROPS[j++]=d; } DROPS.length=j;
  dropIM.count=DROPS.length; for(let i=0;i<DROPS.length;i++){ const d=DROPS[i],sh=Math.min(1,d.t*12+.2); _v.set(d.x,d.y,d.z); const fl=d.st>0?.55:1; _s.set(d.r*sh,d.r*sh*(d.st>0&&d.ny>.6?fl:1),d.r*sh); _q.identity(); _m4.compose(_v,_q,_s); dropIM.setMatrixAt(i,_m4); dropIM.setColorAt(i,_c.set(d.col)); dropGeo.attributes.iMetal.array[i]=MATS[d.mi].metal?1:0; }
  imUpd(dropIM); }

/* ====================== piezas planas (galletas): se apoyan, se deslizan si las empujan y caen por el agujero ====================== */
const FLATS=[]; const FL_TMP={x:0,y:0,z:0};
function addFlat(mesh,mi,vol,x,y,z,th){ scene.attach(mesh); const f={mesh,mi,vol,x,y,z,vx:0,vy:0,vz:0,th,held:false,sleep:false}; FLATS.push(f); return f; }
function flatsStep(dt){ for(let i=FLATS.length-1;i>=0;i--){ const f=FLATS[i]; if(f.held){ f.mesh.position.set(f.x,f.y,f.z); continue; } if(f.sleep) continue;
    f.vy-=9.8*dt; f.x+=f.vx*dt; f.y+=f.vy*dt; f.z+=f.vz*dt; FL_TMP.x=f.x; FL_TMP.y=f.y+f.th*.5; FL_TMP.z=f.z;
    if(pushOut(FL_TMP,f.th*.5+.01)){ f.x=FL_TMP.x; f.y=FL_TMP.y-f.th*.5; f.z=FL_TMP.z; if(f.vy<0) f.vy*=-.15; f.vx*=.9; f.vz*=.9; if(Math.abs(f.vx)+Math.abs(f.vz)+Math.abs(f.vy)<.05) f.sleep=true; }
    f.mesh.position.set(f.x,f.y,f.z);
    if(f.y<-1.6){ jarAdd(f.mi,f.vol); holeSwirl(f.mi,.6); scene.remove(f.mesh); f.mesh.geometry.dispose(); FLATS.splice(i,1); } } }
