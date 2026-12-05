'use strict';
/* ====================== arranque ====================== */
$('title').addEventListener('pointerdown',()=>{ const t=performance.now(); if(t-DBG.tt>1500) DBG.taps=0; DBG.tt=t; if(++DBG.taps>=5){ DBG.taps=0; DBG.on=!DBG.on; $('dbg').classList.toggle('hide',!DBG.on); } });
updLabels(); for(const m of MACH) if(!m.grp) buildMachine(m); setMachine(S.machine); buildPost(); applyQuality(); onResize();
renderer.setAnimationLoop(frame); warmup();
window.__soft={TCH,pickNear,applyQuality,S,bodies,DEB,DROPS,SP,setMachine,spawn,releaseCur,REC,REPLAY,Q,WET,DBG,AU,get cur(){return cur},start,setSoft,sl,machine:()=>machine,post:()=>({bloom,bokeh,renderPass,outPass,composer,renderer,scene,camera,sun,M})};
