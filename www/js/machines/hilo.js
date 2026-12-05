'use strict';
registerMachine({ name:'Hilo cortador',
  // un alambre tenso baja y parte el objeto en dos. Lo firme se resiste y se marca antes de partirse; lo líquido se vuelve a unir.
  build(){ const H=2.75; this.top=H-.2; this.board=.22; this.ws='idle'; this.wy=this.top; this.t=0;
    mm(new THREE.BoxGeometry(2.4,this.board,1.4),M.marbleTop,0,this.board/2,0); mm(new THREE.BoxGeometry(2.46,.04,1.46),M.gold,0,.02,0); const lip=(w,d)=>{ const y=this.board+.07; for(const k of [-1,1]){ mm(new THREE.BoxGeometry(w+.1,.14,.05),M.gold,0,y,k*(d/2+.025)); mcol(cBox(0,y,k*(d/2+.025),w/2+.05,.07,.025,.012,{tag:'lip',fr:.8})); mm(new THREE.BoxGeometry(.05,.14,d),M.gold,k*(w/2+.025),y,0); mcol(cBox(k*(w/2+.025),y,0,.025,.07,d/2,.012,{tag:'lip',fr:.8})); } }; lip(2.4,1.4);
    mcol(cBox(0,this.board/2,0,1.2,this.board/2,.7,.02,{tag:'board',fr:1.3})); aoSpot(0,0,2,.3);
    for(const sx of [-1.3,1.3]){ mm(new THREE.CylinderGeometry(.065,.065,H,28),M.gold,sx,H/2,0); mm(new THREE.SphereGeometry(.1,24,16),M.gold,sx,H,0); mm(new THREE.CylinderGeometry(.13,.15,.08,28),M.gold,sx,this.board+.04,0); mcol(cCapsule(sx,0,0,sx,H,0,.065,{tag:'post',fr:.6})); }
    const g=new THREE.Group(); MG.add(g); this.wg=g;
    const w=this.wire=mm(new THREE.CylinderGeometry(.011,.011,2.6,8,48),M.goldDk,0,0,0,g); w.rotation.z=Math.PI/2; w.userData.noMerge=true; this.wb=Float32Array.from(w.geometry.attributes.position.array); this.bend=0; this.bx=0; this.push=0;
    for(const sx of [-1.3,1.3]){ mm(new THREE.BoxGeometry(.22,.16,.22),M.gold,sx,0,0,g); mm(new THREE.CylinderGeometry(.035,.035,.34,16),M.goldDk,sx*1.12,0,0,g).rotation.z=Math.PI/2; }
    mergeStatic(g);
    this.wc=mcol(cBox(0,this.wy,0,1.25,.014,.014,.014,{tag:'wire',fr:.15}));
    this.zone={x:0,y:.7,z:0,hx:1.1,hy:.7,hz:.7}; this.setW(this.top,1); this.wc.on=false; },
  bendW(h,tgt,xc){ this.bend+=(tgt-this.bend)*Math.min(1,h*(tgt?10:22)); this.bx=xc; if(Math.abs(this.bend)<1e-4&&!this.bent) return; this.bent=Math.abs(this.bend)>=1e-4; // el alambre se curva dentro del objeto
    const a=this.wire.geometry.attributes.position,p=a.array,B=this.wb; for(let i=0;i<p.length;i+=3){ const wx=-B[i+1],u=(wx-xc)/1.25; p[i]=B[i]+this.bend*Math.max(0,1-u*u); } a.needsUpdate=true; },
  onTouch(type,dx,dy){ if(this.ws==='down'){ if(dy>0) this.push=Math.min(.5,this.push+dy*.004); return true; }
    if(this.ws==='idle'&&dy>3){ for(const o of bodies) if(o.state==='free'&&!o.done&&o.c[1]<this.board+1.2&&Math.abs(o.c[0])<1&&Math.abs(o.c[2])<.6&&o.speed()<.8){ this.ws='down'; this.t=0; this.target=o; this.wc.on=true; this.push=0; AU.tone({type:'triangle',f0:520,f1:380,dur:.12,gain:.08}); return true; } } return false; }, // deslizar hacia abajo: el dedo baja el alambre (y vuelve a cortar los trozos)
  setW(y,h){ this.wc.vy=(y-this.wy)/h; this.wy=y; this.wc.cy=y; this.wc.upd(); this.wg.position.y=y; },
  reset(){ this.ws='idle'; this.t=0; this.target=null; this.wc.on=false; this.setW(this.top,1); },
  busy(){ return this.ws!=='idle'; },
  update(h){ this.t+=h; let y=this.wy; const b=this.target;
    if(this.ws==='idle'){ const c=cur&&cur.state==='free'&&!cur.done?cur:null; if(c&&c.c[1]<this.board+1.2&&Math.abs(c.c[0])<1&&Math.abs(c.c[2])<.6&&c.speed()<.4){ this.settle=(this.settle||0)+h; if(this.settle>.35){ this.ws='down'; this.t=0; this.target=c; this.settle=0; this.wc.on=true; AU.tone({type:'triangle',f0:520,f1:380,dur:.12,gain:.08}); } } else this.settle=0; }
    else if(this.ws==='down'){
      if(!b||b.state!=='free'){ this.ws='up'; }
      else { let top=-1e9,bt=1e9; for(let i=0;i<b.n;i++){ const py=b.x[3*i+1]; if(py>top) top=py; if(py<bt) bt=py; } const s=b.P.s;
        if(b.P.rigid){ y-=.9*h; if(y<top+.02){ shatter(b,.5); this.ws='up'; } }
        else { const inside=y<top, pp=Math.min(this.push,1.2*h); this.push-=pp; y-=(inside?lerp(.16,.7,s):1.1)*h+pp*(inside?lerp(.4,1,s):1); this.bendW(h,inside?lerp(.17,.04,s):0,b.c[0]); // lo firme frena el alambre y lo curva más
          if(inside){ this.wc.on=false; const cz=b.c[2],k=(1-s*.6)*.5*h*6;
            for(let i=0;i<b.n;i++){ const i3=3*i,dz=b.x[i3+2]-cz,ad=Math.abs(dz); if(ad<.12&&b.x[i3+1]>y-.04){ b.x[i3+2]+=(dz>=0?1:-1)*(.12-ad)*k; b.x[i3+1]-=(.12-ad)*k*.5; } }
            if(AU.thr('wire',140)){ AU.squelch(.18,s,b.m,screenPan(0,y,cz),1); H.light(); } b.wake();
            if(y<bt+.05){ if(s>.85){ for(let k2=0;k2<5;k2++) spawnDrop(rnd(-.4,.4)+b.c[0],y+.04,cz,0,0,0,rnd(.02,.035)*b.scale,b.mi,true,0,1,0,b); AU.bubble(0,.15); this.ws='up'; }
              else { const hv=cutBody(b,{x:0,y:0,z:1},{x:0,y:y,z:cz},.45,.05); if(Array.isArray(hv)) for(const o of hv) o.done=true; AU.thwip(screenPan(b.c[0],y,cz)); H.medium(); this.twang(1); this.ws='rest'; this.t=0; } } } }
        if(y<=this.board+.03){ y=this.board+.03; this.ws='rest'; this.t=0; this.twang(.6); } } }
    else if(this.ws==='rest'){ if(this.t>.4){ this.ws='up'; } }
    else if(this.ws==='up'){ y=Math.min(this.top,y+1.3*h); if(y>=this.top){ this.ws='idle'; this.wc.on=false; this.target=null; if(cur&&cur.state==='free'){ cur.toy=true; cur=null; next.t=.6; } } }
    if(this.ws!=='down') this.bendW(h,0,this.bx); this.vibW(h); this.setW(y,h); },
  // el alambre queda vibrando como cuerda de guitarra (onda estacionaria que se apaga) con un "twang"
  twang(k){ this.vib=Math.max(this.vib||0,k); this.vt=0; AU.tone({type:'sawtooth',f0:233,f1:229,dur:.8,gain:.045*k}); AU.tone({f0:466,f1:461,dur:1,gain:.04*k}); AU.tone({f0:699,f1:694,dur:.6,gain:.02*k}); H.light(); },
  vibW(h){ if(!(this.vib>0)) return; this.vib*=Math.exp(-h*3.2); this.vt+=h; const a=this.wire.geometry.attributes.position,p=a.array,B=this.wb,amp=this.vib>.003?.032*this.vib*Math.sin(this.vt*88):0;
    for(let i=0;i<p.length;i+=3){ const u=B[i+1]/1.3; p[i+2]=B[i+2]+amp*Math.cos(u*Math.PI/2); } a.needsUpdate=true; if(this.vib<=.003) this.vib=0; },
  slow(b){ return false; } });
