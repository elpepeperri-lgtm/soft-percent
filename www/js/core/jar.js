'use strict';
/* ====================== frasco de colección: el destino de todo ======================
   Todo lo que cae por el agujero baja por un ducto y se acumula en el frasco en CAPAS por material (como arena de colores).
   Un solo mesh: un cilindro cuyo shader lee las capas (altura, color, tipo) como uniforms. Se guarda en localStorage.
   Contabilidad: VOL.made (lo que entró a la escena) = volumen en escena + frasco + drenado. Si no cuadra, es un bug. */
const JAR={cap:6,L:[],q:[],max:24,R:.62,H:1,y0:-1.33,z:PED_R-.95,wob:0,swirl:0,drainV:0,full:false,vs:0,va:0,pour:0,pourMi:0,dirty:true,saveT:0};
const VOL={made:0,drained:0};
let SWEEP_REQ=null; function sweepReq(r){ if(!SWEEP_REQ) SWEEP_REQ=r; } // pide al brazo limpiador una pasada
const JAR_W=.27; // medio ancho angular de la ventana
// --- ventana en el frente del pedestal: nicho oscuro, vidrio curvo y marco dorado ---
{ const yT=-.17,yB=-1.42,h=yT-yB,cy=(yT+yB)/2,w=JAR_W;
  const niche=new THREE.MeshStandardMaterial({color:0x1c140e,roughness:.9,envMapIntensity:.25,side:THREE.BackSide});
  mesh(new THREE.BoxGeometry(1.76,h,1.7),niche,0,cy,PED_R-.15-.85,scene,false).receiveShadow=false;
  const glow=mesh(new THREE.PlaneGeometry(1.5,.05),new THREE.MeshBasicMaterial({color:0xffe2b0}),0,yT-.03,PED_R-1.0,scene,false); glow.rotation.x=Math.PI/2; // tira de luz arriba del nicho
  const glass=mesh(new THREE.CylinderGeometry(PED_R+.004,PED_R+.004,h,24,1,true,-w,2*w),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.04,metalness:0,transparent:true,opacity:.05,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:.6,depthWrite:false}),0,cy,0,scene,false); glass.renderOrder=3;
  const fr=new THREE.Group(); scene.add(fr);
  for(const s of [-1,1]){ const a=s*w; mesh(new THREE.CapsuleGeometry(.045,h,6,16),M.gold,Math.sin(a)*(PED_R+.02),cy,Math.cos(a)*(PED_R+.02),fr); }
  for(const y of [yT,yB]){ const t=mesh(new THREE.TorusGeometry(PED_R+.02,.045,10,40,2*w),M.gold,0,y,0,fr); t.rotation.order='YXZ'; t.rotation.set(Math.PI/2,w-Math.PI/2,0); }
  // frasco de vidrio, aro y ducto dorado que viene del agujero
  const z=JAR.z; mesh(new THREE.CylinderGeometry(JAR.R+.05,JAR.R+.05,1.12,48,1,true),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.03,transparent:true,opacity:.09,clearcoat:1,envMapIntensity:.7,depthWrite:false,side:THREE.DoubleSide}),0,JAR.y0+.56,z,scene,false).renderOrder=2;
  const rim=mesh(new THREE.TorusGeometry(JAR.R+.05,.03,10,48),M.gold,0,JAR.y0+1.12,z,scene,false); rim.rotation.x=Math.PI/2;
  mesh(new THREE.CylinderGeometry(JAR.R+.08,JAR.R+.1,.06,48),M.goldDk,0,JAR.y0-.03,z,scene,false);
  mesh(new THREE.CylinderGeometry(.06,.09,.22,20),M.gold,0,yT-.1,z,scene,false); }
