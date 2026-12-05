'use strict';
/* Rodillo de amasar: rodillo de MADERA con mangos sobre mármol enharinado. Lo blando se vuelve una LÁMINA real (heightfield con grosor,
   conserva el volumen: lo que el rodillo aplasta avanza delante de él), rebota un poco si es elástico, se agrieta en los bordes si es firme,
   y al final un cortador de galletas saca una estrella. Lo rígido se rompe; el vidrio y lo líquido se amasan como cuerpo blando. */
const WOOD=(()=>{ const S_=256,cv=document.createElement('canvas'); cv.width=cv.height=S_; const x=cv.getContext('2d'); x.fillStyle='#d8a466'; x.fillRect(0,0,S_,S_);
  for(let i=0;i<70;i++){ const u=Math.random()*S_,w=.6+Math.random()*2.4; x.strokeStyle=`rgba(${120+Math.random()*30|0},${70+Math.random()*25|0},30,${.12+Math.random()*.22})`; x.lineWidth=w; x.beginPath();
    for(let v=0;v<=S_;v+=8){ const uu=u+Math.sin(v*.03+i)*3+Math.sin(v*.11+i*2)*1.2; v?x.lineTo(uu,v):x.moveTo(uu,v); } x.stroke(); } // vetas a lo largo del rodillo
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t; })();
const M_WOOD=new THREE.MeshPhysicalMaterial({map:WOOD,roughness:.5,clearcoat:.25,clearcoatRoughness:.4}), M_WOODDK=new THREE.MeshPhysicalMaterial({map:WOOD,color:0xd9b48a,roughness:.45,clearcoat:.3,clearcoatRoughness:.35});
// tabla de madera de verdad: tablones con vetas, nudos y juntas (#C8975F)
const BOARD_TEX=(()=>{ const S_=1024,cv=document.createElement('canvas'); cv.width=cv.height=S_; const x=cv.getContext('2d'); x.fillStyle='#C8975F'; x.fillRect(0,0,S_,S_); const NP=5,pw=S_/NP;
  for(let p=0;p<NP;p++){ const x0=p*pw,tone=rnd(-14,14); x.fillStyle=`rgba(${tone>0?255:60},${tone>0?220:35},${tone>0?170:10},${Math.abs(tone)/90})`; x.fillRect(x0,0,pw,S_);
    for(let i=0;i<46;i++){ const u=x0+Math.random()*pw,w=.5+Math.random()*2.2,ph=Math.random()*9; x.strokeStyle=`rgba(${110+Math.random()*40|0},${62+Math.random()*30|0},${26+Math.random()*16|0},${.08+Math.random()*.2})`; x.lineWidth=w; x.beginPath();
      for(let v=0;v<=S_;v+=10){ const uu=u+Math.sin(v*.012+ph)*5+Math.sin(v*.047+ph*2)*1.6; v?x.lineTo(uu,v):x.moveTo(uu,v); } x.stroke(); }
    for(let k=0;k<(Math.random()<.6?1:2);k++){ const kx=x0+pw*rnd(.25,.75),ky=Math.random()*S_; for(let r=26;r>2;r-=4){ x.strokeStyle=`rgba(92,52,22,${.12+(26-r)/120})`; x.lineWidth=1.6; x.beginPath(); x.ellipse(kx,ky,r*.55,r*1.25,0,0,TAU); x.stroke(); } } // nudos
    x.fillStyle='rgba(70,38,14,.55)'; x.fillRect(x0,0,2.5,S_); x.fillStyle='rgba(255,236,200,.25)'; x.fillRect(x0+2.5,0,1.5,S_); } // juntas entre tablones
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.needsUpdate=true; return t; })();
const M_BOARD=new THREE.MeshStandardMaterial({map:BOARD_TEX,roughness:.6,metalness:0}); MERGEABLE.add(M_BOARD);
const FLOUR=(()=>{ const S_=512,cv=document.createElement('canvas'); cv.width=cv.height=S_; const x=cv.getContext('2d');
  for(let i=0;i<26;i++){ const px=Math.random()*S_,py=Math.random()*S_,r=30+Math.random()*90,g=x.createRadialGradient(px,py,0,px,py,r); g.addColorStop(0,'rgba(255,253,248,.55)'); g.addColorStop(1,'rgba(255,253,248,0)'); x.fillStyle=g; x.fillRect(px-r,py-r,2*r,2*r); }
  for(let i=0;i<9000;i++){ x.fillStyle=`rgba(255,255,250,${Math.random()*.5})`; const s=Math.random()*1.6+.4; x.fillRect(Math.random()*S_,Math.random()*S_,s,s); } // polvo de harina
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; return t; })();
function starPoly(n,ro,ri){ const p=[]; for(let i=0;i<n*2;i++){ const a=i/(n*2)*TAU+Math.PI/2,r=i%2?ri:ro; p.push([Math.cos(a)*r,Math.sin(a)*r]); } return p; }
function inPoly(p,x,y){ let c=false; for(let i=0,j=p.length-1;i<p.length;j=i++){ const a=p[i],b=p[j]; if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; }
registerMachine({ name:'Rodillo de amasar',
  build(){ this.board=.22; this.R=.22; this.rs='idle'; this.px=0; this.py=2.4; this.t=0;
    mm(new THREE.BoxGeometry(2.6,this.board,2.2),M_BOARD,0,this.board/2,0); mm(new THREE.BoxGeometry(2.66,.04,2.26),M.gold,0,.02,0); const lip=(w,d)=>{ const y=this.board+.07; for(const k of [-1,1]){ mm(new THREE.BoxGeometry(w+.1,.14,.05),M.gold,0,y,k*(d/2+.025)); mcol(cBox(0,y,k*(d/2+.025),w/2+.05,.07,.025,.012,{tag:'lip',fr:.8})); mm(new THREE.BoxGeometry(.05,.14,d),M.gold,k*(w/2+.025),y,0); mcol(cBox(k*(w/2+.025),y,0,.025,.07,d/2,.012,{tag:'lip',fr:.8})); } }; lip(2.6,2.2);
    const fl=mm(new THREE.PlaneGeometry(2.56,2.16),new THREE.MeshStandardMaterial({map:FLOUR,transparent:true,depthWrite:false,roughness:1}),0,this.board+.002,0); fl.rotation.x=-Math.PI/2; fl.castShadow=false; fl.userData.noMerge=true; // harina sobre el mármol
    mcol(cBox(0,this.board/2,0,1.3,this.board/2,1.1,.02,{tag:'board',fr:1.6})); aoSpot(0,0,2.3,.3);
    const g=new THREE.Group(); MG.add(g); this.pg=g; const rg=new THREE.Group(); g.add(rg); this.rg=rg; const L=1.07,R=this.R,bv=.04,pts=[new THREE.Vector2(0,-L)];
    for(let i=0;i<=6;i++){ const a=i/6*Math.PI/2; pts.push(new THREE.Vector2(R-bv+Math.sin(a)*bv,-L+bv-Math.cos(a)*bv)); } for(let i=0;i<=6;i++){ const a=i/6*Math.PI/2; pts.push(new THREE.Vector2(R-bv+Math.cos(a)*bv,L-bv+Math.sin(a)*bv)); } pts.push(new THREE.Vector2(0,L));
    mm(new THREE.LatheGeometry(pts,64),M_WOOD,0,0,0,rg).rotation.x=Math.PI/2;
    for(const ez of [-1,1]){ const hp=[[0,0],[.07,0],[.07,.025],[.048,.055],[.046,.1],[.064,.18],[.07,.28],[.068,.34],[.058,.37],[.03,.385],[0,.388]].map(([r,y])=>new THREE.Vector2(r,y)); // mango torneado
      const hd=mm(new THREE.LatheGeometry(hp,32),M_WOODDK,0,0,ez*(L+.005),g); hd.rotation.x=ez*Math.PI/2; mm(new THREE.CylinderGeometry(.08,.08,.025,24),M.gold,0,0,ez*(L+.02),g).rotation.x=Math.PI/2; }
    mergeStatic(g);
    this.pc=mcol(cBox(0,this.py,0,R,R,L,R,{tag:'head',fr:1.2}));
    // lámina (heightfield)
    const NX=this.NX=60,NZ=this.NZ=52; this.x0=-1.24; this.z0=-1.04; this.dx=2.48/(NX-1); this.dz=2.08/(NZ-1); this.T=new Float32Array(NX*NZ); this.T2=new Float32Array(NX*NZ); this.ok=new Uint8Array(NX*NZ); for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const x=(this.x0+i*this.dx)/1.12,z=(this.z0+j*this.dz)/.92; this.ok[j*NX+i]=x*x+z*z<1?1:0; } // la masa se queda en un óvalo lejos del borde
    const sg=this.sg=new THREE.BufferGeometry(),sp=new Float32Array(NX*NZ*3); for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const k=j*NX+i; sp[3*k]=this.x0+i*this.dx; sp[3*k+1]=this.board; sp[3*k+2]=this.z0+j*this.dz; }
    sg.setAttribute('position',new THREE.BufferAttribute(sp,3).setUsage(THREE.DynamicDrawUsage)); sg.setIndex(new THREE.BufferAttribute(new Uint16Array((NX-1)*(NZ-1)*6),1).setUsage(THREE.DynamicDrawUsage)); sg.setDrawRange(0,0);
    this.sheet=new THREE.Mesh(sg,bodyMat(0)); this.sheet.castShadow=true; this.sheet.receiveShadow=true; this.sheet.frustumCulled=false; this.sheet.visible=false; this.sheet.userData.noMerge=true; MG.add(this.sheet);
    // cortador de galletas (estrella) y galleta
    const so=starPoly(5,.36,.16),si=starPoly(5,.33,.135),cs=new THREE.Shape(so.map(([a,b])=>new THREE.Vector2(a,b))); cs.holes.push(new THREE.Path(si.map(([a,b])=>new THREE.Vector2(a,b)).reverse()));
    this.cutPoly=si; this.cutter=new THREE.Group(); MG.add(this.cutter); const cw=mm(new THREE.ExtrudeGeometry(cs,{depth:.16,bevelEnabled:true,bevelThickness:.006,bevelSize:.004,bevelSegments:2}),M.gold,0,0,0,this.cutter); cw.rotation.x=-Math.PI/2; cw.userData.noMerge=true;
    const rim=mm(new THREE.ExtrudeGeometry(new THREE.Shape(starPoly(5,.38,.18).map(([a,b])=>new THREE.Vector2(a,b))).clone(),{depth:.02,bevelEnabled:false}),M.goldDk,0,.16,0,this.cutter); rim.rotation.x=-Math.PI/2; rim.userData.noMerge=true;
    this.cutter.visible=false; this.cookie=null;
    const spg=this.spat=new THREE.Group(); MG.add(spg); spg.visible=false; // espátula dorada que levanta la galleta
    mm(new THREE.BoxGeometry(.56,.014,.44),M.gold,0,0,0,spg).userData.noMerge=true; const nk=mm(new THREE.CylinderGeometry(.025,.025,.34,10),M.goldDk,.42,.07,0,spg); nk.rotation.z=1.2; nk.userData.noMerge=true;
    const hd2=mm(new THREE.CylinderGeometry(.045,.05,.42,16),M_WOODDK,.74,.2,0,spg); hd2.rotation.z=Math.PI/2; hd2.userData.noMerge=true;
    // polvo de harina que levanta el rodillo (cosmético: no es materia del cuerpo)
    const FN=this.fN=90; this.fP=new Float32Array(FN*3).fill(-99); this.fV=new Float32Array(FN*3); this.fT=new Float32Array(FN).fill(9); this.fk=0; const fg=new THREE.BufferGeometry(); fg.setAttribute('position',new THREE.BufferAttribute(this.fP,3).setUsage(THREE.DynamicDrawUsage));
    const pc=document.createElement('canvas'); pc.width=pc.height=32; const px=pc.getContext('2d'),gr=px.createRadialGradient(16,16,0,16,16,16); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(1,'rgba(255,255,255,0)'); px.fillStyle=gr; px.fillRect(0,0,32,32);
    this.fM=new THREE.Points(fg,new THREE.PointsMaterial({color:0xfffaf0,size:.06,map:new THREE.CanvasTexture(pc),transparent:true,opacity:.7,depthWrite:false})); this.fM.frustumCulled=false; this.fM.userData.noMerge=true; MG.add(this.fM);
    this.zone={x:0,y:.6,z:0,hx:1.2,hy:.7,hz:1.1}; this.setP(-2.25,this.R,1); },
  flour(x,y,z,n,sp){ for(let k=0;k<n;k++){ const i=this.fk++%this.fN,i3=3*i; this.fP[i3]=x+rnd(-.05,.05); this.fP[i3+1]=y; this.fP[i3+2]=z+rnd(-.05,.05); this.fV[i3]=rnd(-1,1)*sp; this.fV[i3+1]=rnd(.2,.6)*sp; this.fV[i3+2]=rnd(-1,1)*sp; this.fT[i]=0; } },
  flourStep(h){ let any=false; for(let i=0;i<this.fN;i++){ if(this.fT[i]>1.4) continue; const i3=3*i; this.fT[i]+=h; any=true; const d=Math.exp(-h*3.5); this.fV[i3]*=d; this.fV[i3+1]=this.fV[i3+1]*d-.25*h; this.fV[i3+2]*=d;
      this.fP[i3]+=this.fV[i3]*h; this.fP[i3+1]=Math.max(this.board+.01,this.fP[i3+1]+this.fV[i3+1]*h); this.fP[i3+2]+=this.fV[i3+2]*h; if(this.fT[i]>1.4) this.fP[i3+1]=-99; }
    if(any) this.fM.geometry.attributes.position.needsUpdate=true; },
  setP(x,y,h){ const c=this.pc; if(this.fP&&y<=this.board+this.R+.02&&Math.abs(x-this.px)>2e-4&&Math.random()<Math.min(.9,Math.abs(x-this.px)*45)) this.flour(x-Math.sign(x-this.px)*this.R*.8,this.board+.03,rnd(-.95,.95),2,.35); // harina al rodar
    c.vx=(x-this.px)/h; c.vy=(y-this.py)/h; c.vz=0; this.rg.rotation.z-=(x-this.px)/this.R; this.px=x; this.py=y; c.cx=x; c.cy=y; c.upd(); this.pg.position.set(x,y,0); },
  reset(){ this.rs='idle'; this.t=0; this.target=null; this.setP(-2.25,this.R,1); this.clearSheet(); },
  clearSheet(){ this.T.fill(0); this.sheet.visible=false; this.sg.setDrawRange(0,0); this.son=false; this.fade=0; this.cutter.visible=false; if(this.cookie){ this.cookie.geometry.dispose(); MG.remove(this.cookie); this.cookie=null; } },
  busy(){ return this.rs!=='idle'; },
  // al irse la máquina: la lámina se arruga en una bola (volumen exacto) y la galleta que llevaba la espátula queda suelta
  expel(){ const V=this.sheetVol()+(this.spill||0)*this.dx*this.dz,T=this.T,NX=this.NX;
    if(this.ball&&this.ball.state==='free'){ this.ball.sc=Math.cbrt((bodyVol(this.ball)+V)/this.ball.V0); }
    else if(V>1e-4){ let sx=0,sz=0,w=0; for(let k=0;k<T.length;k++) if(T[k]>0){ sx+=(k%NX)*T[k]; sz+=Math.floor(k/NX)*T[k]; w+=T[k]; }
      const x=this.x0+sx/w*this.dx,z=this.z0+sz/w*this.dz,b=new Soft(1,this.mi,Math.cbrt(V/.5236),{x,y:this.board+.32,z},{soft:this.s}); b.state='free'; b.toy=true; b.done=true; b.scrap=true; bodies.push(b); b.sc=Math.cbrt(V/b.V0); }
    T.fill(0); this.spill=0; this.ball=null; this.dirty=true; this.sheet.visible=false; this.son=false;
    if(this.cookie){ const ck=this.cookie; ck.getWorldPosition(_v); addFlat(ck,this.mi,this.ckVol||0,_v.x,_v.y,_v.z,this.ckTh||.05); this.cookie=null; } },
  floorAt(x,z){ if(Math.abs(x)<1.3&&Math.abs(z)<1.1) return this.board; },
  sheetVol(){ let V=0; const T=this.T; for(let k=0;k<T.length;k++) V+=T[k]; return V*this.dx*this.dz; },
  vol(){ return this.T?this.sheetVol()+(this.spill||0)*this.dx*this.dz+(this.cookie?this.ckVol||0:0):0; },
  // el rodillo pasa sobre el cuerpo y, en cada pasada, el volumen de la franja aplastada se vuelve lámina justo ahí
  beginXfer(b){ this.mi=b.mi; this.s=b.P.s; this.m=b.m; this.sheet.material=bodyMat(b.mi); this.sheet.visible=true; this.son=true; this.reb=clamp(b.m.elast*.22*(1-this.s),0,.3);
    this.tg=bodies.filter(o=>o.state==='free'&&Math.abs(o.c[0])<1.25&&Math.abs(o.c[2])<1.05&&o.c[1]<this.board+1.3&&!o.P.rigid); for(const o of this.tg) if(o.mi!==b.mi) o.mi=o.mi; // (las sobras de otra masa se mezclan)
    this.xV0=this.tg.reduce((a,o)=>a+bodyVol(o),0)||1e-6; this.pass=0; this.dir=1; this.xlim(); this.rs='xfer'; this.t=0; },
  xlim(){ let lo=1e9,hi=-1e9; for(const o of this.tg) if(o.state==='free'){ lo=Math.min(lo,o.c[0]-o.radMax); hi=Math.max(hi,o.c[0]+o.radMax); } if(lo>hi){ const [a,c]=this.ext(); lo=a; hi=c; } this.lo=clamp(lo-.12,-.95,.95); this.hi=clamp(hi+.12,-.95,.95); },
  depositStrip(o,x,dv){ const T=this.T,NX=this.NX,NZ=this.NZ,R=this.R*.95,rr=o.radMax*1.15; let n=0; const C=this.T2;
    for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const k=j*NX+i; if(!this.ok[k]) continue; const cx=this.x0+i*this.dx,cz=this.z0+j*this.dz; if(Math.abs(cx-x)<R&&Math.hypot(cx-o.c[0],cz-o.c[2])<rr) C[n++]=k; }
    for(let rad=Math.max(rr,.3);!n&&rad<2.5;rad*=1.6) for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const k=j*NX+i; if(this.ok[k]&&Math.hypot(this.x0+i*this.dx-o.c[0],this.z0+j*this.dz-o.c[2])<rad) C[n++]=k; } // nunca todo en una celda (haría una espiga)
    const hh=dv/(n*this.dx*this.dz); for(let q=0;q<n;q++) T[C[q]]+=hh; this.dirty=true; },
  // cuerpo → lámina: la altura de cada celda es el techo del cuerpo encima; luego se ajusta para conservar el volumen exacto
  toSheet(b){ const T=this.T,NX=this.NX,NZ=this.NZ,x=b.x,r0=this.dx*1.7; T.fill(0);
    for(let p=0;p<b.n;p++){ const px=x[3*p],py=x[3*p+1]-this.board,pz=x[3*p+2]; if(py<=0) continue; const i0=Math.max(0,Math.floor((px-r0-this.x0)/this.dx)),i1=Math.min(NX-1,Math.ceil((px+r0-this.x0)/this.dx)),j0=Math.max(0,Math.floor((pz-r0-this.z0)/this.dz)),j1=Math.min(NZ-1,Math.ceil((pz+r0-this.z0)/this.dz));
      for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const dx=this.x0+i*this.dx-px,dz=this.z0+j*this.dz-pz; if(dx*dx+dz*dz<r0*r0){ const k=j*NX+i; if(py>T[k]) T[k]=py; } } }
    this.blur(2,true); let V=0; for(let k=0;k<T.length;k++) V+=T[k]; V*=this.dx*this.dz; const Vb=b.V0*b.sc**3; if(V>1e-6) for(let k=0;k<T.length;k++) T[k]*=Vb/V;
    this.mi=b.mi; this.s=b.P.s; this.m=b.m; this.sheet.material=bodyMat(b.mi); this.sheet.visible=true; this.son=true; this.fade=0; this.reb=clamp(b.m.elast*.22*(1-this.s),0,.3); this.dirty=true; b.dispose(); next.t=7; },
  blur(n,grow=false){ const T=this.T,U=this.T2,NX=this.NX,NZ=this.NZ,e=.004; let V0=0; for(let k=0;k<T.length;k++) V0+=T[k]; for(let it=0;it<n;it++){ for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const k=j*NX+i; if(!grow&&T[k]<=e){ U[k]=T[k]; continue; } // suaviza solo dentro de la masa (el contorno no crece solo)
      let s=T[k]*4,w=4,q; if(i>0&&(grow||T[q=k-1]>e)){ s+=T[k-1]; w++; } if(i<NX-1&&(grow||T[k+1]>e)){ s+=T[k+1]; w++; } if(j>0&&(grow||T[k-NX]>e)){ s+=T[k-NX]; w++; } if(j<NZ-1&&(grow||T[k+NX]>e)){ s+=T[k+NX]; w++; } U[k]=s/w; } T.set(U); } let V1=0; for(let k=0;k<T.length;k++) V1+=T[k]; if(V1>0){ const f=V0/V1; for(let k=0;k<T.length;k++) T[k]*=f; } }, // suavizar no crea ni borra masa
  ext(){ const T=this.T,NX=this.NX; let a=1e9,b=-1e9,mx=0; for(let k=0;k<T.length;k++) if(T[k]>.004){ const x=this.x0+(k%NX)*this.dx; if(x<a)a=x; if(x>b)b=x; if(T[k]>mx) mx=T[k]; } return [a,b,mx]; },
  // el rodillo aplasta lo que pasa debajo; el exceso avanza delante (la masa se estira en la dirección del rodillo y se ensancha un poco)
  rollAt(x,gap,dir,h){ const T=this.T,NX=this.NX,NZ=this.NZ,i0=Math.max(0,Math.floor((x-this.R*.7-this.x0)/this.dx)),i1=Math.min(NX-1,Math.ceil((x+this.R*.7-this.x0)/this.dx)); let moved=0;
    const LOC=[[2,-2,.06],[2,-1,.1],[2,0,.14],[2,1,.1],[2,2,.06],[3,-1,.08],[3,0,.14],[3,1,.08],[4,0,.12],[4,-2,.06],[4,2,.06]];
    for(let i=i0;i<=i1;i++) for(let j=0;j<NZ;j++){ const k=j*NX+i; if(T[k]<=gap) continue; const ex=T[k]-gap,keep=ex*this.reb,mv=ex-keep; T[k]=gap+keep; moved+=mv;
      for(const [di,dj,w] of LOC){ let ii=i+di*dir,jj=j+dj; if(ii<0||ii>=NX||jj<0||jj>=NZ||!this.ok[jj*NX+ii]){ ii=i; jj=j; } T[jj*NX+ii]+=mv*w*.55; } } // la mitad avanza delante del rodillo (ancho)
    this.spill=(this.spill||0)+moved*.45; let nb=0; const B=this.T2; // la otra mitad agranda el contorno parejo: la masa se extiende redonda
    if(this.spill>1e-5){ for(let j=1;j<NZ-1;j++) for(let i=1;i<NX-1;i++){ const k=j*NX+i; if(T[k]>.004||(i>=i0&&i<=i1)||!this.ok[k]) continue; if(T[k-1]>.004||T[k+1]>.004||T[k-NX]>.004||T[k+NX]>.004) B[nb++]=k; }
      if(nb){ const sh=this.spill/nb; for(let n=0;n<nb;n++) T[B[n]]+=sh; this.spill=0; } }
    if(moved>1e-5){ this.dirty=true; if(AU.thr('roll',110)){ AU.squelch(.22,this.s,this.m,screenPan(x,this.board,0),2); H.light(); } } },
  crack(){ if(this.s>=.45) return; const T=this.T,NX=this.NX,NZ=this.NZ,p=(.45-this.s)*.9; let n=0; // lo firme se agrieta en los bordes
    for(let j=1;j<NZ-1;j++) for(let i=1;i<NX-1;i++){ const k=j*NX+i; if(T[k]<=.004) continue; const edge=T[k-1]<=.004||T[k+1]<=.004||T[k-NX]<=.004||T[k+NX]<=.004; if(edge&&Math.random()<p*.35){ const v=T[k]; T[k]=0; let vn=v; n++;
      if(n<6&&Math.random()<.4){ const d=addDebris('chunk'); CHUNK_MI=this.mi; d.mi=this.mi; d.x=this.x0+i*this.dx; d.y=this.board+.05; d.z=this.z0+j*this.dz; d.vx=rnd(-.3,.3); d.vy=rnd(.3,.8); d.vz=rnd(-.3,.3); d.r=rnd(.025,.04); d.sx=rnd(.7,1.2); d.sy=rnd(.4,.7); d.sz=rnd(.7,1.2); d.wx=rnd(-3,3); d.wz=rnd(-3,3); d.vol=v*.5*this.dx*this.dz; vn=v*.5; }
      T[k+(Math.random()<.5?1:-1)*NX]+=vn; } }
    if(n){ this.dirty=true; AU.thr('crk',200)&&AU.creak(.7,0); } },
  drawSheet(){ if(!this.dirty) return; this.dirty=false; const NX=this.NX,NZ=this.NZ,p=this.sg.attributes.position.array,ix=this.sg.index.array; let n=0;
    const D=this.D||(this.D=new Float32Array(NX*NZ)),Tr=this.T,E=.004; // solo para dibujar: el borde baja redondeado en ~3 celdas (sin escalones)
    for(let k=0;k<D.length;k++) D[k]=Tr[k]>E?99:0;
    for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const k=j*NX+i; if(!D[k]) continue; let d=D[k]; d=Math.min(d,(i>0?D[k-1]:0)+1,(j>0?D[k-NX]:0)+1); D[k]=d; }
    for(let j=NZ-1;j>=0;j--) for(let i=NX-1;i>=0;i--){ const k=j*NX+i; if(!D[k]) continue; let d=D[k]; d=Math.min(d,(i<NX-1?D[k+1]:0)+1,(j<NZ-1?D[k+NX]:0)+1); D[k]=d; }
    for(let k=0;k<D.length;k++){ const d=D[k]; D[k]=d?Tr[k]*(d>=4?1:Math.sqrt(1-Math.pow(1-(d-1)/3,2))*.92+.03):0; }
    const T=D; for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const k=j*NX+i; let x=this.x0+i*this.dx,z=this.z0+j*this.dz; // contorno suave: los vértices de afuera se acercan a la masa
      if(Tr[k]<=E){ let ax=0,az=0,c=0; if(i>0&&Tr[k-1]>E){ax--;c++;} if(i<NX-1&&Tr[k+1]>E){ax++;c++;} if(j>0&&Tr[k-NX]>E){az--;c++;} if(j<NZ-1&&Tr[k+NX]>E){az++;c++;} if(c){ const l=Math.hypot(ax,az)||1; x+=ax/l*this.dx*.5; z+=az/l*this.dz*.5; } }
      p[3*k]=x; p[3*k+1]=this.board+.003+T[k]; p[3*k+2]=z; }
    for(let j=0;j<NZ-1;j++) for(let i=0;i<NX-1;i++){ const a=j*NX+i,b=a+1,c=a+NX,d=c+1; if(T[a]>.004||T[b]>.004||T[c]>.004||T[d]>.004){ ix[n++]=a;ix[n++]=c;ix[n++]=b; ix[n++]=b;ix[n++]=c;ix[n++]=d; } }
    this.sg.attributes.position.needsUpdate=true; this.sg.index.needsUpdate=true; this.sg.setDrawRange(0,n); this.sg.computeVertexNormals(); this.sheet.visible=n>0; },
  punch(cx,cz){ const T=this.T,NX=this.NX,NZ=this.NZ,P=this.cutPoly; let th=0,c=0; // el cortador separa una estrella de la lámina
    for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const x=this.x0+i*this.dx-cx,z=this.z0+j*this.dz-cz; if(inPoly(P,x,-z)){ const k=j*NX+i; th+=T[k]; c++; T[k]=0; } }
    const cv=th*this.dx*this.dz; th=Math.max(.03,c?th/c:.05); this.ckVol=cv; this.ckTh=th; const sh=new THREE.Shape(P.map(([a,b])=>new THREE.Vector2(a*.97,b*.97))); const g=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.01,th-.02),bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:3,curveSegments:4});
    const ck=this.cookie=new THREE.Mesh(g,bodyMat(this.mi)); ck.rotation.x=-Math.PI/2; ck.position.set(cx,this.board+.015,cz); ck.castShadow=true; ck.receiveShadow=true; MG.add(ck); this.ckv=0; this.cks=1; this.dirty=true; },
  update(h){ this.t+=h; if(this.fP) this.flourStep(h); let x=this.px,y=this.py; let b=this.target;
    if(this.cookie){ this.ckv+=(-(this.cks-1)*240-this.ckv*9)*h; this.cks+=this.ckv*h; this.cookie.scale.set(2-this.cks,2-this.cks,this.cks);  }
    if(this.rs==='idle'){ let c=null; for(const o of bodies) if(o.state==='free'&&!o.done&&o.c[1]<this.board+1.2&&Math.abs(o.c[0])<1.1&&Math.abs(o.c[2])<1&&o.speed()<.4){ c=o; break; } if(c){ this.settle=(this.settle||0)+h; if(this.settle>.35){ this.rs='go'; this.t=0; this.target=c; this.settle=0; this.pass=0; } } else this.settle=0; }
    else if(this.rs==='go'||this.rs==='press'||this.rs==='roll'){ if(!b||b.state!=='free') this.rs='away'; }
    b=this.target;
    if(this.rs==='go'){ let top=-1e9; for(let i=0;i<b.n;i++) top=Math.max(top,b.x[3*i+1]); this.h0=top-this.board; // se acerca por encima del objeto
      const up=top+this.R+.08; if(x<b.c[0]-.3&&y<up-.02){ y=Math.min(up,y+1.6*h); } else { x=lerp(x,b.c[0],1-Math.exp(-h*6)); y=lerp(y,up,1-Math.exp(-h*6)); } if(Math.abs(x-b.c[0])<.05&&this.t>.5){ this.rs='press'; this.t=0; this.cx=b.c[0]; AU.hum(true); } }
    else if(this.rs==='press'||this.rs==='roll'){ const s=b.P.s, th=Math.max(.1,this.h0*Math.pow(.55,this.pass+1)), yt=this.board+th+this.R;
      const doughy=!b.P.rigid&&!b.m.glass&&s>.18&&s<.86; // masa: se vuelve lámina
      if(b.P.rigid&&b.headT){ shatter(b,.6); this.rs='away'; AU.hum(false); }
      else if(this.rs==='press'){ y=Math.max(yt,y-lerp(.35,.9,s)*h); if(doughy&&b.headT&&this.t>.25){ this.beginXfer(b); this.target=null; }
        else if(y<=yt+.002){ this.rs='roll'; this.t=0; this.dir=this.pass%2?-1:1; } }
      else { const sp=lerp(.45,.9,s); x+=this.dir*sp*h; y=yt; const lim=clamp(this.cx+this.dir*.55,-.95,.95);
        if(b.headT&&AU.thr('roll',120)){ AU.squelch(.25,s,b.m,screenPan(x,y,0),2); H.light(); }
        if((this.dir>0&&x>=lim)||(this.dir<0&&x<=lim)){ this.pass++; this.dir=-this.dir; this.cx=x+this.dir*.55; if(this.pass>=3){ this.rs='away'; AU.hum(false); } } }
      if(this.target&&b.state==='free'){ b.xp=s>.25&&!b.m.glass?.02*(s-.2):0; b.wake(); } }
    else if(this.rs==='xfer'){ const s=this.s,sp=lerp(.45,.8,s),th=Math.max(.06,this.h0*[.5,.3,.16][Math.min(this.pass,2)]),yt=this.board+th+this.R; y=lerp(y,yt,1-Math.exp(-h*10));
      x=clamp(x+this.dir*sp*h,-.95,.95); const end=this.dir>0?this.hi:this.lo; let Vc=0; for(const o of this.tg) if(o.state==='free') Vc+=bodyVol(o);
      const tgtV=this.xV0*[.5,.18,0][Math.min(this.pass,2)], tl=Math.max(h,Math.abs(end-x)/sp), dVt=Math.max(0,(Vc-tgtV)/tl*h);
      for(const o of this.tg){ if(o.state!=='free'||Vc<=0) continue; if(Math.abs(o.c[0]-x)>o.radMax+this.R*1.4) continue; const V=bodyVol(o),dv=Math.min(V,dVt*V/Vc); this.depositStrip(o,x,dv); o.sc=Math.cbrt(Math.max(0,V-dv)/o.V0); o.wake();
        if(o.sc<.1){ this.depositStrip(o,o.c[0],bodyVol(o)); if(o===cur) cur=null; o.dispose(); } } // lo último ya está debajo del rodillo
      this.rollAt(x,th,this.dir,h); if((this.fr=(this.fr||0)+1)%4===0) this.blur(1);
      if(AU.thr('xf',130)){ AU.squelch(.28,s,this.m,screenPan(x,this.board,0),2); H.light(); }
      if((this.dir>0&&x>=end)||(this.dir<0&&x<=end)){ this.pass++; this.dir=-this.dir; this.tg=this.tg.filter(o=>o.state==='free'); this.xlim();
        if(this.pass>=3||!this.tg.length){ const [a,c,mx]=this.ext(); this.gap=Math.max(lerp(.07,.04,s),mx*.62); this.lo=a; this.hi=c; this.pass=2; this.rs='sroll'; this.t=0; } } }
    else if(this.rs==='spat'){ const t=this.t,sp=this.spat,ck=this.cookie,bz=this.board+.012,slot=this.slot; let px,py,pz; sp.visible=true;
      if(t<.5){ const k=easeIO(t/.5); px=lerp(1.95,this.ccx+.05,k); py=bz; pz=this.ccz; }
      else if(t<.8){ px=this.ccx+.05; py=bz+easeIO((t-.5)/.3)*.33; pz=this.ccz; }
      else if(t<1.6){ const k=easeIO((t-.8)/.8); px=lerp(this.ccx+.05,slot[0]+.05,k); pz=lerp(this.ccz,slot[1],k); py=bz+.33+Math.sin(k*Math.PI)*.18-(bz-.012)*k; }
      else if(t<1.9){ px=slot[0]+.05; pz=slot[1]; py=lerp(.345,.012,easeIO((t-1.6)/.3)); }
      else { if(ck){ addFlat(ck,this.mi,this.ckVol,slot[0],0,slot[1],this.ckTh); this.cookie=null; AU.tick(true); H.light(); if(FLATS.length>=6) sweepReq('cookies'); }
        px=slot[0]+.05+(t-1.9)*3.5; py=.012+(t-1.9)*.8; pz=slot[1]; if(t>2.4){ sp.visible=false; this.rs='crumple'; this.t=0; this.crC=null; } }
      sp.position.set(px,py,pz); if(this.cookie&&t>=.5){ ck.position.set(px-.05,py+.006,pz); ck.scale.set(1,1,1); } }
    else if(this.rs==='crumple'){ this.crumple(h); }
    else if(this.rs==='sroll'){ const yt=this.board+this.gap+this.R; y=lerp(y,yt,1-Math.exp(-h*14)); x+=this.dir*lerp(.55,.95,this.s)*h; x=clamp(x,-.88,.88); this.rollAt(x,this.gap,this.dir,h); if((this.fr=(this.fr||0)+1)%3===0) this.blur(1); // pasadas de ida y vuelta, cada vez más delgada
      const end=this.dir>0?Math.min(.88,this.hi+.12):Math.max(-.88,this.lo-.12); if((this.dir>0&&x>=end)||(this.dir<0&&x<=end)){ this.pass++; this.crack(); this.blur(1); const [a,c]=this.ext(); this.lo=a; this.hi=c; this.dir=-this.dir; let V=0; for(let k=0;k<this.T.length;k++) V+=this.T[k]; V*=this.dx*this.dz; this.gap=Math.max(lerp(.07,.04,this.s),V/(Math.PI*1.12*.92*.8),this.gap*.62); // no más delgada de lo que cabe en el mármol
        if(this.pass>=4){ this.rs='lift'; this.t=0; AU.hum(false); } } }
    else if(this.rs==='lift'){ y=Math.min(1.1,y+1.4*h); if(y>=1.1){ let sx=0,sz=0,w=0; const T=this.T,NX=this.NX; for(let k=0;k<T.length;k++) if(T[k]>.004){ sx+=(this.x0+(k%NX)*this.dx)*T[k]; sz+=(this.z0+Math.floor(k/NX)*this.dz)*T[k]; w+=T[k]; }
        this.ccx=w?clamp(sx/w,-.8,.8):0; this.ccz=w?clamp(sz/w,-.6,.6):0; this.cy=1.6; this.cutter.visible=true; this.rs='cutdown'; this.t=0; } x=lerp(x,-2.25,1-Math.exp(-h*3)); }
    else if(this.rs==='cutdown'){ x=lerp(x,-2.25,1-Math.exp(-h*4)); this.cy=Math.max(this.board,this.cy-2.2*h); if(this.cy<=this.board){ this.punch(this.ccx,this.ccz); AU.thwip(screenPan(this.ccx,this.board,0)); AU.tick(true); H.medium(); shake=Math.max(shake,.02); this.rs='cutup'; this.t=0; } this.cutter.position.set(this.ccx,this.cy,this.ccz); }
    else if(this.rs==='cutup'){ if(this.t>.18){ this.cy=Math.min(1.9,this.cy+1.6*h); } if(this.t>.3&&!this.hop){ this.hop=1; this.ckv=-3; } this.cutter.position.set(this.ccx,this.cy,this.ccz); if(this.cy>=1.9){ this.cutter.visible=false; this.hop=0; const n=FLATS.length%6; this.slot=[-1.25+n*.5,1.42]; this.rs='spat'; this.t=0; } }
    if(this.son||this.rs==='sroll'||this.rs==='xfer'||this.rs==='crumple') this.drawSheet();
    if(this.rs==='away'){ if(b) b.xp=0; if(x>-1.9){ y=Math.min(1.5,y+1.4*h); if(y>1.2) x-=1.8*h; } else { x=lerp(x,-2.25,1-Math.exp(-h*6)); y=Math.max(this.R,y-1.4*h); } if(x<-2.2&&y<=this.R+.001){ this.rs='idle'; this.target=null; if(cur&&cur.state==='free'){ cur.toy=true; cur=null; next.t=.6; } } }
    this.setP(x,y,h); },
  // las sobras de la lámina se arrugan y se juntan en una bola de masa (que se vuelve a estirar con la próxima figura)
  crumple(h){ const T=this.T,NX=this.NX,NZ=this.NZ; this.drawSheet();
    if(!this.crC){ let sx=0,sz=0,w=0; for(let k=0;k<T.length;k++) if(T[k]>0){ sx+=(k%NX)*T[k]; sz+=Math.floor(k/NX)*T[k]; w+=T[k]; } if(w<=0){ this.son=false; this.rs='away'; return; } this.crC=[sx/w,sz/w]; this.crV=this.sheetVol(); this.ball=null; }
    const [ci,cj]=this.crC; if(this.t<1.1){ const q=Math.min(.5,h*3.2),U=this.T2; U.set(T);
      for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const k=j*NX+i; if(T[k]<=0) continue; const di=ci-i,dj=cj-j; if(Math.abs(di)<1&&Math.abs(dj)<1) continue; const a=T[k]*q,ax=Math.abs(di)>Math.abs(dj); const kk=ax?k+(di>0?1:-1):k+(dj>0?NX:-NX); U[k]-=a; U[kk]+=a; }
      T.set(U); this.dirty=true; if(AU.thr('cru',160)){ AU.squelch(.2,this.s,this.m,0,2); H.light(); } return; }
    if(!this.ball){ const x=this.x0+ci*this.dx,z=this.z0+cj*this.dz,V=this.crV; const b=new Soft(1,this.mi,Math.cbrt(V/.5236),{x,y:this.board+.32,z},{soft:this.s}); b.state='free'; b.toy=true; b.done=true; b.scrap=true; bodies.push(b);
      b.sc=Math.cbrt(V*.04/b.V0); this.ball=b; this.bV0=V; AU.squelch(.5,this.s,this.m,0,4); H.medium(); }
    const g=Math.min(1,(this.t-1.1)/.6),b=this.ball,bv=this.bV0*lerp(.04,1,easeIO(g)),sv=this.sheetVol(),want=Math.max(0,this.bV0-bv); if(b.state==='free') b.sc=Math.cbrt(bv/b.V0);
    if(sv>0){ const k=want/sv; for(let i=0;i<T.length;i++) T[i]*=k; } this.dirty=true; if(g>=1){ T.fill(0); this.son=false; this.rs='away'; this.ball=null; } },
  slow(b){ return false; } });
