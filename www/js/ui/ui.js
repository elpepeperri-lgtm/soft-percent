'use strict';
/* ====================== interfaz squishy ====================== */
const SQ=new Set();
function squish(el,snd=true){ el._s={sx:1,sy:1,vx:0,vy:0,tx:1,ty:1}; const dn=()=>{ el._s.tx=1.1; el._s.ty=.84; SQ.add(el); AU.init(); if(snd) AU.blip(); H.light(); };
  const up=()=>{ if(el._s.tx===1) return; el._s.tx=1; el._s.ty=1; el._s.vx+=1.2; el._s.vy-=1.6; SQ.add(el); };
  el.addEventListener('pointerdown',dn); el.addEventListener('pointerup',up); el.addEventListener('pointerleave',up); el.addEventListener('pointercancel',up); }
function kick(el,ax=.25,ay=-.3){ if(!el._s) el._s={sx:1,sy:1,vx:0,vy:0,tx:1,ty:1}; el._s.vx+=ax*10; el._s.vy+=ay*10; SQ.add(el); }
function stepSquish(dt){ dt=Math.min(dt,1/30); for(const el of SQ){ const s=el._s,k=560,d=17; s.vx+=((s.tx-s.sx)*k-s.vx*d)*dt; s.vy+=((s.ty-s.sy)*k-s.vy*d)*dt; s.sx+=s.vx*dt; s.sy+=s.vy*dt;
  el.style.transform=`scale(${s.sx.toFixed(4)},${s.sy.toFixed(4)})`; if(Math.abs(s.vx)+Math.abs(s.vy)<.002&&Math.abs(s.tx-s.sx)+Math.abs(s.ty-s.sy)<.001){ el.style.transform=s.tx===1?'':el.style.transform; SQ.delete(el); } } }
document.querySelectorAll('.sq').forEach(el=>squish(el));
function toast(t){ const el=$('toast'); el.textContent=t; el.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('show'),1900); }
// slider principal 0–100 con detents
const sl={el:$('slider'),thumb:$('thumb'),fill:$('fill'),drag:false,v:S.soft,vel:0,sx:1,sy:1,svx:0,svy:0,lastX:0,pend:null};
const DETS=[0,25,50,75,100];
(()=>{ const tr=$('track'); for(const p of [25,50,75]){ const t=document.createElement('div'); t.className='tk'; t.style.left=p+'%'; tr.appendChild(t); } })();
function setSoft(v,fromUser){ v=clamp(Math.round(v),0,100); if(v===S.soft) return; const old=S.soft; S.soft=v; $('pct').textContent=v+'%';
  if(fromUser){ let det=-1; for(let i=0;i<5;i++){ const d=DETS[i]; if((old<d&&v>=d)||(old>d&&v<=d)) det=d; } // topes fuertes en 0/25/50/75/100 aunque el dedo los salte
    if(det>=0){ H.imp(det===0||det===100?'HEAVY':'MEDIUM',true); AU.tick(true); kick($('title'),.18,-.22); }
    else { H.sel(); if(AU.thr('tick',50)) AU.tick(false); } }
  save(); }
function sliderPos(){ const r=$('track').getBoundingClientRect(); return r; }
function slFrom(e){ const r=sliderPos(); return (e.clientX-r.left)/r.width*100; }
sl.el.addEventListener('pointerdown',e=>{ AU.init(); sl.drag=true; try{sl.el.setPointerCapture(e.pointerId);}catch(_){} H.selStart(); sl.lastX=e.clientX; sl.pend=slFrom(e); sl.svy-=6; sl.svx+=4; });
sl.el.addEventListener('pointermove',e=>{ if(!sl.drag) return; sl.vel=e.clientX-sl.lastX; sl.lastX=e.clientX; sl.pend=slFrom(e); }); // solo guarda el valor: se aplica en el frame
const slUp=()=>{ if(!sl.drag) return; sl.drag=false; H.selEnd(); sl.svx-=3; sl.svy+=5; }; sl.el.addEventListener('pointerup',slUp); sl.el.addEventListener('pointercancel',slUp);
function stepUI(dt){ dt=Math.min(dt,1/30); sl.v+=(S.soft-sl.v)*(1-Math.exp(-dt*28)); const tx=1+clamp(Math.abs(sl.vel)*.02,0,.5)*(sl.drag?1:0); sl.vel*=.8;
  sl.svx+=((tx-sl.sx)*500-sl.svx*16)*dt; sl.svy+=((1/tx-sl.sy)*500-sl.svy*16)*dt; sl.sx+=sl.svx*dt; sl.sy+=sl.svy*dt;
  const r=$('track'); sl.thumb.style.left=`calc(4px + (100% - 8px) * ${sl.v/100})`; sl.thumb.style.transform=`scale(${(sl.sx*(sl.drag?1.12:1)).toFixed(3)},${(sl.sy*(sl.drag?.92:1)).toFixed(3)})`; sl.fill.style.width=sl.v+'%';
  if(!started) introFrame(dt); }
