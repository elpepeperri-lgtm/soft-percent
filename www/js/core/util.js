'use strict';
/* ====================== utilidades ====================== */
const V3 = THREE.Vector3;
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a=0,b=1)=>a+Math.random()*(b-a);
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const easeIO=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const rp=(a=.15)=>Math.pow(2,(Math.random()-.5)*a*2);
const $=id=>document.getElementById(id);
const TAU=Math.PI*2;

/* ====================== ajustes ====================== */
const DEF={soft:50,elast:50,stick:35,visc:30,weight:50,size:50,machine:0,shape:0,mat:0,mold:0,auto:true,vol:85,wet:55,amb:0};
const S={...DEF};
try{const j=JSON.parse(localStorage.getItem('softpct.v1')||'null'); if(j&&typeof j==='object') for(const k in DEF) if(k in j) S[k]=j[k];}catch(e){}
let saveT=0;
function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('softpct.v1',JSON.stringify(S))}catch(e){}},350);}
