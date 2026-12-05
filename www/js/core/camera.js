'use strict';
/* ====================== cámara, cámara lenta, zen ====================== */
const SLOW={on:false,t:0,b:null}; let ts=1,zoomK=0;
const ZEN={on:false,enter(){ this.on=true; $('hud').classList.add('off'); toast('Toca con 3 dedos para salir'); closePopups(); for(const b of [...bodies]) if(b.state==='hold') retractHold(b); cur=null; next.t=.5; },
  exit(){ this.on=false; $('hud').classList.remove('off'); toast('Zen terminado'); }};
const camBase=new V3(0,4.0,12.6),lookBase=new V3(0,1.45,0),_cp=new V3(),_cl=new V3(),_zp=new V3(),_zl=new V3(),ZC_DEF={up:1.35,dist:6.2};
let clock=0;
function updateCamera(dtR){ clock+=dtR; const t=clock; const fov=innerWidth/innerHeight>.62?46:54; if(camera.fov!==fov){ camera.fov=fov; camera.updateProjectionMatrix(); }
  _cp.copy(camBase).add(_v.set(Math.sin(t*.07)*.3,Math.sin(t*.05)*.13,Math.cos(t*.06)*.26)); _cl.copy(lookBase).add(_v.set(Math.sin(t*.09)*.07,Math.sin(t*.06)*.05,0));
  if(ZEN.on){ const a=Math.sin(t*.05)*.5; _cp.set(Math.sin(a)*10.5,4+Math.sin(t*.08)*.45,Math.cos(a)*10.5); }
  const z=machine.zone; if(z){ const zc=machine.cam||ZC_DEF; _zp.set(.4,z.y+zc.up,z.z+zc.dist); _zl.set(0,z.y,z.z); const k=easeIO(zoomK); _cp.lerp(_zp,k); _cl.lerp(_zl,k); }
  if(REPLAY.on){ const a=.9+REPLAY.t*.12; _cp.set(Math.sin(a)*7.2,3,Math.cos(a)*7.2); _cl.set(0,1.9,0); }
  shake*=Math.exp(-dtR*9); const st=t*31; camera.position.copy(_cp).add(_v.set((Math.sin(st)+Math.sin(st*1.7+1))*.5*shake,(Math.sin(st*1.3+2)+Math.sin(st*2.1))*.5*shake,Math.sin(st*.9+3)*shake*.5)); camera.lookAt(_cl); /* temblor suave, no aleatorio por frame */
  if(bokeh&&bokeh.enabled){ const fb=cur&&cur.state!=='gone'?_d.set(cur.c[0],cur.c[1],cur.c[2]):_cl; bokeh.uniforms.focus.value=lerp(bokeh.uniforms.focus.value,camera.position.distanceTo(fb),.1); } }
