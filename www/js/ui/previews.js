'use strict';
/* ====================== vistas 3D en miniatura (materiales y formas) ======================
   Un renderer pequeño y temporal las genera UNA vez y las guarda como imágenes; luego se libera. */
const PREV={mat:[],shp:[],ready:false};
function buildPreviews(){ if(PREV.ready) return true; const SZ=176, cv=document.createElement('canvas'); cv.width=cv.height=SZ; let r;
  try{ r=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true}); }catch(e){ return false; }
  r.setPixelRatio(1); r.setSize(SZ,SZ,false); r.toneMapping=THREE.ACESFilmicToneMapping; r.toneMappingExposure=.95;
  const sc=new THREE.Scene(); sc.background=new THREE.Color(0xf1ece5); const pm=new THREE.PMREMGenerator(r); const env=pm.fromScene(new RoomEnvironment(),.04).texture; sc.environment=env;
  const key=new THREE.DirectionalLight(0xfff1dc,2.4); key.position.set(-2,3,2.5); sc.add(key); sc.add(new THREE.AmbientLight(0xffffff,.2));
  const fl=new THREE.Mesh(new THREE.CircleGeometry(3,48),new THREE.MeshStandardMaterial({color:0xe7dfd4,roughness:.55})); fl.rotation.x=-Math.PI/2; fl.position.y=-.6; sc.add(fl);
  const cam=new THREE.PerspectiveCamera(30,1,.1,20); cam.position.set(0,.5,2.7); cam.lookAt(0,-.04,0);
  const sph=new THREE.IcosahedronGeometry(.55,6), m=new THREE.Mesh(sph); sc.add(m);
  for(let i=0;i<MATS.length;i++){ m.material=bodyMat(i); r.render(sc,cam); PREV.mat[i]=cv.toDataURL('image/jpeg',.9); }
  m.material=bodyMat(0);
  for(let k=0;k<SHAPES.length;k++){ const sh=buildShape(k,5),g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(sh.pos,3)); g.setIndex(new THREE.BufferAttribute(sh.idx,1)); g.computeVertexNormals();
    m.geometry=g; m.rotation.set(0,.45,0); m.scale.setScalar(1.12); r.render(sc,cam); PREV.shp[k]=cv.toDataURL('image/jpeg',.9); g.dispose(); }
  env.dispose(); pm.dispose(); sph.dispose(); fl.geometry.dispose(); fl.material.dispose(); r.dispose(); try{ r.forceContextLoss(); }catch(e){}
  PREV.ready=true; return true; }

/* íconos de máquina (SVG de línea). Una máquina nueva puede traer su propio `icon`. */
const MICO={
  'Hueco clásico':'<path d="M3 7h6.5M14.5 7H21M3 12h6.5M14.5 12H21M3 17h6.5M14.5 17H21"/>',
  'Rodillos dorados':'<circle cx="7.5" cy="13" r="4.5"/><circle cx="16.5" cy="13" r="4.5"/><path d="M12 2.5v5"/>',
  'Prensa hidráulica':'<rect x="5" y="3" width="14" height="5" rx="1.2"/><path d="M12 8v5M7.5 13h9v3h-9zM4 21h16"/>',
  'Extrusora':'<rect x="7" y="2.5" width="10" height="9" rx="1.5"/><path d="M12 11.5v2.5"/><path d="M12 14.5l1.3 2.6 2.8.4-2 2 .5 2.8-2.6-1.4-2.6 1.4.5-2.8-2-2 2.8-.4z"/>',
  'Cortador de cubos':'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/>',
  'Hilo cortador':'<path d="M5 3v18M19 3v18M5 10h14"/><path d="M7.5 21a4.5 4.5 0 0 1 9 0"/>',
  'Rodillo de amasar':'<rect x="6" y="9" width="12" height="6" rx="3"/><path d="M2 12h4M18 12h4"/>',
  'Embudo espiral':'<path d="M3 4h18l-7 8v6l-4 2v-8z"/>',
  'Encaje de formas':'<circle cx="7.5" cy="12" r="4"/><rect x="13" y="8" width="8" height="8" rx="1.2"/>'
};
function machIcon(m){ return '<svg viewBox="0 0 24 24">'+(m.icon||MICO[m.name]||'<circle cx="12" cy="12" r="8"/>')+'</svg>'; }
