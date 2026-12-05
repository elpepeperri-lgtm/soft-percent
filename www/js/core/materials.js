'use strict';
/* ====================== materiales (física + look + sonido) ====================== */
const MATS=[
 {name:'Oro líquido',short:'Oro',sw:'#f4c04e',color:0xf2c266,metal:1,rough:.2,clear:0,sticky:.35,visc:.35,elast:1,fr:.55,weight:1.35,splat:[232,170,60,.85],snd:{wet:.55,bright:.7,mass:1.2,ring:1}},
 {name:'Gelatina de fresa',short:'Gelatina',sw:'#ff3b5c',color:0xff2a4d,rough:.05,clear:1,trans:.8,thick:1.2,ior:1.36,att:0xd8102f,attD:.5,sss:.5,sticky:.12,visc:.05,elast:1.35,fr:.45,weight:.9,bub:1,splat:[255,40,80,.55],snd:{wet:1,bright:1,mass:.8}},
 {name:'Miel',short:'Miel',sw:'#ffae1a',color:0xffa51c,rough:.08,clear:1,trans:.6,thick:1.4,ior:1.48,att:0xc96a00,attD:.4,sss:.6,sticky:.95,visc:.9,elast:.45,fr:.9,weight:1.15,bub:1,splat:[255,160,30,.7],snd:{wet:.9,bright:.45,mass:1.1}},
 {name:'Slime neón',short:'Slime',sw:'#3dff6e',color:0x3dff70,rough:.12,clear:1,trans:.25,thick:.8,ior:1.33,emis:0x19c447,emisI:.55,sss:.35,sticky:.7,visc:.4,elast:.85,fr:.7,weight:1,bub:1,splat:[60,255,110,.6],snd:{wet:1,bright:1.2,mass:.9}},
 {name:'Cromo',short:'Cromo',sw:'#dfe6ee',color:0xf2f5f8,metal:1,rough:.05,clear:0,sticky:0,visc:.2,elast:1.15,fr:.35,weight:1.6,splat:[205,212,222,.45],snd:{wet:.2,bright:.9,mass:1.4,ring:1.4}},
 {name:'Vidrio',short:'Vidrio',sw:'#bfefff',color:0xf2fcff,rough:.01,trans:1,thick:.9,ior:1.52,att:0xbfefff,attD:2.5,disp:.15,glass:1,sticky:0,visc:.1,elast:1.6,fr:.3,weight:1.2,splat:[200,240,255,.25],snd:{wet:0,bright:1.4,mass:1,ring:1,glass:1}},
 {name:'Arena kinética',short:'Arena',sw:'#d9a066',color:0xd5a066,rough:.97,sheen:1,sticky:.5,visc:.75,elast:.22,plastic:1,fr:1.3,weight:1.25,splat:[214,160,100,.8],snd:{wet:.12,bright:.4,mass:1.1,crunch:1}},
 {name:'Jabón',short:'Jabón',sw:'#d9c8ff',color:0xdccbff,rough:.22,clear:1,trans:.2,thick:.6,ior:1.4,irid:.85,sss:.3,sticky:0,visc:.25,elast:1.05,fr:.05,weight:.95,bub:1,splat:[220,205,255,.5],snd:{wet:.75,bright:.9,mass:.9}},
];
for(const m of MATS) m.splat[4]=m.metal?1:0; // el charco sabe si es metal
const SHAPES=['Cápsula','Esfera','Cubo','Estrella','Osito','Gota','Dona'];
const MOLDS=['★','♥','✿','@'];
