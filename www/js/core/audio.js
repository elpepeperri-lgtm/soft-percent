'use strict';
/* ====================== audio procedural ====================== */
const WETMAT={snd:{wet:1,bright:.8,mass:1}};
const AU={
  c:null,last:{},voices:0,MAXV:8,
  get wet(){return S.wet/100},
  init(){
    if(this.c){ if(this.c.state!=='running') this.c.resume(); return; }
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    let c; try{ c=this.c=new AC({latencyHint:'interactive'}); }catch(e){ c=this.c=new AC(); }
    this.out=c.createGain(); this.out.gain.value=S.vol/100;
    const comp=c.createDynamicsCompressor(); comp.threshold.value=-16; comp.knee.value=14; comp.ratio.value=4; comp.attack.value=.003; comp.release.value=.18;
    this.master=c.createGain(); this.master.gain.value=.85;
    this.master.connect(comp); comp.connect(this.out); this.out.connect(c.destination);
    this.rev=c.createConvolver(); this.rev.buffer=this.ir(1.5); // reverb creada UNA vez
    const ro=c.createGain(); ro.gain.value=.55; this.rev.connect(ro); ro.connect(this.master);
    // buses persistentes (paneo + envíos a reverb) que reutilizan todas las voces
    this.buses=[-1,-.5,0,.5,1].map(pv=>{ const g=c.createGain(); let node=g; if(c.createStereoPanner){ const pn=c.createStereoPanner(); pn.pan.value=pv; g.connect(pn); node=pn; } node.connect(this.master);
      const s=[.1,.3,.55].map(k=>{ const sg=c.createGain(); sg.k=k; sg.connect(this.rev); return sg; }); return {pv,g,s}; }); this.updWet();
    const len=c.sampleRate*2; this.nb=c.createBuffer(1,len,c.sampleRate); const d=this.nb.getChannelData(0); for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
    const b=c.createBuffer(1,1,c.sampleRate), s=c.createBufferSource(); s.buffer=b; s.connect(c.destination); s.start(0);
    c.resume();
    if(c.createMediaStreamDestination){ try{ this.dest=c.createMediaStreamDestination(); this.out.connect(this.dest);}catch(e){} }
    this.setAmb(S.amb);
  },
  ir(sec){ // impulso de cuarto de mármol: reflexiones tempranas + cola brillante
    const c=this.c,sr=c.sampleRate,n=Math.floor(sr*sec),b=c.createBuffer(2,n,sr);
    for(let ch=0;ch<2;ch++){ const d=b.getChannelData(ch); let lp=0;
      for(let i=0;i<n;i++){ const t=i/sr; lp+=((Math.random()*2-1)-lp)*(.5-.38*t/sec); d[i]=lp*Math.pow(1-t/sec,2)*Math.exp(-t*3.4)*.9; }
      for(let k=0;k<12;k++){ const i=Math.floor(sr*(.004+Math.random()*.06)); if(i<n) d[i]+=(Math.random()*.7+.3)*(Math.random()<.5?-1:1)*.5; }
    } return b; },
  ok(){return this.c&&this.c.state==='running'},
  now(){return this.c.currentTime},
  updWet(){ if(!this.buses) return; for(const b of this.buses) for(const sg of b.s) sg.gain.value=sg.k*(.6+this.wet*.8); },
  route(node,pan=0,send=.25){ const B=this.buses; let bi=Math.round((clamp(pan,-1,1)+1)*2); const b=B[bi]; node.connect(b.g);
    if(send>.02){ const k=send<.2?0:send<.42?1:2; node.connect(b.s[k]); } },
  voice(src){ if(this.voices>=this.MAXV) return false; this.voices++; src.onended=()=>{ this.voices--; }; return true; },
  tone({type='sine',f0=440,f1=f0,dur=.2,gain=.3,pan=0,send=.25,t=0,att=.003}){
    if(!this.ok()||this.voices>=this.MAXV) return; const c=this.c,t0=this.now()+t,o=c.createOscillator(),g=c.createGain(); this.voice(o);
    o.type=type; o.frequency.setValueAtTime(f0,t0); if(f1!==f0) o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t0+dur);
    g.gain.setValueAtTime(.0001,t0); g.gain.linearRampToValueAtTime(Math.max(.0002,gain),t0+att); g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    o.connect(g); this.route(g,pan,send); o.start(t0); o.stop(t0+dur+.05); },
  noise({dur=.1,gain=.2,pan=0,send=.2,t=0,type='bandpass',f0=1000,f1=f0,q=1,att=.002}){
    if(!this.ok()||this.voices>=this.MAXV) return; const c=this.c,t0=this.now()+t,s=c.createBufferSource(); s.buffer=this.nb; this.voice(s);
    const f=c.createBiquadFilter(); f.type=type; f.frequency.setValueAtTime(f0,t0); if(f1!==f0) f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t0+dur); f.Q.value=q;
    const g=c.createGain(); g.gain.setValueAtTime(.0001,t0); g.gain.linearRampToValueAtTime(Math.max(.0002,gain),t0+att); g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    s.connect(f); f.connect(g); this.route(g,pan,send); s.start(t0,Math.random()*1.7,dur+.06); },
  thr(k,ms){const t=performance.now(); if(this.last[k]&&t-this.last[k]<ms) return false; this.last[k]=t; return true;},
  // capas
  thump(v,soft,m,pan){ const p=rp(.12), f=(115-60*soft)/Math.sqrt(m.snd.mass)*p;
    this.tone({f0:f*1.7,f1:f*.42,dur:.09+.34*soft,gain:.6*v,pan,send:.16});
    this.noise({type:'lowpass',f0:600+1100*(1-soft),f1:110,dur:.05+.12*soft,gain:.28*v,pan}); },
  squelch(v,soft,m,pan,n,t0=0){ const w=this.wet*m.snd.wet; if(w<=.02) return;
    n=Math.min(4,n||Math.round(2+(2+3*soft)*w*Math.min(1,v+.35))); let t=t0;
    for(let i=0;i<n;i++){ t+=rnd(.004,.028+.05*soft); const f=(240+Math.random()*950*m.snd.bright)*rp(.35);
      this.noise({type:'bandpass',f0:f,f1:f*rnd(1.6,3.4),q:rnd(5,15),dur:rnd(.02,.06+.06*soft),gain:(.55*v+.07)*w*rnd(.5,1),pan,send:.32,t}); } },
  crunch(v,pan,n=9){ let t=0; n=Math.min(n,4); for(let i=0;i<n;i++){ t+=rnd(.002,.022); this.noise({type:'highpass',f0:rnd(2800,7500),q:.7,dur:rnd(.004,.013),gain:.3*v*rnd(.4,1),pan,send:.1,t}); } },
  bell(f,t,gain,pan,dur=.8,np=2){ const P=[1,2.76,5.4,8.93],G=[1,.45,.22,.1]; for(let i=0;i<np;i++) this.tone({f0:f*P[i],dur:dur/(1+i*.6),gain:gain*G[i],pan,send:.5,t,att:.001}); },
  tinkle(n,pan,v=1){ let t=0; n=Math.min(n,5); for(let i=0;i<n;i++){ t+=rnd(.012,.07)*(1+i*.07); this.bell(rnd(1700,5200),t,.07*v*rnd(.4,1)/(1+i*.05),clamp(pan+rnd(-.5,.5),-1,1),rnd(.25,.9)); } },
  ring(v,pan,m){ this.bell(rnd(360,520)*(m.snd.ring>1?1.6:1),0,.1*v*(m.snd.ring||1),pan,1.3); },
  bubble(pan,g=.12,t=0){ const f=rnd(350,820); this.tone({f0:f,f1:f*rnd(2.2,3.6),dur:.05,gain:g,pan,send:.35,t}); },
  plop(pan){ this.tone({f0:110,f1:330,dur:.05,gain:.35,pan,send:.4}); this.tone({f0:320,f1:62,dur:.34,gain:.55,pan,send:.55,t:.04});
    this.noise({type:'lowpass',f0:900,f1:180,dur:.28,gain:.18,pan,t:.03}); for(let i=0;i<4;i++) this.bubble(pan,.07,.08+i*rnd(.03,.07)); },
  tick(strong){ if(strong){ this.tone({type:'triangle',f0:760,f1:520,dur:.05,gain:.24,send:.15}); this.noise({type:'highpass',f0:2600,dur:.012,gain:.12}); }
    else this.tone({f0:2300*rp(.04),dur:.014,gain:.06,send:.05}); },
  blip(){ const f=rnd(470,560); this.tone({f0:f,f1:f*1.5,dur:.07,gain:.15,send:.2}); this.tone({f0:f*1.5,f1:f*1.18,dur:.12,gain:.07,t:.05,send:.25});
    this.noise({type:'bandpass',f0:900,f1:1900,q:6,dur:.05,gain:.06*this.wet}); },
  boop(pan,g=.25){ this.tone({f0:330*rp(),f1:165,dur:.11,gain:g,pan,send:.25}); },
  swish(pan){ this.noise({type:'bandpass',f0:4200,f1:450,q:1.4,dur:.2,gain:.3,pan,send:.25}); },
  crack(pan){ this.noise({type:'highpass',f0:1400,q:.5,dur:.09,gain:.55,pan,send:.35}); this.tone({f0:190,f1:55,dur:.16,gain:.42,pan}); },
  click(){ this.tone({type:'square',f0:1900,dur:.02,gain:.07,send:.2}); this.tone({type:'triangle',f0:980,f1:700,dur:.07,gain:.24,t:.015,send:.3}); this.bell(1320,.03,.05,0,.5); },
  zing(pan){ for(let i=0;i<2;i++) this.tone({f0:rnd(2300,3900),f1:rnd(1700,2600),dur:.28,gain:.045,pan,t:i*.025,send:.45}); },
  creak(a,pan){ this.tone({type:'triangle',f0:120+a*240,f1:105+a*300,dur:.07,gain:.05*clamp(a,0,1),pan,send:.12}); },
  thwip(pan){ this.tone({f0:900,f1:2400,dur:.05,gain:.05,pan,send:.3}); this.noise({type:'bandpass',f0:1500,f1:3500,q:8,dur:.04,gain:.05*this.wet,pan}); },
  hum(on){ if(!this.ok()) return; if(on&&!this.humN){ const c=this.c,o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain(); o.type='sawtooth'; o.frequency.value=52; f.type='lowpass'; f.frequency.value=220; g.gain.value=0; g.gain.setTargetAtTime(.05,this.now(),.1); o.connect(f); f.connect(g); this.route(g,0,.1); o.start(); this.humN={o,g}; }
    else if(!on&&this.humN){ const h=this.humN; this.humN=null; h.g.gain.setTargetAtTime(0,this.now(),.08); setTimeout(()=>{try{h.o.stop()}catch(e){}},400); } },
  ragStart(){ if(!this.ok()||this.rag) return; const c=this.c,s=c.createBufferSource(); s.buffer=this.nb; s.loop=true;
    const f=c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=900; f.Q.value=.8; const g=c.createGain(); g.gain.value=0;
    s.connect(f); f.connect(g); this.route(g,0,.2); s.start(); this.rag={s,f,g}; },
  ragSet(v){ if(!this.rag) return; const t=this.now(); v=clamp(v,0,1); this.rag.g.gain.setTargetAtTime(v*.32,t,.04); this.rag.f.frequency.setTargetAtTime(500+v*1500,t,.05);
    if(Math.random()<v*.45) this.squelch(.25*v,.6,WETMAT,rnd(-.3,.3),2); },
  ragStop(){ if(!this.rag) return; const r=this.rag; this.rag=null; r.g.gain.setTargetAtTime(0,this.now(),.05); setTimeout(()=>{try{r.s.stop()}catch(e){}},300); },
  setAmb(k){ S.amb=k; if(!this.c) return; if(this.amb){ this.amb.stop(); this.amb=null; } if(k===1) this.amb=this.rain(); else if(k===2) this.amb=this.lofi(); },
  rain(){ const c=this.c,g=c.createGain(); g.gain.value=0; g.gain.setTargetAtTime(.5,this.now(),.8); g.connect(this.master);
    const mk=(type,f,q,gv)=>{const s=c.createBufferSource(); s.buffer=this.nb; s.loop=true; const fl=c.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; const gg=c.createGain(); gg.gain.value=gv; s.connect(fl); fl.connect(gg); gg.connect(g); s.start(); return s;};
    const a=mk('lowpass',650,.5,.24), b=mk('bandpass',2700,.6,.05);
    const iv=setInterval(()=>{ if(Math.random()<.55) this.tone({f0:rnd(1300,3600),f1:rnd(500,900),dur:.03,gain:rnd(.004,.018),pan:rnd(-1,1),send:.5}); },70);
    return {stop:()=>{ g.gain.setTargetAtTime(0,this.now(),.3); clearInterval(iv); setTimeout(()=>{try{a.stop();b.stop();}catch(e){}},1500);} }; },
  lofi(){ const c=this.c,g=c.createGain(); g.gain.value=0; g.gain.setTargetAtTime(.6,this.now(),1);
    const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=1150; lp.Q.value=.3; g.connect(lp); lp.connect(this.master);
    const beat=60/72, ch=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]], mf=m=>440*Math.pow(2,(m-69)/12);
    let next=this.now()+.15, step=0;
    const note=(f,t,d,gain,type='sine')=>{const o=c.createOscillator(),e=c.createGain(); o.type=type; o.frequency.value=f; o.detune.value=rnd(-9,9);
      e.gain.setValueAtTime(.0001,t); e.gain.linearRampToValueAtTime(gain,t+.06); e.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(e); e.connect(g); o.start(t); o.stop(t+d+.1);};
    const sched=()=>{ while(next<this.now()+.5){ const bar=Math.floor(step/8)%4,s8=step%8,t=next;
        if(s8===0){ ch[bar].forEach((m,i)=>note(mf(m),t+i*.014,beat*4.3,.03)); note(mf(ch[bar][0]-12),t,beat*3.6,.06); }
        if(Math.random()<.28) note(mf(ch[bar][Math.floor(Math.random()*4)]+12),t,beat*.9,.02,'triangle');
        if(s8===0||s8===4){ const o=c.createOscillator(),e=c.createGain(); o.frequency.setValueAtTime(110,t); o.frequency.exponentialRampToValueAtTime(42,t+.18); e.gain.setValueAtTime(.22,t); e.gain.exponentialRampToValueAtTime(.0001,t+.25); o.connect(e); e.connect(g); o.start(t); o.stop(t+.3); }
        if(s8%2===1){ const s=c.createBufferSource(); s.buffer=this.nb; const f=c.createBiquadFilter(); f.type='highpass'; f.frequency.value=7000; const e=c.createGain(); e.gain.setValueAtTime(.025,t); e.gain.exponentialRampToValueAtTime(.0001,t+.04); s.connect(f); f.connect(e); e.connect(g); s.start(t,Math.random(),.06); }
        step++; next+=beat/2; }
      if(Math.random()<.6){ const t=this.now()+Math.random()*.1, s=c.createBufferSource(); s.buffer=this.nb; const e=c.createGain(); e.gain.setValueAtTime(.012,t); e.gain.exponentialRampToValueAtTime(.0001,t+.006); s.connect(e); e.connect(g); s.start(t,Math.random(),.01); } };
    const iv=setInterval(sched,100); sched();
    return {stop:()=>{clearInterval(iv); g.gain.setTargetAtTime(0,this.now(),.4);}}; }
};
