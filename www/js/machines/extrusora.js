'use strict';
registerMachine({ name:'Extrusora', variants:true,
  build(){ const inner=.6,t=.08,y0=1.32,y1=2.75,mid=(y0+y1)/2,hh=(y1-y0)/2;
    for(const s of [-1,1]){ mm(new THREE.BoxGeometry(t*2,hh*2,(inner+t*2)*2),M.marble,s*(inner+t),mid,0); mcol(cBox(s*(inner+t),mid,0,t,hh,inner+t*2,.03,{tag:'wall'}));
      const fw=mm(new THREE.BoxGeometry(inner*2,hh*2,t*2),s>0?M.glass:M.marble,0,mid,s*(inner+t)); if(s>0){ fw.castShadow=false; fw.renderOrder=2; for(const ex of [-1,1]) mm(new THREE.BoxGeometry(.05,hh*2,.05),M.gold,ex*(inner+t),mid,inner+t*2); } mcol(cBox(0,mid,s*(inner+t),inner,hh,t,.03,{tag:'wall'})); }
    mm(new THREE.BoxGeometry((inner+t*2)*2+.04,.06,(inner+t*2)*2+.04),M.gold,0,y1+.02,0);
    this.prof=MOLDP[S.mold]; const polar=profToPolar(this.prof,1,0);
    const sh=new THREE.Shape(); const W=inner+t*2; sh.moveTo(-W,-W); sh.lineTo(W,-W); sh.lineTo(W,W); sh.lineTo(-W,W); sh.lineTo(-W,-W);
    const hp=new THREE.Path(); for(let i=0;i<this.prof.length/2;i++){ const x=this.prof[2*i],y=this.prof[2*i+1]; if(i===0) hp.moveTo(x,y); else hp.lineTo(x,y); } hp.closePath(); sh.holes.push(hp);
    const pl=mm(new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:false,curveSegments:4}),M.gold,0,y0-.12,0); pl.rotation.x=-Math.PI/2;
    mcol(cPlate(0,y0-.06,0,W,.06,W,[{x:0,z:0,prof:polar}],{tag:'mold',fr:1}));
    for(const sx of [-1,1]) for(const sz of [-1,1]) post(sx*(W-.06),sz*(W-.06),y0-.12,.06);
    mkLid(this); this.hd=mkHead(.55,.14,.55,2.95); this.hd.set(2.95,-1.95,1); this.nozzle=new V3(0,y0-.16,0); this.y0=y0; this.zone={x:0,y:2,z:0,hx:.7,hy:.9,hz:.7}; this.rope=null; },
  update(h){ lidCycle(this,h,2.4); const hd=this.hd; hd.t+=h; let y=hd.y,z=hd.z;
    if(hd.st==='idle'){ const b=cur&&cur.state==='free'?cur:null; if(b&&Math.abs(b.c[0])<.62&&Math.abs(b.c[2])<.62&&b.c[1]<2.9&&b.speed()<.7){ this.settle=(this.settle||0)+h; if(this.settle>.3){hd.st='in';hd.t=0;this.target=b;this.settle=0;} } else this.settle=0; }
    else if(hd.st==='in'){ z=lerp(-1.95,0,easeIO(Math.min(1,hd.t/.45))); if(hd.t>=.45){hd.st='down';hd.t=0;AU.hum(true);} }
    else if(hd.st==='down'){ const b=this.target; if(!b||b.state!=='free'){ hd.st='up'; AU.hum(false); }
      else { if(b.P&&b.P.rigid&&b.headT){ shatter(b); hd.st='up'; AU.hum(false); }
        else { const s=b.P.s, yb=this.y0+.12+hd.hy; y=Math.max(yb,y-lerp(.16,.5,s)*h); // el pistón baja parejo; lo firme opone más resistencia
          const Vc=1.44*Math.max(0,(y-hd.hy)-this.y0), Vb=b.V0*b.sc**3; // cámara de 1,2 × 1,2: cuando ya no cabe, sale por la boquilla
          if(Vc<Vb*1.5||y<=yb+1e-4){ const sc0=b.sc; b.sc=Math.max(.2,Math.min(b.sc,Math.cbrt(Vc/1.5/b.V0))); if(y<=yb+1e-4) b.sc=Math.max(.2,b.sc-.3*h); const dV=b.V0*(sc0**3-b.sc**3);
            if(!this.rope||!this.rope.pin){ this.rope=getRope(b.mi,S.mold); this.rope.soft(s); }
            const A=.75*Math.PI*.12*.12; this.rope.feed+=dV/A; while(this.rope.feed>RSP){ this.rope.feed-=RSP; if(this.rope.N>=this.rope.brkN||!this.rope.insert(this.nozzle.x,this.nozzle.y,this.nozzle.z)){ this.rope.pin=false; if(AU.thr('snap',120)){ AU.thwip(0); H.light(); } break; } }
            if(this.rope.N>1){ this.rope.o[4]=this.rope.x[4]+.006; }
            if(AU.thr('ext',90)){ H.light(); AU.squelch(.35,.8,b.m,0,2); }
            if(b.sc<=.2+1e-4){ AU.plop(0); H.medium(); sparks(0,this.nozzle.y,0,8,1.2); b.dispose(); if(this.rope) this.rope.pin=false; hd.st='up'; AU.hum(false); next.t=.8; this.ot=0; } } } } }
    else if(hd.st==='up'){ y=Math.min(2.95,y+1.6*h); if(y>=2.95){hd.st='out';hd.t=0;} }
    else if(hd.st==='out'){ z=lerp(0,-1.95,easeIO(Math.min(1,hd.t/.45))); if(hd.t>=.45){hd.st='idle';hd.t=0;} }
    hd.set(y,z,h); },
  slow(b){ return this.hd.st==='down'&&b===this.target&&b.sc<.97&&b.sc>.82; } });
