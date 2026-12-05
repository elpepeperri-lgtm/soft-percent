'use strict';
/* ====================== pedestal, aro, tubo ====================== */
const PED_R=3.4, HOLE={x:0,z:0,r:.62};
const PED=new THREE.Group(); scene.add(PED);
{ const w=.27; mesh(new THREE.CylinderGeometry(PED_R,PED_R,9,128,1,true,w,TAU-2*w),M.marble,0,-4.5,0,PED); // hueco al frente para la ventana del frasco
  mesh(new THREE.CylinderGeometry(PED_R,PED_R,7.58,12,1,true,-w,2*w),M.marble,0,-1.42-3.79,0,PED); mesh(new THREE.CylinderGeometry(PED_R,PED_R,.17,12,1,true,-w,2*w),M.marble,0,-.085,0,PED); }
mesh(new THREE.RingGeometry(HOLE.r,PED_R,128,6),M.marbleTop,0,0,0,PED).rotation.x=-Math.PI/2;
for(const [y,h] of [[-.07,.14],[-2.4,.26]]) mesh(new THREE.CylinderGeometry(PED_R+.03,PED_R+.03,h,128,1,true),M.gold,0,y,0,PED);
mesh(new THREE.TorusGeometry(PED_R-.03,.095,16,160),M.gold,0,.03,0,PED).rotation.x=Math.PI/2; // borde dorado: también es un labio que no deja caer nada por el lado
mesh(new THREE.CylinderGeometry(HOLE.r,HOLE.r,2.4,48,1,true),M.hole,0,-1.2,0,PED,false);
mesh(new THREE.CircleGeometry(HOLE.r,32),M.black,0,-2.35,0,PED,false).rotation.x=-Math.PI/2;
mesh(new THREE.TorusGeometry(HOLE.r+.14,.11,28,96),M.gold,HOLE.x,.06,HOLE.z,PED).rotation.x=Math.PI/2;
mesh(new THREE.RingGeometry(HOLE.r+.1,HOLE.r+.42,96,1),M.goldDk,HOLE.x,.004,HOLE.z,PED).rotation.x=-Math.PI/2;
// tubo de mármol (medio tubo abierto hacia la cámara)
const TUBE={cz:-.2,R:.95,t:.07,y0:3.1,y1:8.4};
{ const h=TUBE.y1-TUBE.y0, cy=(TUBE.y0+TUBE.y1)/2;
  mesh(new THREE.CylinderGeometry(TUBE.R,TUBE.R,h,72,1,true,Math.PI/2,Math.PI),M.marbleSm,0,cy,TUBE.cz,PED);
  mesh(new THREE.CylinderGeometry(TUBE.R+.14,TUBE.R+.14,h,72,1,true,Math.PI/2,Math.PI),M.marbleSm,0,cy,TUBE.cz,PED);
  { const R=TUBE.R,y=0,pf=[[R-.004,.07],[R-.016,.05],[R-.016,.018],[R+.004,-.012],[R+.136,-.012],[R+.156,.018],[R+.156,.05],[R+.144,.07]].map(([a,b])=>new THREE.Vector2(a,b+y)); // borde de oro biselado: tapa la ranura entre las paredes
    const g=new THREE.LatheGeometry(pf,72,Math.PI/2,Math.PI); g.computeVertexNormals(); mesh(g,M.gold,0,TUBE.y0,TUBE.cz,PED);
    const cap=new THREE.RingGeometry(R-.016,R+.156,72,1,0,Math.PI); cap.rotateX(-Math.PI/2); mesh(cap,M.gold,0,TUBE.y0+.07,TUBE.cz,PED); }
  { const r=mesh(new THREE.TorusGeometry(TUBE.R+.07,.06,12,64,Math.PI),M.gold,0,TUBE.y1-.02,TUBE.cz,PED); r.rotation.x=Math.PI/2; r.rotation.z=Math.PI; }
  for(const sx of [-1,1]) mesh(new THREE.BoxGeometry(.14,h,.08),M.marble,sx*(TUBE.R+.07),cy,TUBE.cz,PED); }
mergeStatic(PED);

/* ====================== sombras de contacto y oclusión ambiental falsas ====================== */
// textura radial: blanco al centro → negro al borde; se multiplica sobre lo que hay debajo
const radTex=(soft)=>{ const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d'); const g=x.createRadialGradient(32,32,0,32,32,32);
  for(const [p,a] of soft) g.addColorStop(p,`rgba(${a*255|0},${a*255|0},${a*255|0},1)`); x.fillStyle=g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(cv); };
const SHD_MAX=48;
const shdMat=new THREE.MeshBasicMaterial({map:radTex([[0,1],[.35,.75],[.7,.25],[1,0]]),transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneMinusSrcColorFactor,
  blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4});
const shdIM=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),shdMat,SHD_MAX); shdIM.setColorAt(0,new THREE.Color(1,1,1)); shdIM.count=0; shdIM.frustumCulled=false; shdIM.renderOrder=2; scene.add(shdIM);
const AO_PED=[]; let AOT=AO_PED;
function aoSpot(x,z,r,k=.45,y=.006){ AOT.push(x,y,z,r,k); }
for(let i=0;i<24;i++){ const a=i/24*TAU; aoSpot(Math.cos(a)*(HOLE.r+.3),Math.sin(a)*(HOLE.r+.3),.5,.18); } // sombra suave alrededor del aro dorado
