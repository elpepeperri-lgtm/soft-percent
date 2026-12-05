'use strict';
/* ====================== charcos: render target de "humedad" 512² ====================== */
// solo se redibuja cuando cae algo, cuando se limpia o en el secado (5 veces por segundo mientras haya humedad)
const WET={S:512,nq:0,ne:0,q:new Float32Array(32*6),e:new Float32Array(16*3),wet:0,area:0,dryT:0,clearAll:true};
WET.rt=new THREE.WebGLRenderTarget(WET.S,WET.S,{depthBuffer:false,stencilBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
WET.scene=new THREE.Scene(); WET.cam=new THREE.OrthographicCamera(-PED_R,PED_R,PED_R,-PED_R,-1,1);
{ const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.55,'rgba(255,255,255,.85)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); WET.blob=new THREE.CanvasTexture(cv); }
const ERASE={blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,transparent:true,depthTest:false,depthWrite:false,toneMapped:false};
WET.dry=new THREE.Mesh(new THREE.PlaneGeometry(2*PED_R+.2,2*PED_R+.2),new THREE.MeshBasicMaterial({color:0,opacity:.04,...ERASE})); WET.dry.renderOrder=0; WET.dry.frustumCulled=false; WET.scene.add(WET.dry);
WET.er=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:WET.blob,opacity:.9,...ERASE}),16); WET.er.count=0; WET.er.renderOrder=1; WET.er.frustumCulled=false; WET.scene.add(WET.er);
WET.sp=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:WET.blob,transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,toneMapped:false}),32);
WET.sp.setColorAt(0,new THREE.Color(1,1,1)); WET.sp.count=0; WET.sp.renderOrder=2; WET.sp.frustumCulled=false; WET.scene.add(WET.sp);
// película fina brillante: el alfa del render target se convierte en relieve (normal) y en un borde redondeado
const puddleMat=new THREE.MeshPhysicalMaterial({map:WET.rt.texture,transparent:true,roughness:.05,metalness:.35,clearcoat:1,clearcoatRoughness:.03,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
puddleMat.onBeforeCompile=sh=>{ sh.fragmentShader=sh.fragmentShader
  .replace('#include <map_fragment>','vec4 wt=texture2D(map,vMapUv); float wa=wt.a; diffuseColor.rgb=wt.rgb/max(wa,.002); diffuseColor.a=smoothstep(.2,.36,wa)*.93;')
  .replace('#include <normal_fragment_maps>',`{ float e=1.5/512.0; float hx=smoothstep(.12,.6,texture2D(map,vMapUv+vec2(e,0.)).a)-smoothstep(.12,.6,texture2D(map,vMapUv-vec2(e,0.)).a);
    float hz=smoothstep(.12,.6,texture2D(map,vMapUv+vec2(0.,e)).a)-smoothstep(.12,.6,texture2D(map,vMapUv-vec2(0.,e)).a);
    float E=7./512.0; float bx=texture2D(map,vMapUv+vec2(E,0.)).a-texture2D(map,vMapUv-vec2(E,0.)).a, bz=texture2D(map,vMapUv+vec2(0.,E)).a-texture2D(map,vMapUv-vec2(0.,E)).a;
    normal=normalize((viewMatrix*vec4(normalize(vec3(-hx*2.4-bx*1.3,1.,hz*2.4+bz*1.3)),0.)).xyz); }`)
  .replace('#include <clearcoat_normal_fragment_begin>','#include <clearcoat_normal_fragment_begin>\n#ifdef USE_CLEARCOAT\nclearcoatNormal=normal;\n#endif'); };
puddleMat.customProgramCacheKey=()=>'puddle';
{ const m=mesh(new THREE.RingGeometry(HOLE.r,PED_R,128,4),puddleMat,0,.003,0,scene,false); m.rotation.x=-Math.PI/2; m.renderOrder=1; }
const _wc=new THREE.Color();
function paintSplat(x,z,r,col,a=1){ const cap=6; // área máxima de charcos
  if(WET.area>cap) r*=.6; const add=(px,pz,rr)=>{ if(WET.nq>=32) return; const o=WET.nq*6; _wc.setRGB(col[0]/255,col[1]/255,col[2]/255,THREE.SRGBColorSpace);
    WET.q[o]=px; WET.q[o+1]=pz; WET.q[o+2]=rr; WET.q[o+3]=_wc.r; WET.q[o+4]=_wc.g; WET.q[o+5]=_wc.b; WET.nq++; WET.area+=rr*rr; };
  add(x,z,r*(.6+.2*a)); if(Math.random()<.5){ const an=Math.random()*TAU,d=r*rnd(.5,.75); add(x+Math.cos(an)*d,z+Math.sin(an)*d,r*rnd(.2,.3)); } WET.wet=1; WET.metal=col[4]||0; }
function eraseSplat(x,z,r){ if(WET.ne>=16||WET.wet<=0) return; const o=WET.ne*3; WET.e[o]=x; WET.e[o+1]=z; WET.e[o+2]=r; WET.ne++; }
function wetFrame(dt){ let dry=false; if(WET.wet>.01){ WET.dryT+=dt; if(WET.dryT>.2){ dry=true; WET.dryT=0; } }
  if(!WET.nq&&!WET.ne&&!dry&&!WET.clearAll) return;
  for(let i=0;i<WET.nq;i++){ const o=i*6; _v.set(WET.q[o],-WET.q[o+1],0); _q.identity(); _s.set(WET.q[o+2],WET.q[o+2],1); _m4.compose(_v,_q,_s); WET.sp.setMatrixAt(i,_m4); WET.sp.setColorAt(i,_wc.setRGB(WET.q[o+3],WET.q[o+4],WET.q[o+5])); }
  WET.sp.count=WET.nq; WET.sp.instanceMatrix.needsUpdate=true; if(WET.sp.instanceColor) WET.sp.instanceColor.needsUpdate=true;
  for(let i=0;i<WET.ne;i++){ const o=i*3; _v.set(WET.e[o],-WET.e[o+1],0); _q.identity(); _s.set(WET.e[o+2],WET.e[o+2],1); _m4.compose(_v,_q,_s); WET.er.setMatrixAt(i,_m4); }
  WET.er.count=WET.ne; WET.er.instanceMatrix.needsUpdate=true;
  WET.dry.visible=dry||WET.clearAll; WET.dry.material.opacity=WET.clearAll?1:.035; if(dry){ WET.wet*=.965; WET.area*=.965; if(WET.wet<.02) WET.wet=0; } if(WET.clearAll){ WET.wet=0; WET.area=0; }
  const rt0=renderer.getRenderTarget(),ac=renderer.autoClear; renderer.autoClear=false; renderer.setRenderTarget(WET.rt); renderer.render(WET.scene,WET.cam); renderer.setRenderTarget(rt0); renderer.autoClear=ac;
  WET.nq=0; WET.ne=0; WET.clearAll=false; puddleMat.metalness=.08+.87*(WET.metal||0); }
