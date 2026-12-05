'use strict';
/* ====================== grabación de clip 9:16 ====================== */
const CLIP={ok:!!(window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream),on:false};
if(!CLIP.ok) $('mRec').classList.add('hide');
CLIP.start=function(){ if(this.on) return this.stop(); AU.init(); const cv=this.cv=document.createElement('canvas'); cv.width=720; cv.height=1280; this.ctx=cv.getContext('2d');
  let stream; try{ stream=cv.captureStream(30); if(AU.dest){ const tr=AU.dest.stream.getAudioTracks()[0]; if(tr) stream.addTrack(tr); } }catch(e){ toast('No se pudo grabar'); return; }
  const types=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm']; let mt=''; for(const t of types) if(MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t)){ mt=t; break; }
  try{ this.rec=new MediaRecorder(stream,mt?{mimeType:mt,videoBitsPerSecond:8e6}:{}); }catch(e){ toast('Grabación no soportada'); return; }
  this.chunks=[]; this.rec.ondataavailable=e=>{ if(e.data&&e.data.size) this.chunks.push(e.data); }; this.rec.onstop=()=>this.finish(mt);
  this.rec.start(250); this.on=true; this.t0=performance.now(); $('recDot').classList.remove('hide'); $('mRec').textContent='Detener grabación'; toast('Grabando 9:16'); closePopups(); };
CLIP.stop=function(){ if(!this.on) return; this.on=false; try{ this.rec.stop(); }catch(e){} $('recDot').classList.add('hide'); $('mRec').textContent='Grabar clip 9:16'; };
CLIP.finish=async function(mt){ const type=mt?mt.split(';')[0]:'video/webm',ext=type.includes('mp4')?'mp4':'webm',blob=new Blob(this.chunks,{type}),name='soft-'+Date.now()+'.'+ext;
  try{ const file=new File([blob],name,{type}); if(navigator.canShare&&navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:'SOFT%'}); return; } }catch(e){}
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},4000); toast('Clip guardado'); };
CLIP.frame=function(){ if(!this.on) return; const src=renderer.domElement,sw0=src.width,sh0=src.height,ar=9/16; let sx=0,sy=0,sw=sw0,sh=sh0;
  if(sw0/sh0>ar){ sw=sh0*ar; sx=(sw0-sw)/2; } else { sh=sw0/ar; sy=(sh0-sh)/2; } const c=this.ctx; c.drawImage(src,sx,sy,sw,sh,0,0,720,1280);
  c.font='900 70px "Marker Felt","Chalkboard SE","Comic Sans MS",cursive'; c.textAlign='center'; c.fillStyle='rgba(255,255,255,.7)'; c.fillText(`${S.soft}% SOFT`,360,152); c.fillStyle='#16110d'; c.fillText(`${S.soft}% SOFT`,360,148);
  const s=Math.floor((performance.now()-this.t0)/1000); $('recT').textContent=`0:${String(s).padStart(2,'0')}`; if(s>=30) this.stop(); };
