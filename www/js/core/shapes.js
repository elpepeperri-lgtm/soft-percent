'use strict';
/* ====================== materiales de los cuerpos ====================== */
const matCache={};
function bodyMat(mi){ if(matCache[mi]) return matCache[mi]; const m=MATS[mi];
  const p={color:m.color,metalness:m.metal||0,roughness:m.rough,clearcoat:m.clear||0,clearcoatRoughness:.05};
  if(m.trans){ p.transmission=m.trans; p.thickness=m.thick||.8; p.ior=m.ior||1.4; p.attenuationColor=new THREE.Color(m.att||m.color); p.attenuationDistance=m.attD||.6; }
  if(m.emis){ p.emissive=new THREE.Color(m.emis); p.emissiveIntensity=m.emisI||1; }
  if(m.irid){ p.iridescence=m.irid; p.iridescenceIOR=1.3; p.iridescenceThicknessMinimum=120; p.iridescenceThicknessMaximum=520; }
  if(m.sheen){ p.sheen=1; p.sheenColor=new THREE.Color(0xfff0dc); p.sheenRoughness=.6; }
  if(m.disp) p.dispersion=m.disp;
  const mat=new THREE.MeshPhysicalMaterial(p);
  if(m.sss){ const sc=new THREE.Color(m.color).multiplyScalar(.9); mat.onBeforeCompile=sh=>{ sh.uniforms.sssC={value:sc}; sh.uniforms.sssK={value:m.sss};
      sh.fragmentShader='uniform vec3 sssC; uniform float sssK;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',
      'float sssRim=1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0);\noutgoingLight+=sssC*sssK*(0.16+0.85*sssRim*sssRim);\n#include <opaque_fragment>'); };
    mat.customProgramCacheKey=()=>'sss'+mi; }
  return matCache[mi]=mat; }

/* ====================== formas (SDF → malla) ====================== */
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h);};
function shapeSDF(k,x,y,z){
  switch(k){
    case 0:{ const yy=Math.max(Math.abs(y)-.42,0); return Math.sqrt(x*x+yy*yy+z*z)-.36; }
    case 1: return Math.sqrt(x*x+y*y+z*z)-.5;
    case 2:{ const b=.31,qx=Math.abs(x)-b,qy=Math.abs(y)-b,qz=Math.abs(z)-b; return Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-.12; }
    case 3:{ const a=Math.atan2(x,y),r=Math.hypot(x,y),seg=TAU/5; const t=((a%seg)+seg)%seg-seg/2; const R=.29+.31*Math.pow(1-Math.abs(t)/(seg/2),1.25);
      const d2=(r-R)*.75,dz=Math.abs(z)-.12; return Math.hypot(Math.max(d2,0),Math.max(dz,0))+Math.min(Math.max(d2,dz),0)-.1; }
    case 4:{ const zz=z*1.55, sp=(cx,cy,cz,r)=>Math.sqrt((x-cx)**2+(y-cy)**2+(zz-cz)**2)-r;
      let d=Math.hypot(x/.34,(y+.1)/.38,zz/.34)*.34-.34;
      d=smin(d,sp(0,.36,0,.27),.08); d=smin(d,sp(-.21,.59,0,.1),.04); d=smin(d,sp(.21,.59,0,.1),.04);
      d=smin(d,sp(-.31,.02,0,.12),.07); d=smin(d,sp(.31,.02,0,.12),.07); d=smin(d,sp(-.17,-.44,0,.14),.06); d=smin(d,sp(.17,-.44,0,.14),.06);
      return d/1.25; }
    case 5:{ let d=Math.sqrt(x*x+(y+.14)**2+z*z)-.4; const S_=[[.06,.3],[.22,.2],[.37,.11],[.5,.04]]; for(const [cy,r] of S_) d=smin(d,Math.sqrt(x*x+(y-cy)**2+z*z)-r,.14); return d; }
  } return 1; }
const geoCache={};
function baseIco(detail){ const key='i'+detail; if(geoCache[key]) return geoCache[key]; let g=new THREE.IcosahedronGeometry(1,detail); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g=mergeVertices(g,1e-5); return geoCache[key]=g; }
function buildShape(k,detail){
  const key='s'+k+'_'+detail; if(geoCache[key]) return geoCache[key];
  let out;
  if(k===6){ let g=new THREE.TorusGeometry(.34,.18,detail>=6?16:11,detail>=6?36:24); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g=mergeVertices(g,1e-4);
    out={pos:Float32Array.from(g.attributes.position.array),idx:Uint32Array.from(g.index.array)}; }
  else { const g=baseIco(detail),src=g.attributes.position.array,pos=new Float32Array(src.length);
    for(let i=0;i<src.length;i+=3){ const dx=src[i],dy=src[i+1],dz=src[i+2]; let t=1.1; while(t>0&&shapeSDF(k,dx*t,dy*t,dz*t)>0) t-=.025; let t0=Math.max(0,t),t1=t+.025;
      for(let it=0;it<14;it++){ const mm=(t0+t1)/2; if(shapeSDF(k,dx*mm,dy*mm,dz*mm)>0) t1=mm; else t0=mm; } const tt=(t0+t1)/2; pos[i]=dx*tt;pos[i+1]=dy*tt;pos[i+2]=dz*tt; }
    out={pos,idx:Uint32Array.from(g.index.array)}; }
  return geoCache[key]=out; }
const ROT_FLAT=[1,0,0, 0,0,1, 0,-1,0]; // acuesta formas planas (cara hacia arriba)
const needsFlat=k=>k===3||k===4||k===6;
