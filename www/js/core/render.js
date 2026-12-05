'use strict';
/* ====================== render: escena premium ====================== */
const canvas=$('c');
const MOBILE=NATIVE||/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform));
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false});
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=.85;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap; renderer.shadowMap.autoUpdate=false; // se actualiza a mano una vez por frame
renderer.transmissionResolutionScale=.5;
renderer.info.autoReset=false;
// niveles de calidad (de mejor a peor): resolución 2 → 1,75 → 1,5 → 1,25, luego bloom, partículas y sombras
const PR_STEPS=[1.25,1.25,1.25,1.25,1.5,1.75,2];
const Q={level:MOBILE?4:6,max:6,acc:0,cpu:0,n:0,t:0,good:0,fps:0,ms:0,cpuMs:0,fc:0,shadowEvery:1,partMax:1,skip:2};

const scene=new THREE.Scene(); scene.background=new THREE.Color(0xa59d93);
const camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.1,90); // ~35 mm
camera.position.set(0,4.6,11.3);

// mapa de entorno generado UNA vez: cuarto oscuro + ventana cálida + contra frío (reflejos con contraste para el oro)
{ const pmrem=new THREE.PMREMGenerator(renderer), env=new RoomEnvironment();
  env.traverse(o=>{ if(o.material&&o.material.isMeshStandardMaterial) o.material.color.setScalar(.3); });
  const plane=(w,h,c,x,y,z)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(...c),side:THREE.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,2,0); env.add(m); };
  plane(5,7,[16,12.5,8.5],-7,6,3); plane(8,2.5,[1,1.15,1.4],6,2.5,5); plane(2.5,6,[4.5,5,6],5,5,-6);
  scene.environment=pmrem.fromScene(env,.03).texture; scene.environmentIntensity=.8; pmrem.dispose(); }

const hemi=new THREE.HemisphereLight(0xd6e0ee,0x7d7366,.3); scene.add(hemi);
// luz principal: ventana lateral cálida con sombra suave (única luz con sombra, cámara ajustada a la zona de juego)
const sun=new THREE.DirectionalLight(0xffdcb2,3.1); sun.position.set(-7,9.5,4.5); sun.target.position.set(0,1.2,0);
sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=4; sun.shadow.bias=-.0005; sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-4,right:4,top:5.6,bottom:-2.8,near:2,far:24}); scene.add(sun,sun.target);
// luz de contorno fría (sin sombra) para recortar el oro contra el fondo
const rimL=new THREE.DirectionalLight(0xcfe0ff,1.5); rimL.position.set(6,6.5,-8); scene.add(rimL);

// ruido periódico para mármol
function makeNoise(seed){ const perm=new Uint8Array(512),val=new Float32Array(256); let s=seed; const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<256;i++){perm[i]=i;val[i]=r();} for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1)),t=perm[i];perm[i]=perm[j];perm[j]=t;} for(let i=0;i<256;i++) perm[256+i]=perm[i];
  return (x,y,per)=>{ const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
    const X0=((xi%per)+per)%per,X1=(X0+1)%per,Y0=((yi%per)+per)%per,Y1=(Y0+1)%per;
    const a=val[perm[perm[X0]+Y0]],b=val[perm[perm[X1]+Y0]],c=val[perm[perm[X0]+Y1]],d=val[perm[perm[X1]+Y1]];
    return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }; }
// mármol procedural: vetas grandes suaves + vetas finas con dominio deformado + grano
function marbleTex(size,seed){
  const cv=document.createElement('canvas'); cv.width=cv.height=size; const ctx=cv.getContext('2d'); const img=ctx.createImageData(size,size); const n=makeNoise(seed),n2=makeNoise(seed+7); const D=img.data;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++){ const u=i/size,v=j/size; let f=0,g=0,amp=.5,fr=4;
    for(let o=0;o<5;o++){ f+=amp*n(u*fr,v*fr,fr); if(o<3) g+=amp*n2(u*fr*2,v*fr*2,fr*2); amp*=.5; fr*=2; }
    const w1=Math.abs(Math.sin(TAU*(u+v*1.6)+f*7.5)), w2=Math.abs(Math.sin(TAU*(u*2-v)+f*13+g*5+2)), w3=Math.abs(Math.sin(TAU*(u*3+v*4)+g*21+1));
    const vein=Math.pow(1-w1,20)*.34+Math.pow(1-w1,4)*.05+Math.pow(1-w2,46)*.3+Math.pow(1-w3,110)*.2;
    const sp=((i*73856093^j*19349663)>>>0)%997/997; const L=.935+(f-.5)*.08-vein+(sp-.5)*.012, k=(j*size+i)*4;
    D[k]=clamp((L-vein*.04)*249,0,255); D[k+1]=clamp(L*245,0,255); D[k+2]=clamp((L+vein*.05)*239,0,255); D[k+3]=255; }
  ctx.putImageData(img,0,0); const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; }
