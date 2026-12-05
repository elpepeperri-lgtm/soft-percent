'use strict';
/* ====================== máquinas ====================== */
let MG=null, MC=null, activeCols=null; // grupo y colisionadores de la máquina que se está construyendo / activa
const mcol=c=>{c.m=true; MC.push(c); if(MC===activeCols) COL.push(c); return c;};
function clearMachine(){ for(const r of ROPES) r.pin=false; if(machine&&machine.grp){ machine.grp.visible=false; for(const c of machine.cols){const i=COL.indexOf(c); if(i>=0) COL.splice(i,1);} } activeCols=null; AU.hum(false); }
// cada máquina se construye UNA vez (al iniciar) y luego solo se muestra u oculta
function buildMachine(m){ m.grp=new THREE.Group(); m.grp.visible=false; scene.add(m.grp); m.cols=[]; m.ao=[]; const pM=MG,pC=MC,pA=AOT; MG=m.grp; MC=m.cols; AOT=m.ao; m.build(); mergeStatic(m.grp); MG=pM; MC=pC; AOT=pA; }
function disposeMachine(m){ if(!m.grp) return; scene.remove(m.grp); m.grp.traverse(x=>{ if(x.geometry) x.geometry.dispose(); }); m.grp=null; }
function resetMachine(m){ if(m.hd){ m.hd.st='idle'; m.hd.t=0; m.hd.set(m.hd.yTop,-1.95,1); } if(m.lid){ m.ot=-1; m.lx=0; m.lid.cx=0; m.lid.upd(); m.lidM.position.x=0; } m.rope=null; m.settle=0; m.target=null; if(m.reset) m.reset(); }
const mm=(geo,mat,x,y,z,parent=MG)=>mesh(geo,mat,x,y,z,parent);
function barX(x0,x1,y,z,r,mat){ const m=mm(new THREE.CapsuleGeometry(r,x1-x0,10,32),mat,(x0+x1)/2,y,z); m.rotation.z=Math.PI/2; return m; }
function post(x,z,h,r=.07){ mm(new THREE.CylinderGeometry(r,r,h,32),M.gold,x,h/2,z); mm(new THREE.SphereGeometry(r*1.5,32,20),M.gold,x,h,z); mm(new THREE.CylinderGeometry(r*2,r*2.3,.08,32),M.gold,x,.04,z); mcol(cCapsule(x,0,z,x,h,z,r,{tag:'post',fr:.6})); if(h<4) aoSpot(x,z,r*7,.42); }
function mkLid(o){ o.lid=mcol(cCylY(0,.04,0,.82,.05,{tag:'lid',fr:.8})); o.lidM=mm(new THREE.CylinderGeometry(.82,.82,.1,64),M.gold,0,.04,0); o.lidM.userData.noMerge=true; o.lx=0; o.ot=-1; }
function lidCycle(o,h,delay){ if(o.ot<0) return; o.ot+=h; const t=o.ot-delay; let lx=0;
  if(t>0&&t<.35) lx=1.75*easeIO(t/.35); else if(t>=.35&&t<1.8) lx=1.75; else if(t>=1.8&&t<2.15) lx=1.75*(1-easeIO((t-1.8)/.35)); else if(t>=2.15) o.ot=-1;
  if(lx!==o.lx){ if(o.lx===0){ for(const d of DEB) d.sleep=false; wakeAll(); AU.tone({type:'triangle',f0:300,f1:500,dur:.12,gain:.1}); } o.lx=lx; o.lid.cx=lx; o.lid.upd(); o.lidM.position.x=lx; } }
const inZone=(b,z)=>Math.abs(b.c[0]-z.x)<z.hx&&Math.abs(b.c[1]-z.y)<z.hy&&Math.abs(b.c[2]-z.z)<z.hz;
// cabezal deslizante compartido (prensa y extrusora)
function mkHead(hx,hy,hz,yTop){ const g=new THREE.Group(); MG.add(g); mm(new THREE.BoxGeometry(hx*2,hy*2,hz*2,1,1,1),M.gold,0,0,0,g); mm(new THREE.BoxGeometry(hx*2+.06,.06,hz*2+.06),M.goldDk,0,-hy+.03,0,g);
  mm(new THREE.CylinderGeometry(.12,.12,1.2,20),M.gold,0,hy+.6,0,g); const col=mcol(cBox(0,yTop,-1.95,hx,hy,hz,.04,{tag:'head',fr:1}));
  const housing=mm(new THREE.BoxGeometry(1.3,.7,.9),M.marble,0,yTop+.55,-2.05); mm(new THREE.BoxGeometry(1.34,.06,.94),M.gold,0,yTop+.92,-2.05);
  const arm=mm(new THREE.CylinderGeometry(.07,.07,1,24),M.gold,0,yTop+.55,-1.4); arm.rotation.x=Math.PI/2; arm.userData.noMerge=true;
  return {g,col,arm,hy,yTop,y:yTop,z:-1.95,st:'idle',t:0,set(y,z,h){ const vy=(y-this.y)/h,vz=(z-this.z)/h; this.y=y;this.z=z; col.cy=y;col.cz=z;col.vy=vy;col.vz=vz;col.vx=0;col.upd(); g.position.set(0,y,z);
    const len=Math.max(.05,(-1.6)-z); arm.scale.y=Math.abs(len)+.001; arm.position.set(0,this.yTop+.55,-1.6-len/2); g.children[2].visible=true; } }; }
const MACH=[];
// interfaz de plugin: init (build), update(h), dispose, onTouch — cada archivo de machines/ llama a registerMachine({...})
function registerMachine(m){ m.build=m.build||m.init; m.init=m.init||m.build; if(!m.dispose) m.dispose=()=>disposeMachine(m); m.onTouch=m.onTouch||null; MACH.push(m); return m; }