// --- contenido: un cilindro, capas en el shader ---
const jarU={uTop:{value:new Float32Array(24)},uCol:{value:Array.from({length:24},()=>new THREE.Vector3())},uPar:{value:Array.from({length:24},()=>new THREE.Vector4())},uN:{value:0},uFill:{value:0},uWob:{value:0},uSwirl:{value:0},uTime:{value:0}};
const jarMat=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.4,clearcoat:.5,clearcoatRoughness:.2});
jarMat.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,jarU);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uFill,uWob,uSwirl,uTime; varying vec3 vJ;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
    if(position.y>.5){ float a=atan(position.z,position.x),e=length(position.xz)/.62; transformed.y=max(uFill,.002)+(sin(a*3.+uSwirl+uTime*1.3)*.6+sin(a*5.-uTime*2.1)*.4)*uWob*e; }
    vJ=transformed;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    uniform float uTop[24]; uniform vec3 uCol[24]; uniform vec4 uPar[24]; uniform int uN; uniform float uFill,uSwirl,uTime; varying vec3 vJ;
    float jh(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
    float jMet=0.,jRou=.4; vec3 jEm=vec3(0.);`)
  .replace('#include <color_fragment>',`#include <color_fragment>
    { float a=atan(vJ.z,vJ.x),y=vJ.y; int id=max(uN-1,0); float top=uFill;
      for(int i=0;i<24;i++){ if(i>=uN) break; float fi=float(i),w=(sin(a*3.+fi*1.7+uSwirl)*.55+sin(a*7.-fi*2.3+uSwirl*1.6)*.3+sin(a*13.+fi)*.12)*.022;
        if(y<uTop[i]+w&&i<uN-1){ id=i; top=uTop[i]+w; break; } }
      vec3 c=uCol[id]; vec4 pr=uPar[id]; float k=pr.z; jMet=pr.x; jRou=pr.y;
      if(k>2.5){ float g=jh(floor(vJ*140.)); c*=.78+.4*g; jRou=.95; }                          // granulado (arena)
      else if(k>1.5){ jEm=c*.22; vec2 g=vec2(a*14.,y*34.),f=fract(g)-.5; float bb=jh(vec3(floor(g),float(id))); if(bb>.9&&length(f)<(bb-.9)*3.2) c=mix(c,vec3(1.),.45); } // translúcido con burbujitas
      float d=top-y; if(d>0.&&d<.012&&id<uN-1) c*=.8;                                            // borde entre capas
      jEm+=c*pr.w; diffuseColor.rgb=c; }`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=jRou;')
  .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=jMet;')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=jEm;'); };
const jarGeo=new THREE.CylinderGeometry(JAR.R,JAR.R,1,64,1,false); jarGeo.translate(0,.5,0);
const jarMesh=mesh(jarGeo,jarMat,0,JAR.y0,JAR.z,scene,false); jarMesh.frustumCulled=false;
// chorro que cae del ducto mientras entra algo
const jarStream=mesh(new THREE.CylinderGeometry(.03,.04,1,12,1,true),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.2}),0,0,JAR.z,scene,false); jarStream.visible=false;
// válvula dorada (aparece cuando el frasco se llena)
const JAR_VA=JAR_W+.24;
const valve=new THREE.Group(); scene.add(valve); valve.position.set(Math.sin(JAR_VA)*(PED_R+.06),-.82,Math.cos(JAR_VA)*(PED_R+.06)); valve.rotation.y=JAR_VA; valve.scale.setScalar(.001); valve.visible=false;
{ const wh=new THREE.Group(); valve.add(wh); JAR.wheel=wh; mesh(new THREE.TorusGeometry(.17,.03,12,40),M.gold,0,0,.1,wh,false);
  for(let k=0;k<4;k++){ const s=mesh(new THREE.CylinderGeometry(.018,.018,.34,10),M.gold,0,0,.1,wh,false); s.rotation.z=k*Math.PI/4; }
  mesh(new THREE.SphereGeometry(.05,16,12),M.goldDk,0,0,.1,wh,false); const st=mesh(new THREE.CylinderGeometry(.035,.045,.12,16),M.goldDk,0,0,.04,valve,false); st.rotation.x=Math.PI/2; }
// remolino en el agujero cuando entra algo
const swirlMesh=(()=>{ const cv=document.createElement('canvas'); cv.width=cv.height=128; const x=cv.getContext('2d'); x.translate(64,64);
  for(let k=0;k<3;k++){ x.beginPath(); for(let t=0;t<=1;t+=.01){ const a=t*TAU*1.4+k*TAU/3,r=6+t*56; x.lineTo(Math.cos(a)*r,Math.sin(a)*r); } x.strokeStyle='rgba(255,255,255,.9)'; x.lineWidth=7; x.lineCap='round'; x.stroke(); }
  const t=new THREE.CanvasTexture(cv); const m=new THREE.Mesh(new THREE.CircleGeometry(HOLE.r*.98,40),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0,depthWrite:false,color:0xffffff}));
  m.rotation.x=-Math.PI/2; m.position.set(HOLE.x,-.05,HOLE.z); m.renderOrder=4; scene.add(m); return m; })();
let swirlT=0;
function holeSwirl(mi,k=1){ swirlT=Math.max(swirlT,.9*k); swirlMesh.material.color.set(MATS[mi].color); }
function holeGlup(mi,pan=0,k=1){ holeSwirl(mi,k); if(!AU.thr('glup',140)) return; AU.tone({f0:150,f1:58,dur:.32,gain:.32*k,pan,send:.5}); AU.bubble(pan,.1*k,.06); AU.bubble(pan,.08*k,.14); H.medium(); }
// --- datos ---
const jarTotal=()=>{ let v=0; for(const l of JAR.L) v+=l.v; for(const q of JAR.q) v+=q.v; return v; };
function jarAdd(mi,v,delay=.35){ if(!(v>0)) return; const q=JAR.q.find(o=>o.mi===mi&&o.t>.05); if(q){ q.v+=v; return; } JAR.q.push({mi,v,t:delay}); }
function jarKind(m){ return m.metal?1:m.sheen?3:(m.clear||m.trans)?2:0; }
function jarPut(mi,v){ const top=JAR.L[JAR.L.length-1]; if(top&&top.mi===mi) top.v+=v; else { JAR.L.push({mi,v,d:0}); if(JAR.L.length>JAR.max){ const a=JAR.L[0],b=JAR.L[1]; b.v+=a.v; b.d+=a.d; JAR.L.shift(); } }
  JAR.wob=Math.min(.05,JAR.wob+.03); JAR.dirty=true; jarSave(); }
function jarSave(){ clearTimeout(JAR.saveT); JAR.saveT=setTimeout(()=>{ try{ localStorage.setItem('softpct.jar',JSON.stringify(JAR.L.map(l=>[l.mi,+l.v.toFixed(5)]))); }catch(e){} },500); }
try{ const a=JSON.parse(localStorage.getItem('softpct.jar')||'[]'); if(Array.isArray(a)) for(const [mi,v] of a) if(MATS[mi]&&v>0) JAR.L.push({mi,v,d:v}); }catch(e){}
VOL.made=jarTotal();
function jarFrame(dt){ jarU.uTime.value=clock%100;
  for(let i=JAR.q.length-1;i>=0;i--){ const q=JAR.q[i]; q.t-=dt; if(q.t<=0){ JAR.q.splice(i,1); jarPut(q.mi,q.v); JAR.pour=Math.min(.9,JAR.pour+.35+q.v*.6); JAR.pourMi=q.mi;
      if(AU.thr('jar',120)) AU.tone({f0:260,f1:120,dur:.18,gain:.1,send:.5}); } }
  // asentamiento: cada capa sube hasta su volumen real
  let tot=0; for(const l of JAR.L){ l.d+=(l.v-l.d)*(1-Math.exp(-dt*3.2)); tot+=l.d; }
  // drenaje con la válvula: se va por abajo y todo baja en espiral
  if(JAR.drainV>0&&JAR.L.length){ let amt=Math.min(JAR.drainV,dt*.55); JAR.drainV-=amt; JAR.swirl+=amt*9; VOL.drained+=amt;
    while(amt>0&&JAR.L.length){ const l=JAR.L[0],t=Math.min(l.v,amt); l.v-=t; l.d=Math.max(0,l.d-t); amt-=t; if(l.v<1e-5){ JAR.L.shift(); } }
    if(AU.thr('gurgle',110)){ AU.bubble(0,.12,0); AU.tone({f0:rnd(90,140),f1:rnd(50,70),dur:.16,gain:.12,send:.5}); H.light(); } JAR.dirty=true; jarSave(); }
  else JAR.drainV=0;
  JAR.wob*=Math.exp(-dt*1.8);
  const sc=Math.max(1,tot/JAR.cap), n=JAR.L.length; let acc=0;
  for(let i=0;i<n&&i<24;i++){ const l=JAR.L[i],m=MATS[l.mi]; acc+=l.d/JAR.cap/sc; jarU.uTop.value[i]=acc; const c=_c.set(m.color); jarU.uCol.value[i].set(c.r,c.g,c.b);
    const k=jarKind(m); jarU.uPar.value[i].set(m.metal?1:0,m.metal?Math.max(.12,m.rough):k===3?.95:Math.max(.08,m.rough||.2),k,m.emis?.35:0); }
  jarU.uN.value=Math.min(n,24); jarU.uFill.value=acc; jarU.uWob.value=.008+JAR.wob; jarU.uSwirl.value=JAR.swirl; jarMesh.visible=n>0&&acc>.001;
  // chorro desde el ducto
  JAR.pour=Math.max(0,JAR.pour-dt); const top=JAR.y0+acc*JAR.H, y1=-.38;
  if(JAR.pour>0&&y1>top){ jarStream.visible=true; jarStream.material.color.set(MATS[JAR.pourMi].color); const L=y1-top; jarStream.scale.set(Math.min(1,JAR.pour*3),L,Math.min(1,JAR.pour*3)); jarStream.position.y=top+L/2; } else jarStream.visible=false;
  // válvula
  JAR.full=tot>=JAR.cap*.95||(JAR.full&&tot>.02); const vt=JAR.full?1:0; JAR.vs+=(vt-JAR.vs)*(1-Math.exp(-dt*6)); valve.visible=JAR.vs>.01; valve.scale.setScalar(Math.max(.001,JAR.vs*1.5));
  // remolino del agujero
  swirlT=Math.max(0,swirlT-dt); swirlMesh.material.opacity=Math.min(.55,swirlT*.8); swirlMesh.rotation.z-=dt*(4+swirlT*6); swirlMesh.visible=swirlT>0; }
// gesto de girar la válvula
function valveScreen(){ _v.copy(valve.position).project(camera); return [(_v.x+1)/2*innerWidth,(1-_v.y)/2*innerHeight]; }
function valveHit(x,y){ if(!valve.visible||JAR.vs<.5) return false; const [sx,sy]=valveScreen(); if(Math.hypot(x-sx,y-sy)>48) return false; JAR.va=Math.atan2(y-sy,x-sx); return true; }
function valveTurn(x,y){ const [sx,sy]=valveScreen(),a=Math.atan2(y-sy,x-sx); let d=a-JAR.va; if(d>Math.PI) d-=TAU; if(d<-Math.PI) d+=TAU; JAR.va=a; JAR.wheel.rotation.z-=d; const k=Math.abs(d);
  if(k>0){ JAR.drainV+=k*.35; if(AU.thr('valve',70)){ AU.click&&AU.click(0); H.sel&&H.sel(); } } }
// --- contabilidad de volumen ---
const bodyVol=b=>b.V0*b.sc*b.sc*b.sc;
function sceneVol(){ let v=0; for(const b of bodies) if(b.state!=='gone') v+=bodyVol(b);
  for(const r of ROPES) v+=r.vol||0; for(const d of DEB) if(!d.dead) v+=d.vol||0; for(const d of DROPS) if(!d.dead) v+=d.vol||0; for(const f of FLATS) v+=f.vol;
  v+=flVol(); if(typeof PUD!=='undefined') v+=PUD.tot; for(const m of MACH) if(m.vol) v+=m.vol(); return v; }
