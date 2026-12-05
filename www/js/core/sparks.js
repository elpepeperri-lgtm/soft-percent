'use strict';
/* ====================== chispas (pool de 128) y burbujas ====================== */
const SPK_MAX=128; const SP={n:0,x:new Float32Array(SPK_MAX*3),v:new Float32Array(SPK_MAX*3),l:new Float32Array(SPK_MAX),t:new Float32Array(SPK_MAX),c:new Float32Array(SPK_MAX*3)};
const spkGeo=new THREE.BufferGeometry();
spkGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(SPK_MAX*3),3).setUsage(THREE.DynamicDrawUsage));
spkGeo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(SPK_MAX*3),3).setUsage(THREE.DynamicDrawUsage)); spkGeo.setDrawRange(0,0);
const dotTex=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=32;const x=cv.getContext('2d');const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(.3,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(cv);})();
const spkPts=new THREE.Points(spkGeo,new THREE.PointsMaterial({size:.07,map:dotTex,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})); spkPts.frustumCulled=false; scene.add(spkPts);
function sparks(x,y,z,n,sp=3,col=SPK_GOLD){ n=Math.round(n*Q.partMax); const cap=Math.floor(SPK_MAX*Q.partMax);
  for(let i=0;i<n;i++){ let k=SP.n; if(k>=cap) k=Math.floor(Math.random()*cap); else SP.n++; const th=Math.random()*TAU,ph=Math.acos(rnd(-.2,1)),v=sp*rnd(.3,1);
    SP.x[3*k]=x;SP.x[3*k+1]=y;SP.x[3*k+2]=z; SP.v[3*k]=Math.sin(ph)*Math.cos(th)*v;SP.v[3*k+1]=Math.cos(ph)*v;SP.v[3*k+2]=Math.sin(ph)*Math.sin(th)*v; SP.l[k]=rnd(.35,.9); SP.t[k]=0; SP.c[3*k]=col[0];SP.c[3*k+1]=col[1];SP.c[3*k+2]=col[2]; } }
const SPK_GOLD=[3,2.2,1];
function sparksStep(dt){ const pos=spkGeo.attributes.position.array,col=spkGeo.attributes.color.array,X=SP.x,Vv=SP.v; let k=0;
  while(k<SP.n){ SP.t[k]+=dt; if(SP.t[k]>SP.l[k]){ const L=--SP.n; if(L!==k){ for(let c=0;c<3;c++){ X[3*k+c]=X[3*L+c]; Vv[3*k+c]=Vv[3*L+c]; SP.c[3*k+c]=SP.c[3*L+c]; } SP.l[k]=SP.l[L]; SP.t[k]=SP.t[L]; } continue; }
    const i3=3*k; Vv[i3+1]-=9.8*dt*.6; Vv[i3]*=.985; Vv[i3+2]*=.985; X[i3]+=Vv[i3]*dt; X[i3+1]+=Vv[i3+1]*dt; X[i3+2]+=Vv[i3+2]*dt; if(X[i3+1]<0&&X[i3]*X[i3]+X[i3+2]*X[i3+2]<PED_R*PED_R){ X[i3+1]=0; Vv[i3+1]*=-.3; }
    const f=1-SP.t[k]/SP.l[k]; pos[i3]=X[i3];pos[i3+1]=X[i3+1];pos[i3+2]=X[i3+2]; col[i3]=SP.c[i3]*f;col[i3+1]=SP.c[i3+1]*f;col[i3+2]=SP.c[i3+2]*f; k++; }
  spkGeo.setDrawRange(0,SP.n); spkGeo.attributes.position.needsUpdate=true; spkGeo.attributes.color.needsUpdate=true; }
const bubIM=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,2),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.02,clearcoat:1,emissive:0xffffff,emissiveIntensity:.25}),60);
bubIM.count=0; bubIM.frustumCulled=false; scene.add(bubIM);
function bubblesRender(t){ let k=0; for(const b of bodies){ if(!b.bub.length||b.state==='gone') continue; const cx=b.c[0],cy=b.c[1],cz=b.c[2];
  for(const u of b.bub){ if(!u.alive){ u.re-=1/60; if(u.re<=0){ u.alive=true; u.i=Math.floor(Math.random()*b.n); u.f=rnd(.15,.65);} continue; } if(k>=60) break;
    u.f=Math.min(.78,u.f+.0004); const i3=3*u.i; _v.set(cx+(b.x[i3]-cx)*u.f+Math.sin(t*2+u.ph)*.01, cy+(b.x[i3+1]-cy)*u.f+Math.sin(t*1.3+u.ph)*.012, cz+(b.x[i3+2]-cz)*u.f);
    const r=u.r*b.sc; _s.set(r,r,r); _q.identity(); _m4.compose(_v,_q,_s); bubIM.setMatrixAt(k++,_m4); } }
  bubIM.count=k; bubIM.instanceMatrix.needsUpdate=true; }
function popBubble(b){ const u=b.bub.find(u=>u.alive); if(!u) return; u.alive=false; u.re=rnd(1.5,4); const i3=3*u.i; AU.bubble(screenPan(b.x[i3],b.x[i3+1],b.x[i3+2]),.1); sparks(b.x[i3],b.x[i3+1],b.x[i3+2],3,.8,SPK_WHITE); }
const SPK_WHITE=[1.5,1.5,1.6];
