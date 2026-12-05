'use strict';
function footprint(q,N=72){ const pr=new Float32Array(N); for(let i=0;i<q.length/3;i++){ const x=q[3*i],z=q[3*i+2],r=Math.hypot(x,z),a=Math.atan2(z,x); const k=Math.min(N-1,Math.floor((a+Math.PI)/TAU*N)); if(r>pr[k]) pr[k]=r; }
  for(let pass=0;pass<3;pass++) for(let k=0;k<N;k++) if(pr[k]===0) pr[k]=Math.max(pr[(k+N-1)%N],pr[(k+1)%N]);
  const out=new Float32Array(N); for(let k=0;k<N;k++) out[k]=Math.max(pr[k],pr[(k+1)%N]*.97,pr[(k+N-1)%N]*.97); return out; }
let machine=null;
// con el juego andando el cambio es físico (core/sweep.js); al arrancar o al cambiar de molde es inmediato
function setMachine(i,now=false){ if(!now&&started&&machine&&!REPLAY.on){ machineChange(i); return; } setMachineNow(i); }
function setMachineNow(i){ clearMachine(); S.machine=((i%MACH.length)+MACH.length)%MACH.length; machine=MACH[S.machine]; if(!machine.grp) buildMachine(machine);
  MG=machine.grp; MC=machine.cols; AOT=machine.ao; activeCols=machine.cols; for(const c of machine.cols) COL.push(c); machine.grp.visible=true; resetMachine(machine); wakeAll(); $('mName').textContent=machine.name; updMachUI();
  $('mVar').classList.toggle('hide',!machine.variants); $('mVar').textContent=MOLDS[S.mold]; for(let i=bodies.length-1;i>=0;i--){ const b=bodies[i]; if(b.state==='hold') retractHold(b); } if(cur&&cur.state!=='hold') cur=null; save(); next.t=.5; }
function wakeAll(){ for(const b of bodies) b.wake(); }
