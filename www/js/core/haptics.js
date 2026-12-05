'use strict';
/* ====================== háptica ====================== */
const CAP=window.Capacitor;
const NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform());
const HAP=(window.capacitorHaptics&&window.capacitorHaptics.Haptics)||(CAP&&CAP.Plugins&&CAP.Plugins.Haptics)||null;
const RANK={LIGHT:0,MEDIUM:1,HEAVY:2};
// háptica con presupuesto: máximo 1 llamada al bridge cada 60 ms; los golpes fuertes esperan su turno
const H={
  last:0,gap:60,pend:null,burstN:0,
  _do(style){ this.last=performance.now(); try{ if(NATIVE&&HAP) HAP.impact({style}); else if(navigator.vibrate) navigator.vibrate(style==='HEAVY'?28:style==='MEDIUM'?16:7);}catch(e){} },
  imp(style,force){ if(performance.now()-this.last<this.gap){ if(force&&(!this.pend||RANK[style]>RANK[this.pend])) this.pend=style; return; } this._do(style); },
  light(){this.imp('LIGHT')}, medium(){this.imp('MEDIUM')}, heavy(){this.imp('HEAVY',true)},
  selStart(){try{NATIVE&&HAP&&HAP.selectionStart()}catch(e){}},
  sel(){const t=performance.now(); if(t-this.last<this.gap) return; this.last=t; try{ if(NATIVE&&HAP) HAP.selectionChanged(); else if(navigator.vibrate) navigator.vibrate(2);}catch(e){}},
  selEnd(){try{NATIVE&&HAP&&HAP.selectionEnd()}catch(e){}},
  burst(n=6){ this.burstN=Math.max(this.burstN,Math.min(n,4)); },
  flush(){ if(performance.now()-this.last<this.gap) return; if(this.pend){ const s=this.pend; this.pend=null; this._do(s); } else if(this.burstN>0){ this.burstN--; this._do('LIGHT'); } }
};