// botones
function dropNow(){ if(!started) return; if(cur&&cur.state==='hold') releaseCur(); else spawn(true); }
$('bDrop').addEventListener('click',dropNow);
$('bAuto').addEventListener('click',()=>{ S.auto=!S.auto; $('bAuto').classList.toggle('on',S.auto); save(); toast(S.auto?'∞ Caída automática':'Caída manual: SOLTAR'); if(cur&&cur.state==='hold') cur.holdT=S.auto?cur.t+.6:1e9; });
function setMold(i){ S.mold=i; clearMachine(); disposeMachine(MACH[S.machine]); setMachine(S.machine); }
$('mVar').addEventListener('click',()=>setMold((S.mold+1)%MOLDS.length));
// hojas (una abierta a la vez; el velo de fondo las cierra)
const SHEETS=['matSheet','machSheet','menu','labSheet'];
function closePopups(){ for(const id of SHEETS) $(id).classList.remove('open'); $('scrim').classList.remove('on'); }
function openSheet(id){ const was=$(id).classList.contains('open'); closePopups(); if(was) return; AU.init();
  if(id==='matSheet') fillMat(); if(id==='machSheet') fillMach(); $(id).classList.add('open'); $('scrim').classList.add('on'); }
$('scrim').addEventListener('pointerdown',e=>{ e.preventDefault(); closePopups(); });
$('bMat').addEventListener('click',()=>openSheet('matSheet'));
$('bMach').addEventListener('click',()=>openSheet('machSheet'));
$('menuBtn').addEventListener('click',e=>{ e.stopPropagation(); openSheet('menu'); });
// tarjetas grandes con vista 3D
function card(html,fn){ const b=document.createElement('button'); b.className='card sq'; b.innerHTML=html; b.addEventListener('click',()=>{ fn(); H.medium(); AU.tick(true); }); squish(b); return b; }
function pic(src,sw){ return src?`<img src="${src}" alt="">`:`<i class="ico" style="background:radial-gradient(circle at 35% 30%,#fff,${sw||'#ddd'} 55%)"></i>`; }
function selCards(box,i){ [...$(box).children].forEach((c,k)=>c.classList.toggle('sel',k===i)); }
function newPick(){ updLabels(); save(); if(cur&&cur.state==='hold'){ cur.dispose(); next.t=.15; } }
function fillMat(){ const mc=$('matCards'),sc=$('shpCards');
  if(!mc.children.length||(PREV.ready&&!mc.dataset.p)){ buildPreviews(); mc.dataset.p=PREV.ready?1:''; mc.innerHTML=''; sc.innerHTML='';
    MATS.forEach((m,i)=>mc.appendChild(card(pic(PREV.mat[i],m.sw)+`<span>${m.short}</span>`,()=>{ S.mat=i; selCards('matCards',i); newPick(); })));
    SHAPES.forEach((n,k)=>sc.appendChild(card(pic(PREV.shp[k])+`<span>${n}</span>`,()=>{ S.shape=k; selCards('shpCards',k); newPick(); }))); }
  selCards('matCards',S.mat); selCards('shpCards',S.shape); }
function fillMach(){ const mc=$('machCards');
  if(!mc.children.length) MACH.forEach((m,i)=>mc.appendChild(card(`<div class="ico">${machIcon(m)}</div><span>${m.name}</span>`,()=>{ if(i!==S.machine) setMachine(i); fillMach(); })));
  selCards('machCards',S.machine); const mr=$('moldRow'); mr.classList.toggle('hide',!MACH[S.machine].variants);
  if(!mr.children.length) MOLDS.forEach((t,k)=>{ const b=document.createElement('button'); b.className='sq'; b.textContent=t; b.addEventListener('click',()=>{ H.medium(); AU.tick(true); setMold(k); fillMach(); }); squish(b); mr.appendChild(b); });
  [...mr.children].forEach((c,k)=>c.classList.toggle('sel',k===S.mold)); }
function updMachUI(){ $('machIco').innerHTML=machIcon(MACH[S.machine]); }
function updLabels(){ buildPreviews(); const i=$('matImg'); if(PREV.mat[S.mat]) i.src=PREV.mat[S.mat]; else { i.removeAttribute('src'); i.style.background=MATS[S.mat].sw; }
  $('shpBadge').innerHTML=PREV.shp[S.shape]?`<img src="${PREV.shp[S.shape]}" alt="">`:''; $('bAuto').classList.toggle('on',S.auto); $('pct').textContent=S.soft+'%'; }
