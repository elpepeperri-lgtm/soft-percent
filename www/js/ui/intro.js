'use strict';
/* ====================== intro: título de gelatina ====================== */
const letters=[...document.querySelectorAll('#logo span')].map((el,i)=>({el,sx:1,sy:1,vx:0,vy:0,ph:i*.7}));
function introFrame(dt){ const t=performance.now()/1000; for(const L of letters){ L.vx+=((1-L.sx)*420-L.vx*9)*dt; L.vy+=((1-L.sy)*420-L.vy*9)*dt; L.sx+=L.vx*dt; L.sy+=L.vy*dt;
  const br=Math.sin(t*2.2+L.ph)*.025; L.el.style.transform=`scale(${(L.sx+br).toFixed(3)},${(L.sy-br).toFixed(3)})`; } }
letters.forEach(L=>L.el.addEventListener('pointerdown',e=>{ e.stopPropagation(); AU.init(); L.vx+=7; L.vy-=9; AU.squelch(.5,.8,MATS[1],0,5); AU.boop(0,.15); H.medium(); setTimeout(start,550); }));
$('intro').addEventListener('pointerdown',()=>{ AU.init(); letters.forEach((L,i)=>{ L.vx+=4+i; L.vy-=6; }); AU.squelch(.6,.9,MATS[1],0,8); AU.plop(0); H.medium(); start(); });
function start(){ if(started) return; started=true; $('intro').classList.add('gone'); setTimeout(()=>$('intro').remove(),700); next.t=.35; }
document.addEventListener('visibilitychange',()=>{ if(!AU.c) return; if(document.hidden) AU.c.suspend(); else AU.c.resume(); });
document.addEventListener('gesturestart',e=>e.preventDefault());
for(const ev of ['touchend','pointerup','click']) document.addEventListener(ev,()=>AU.init(),{passive:true});
