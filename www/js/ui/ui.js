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
$('bDrop').addEventListener('click',()=>{ if(!started) return; if(cur&&cur.state==='hold') releaseCur(); else { const b=spawn(true); } });
$('bAuto').addEventListener('click',()=>{ S.auto=!S.auto; $('bAuto').classList.toggle('on',S.auto); save(); toast(S.auto?'Caída automática':'Caída manual: usa SOLTAR'); if(cur&&cur.state==='hold') cur.holdT=S.auto?cur.t+.6:1e9; });
$('mPrev').addEventListener('click',()=>setMachine(S.machine-1)); $('mNext').addEventListener('click',()=>setMachine(S.machine+1)); $('mName').addEventListener('click',()=>setMachine(S.machine+1));
$('mVar').addEventListener('click',()=>{ S.mold=(S.mold+1)%MOLDS.length; clearMachine(); disposeMachine(MACH[S.machine]); setMachine(S.machine); });
function closePopups(){ $('pick').classList.add('hide'); $('menu').classList.remove('open'); $('labSheet').classList.remove('open'); }
function openPick(kind){ const p=$('pick'); if(!p.classList.contains('hide')&&p.dataset.k===kind){ p.classList.add('hide'); return; } p.dataset.k=kind; p.innerHTML='';
  const items=kind==='obj'?SHAPES.map((n,i)=>({n,i})):MATS.map((m,i)=>({n:m.name,i,sw:m.sw}));
  for(const it of items){ const b=document.createElement('button'); b.className='chip sq'+((kind==='obj'?S.shape:S.mat)===it.i?' sel':''); b.innerHTML=(it.sw?`<span class="dot" style="background:${it.sw}"></span>`:'')+it.n;
    b.addEventListener('click',()=>{ if(kind==='obj'){ S.shape=it.i; } else { S.mat=it.i; } updLabels(); save(); p.classList.add('hide'); if(cur&&cur.state==='hold'){ cur.dispose(); next.t=.15; } }); squish(b); p.appendChild(b); }
  p.classList.remove('hide'); $('menu').classList.remove('open'); }
$('bObj').addEventListener('click',()=>openPick('obj')); $('bMat').addEventListener('click',()=>openPick('mat'));
function updLabels(){ $('lObj').textContent=SHAPES[S.shape]; $('lMat').textContent=MATS[S.mat].short; $('bAuto').classList.toggle('on',S.auto); $('pct').textContent=S.soft+'%'; }
$('menuBtn').addEventListener('click',e=>{ e.stopPropagation(); $('pick').classList.add('hide'); $('menu').classList.toggle('open'); });
$('mZen').addEventListener('click',()=>{ closePopups(); ZEN.enter(); });
$('mRep').addEventListener('click',()=>{ closePopups(); REPLAY.start(); });
$('mRec').addEventListener('click',()=>{ closePopups(); CLIP.on?CLIP.stop():CLIP.start(); });
$('recDot').addEventListener('click',()=>CLIP.stop());
$('mClean').addEventListener('click',()=>{ closePopups(); WET.clearAll=true; clearDebris(); clearDrops(); while(ROPES.length) ROPES[0].dispose(); clearStrands(); wakeAll(); for(const b of bodies) if(b.toy) b.state='dying'; AU.ragStart(); AU.ragSet(.8); setTimeout(()=>AU.ragStop(),350); toast('Limpio ✦'); });
const TILT={on:false,x:0,z:0};
if(typeof DeviceOrientationEvent==='undefined') $('mTilt').classList.add('hide');
$('mTilt').addEventListener('click',async()=>{ closePopups(); if(TILT.on){ TILT.on=false; wakeAll(); $('mTilt').textContent='Inclinar el celular'; toast('Gravedad normal'); return; }
  wakeAll(); const go=()=>{ if(!TILT.lis){ TILT.lis=true; addEventListener('deviceorientation',e=>{ if(e.gamma==null) return; TILT.x=clamp(Math.sin((e.gamma||0)*Math.PI/180),-.6,.6); TILT.z=clamp(Math.sin(((e.beta||55)-55)*Math.PI/180),-.5,.5)*.6; }); }
    TILT.on=true; $('mTilt').textContent='Desactivar inclinación'; toast('Inclina el celular'); };
  try{ if(typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function'){ const r=await DeviceMotionEvent.requestPermission(); if(r!=='granted'){ toast('Permiso de movimiento denegado'); return; } }
    else if(typeof DeviceOrientationEvent.requestPermission==='function'){ const r=await DeviceOrientationEvent.requestPermission(); if(r!=='granted'){ toast('Permiso denegado'); return; } } go(); }catch(e){ toast('No se pudo activar el giroscopio'); } });
// laboratorio
const LAB=[['elast','Elasticidad'],['stick','Pegajosidad'],['visc','Viscosidad'],['weight','Peso'],['size','Tamaño'],['vol','Volumen'],['wet','Humedad']];
{ const g=$('labGrid'); for(const [k,n] of LAB){ const l=document.createElement('span'); l.textContent=n; const r=document.createElement('input'); r.type='range'; r.min=0; r.max=100; r.value=S[k]; r.id='r_'+k; const o=document.createElement('output'); o.textContent=S[k];
    let lastV=S[k]; r.addEventListener('pointerdown',()=>{AU.init(); H.selStart();}); r.addEventListener('pointerup',()=>H.selEnd());
    r.addEventListener('input',()=>{ const v=+r.value; S[k]=v; o.textContent=v; if(v!==lastV){ if(v%25===0){ H.medium(); AU.tick(true);} else { H.sel(); if(AU.thr('lt',50)) AU.tick(false);} lastV=v; }
      if(k==='vol'&&AU.out) AU.out.gain.setTargetAtTime(v/100,AU.now(),.05); if(k==='wet') AU.updWet(); save(); });
    g.append(l,r,o); } }
function refreshLab(){ for(const [k] of LAB){ const r=$('r_'+k); r.value=S[k]; r.nextSibling.textContent=S[k]; } document.querySelectorAll('#ambSeg button').forEach(b=>b.classList.toggle('sel',+b.dataset.v===S.amb)); }
document.querySelectorAll('#ambSeg button').forEach(b=>{ squish(b); b.addEventListener('click',()=>{ AU.init(); AU.setAmb(+b.dataset.v); save(); refreshLab(); }); });
$('bLab').addEventListener('click',()=>{ refreshLab(); $('pick').classList.add('hide'); $('menu').classList.remove('open'); $('labSheet').classList.toggle('open'); });
$('labClose').addEventListener('click',()=>$('labSheet').classList.remove('open'));
$('surprise').addEventListener('click',()=>{ for(const k of ['elast','stick','visc','weight','size']) S[k]=Math.round(rnd(5,95)); setSoft([0,10,25,40,50,60,75,90,100][Math.floor(Math.random()*9)],true);
  S.mat=Math.floor(Math.random()*MATS.length); S.shape=Math.floor(Math.random()*SHAPES.length); refreshLab(); updLabels(); save(); H.burst(4,40); AU.tinkle(6,0,.7); kick($('surprise'),.4,-.5);
  if(cur&&cur.state==='hold'){ cur.dispose(); next.t=.1; } toast('✦ '+MATS[S.mat].name+' · '+SHAPES[S.shape]); });
