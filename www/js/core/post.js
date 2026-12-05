'use strict';
/* ====================== post-proceso y calidad adaptativa ====================== */
let composer,bloom,bokeh,renderPass,outPass;
const curPR=()=>Math.min(devicePixelRatio||1,PR_STEPS[Q.level]);
// viñeta suave + grano de película muy leve, dentro del mismo OutputPass (sin pasada extra)
function patchOutput(p){ p.uniforms.uTime={value:0}; const m=p.material; m.uniforms=p.uniforms;
  m.fragmentShader=m.fragmentShader.replace('varying vec2 vUv;','varying vec2 vUv;\nuniform float uTime;').replace(/}\s*$/,`	vec2 vq=vUv-.5; gl_FragColor.rgb*=mix(.8,1.,smoothstep(.86,.22,length(vq*vec2(.95,1.1))));
	float gr=fract(sin(dot(vUv*vec2(1733.,947.)+uTime*61.,vec2(12.9898,78.233)))*43758.5453); gl_FragColor.rgb+=(gr-.5)*.02;
}`); m.needsUpdate=true; }
function buildPost(){ const pr=curPR(),w=innerWidth,h=innerHeight; renderer.setPixelRatio(pr); renderer.setSize(w,h,false);
  const rt=new THREE.WebGLRenderTarget(w*pr,h*pr,{type:THREE.HalfFloatType,samples:4}); // MSAA siempre (barato en GPU Apple): sin bordes dentados
  composer=new EffectComposer(renderer,rt); composer.setPixelRatio(pr);
  renderPass=new RenderPass(scene,camera); composer.addPass(renderPass);
  bokeh=new BokehPass(scene,camera,{focus:9,aperture:.0004,maxblur:.004}); bokeh.enabled=false; composer.addPass(bokeh); // solo en cámara lenta
  bloom=new UnrealBloomPass(new THREE.Vector2(w/2,h/2),.22,.45,5); const bs=bloom.setSize.bind(bloom); bloom.setSize=(W,Hh)=>bs(Math.max(4,W/2),Math.max(4,Hh/2)); composer.addPass(bloom); // bloom a media resolución
  outPass=new OutputPass(); patchOutput(outPass); composer.addPass(outPass); composer.setSize(w,h); }
function applyQuality(){ const pr=curPR(); renderer.setPixelRatio(pr); renderer.setSize(innerWidth,innerHeight,false); composer.setPixelRatio(pr); composer.setSize(innerWidth,innerHeight);
  bloom.enabled=Q.level>=3; Q.partMax=Q.level>=2?1:.5; Q.mcRes=Q.level>=3?44:Q.level>=2?40:Q.level>=1?32:26; 
  const ms=Q.level>=1?1024:512; Q.shadowEvery=Q.level>=1?1:2; // orden: resolución → bloom → partículas → MarchingCubes → sombras
  if(sun.shadow.mapSize.x!==ms){ sun.shadow.mapSize.set(ms,ms); if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } }
  renderer.transmissionResolutionScale=Q.level>=5?.6:.45; }
// promedio de 1 s: si pasa de 18 ms baja un nivel (resolución → bloom → partículas → sombras); si sobra, sube de a poco
function qualityFrame(dtR,work){ if(Q.skip>0){ Q.t+=dtR; if(Q.t>1.5){ Q.skip--; Q.t=0; } return; } Q.acc+=dtR; Q.cpu+=work; Q.n++; Q.t+=dtR;
  if(Q.t<1) return; const avg=Q.acc/Q.n*1000; Q.fps=Q.n/Q.t; Q.ms=avg; Q.cpuMs=Q.cpu/Q.n; Q.acc=Q.cpu=Q.n=Q.t=0;
  if(avg>18&&Q.level>0){ Q.level--; Q.good=0; applyQuality(); }
  else if(avg<12.5){ if(++Q.good>=3&&Q.level<Q.max){ Q.level++; Q.good=0; applyQuality(); } } else Q.good=0; }
function onResize(){ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight,false); if(composer) composer.setSize(innerWidth,innerHeight); }
addEventListener('resize',onResize);
// overlay de depuración (tocar 5 veces el título)
const DBG={on:false,t:0,taps:0,tt:0};
function dbgFrame(dt){ if(!DBG.on) return; DBG.t+=dt; if(DBG.t<.5) return; DBG.t=0; const inf=renderer.info.render; let act=0,zz=0; for(const b of bodies){ if(b.asleep) zz++; else if(b.state!=='gone') act++; }
  $('dbg').textContent=`${Q.fps.toFixed(0)} fps · ${Q.ms.toFixed(1)} ms (cpu ${Q.cpuMs.toFixed(1)})\ndraw calls ${inf.calls} · tris ${(inf.triangles/1000).toFixed(0)}k\ncuerpos ${act} activos · ${zz} dormidos\nescombros ${DEB.length} · gotas ${DROPS.length} · chispas ${SP.n}\ncalidad ${Q.level}/${Q.max} · res ${curPR()} · bloom ${bloom.enabled?'sí':'no'}\nvoces ${AU.voices}
${volLine()}
máquina ${machPhase()}`; }
function volLine(){ const sv=sceneVol(),jv=jarTotal(),f=v=>v.toFixed(3); const d=VOL.made-(sv+jv+VOL.drained); return `vol escena ${f(sv)} + frasco ${f(jv)} + drenado ${f(VOL.drained)} = ${f(sv+jv+VOL.drained)}
creado ${f(VOL.made)} · Δ ${f(-d)}${Math.abs(d)>.01?'  ⚠ se perdió materia':''}`; }
