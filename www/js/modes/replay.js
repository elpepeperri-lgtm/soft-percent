'use strict';
/* ====================== repetición (búfer preasignado a 30 Hz, sin allocations) ====================== */
const REC_MAX=270,REC_B=3,REC_D=SHARD_MAX+CUBE_MAX;
const REC={frames:[],on:false,t:0,acc:0,count:0,meta:new Map(),
  init(){ for(let i=0;i<REC_MAX;i++) this.frames.push({t:0,nb:0,ids:new Int32Array(REC_B),x:new Float32Array(REC_B*MAXN*3),nd:0,dd:new Float32Array(REC_D*12)}); },
  start(){ this.on=true; this.t=0; this.acc=1; this.count=0; this.meta.clear(); },
  frame(simDt){ if(!this.on||REPLAY.on) return; this.t+=simDt; this.acc+=simDt; if(this.acc<1/30) return; this.acc=0;
    if(this.count>=REC_MAX||this.t>8.5){ this.on=false; return; }
    const F=this.frames[this.count++]; F.t=this.t; let nb=0;
    for(let j=0;j<bodies.length&&nb<REC_B;j++){ const b=bodies[j]; if(b.state!=='free'&&b.state!=='hold') continue; if(!this.meta.has(b.id)) this.meta.set(b.id,{T:b.T,mi:b.mi});
      F.ids[nb]=b.id; const o=nb*MAXN*3,x=b.x,n3=b.n*3,X=F.x; for(let k=0;k<n3;k++) X[o+k]=x[k]; nb++; }
    F.nb=nb; let nd=0; const dd=F.dd;
    for(let j=0;j<DEB.length&&nd<REC_D;j++){ const d=DEB[j]; if(d.dead) continue; const o=nd*12,cube=d.kind!=='shard',s=cube?d.r*2.1:d.r;
      dd[o]=cube?1:0; dd[o+1]=d.mi; dd[o+2]=d.x;dd[o+3]=d.y;dd[o+4]=d.z; dd[o+5]=d.qt.x;dd[o+6]=d.qt.y;dd[o+7]=d.qt.z;dd[o+8]=d.qt.w; dd[o+9]=s*(cube?1:d.sx); dd[o+10]=s*(cube?1:d.sy); dd[o+11]=s*(cube?1:d.sz); nd++; }
    F.nd=nd; if(this.count===21) $('mRep').disabled=false; } };
REC.init();
function ropesVis(on){ for(const r of RPOOL) r.mesh.visible=on&&r.used; }
const REPLAY={on:false,t:0,views:[],tmp:new Float32Array(MAXN*3),
  start(){ if(REC.count<20) return; REC.on=false; this.on=true; this.t=0; $('rp').classList.remove('hide'); $('hud').classList.add('off'); closePopups();
    for(const b of bodies) b.mesh.visible=false; ropesVis(false); AU.tone({f0:600,f1:300,dur:.25,gain:.08}); AU.tone({f0:300,f1:600,dur:.25,gain:.06,t:.2}); },
  stop(){ this.on=false; $('rp').classList.add('hide'); if(!ZEN.on) $('hud').classList.remove('off'); for(const b of bodies) b.mesh.visible=true; ropesVis(true); for(const v of this.views) v.hide(); },
  frame(dtR){ this.t+=dtR*.25; const F=REC.frames,N=REC.count,T=F[N-1].t; if(this.t>T+.4) this.t=0; let i=0; while(i<N-2&&F[i+1].t<this.t) i++;
    const A=F[i],B=F[Math.min(i+1,N-1)],u=clamp((this.t-A.t)/Math.max(1e-6,B.t-A.t),0,1),tmp=this.tmp;
    for(let j=0;j<REC_B;j++){ const v=this.views[j]; if(j>=A.nb){ v.hide(); continue; } const id=A.ids[j],meta=REC.meta.get(id); let jb=-1; for(let k=0;k<B.nb;k++) if(B.ids[k]===id){ jb=k; break; }
      const n3=meta.T.n*3,oa=j*MAXN*3,ob=jb>=0?jb*MAXN*3:oa,XA=A.x,XB=jb>=0?B.x:A.x; for(let k=0;k<n3;k++) tmp[k]=XA[oa+k]+(XB[ob+k]-XA[oa+k])*u;
      v.bind(meta.T,meta.mi); v.draw(tmp,.4); }
    let ns=0,nc=0; const dd=A.dd,ms=shardGeo.attributes.iMetal.array,mc=cubeGeo.attributes.iMetal.array;
    for(let j=0;j<A.nd;j++){ const o=j*12,m=MATS[dd[o+1]]; _v.set(dd[o+2],dd[o+3],dd[o+4]); _q.set(dd[o+5],dd[o+6],dd[o+7],dd[o+8]); _s.set(dd[o+9],dd[o+10],dd[o+11]); _m4.compose(_v,_q,_s);
      if(dd[o]){ if(nc<CUBE_MAX){ cubeIM.setMatrixAt(nc,_m4); cubeIM.setColorAt(nc,_c.set(m.color)); mc[nc]=m.metal?1:0; nc++; } }
      else if(ns<SHARD_MAX){ shardIM.setMatrixAt(ns,_m4); shardIM.setColorAt(ns,_c.set(m.glass?0xe8f6ff:m.color)); ms[ns]=m.metal?1:0; ns++; } }
    shardIM.count=ns; cubeIM.count=nc; imUpd(shardIM); imUpd(cubeIM); } };
for(let i=0;i<REC_B;i++) REPLAY.views.push(new View());
