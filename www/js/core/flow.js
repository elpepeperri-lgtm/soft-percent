'use strict';
/* ====================== flujo de caídas ====================== */
let cur=null; const next={t:.5};
const sizeScale=()=>.72+S.size/100*.66;
function spawn(release=false){ const k=S.shape,mi=S.mat,sc=sizeScale(); const mch=machine; let soft;
  if(ZEN.on){ soft=rnd(0,1); if(Math.random()<.12) soft=0; if(Math.random()<.15) soft=1; }
  if(mch.rebuild&&mch.key!==k+'_'+sc.toFixed(3)) mch.rebuild(k,sc);
  const sp=mch.spawn||{x:0,z:0,vx:0,vz:0}; const b=new Soft(ZEN.on?Math.floor(Math.random()*7):k,ZEN.on?Math.floor(Math.random()*MATS.length):mi,sc,{x:sp.x,y:6.25,z:sp.z},{rot:(mch.lock&&needsFlat(k))?ROT_FLAT:null,soft});
  if(ZEN.on&&mch.rebuild&&mch.key!==b.k+'_'+sc.toFixed(3)){ mch.rebuild(b.k,sc); }
  b.holdT=release?.2:(S.auto||ZEN.on?.5:1e9); b.spawnV=sp; bodies.push(b); VOL.made+=bodyVol(b); cur=b; enforceLimit(); return b; }
function releaseCur(){ if(!cur||cur.state!=='hold') return; const sp=cur.spawnV||{}; cur.release(-1.1,sp.vz||0,sp.vx||0); REC.start(); AU.tone({f0:220,f1:160,dur:.12,gain:.08}); }
function flowFrame(dt){
  if(cur&&cur.state==='free'){ cur.freeT+=dt; if(cur.speed()<.12) cur.lowT+=dt; else cur.lowT=0;
    const pressing=machine.hd&&machine.hd.st!=='idle'&&machine.target===cur;
    if(!pressing&&(cur.freeT>8||cur.lowT>1.6)){ cur.toy=true; cur=null; next.t=.35; } }
  if(!cur){ next.t-=dt; if(next.t<=0){ spawn(); } }
  else if(cur.state==='hold'){ cur.t+=dt; if(cur.t>=cur.holdT) releaseCur(); } }