// volumen
{ const v=$('volR'); v.value=S.vol; v.addEventListener('pointerdown',()=>AU.init()); v.addEventListener('input',()=>{ S.vol=+v.value; if(AU.out) AU.out.gain.setTargetAtTime(S.vol/100,AU.now(),.05); if(S.vol%25===0) H.medium(); else H.sel(); save(); }); }
$('mZen').addEventListener('click',()=>{ closePopups(); ZEN.enter(); });
$('mRep').addEventListener('click',()=>{ closePopups(); REPLAY.start(); });
$('mRec').addEventListener('click',()=>{ closePopups(); CLIP.on?CLIP.stop():CLIP.start(); });
$('recDot').addEventListener('click',()=>CLIP.stop());
$('mClean').addEventListener('click',()=>{ closePopups(); WET.clearAll=true; clearDebris(); clearDrops(); flClear(); while(ROPES.length) ROPES[0].dispose(); clearStrands(); wakeAll(); for(const b of bodies) if(b.toy) b.state='dying'; AU.ragStart(); AU.ragSet(.8); setTimeout(()=>AU.ragStop(),350); toast('Limpio ✦'); });
const TILT={on:false,x:0,z:0};
if(typeof DeviceOrientationEvent==='undefined') $('mTilt').classList.add('hide');
$('mTilt').addEventListener('click',async()=>{ closePopups(); if(TILT.on){ TILT.on=false; wakeAll(); $('mTilt').classList.remove('on'); toast('Gravedad normal'); return; }
  wakeAll(); const go=()=>{ if(!TILT.lis){ TILT.lis=true; addEventListener('deviceorientation',e=>{ if(e.gamma==null) return; TILT.x=clamp(Math.sin((e.gamma||0)*Math.PI/180),-.6,.6); TILT.z=clamp(Math.sin(((e.beta||55)-55)*Math.PI/180),-.5,.5)*.6; }); }
    TILT.on=true; $('mTilt').classList.add('on'); toast('Inclina el celular'); };
  try{ if(typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function'){ const r=await DeviceMotionEvent.requestPermission(); if(r!=='granted'){ toast('Permiso de movimiento denegado'); return; } }
    else if(typeof DeviceOrientationEvent.requestPermission==='function'){ const r=await DeviceOrientationEvent.requestPermission(); if(r!=='granted'){ toast('Permiso denegado'); return; } } go(); }catch(e){ toast('No se pudo activar el giroscopio'); } });
// laboratorio
const LAB=[['elast','Elasticidad'],['stick','Pegajosidad'],['visc','Viscosidad'],['weight','Peso'],['size','Tamaño'],['vol','Volumen'],['wet','Humedad']];
{ const g=$('labGrid'); for(const [k,n] of LAB){ const l=document.createElement('span'); l.textContent=n; const r=document.createElement('input'); r.type='range'; r.min=0; r.max=100; r.value=S[k]; r.id='r_'+k; const o=document.createElement('output'); o.textContent=S[k];
    let lastV=S[k]; r.addEventListener('pointerdown',()=>{AU.init(); H.selStart();}); r.addEventListener('pointerup',()=>H.selEnd());
    r.addEventListener('input',()=>{ const v=+r.value; S[k]=v; o.textContent=v; if(v!==lastV){ if(v%25===0){ H.medium(); AU.tick(true);} else { H.sel(); if(AU.thr('lt',50)) AU.tick(false);} lastV=v; }
      if(k==='vol'){ if(AU.out) AU.out.gain.setTargetAtTime(v/100,AU.now(),.05); $('volR').value=v; } if(k==='wet') AU.updWet(); save(); });
    g.append(l,r,o); } }
function refreshLab(){ for(const [k] of LAB){ const r=$('r_'+k); r.value=S[k]; r.nextSibling.textContent=S[k]; } document.querySelectorAll('#ambSeg button').forEach(b=>b.classList.toggle('sel',+b.dataset.v===S.amb)); }
document.querySelectorAll('#ambSeg button').forEach(b=>{ squish(b); b.addEventListener('click',()=>{ AU.init(); AU.setAmb(+b.dataset.v); save(); refreshLab(); }); });
$('bLab').addEventListener('click',()=>{ refreshLab(); openSheet('labSheet'); });
$('labClose').addEventListener('click',closePopups);
$('surprise').addEventListener('click',()=>{ for(const k of ['elast','stick','visc','weight','size']) S[k]=Math.round(rnd(5,95)); setSoft([0,10,25,40,50,60,75,90,100][Math.floor(Math.random()*9)],true);
  S.mat=Math.floor(Math.random()*MATS.length); S.shape=Math.floor(Math.random()*SHAPES.length); refreshLab(); updLabels(); save(); H.burst(4,40); AU.tinkle(6,0,.7); kick($('surprise'),.4,-.5);
  if(cur&&cur.state==='hold'){ cur.dispose(); next.t=.1; } toast('✦ '+MATS[S.mat].name+' · '+SHAPES[S.shape]); });