const mTex=marbleTex(MOBILE?768:1024,11);
const texRep=(rx,ry)=>{const t=mTex.clone(); t.repeat.set(rx,ry); t.needsUpdate=true; return t;}; // comparten la misma imagen en GPU
// rugosidad con ruido sutil para que el oro no parezca plástico amarillo
const roughTex=(()=>{ const S_=128,cv=document.createElement('canvas'); cv.width=cv.height=S_; const x=cv.getContext('2d'),img=x.createImageData(S_,S_),n=makeNoise(7);
  for(let j=0;j<S_;j++) for(let i=0;i<S_;i++){ const u=i/S_,v=j/S_; let f=0,a=.5,fr=8; for(let o=0;o<3;o++){ f+=a*n(u*fr,v*fr,fr); a*=.5; fr*=2; }
    const val=clamp(170+(f-.45)*150+(Math.random()-.5)*26,110,255),k=(j*S_+i)*4; img.data[k]=img.data[k+1]=img.data[k+2]=val; img.data[k+3]=255; }
  x.putImageData(img,0,0); const t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(3,3); return t; })();
// estrías grabadas (normal map) para los rodillos, en vez de rayas pintadas
const grooveTex=(()=>{ const W=512,Hh=4,cv=document.createElement('canvas'); cv.width=W; cv.height=Hh; const x=cv.getContext('2d'),img=x.createImageData(W,Hh);
  const h=u=>{ const ph=(u*56)%1; return Math.exp(-Math.pow((ph-.5)/.11,2)); };
  for(let i=0;i<W;i++){ const d=(h((i+1)/W)-h((i-1)/W))*W/56*.35, l=Math.hypot(d,1),nx=-d/l,nz=1/l; for(let j=0;j<Hh;j++){ const k=(j*W+i)*4; img.data[k]=(nx*.5+.5)*255; img.data[k+1]=128; img.data[k+2]=(nz*.5+.5)*255; img.data[k+3]=255; } }
  x.putImageData(img,0,0); const t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; })();
const M={
  marble:new THREE.MeshPhysicalMaterial({map:texRep(3,1.6),roughness:.3,clearcoat:.35,clearcoatRoughness:.16}),
  marbleTop:new THREE.MeshPhysicalMaterial({map:texRep(1,1),roughness:.28,clearcoat:.4,clearcoatRoughness:.14}),
  marbleBar:new THREE.MeshPhysicalMaterial({map:texRep(2,.5),roughness:.28,clearcoat:.4,clearcoatRoughness:.14}),
  marbleSm:new THREE.MeshPhysicalMaterial({map:texRep(1,1),roughness:.3,clearcoat:.35,clearcoatRoughness:.16,side:THREE.DoubleSide}),
  gold:new THREE.MeshPhysicalMaterial({color:0xf2c266,metalness:1,roughness:.28,roughnessMap:roughTex}),
  goldDk:new THREE.MeshPhysicalMaterial({color:0xc9943e,metalness:1,roughness:.34,roughnessMap:roughTex}),
  roller:new THREE.MeshPhysicalMaterial({color:0xf2c266,metalness:1,roughness:.24,normalMap:grooveTex,normalScale:new THREE.Vector2(1,1)}),
  hole:new THREE.MeshStandardMaterial({color:0x18130e,roughness:.9,side:THREE.BackSide}),
  black:new THREE.MeshBasicMaterial({color:0x050403}),
  glassD:new THREE.MeshPhysicalMaterial({color:0xfff6e8,roughness:.04,metalness:0,transparent:true,opacity:.22,clearcoat:1,clearcoatRoughness:.02,depthWrite:false,side:THREE.DoubleSide}),
  glass:new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.03,metalness:0,transparent:true,opacity:.16,clearcoat:1,clearcoatRoughness:.02,depthWrite:false}),
};
const MERGEABLE=new Set([M.marble,M.marbleTop,M.marbleBar,M.marbleSm,M.gold,M.goldDk,M.roller]);
function mesh(geo,mat,x=0,y=0,z=0,parent=scene,shadow=true){const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=true; parent.add(m); return m;}
// une las piezas estáticas de un grupo en UNA malla por material (pocas draw calls)
function mergeStatic(parent){ const by=new Map(),rm=[];
  for(const o of parent.children){ if(!o.isMesh||o.userData.noMerge||!MERGEABLE.has(o.material)) continue; o.updateMatrix();
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); g.applyMatrix4(o.matrix);
    for(const k of Object.keys(g.attributes)) if(k!=='position'&&k!=='normal'&&k!=='uv') g.deleteAttribute(k);
    if(!g.attributes.uv) g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    if(!by.has(o.material)) by.set(o.material,[]); by.get(o.material).push({g,cast:o.castShadow}); rm.push(o); }
  for(const o of rm){ parent.remove(o); o.geometry.dispose(); }
  for(const [mat,list] of by){ const g=mergeGeometries(list.map(e=>e.g),false); for(const e of list) e.g.dispose(); if(!g) continue;
    const m=new THREE.Mesh(g,mat); m.castShadow=list.some(e=>e.cast); m.receiveShadow=true; m.matrixAutoUpdate=false; m.updateMatrix(); parent.add(m); } }

