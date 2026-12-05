'use strict';
registerMachine({ name:'Embudo espiral', assist:true,
  build(){ const pts=[[.34,.95],[.34,1.55],[1.5,3.0]],T=.16; mcol(cFunnel(pts.map(p=>[p[0]+T+.04,p[1]+(p[1]>2?.04:0)]),T,{tag:'funnel',fr:.12}));
    const prof=[]; for(const p of pts) prof.push(new THREE.Vector2(p[0]-.05,p[1])); for(let i=pts.length-1;i>=0;i--) prof.push(new THREE.Vector2(pts[i][0]+.07,pts[i][1]-.02)); prof.push(prof[0].clone());
    const fm=mm(new THREE.LatheGeometry(prof,80),M.glassD,0,0,0); fm.castShadow=false; fm.renderOrder=2;
    const hp=[]; for(let i=0;i<=260;i++){ const t=i/260,y=1.58+t*1.38,r=lerp(.36,1.47,t)-.03,a=t*2.75*TAU; hp.push(new V3(Math.cos(a)*r,y+.02,Math.sin(a)*r)); }
    mm(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp),300,.022,6),M.gold,0,0,0);
    mm(new THREE.TorusGeometry(1.52,.05,12,80),M.gold,0,3.0,0).rotation.x=Math.PI/2; mm(new THREE.TorusGeometry(.39,.04,10,40),M.gold,0,.97,0).rotation.x=Math.PI/2;
    for(let i=0;i<3;i++){ const a=i/3*TAU+.5; post(Math.cos(a)*1.25,Math.sin(a)*1.25,2.35,.05); }
    this.zone={x:0,y:1.45,z:0,hx:.6,hy:.6,hz:.6}; this.spawn={x:.3,z:-.1,vx:0,vz:2.1}; },
  force(b){ const r=Math.hypot(b.c[0],b.c[2]); if(b.c[1]<3.05&&b.c[1]>1.5&&r>.2){ const a=3.2; b.ax=-b.c[2]/r*a; b.az=b.c[0]/r*a; } else { b.ax=b.az=0; } },
  slow(b){ return inZone(b,this.zone)&&b.machTouch>0&&b.speed()>.2; } });
