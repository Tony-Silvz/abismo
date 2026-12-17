(() => {
'use strict';
const {canvas,rng}=Art, rnd=rng(304);
const logo=canvas(324,114),g=logo.getContext('2d');
function shape(x,...paths){
 g.beginPath();
 for(const points of paths){
   for(let j=0;j<points.length;j+=2)g[j===0?'moveTo':'lineTo'](x+points[j],points[j+1]+16);
   g.closePath();
 }
 g.fill('evenodd');
}
shape(10,[0,-12,17,0,46,0,44,6,44,60,48,66,30,71,30,43,17,43,17,68,-1,82,3,64,3,7],
 [17,12,30,12,30,32,17,32]);
shape(58,[-3,0,36,0,43,7,43,26,37,32,44,38,44,58,34,65,-2,69,2,61,2,7],
 [16,11,29,11,29,24,25,27,16,27], [16,38,25,38,30,42,30,53,16,55]);
shape(105,[-2,0,23,0,18,7,18,56,23,63,-2,64,3,57,3,7]);
shape(130,[8,0,46,0,43,8,43,23,29,17,29,11,14,11,14,22,43,35,43,55,33,64,21,64,16,78,12,63,-1,63,0,40,14,45,14,52,29,52,29,42,0,29,0,8]);
shape(178,[-3,0,15,0,28,24,41,0,59,0,55,7,55,60,60,68,41,66,41,28,28,52,15,28,15,64,-2,63,1,57,1,6]);
shape(239,[7,0,38,0,48,-9,44,9,44,67,49,83,34,71,8,68,0,59,0,7],
 [14,12,30,12,30,58,14,55]);
// Centraliza a inscrição e abre espaço para o relevo.
const mask=g.getImageData(0,0,324,114).data;
g.clearRect(0,0,324,114);
const isOn=(x,y)=>mask[(x+y*324)*4+3]>120;
const out=g.createImageData(324,114);
function dot(x,y,red,green,blue) {
 const k=(x+14+324*y)*4;
 out.data[k]=red;out.data[k+1]=green;out.data[k+2]=blue;out.data[k+3]=255;
}
for(let y=0;y<108;y++)for(let x=2;x<304;x++){
 let near=false,side=99;
 for(let dy=-3;dy<=10;dy++)for(let dx=-3;dx<=3;dx++){
   if(isOn(x+dx,y-dy)){
     near=true;
     if(Math.abs(dx)<=1&&dy>0)side=Math.min(side,dy);
   }
 }
 if(near)dot(x,y,12,5,11);
 if(side<7)dot(x,y,142-side*13,21-side,10);
}
for(let y=0;y<108;y++)for(let x=2;x<304;x++){
 if(!isOn(x,y))continue;
 let hi=0,lo=0;
 for(let d=1;d<=4;d++){
   if(!isOn(x-d,y)||!isOn(x,y-d))hi++;
   if(!isOn(x+d,y)||!isOn(x,y+d))lo++;
 }
 let speckle=(rnd()-.48)*34+Math.sin((x+y)*.75)*5;
 if(rnd()<.052)speckle-=rnd()*97;
 const b=hi>lo?(hi===4?93:40):lo>hi?(lo===4?-122:-65):0;
 const v=Math.min(1,Math.max(0,(y-14)/70));
 let r=245-96*v+72*Math.max(0,v-.46)*2;
 let green=242-130*v-82*Math.max(0,v-.46)*2;
 let blue=215-114*v-105*Math.max(0,v-.46)*2;
 if(v>.55&&rnd()<.11)speckle-=rnd()*64;
 const n=speckle+b;
 dot(x,y,r+n,green+n,blue+n);
}
g.putImageData(out,0,0);
window.Art.logo=logo;
})();