// pared con luz de ventana (sin iluminar: la luz va horneada en la textura)
{ const W=256,Hh=320,cv=document.createElement('canvas'); cv.width=W; cv.height=Hh; const x=cv.getContext('2d');
  const g=x.createLinearGradient(0,0,W*.9,Hh); g.addColorStop(0,'#cdc5ba'); g.addColorStop(.55,'#ada498'); g.addColorStop(1,'#80776c'); x.fillStyle=g; x.fillRect(0,0,W,Hh);
  x.save(); x.translate(W*.52,Hh*.13); x.transform(1,.18,-.62,1,0,0);
  for(let r=0;r<3;r++) for(let c=0;c<2;c++){ const gx=x.createLinearGradient(0,r*40,0,r*40+36); gx.addColorStop(0,'rgba(255,236,205,.55)'); gx.addColorStop(1,'rgba(255,226,190,.32)'); x.fillStyle=gx; x.fillRect(c*30,r*40,25,35); } x.restore();
  const rg=x.createRadialGradient(W*.52,Hh*.3,6,W*.52,Hh*.3,W*.75); rg.addColorStop(0,'rgba(255,240,215,.32)'); rg.addColorStop(1,'rgba(255,240,215,0)'); x.fillStyle=rg; x.fillRect(0,0,W,Hh);
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace;
  mesh(new THREE.PlaneGeometry(16,20),new THREE.MeshBasicMaterial({map:t}),0,4.5,-5,scene,false).receiveShadow=false;
  mesh(new THREE.BoxGeometry(16,1.5,.3),M.marble,0,-.63,-4.84,scene,false); mesh(new THREE.BoxGeometry(16,.05,.34),M.gold,0,.14,-4.82,scene,false); mesh(new THREE.BoxGeometry(16,.03,.32),M.gold,0,.04,-4.83,scene,false); } // zócalo de mármol con filete dorado
const rays=[];
{ const cv=document.createElement('canvas'); cv.width=64; cv.height=4; const x=cv.getContext('2d'); const g=x.createLinearGradient(0,0,64,0);
  g.addColorStop(0,'rgba(255,255,255,0)'); g.addColorStop(.5,'rgba(255,255,255,1)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,4);
  const t=new THREE.CanvasTexture(cv);
  for(let i=0;i<4;i++){ const m=new THREE.Mesh(new THREE.PlaneGeometry(.7+i*.35,24),new THREE.MeshBasicMaterial({map:t,color:0xffe8c8,transparent:true,opacity:.05,blending:THREE.AdditiveBlending,depthWrite:false}));
    m.position.set(-1.6+i*1.1,6,-3.2+i*.3); m.rotation.z=-.62; scene.add(m); rays.push(m); } }
