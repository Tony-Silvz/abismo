// Cada setor tem uma cadência própria de painéis de 128². A iluminação,
// os relevos e a granulação são pintados uma vez, antes do primeiro quadro.
(() => {
'use strict';
const {canvas,rng,clamp}=Art;
const stone=Art.walls[0].getContext('2d').getImageData(0,0,128,128).data;
const paving=Art.floor.getContext('2d').getImageData(0,0,128,128).data;
const PI=Math.PI;
const gold=[0x210f17,0x674030,0xbd8147,0xf2c87a];
const iron=[0x0d0913,0x332c36,0x645862,0xa6978f];
const bone=[0x170f19,0x614338,0xaf8c65,0xe2c08c];
const bronze=[0x180914,0x563030,0x995132,0xec9951];
const steel=[0x080b1a,0x202134,0x47506a,0x8693ab];
const base=[
 // cor do muro, do piso e das molduras
 [[113,89,78],[80,73,68],bone],
 [[82,57,76],[72,48,62],iron],
 [[49,59,63],[46,54,55],steel],
 [[84,48,53],[75,45,48],bronze],
 [[132,88,64],[99,82,65],bronze],
 [[58,64,77],[52,62,74],steel],
 [[95,59,55],[85,61,50],iron],
 [[93,77,106],[71,72,90],gold]
];
function stonework(src,tint,floor){
 const out=new Uint8ClampedArray(src.length);
 for(let i=0;i<src.length;i+=4){
   const light=(src[i]+src[i+1]+src[i+2])/(floor?217:284);
   out[i]=tint[0]*light;out[i+1]=tint[1]*light;out[i+2]=tint[2]*light;out[i+3]=255;
 }
 return out
}
function panel(zone,variant){
 const c=canvas(128,128),ctx=c.getContext('2d'),image=ctx.createImageData(128,128);
 const pixels=image.data,[facade,,trim]=base[zone];
 pixels.set(stonework(stone,facade,false));
 const rand=rng(8971+zone*319+variant),int=n=>Math.floor(rand()*n);
 function box(x,y,w,h,color){
   x=Math.round(x);y=Math.round(y);
   const right=Math.min(128,x+w),bottom=Math.min(128,y+h);
   for(let j=Math.max(0,y);j<bottom;j++)for(let i=Math.max(0,x);i<right;i++){
     const k=(j*128+i)*4;
     pixels[k]=color>>16;pixels[k+1]=color>>8&255;pixels[k+2]=color&255;
   }
 }
 function line(x,y,endX,endY,color,w=1,h=w){
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(endX-x),Math.abs(endY-y))));
   for(let i=0;i<=n;i++)box(x+(endX-x)*i/n,y+(endY-y)*i/n,w,h,color)
 }
 function glow(cx,cy,r,color,strength=1){
   for(let y=Math.max(0,cy-r);y<Math.min(128,cy+r);y++){
     for(let x=Math.max(0,cx-r);x<Math.min(128,cx+r);x++){
       const f=Math.max(0,1-Math.hypot(cx-x,cy-y)/r)**2*strength;
       const i=(y*128+x)*4;
       pixels[i]+=(color>>16)*f;pixels[i+1]+=(color>>8&255)*f;pixels[i+2]+=(color&255)*f;
     }
   }
 }
 function beam(x,y,w,h,p=trim){
   box(x,y,w,h,p[0]);box(x+1,y+1,w-2,h-2,p[1]);
   box(x+1,y+1,w-3,h-3,p[2]);box(x+2,y+1,w-4,1,p[3]);
   box(x+1,y+2,1,h-4,p[3]);
   if(Math.min(w,h)>7){
     box(x+3,y+3,w-6,h-6,p[0]);box(x+4,y+4,w-7,h-7,p[1]);
   }
 }
 function columns(p){
   for(const x of [0,110]){
     beam(x,5,18,116,p);beam(x+5,9,8,105,p);
     for(const y of [8,17,101,109])beam(x-3,y,24,7,p);
   }
 }
 function chain(x,y,stop){
   for(let i=y;i<stop;i+=6){
     box(x-4,i,9,9,iron[0]);box(x-3,i,7,8,iron[2]);box(x-1,i+2,3,4,iron[0]);
     box(x-3,i+1,2,3,iron[3]);box(x-1,i+5,3,5,iron[1]);box(x-1,i+5,1,5,iron[3]);
   }
 }
 function candle(x,y){
   const h=4+int(10);
   box(x-3,y-h,7,h,0x5b3029);box(x-2,y-h,4,h,0xc28344);box(x-1,y-h,2,h,0xfbd383);
   box(x-2,y-h-6,5,5,0xff6d10);box(x,y-h-9,2,8,0xffd62d);box(x-1,y-h-4,3,3,0xfffbdd);
   glow(x,y-h-4,24,0xff6714,.85);
 }
 // Estandartes da praça e da torre, com dobras e bainhas em franja.
 function banner(purple){
   const colors=purple?[0x210f31,0x3f225d,0x63367d,0x824993]:[0x340919,0x6a0d1b,0x9d1523,0xb72227];
   for(let x=24;x<104;x++){
     const d=Math.abs(x-64),drop=107-Math.floor(d*.55)-int(5);
     box(x,10,1,drop,0x100917);
     box(x,12,1,drop-8,colors[1+Math.round(Math.cos(x*.32))]);
     box(x,13,1,4,colors[3]);box(x,drop-4,1,1,gold[2]);
     if(d===36||d===32)box(x,16,1,drop-19,gold[2]);
   }
   beam(15,9,98,6,gold);
   if(purple){
     // Lança alada.
     for(const s of [-1,1]){
       for(let j=0;j<4;j++){
         const y=46+j*6,x=64+s*(32-4*j);
         line(64,y+7,x,y-8,gold[2],3);line(64,y+7,x,y-8,gold[3]);
       }
       line(64,22,64+s*6,40,gold[2],3);line(64,57,64+s*6,40,gold[3],2);
     }
     box(62,30,5,53,gold[2]);box(63,30,2,53,gold[3]);
   }else{
     for(let i=0;i<16;i++){
       const t=PI*i/8,r=i%2?21:29;
       line(63,52,63+Math.cos(t)*r,52+Math.sin(t)*r*.68,gold[2],3,2);
     }
     for(let y=-12;y<=12;y++){
       const r=Math.floor(Math.sqrt(144-y*y)*1.5);
       box(64-r,53+y,2*r+1,1,gold[3]);box(67-r,53+y,2*r-5,1,gold[0]);
     }
     box(61,45,6,17,0xf49827);box(63,46,2,14,0xffed96);
   }
 }
 function plaza(){
   columns(iron);
   if(variant===1)banner(false);
   else{
     beam(19,17,90,91,iron);
     beam(24,21,80,82,bone);
     box(28,25,72,74,0x261b24);
     for(let j=0;j<5;j++){
       const x=29+j*14;
       beam(x,26,14,72,bone);beam(x+3,26,8,72,iron);
     }
     for(const y of [29,87])beam(23,y,82,7,bone);
   }
 }
 // Vidraças com nervuras de chumbo. O círculo da rosácea
 // compensa o alongamento vertical dos muros durante a projeção.
 function lancet(cx,w,y0){
   const roseY=y0+34,radius=w*.69;
   const glass=[0x8a0e2a,0xfb1c32,0xb50422,0xe82124,0xff5127,0x920921];
   for(let dx=-w;dx<=w;dx++){
     const d=Math.abs(dx)/w,x=cx+dx,y=y0+Math.floor(15*d+19*d*d*d);
     box(x,y,1,110-y,0x100817);
     box(x,y+1,1,1,0xaa7971);box(x,y+2,1,4,0x533443);
     box(x,y+6,1,1,0xd09557);
     if(Math.abs(dx)>w-6)continue;
     for(let j=y+9;j<=102;j++){
       const dy=(j-roseY)*1.6,r=Math.hypot(dx,dy)/radius,t=Math.atan2(dy,dx);
       const a=Math.floor((j+dx*.64)/10),b=Math.floor((j-dx*.64)/10);
       const pane=glass[(a*17+b*37+61)%6];
       let color=pane;
       if(r<1){
         const ray=Math.cos(t*8);
         color=ray>0?0xff3920:0x980b32;
         if(r<.62+.23*ray)color=ray>0?0xff8038:0xd91119;
         if(Math.abs(.62+.23*ray-r)<.045||ray<-.9||r>.92)color=0x280c21;
         if(r<.28)color=r<.17?0xffe488:0x4d1022;
       }else if((j+dx*.64)%10<1.1||(j-dx*.64)%10<1.1)color=0x531024;
       else if(j>roseY&&Math.abs(dx)%(Math.floor(w/2))<3)color=0x1b0c1b;
       box(x,j,1,1,color);
     }
   }
   beam(cx-w,103,w*2,7,gold);
   glow(cx,roseY,w,0xff171f,.35);
 }
 function cathedral(){
   columns(iron);
   if(variant===0){lancet(40,22,13);lancet(88,22,13)}
   else lancet(64,45,10);
   for(const x of [23,31,96,104])candle(x,108)
 }
 function skull(cx,y){
   const c=[0x120f17,0x704e39,0xbda377,0xe8ce9c];
   box(cx-9,y,18,9,c[0]);box(cx-6,y-2,12,15,c[0]);
   box(cx-7,y,14,9,c[1]);box(cx-6,y-1,12,8,c[2]);box(cx-4,y-1,8,2,c[3]);
   for(const s of [-1,1]){
     box(cx-2+s*4,y+4,4,3,c[0]);box(cx-2+s*4,y+3,3,1,c[1]);
     box(cx-2+s*2,y+9,3,2,c[2]);
   }
   box(cx-1,y+6,2,3,c[0])
 }
 function crypt(){
   for(const y of [12,48,84]){
     box(5,y,118,33,0x090917);
     for(let j=0;j<20;j++){
       const x=9+int(88),u=y+11+int(18),v=y+12+int(17);
       line(x,u,x+20,v,bone[1],2);
       if(int(2))line(x,u,x+20,v,bone[2]);
       box(x-1,u-1,4,3,bone[2]);box(x+19,v-1,4,3,bone[2]);
     }
     const step=variant===1?22:48;
     for(let x=17+int(10);x<115;x+=step)skull(x,y+15+int(4));
     beam(0,y+29,128,7,steel)
   }
   if(variant===1){
     beam(0,4,9,119);beam(119,4,9,119);
     for(const x of [17,24,105])candle(x,113)
   }else{
     columns(steel);beam(50,10,28,110,steel);beam(56,12,16,106,iron);
     chain(64,10,68)
   }
 }
 function abyss(){
   columns(bronze);
   for(let x=19;x<109;x++){
     const h=14+Math.floor(14*(Math.sin(x*.12)+1))+int(7);
     box(x,111-h,1,h,0x2f0815);
     box(x,118-h,1,h-6,0xa61d0e);
     box(x,126-h,1,h-8,0xf94c0b);
   }
   if(variant===1){
     for(const x of [38,64,90]){
       const y=x===64?21:35;
       beam(x-12,y,24,17,bronze);box(x-9,y+4,18,9,0x2b0717);
       for(let j=0;j<12;j++){
         const start=y+9+int(6);
         box(x-6+j,start,1,119-start,[0x8c130d,0xf53b0c,0xff9c1b,0xf95f0b][int(4)])
       }
       glow(x,y+27,30,0xfe4315,.5);
     }
   }else{
     for(const x of [30,48,65,82,99])beam(x-3,9,7,106,iron);
     chain(22,5,92);chain(107,5,84)
   }
   for(let j=0;j<80;j++)box(19+int(88),40+int(73),2,1+int(4),int(2)?0xffb922:0xe74c17);
   glow(64,106,76,0xff4c06,.85);
 }
 function coliseum(){
   // Três fileiras de demônios em silhueta, atrás das balaustradas.
   for(const y of [9,36,63]){
     box(0,y,128,27,0x210b19);
     glow(64,y+19,63,0xb22c1c,.65);
     for(let i=0;i<7;i++){
       const x=9+i*18+int(4),h=y+10+int(5);
       const skin=[0x5d1922,0x792329,0x400e1c,0x320f20][int(4)];
       const light=[0xff6d0c,0xffce4e,0xff2c0f][int(3)];
       box(x-8,h+7,16,8,0x160d19);box(x-5,h,11,10,0x150812);box(x-4,h,9,7,skin);
       for(const s of [-1,1]){
         line(x+s*4,h+1,x+s*7,h-4,skin,2);box(x+s*7,h-4,1,2,0xb45131);
         if(!int(4))line(x+s*5,h+7,x+s*10,h-1,0x230c17,3);
         box(x+s*3-1,h+3,3,2,light);
       }
     }
     beam(0,y+21,128,7,bronze)
   }
   for(let x=0;x<128;x+=32){
     beam(x,91,32,26,bronze);beam(x+6,93,20,20,iron);
   }
   if(variant===1){
     for(const x of [5,110]){
       beam(x,10,13,108,bronze);candle(x+6,87)
     }
   }
 }
 function prisoner(x,y){
   const skin=0x975249,blood=0x630d1c,shade=0x2f1119;
   chain(x-31,9,y);chain(x+31,9,y);
   for(const s of [-1,1]){
     line(x-2+s*30,y-2,x-2+s*10,y+14,shade,6,5);
     line(x-1+s*30,y-1,x-1+s*10,y+13,skin,4,3);
     box(x-4+s*31,y-3,9,5,iron[2]);box(x-4+s*31,y-2,9,1,iron[3]);
     line(x-3+s*5,y+31,x-3+s*7,y+56,shade,6,7);
     line(x-2+s*5,y+31,x-2+s*7,y+55,skin,4,5);
     box(x+s*7-3,y+58,7,5,shade);
   }
   box(x-10,y+11,21,21,shade);box(x-14,y+11,29,10,shade);
   box(x-12,y+12,25,8,skin);box(x-8,y+18,17,13,blood);
   for(let j=0;j<4;j++)for(const s of [-1,1]){
     line(x+s*2,y+19+j*2,x+s*9,y+17+j*2,bone[2],2,1);
   }
   box(x-11,y+30,23,9,0x211525);box(x-10,y+30,22,2,0x55404c);
   for(let i=0;i<12;i++)box(x-10+int(20),y+34,2,4+int(9),shade);
   skull(x+4,y+4);
   for(let i=0;i<24;i++)box(x-7+int(19),y+20+int(50),1+int(3),1+int(6),blood);
 }
 function prison(){
   box(7,10,114,104,0x0a0b14);
   for(let y=15;y<100;y+=15)box(8,y,112,13,0x121624);
   glow(77,62,68,0x3b4968);
   if(variant===1)prisoner(60,32);
   for(let x=8;x<122;x+=16){
     beam(x-3,8,7,110,steel);
     box(x+3,13,1,99,0x0a0b16)
   }
   for(const y of [19,89]){
     beam(0,y,128,6,steel);
     for(let x=8;x<122;x+=16)box(x-1,y+2,3,2,iron[3])
   }
   if(variant===0){
     chain(30,9,85);chain(73,11,42);chain(97,10,66);
     beam(43,58,28,16,bronze);box(53,62,7,4,iron[0]);box(55,65,3,6,iron[0])
   }else chain(115,8,47)
 }
 function gear(cx,cy,r,teeth){
   for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
     const d=Math.hypot(x,y*1.4)/r,t=Math.atan2(y*1.4,x);
     const outer=Math.cos(t*teeth)>.1?1:.83;
     if(d>outer||d>.34&&d<.64&&Math.cos(6*t)<.62)continue;
     let color=d>outer-.065||Math.abs(d-.65)<.04||d<.13?iron[0]:iron[1];
     if(d<outer-.11&&d>.69||d>.16&&d<.28)color=y>0?0x70332c:0x51414a;
     if(y<0&&d>outer-.11&&d<outer-.06)color=iron[3];
     if(y>0&&d>outer-.08)color=0xbe4a1e;
     box(cx+x,cy+y,1,1,color)
   }
   beam(cx-5,cy-4,11,9,bronze)
 }
 function furnace(){
   box(7,13,114,98,0x1b0e18);
   for(let y=16;y<106;y+=11){
     beam(7,y-1,114,9,iron);box(13,y+4,102,5,0xb1260b);box(14,y+5,100,3,0xff7a10);
     for(let x=15;x<114;x+=6)box(x,y+6,6,1+int(2),int(2)?0xffcd38:0xff9b14);
   }
   for(const x of [7,105]){
     beam(x,7,16,110,bronze);beam(x+4,10,8,103,iron);
     for(let y=15;y<114;y+=28)beam(x-2,y,20,6,bronze)
   }
   if(variant===1){
     gear(48,47,41,13);gear(88,84,29,10);gear(99,23,18,8)
   }else{
     for(let x=25;x<=104;x+=12)beam(x-3,11,8,103,iron);
     beam(8,45,112,10,bronze);beam(8,81,112,10,bronze)
   }
   glow(64,103,73,0xf75f09,.47);
 }
 function tower(){
   columns(gold);
   if(variant===1){banner(true);return}
   box(18,12,92,101,0x211933);
   glow(64,39,43,0x813ec0,.68);
   for(let x=20;x<109;x+=16){
     beam(x,17,9,50,iron);beam(x-2,62,13,9,gold);
   }
   beam(12,60,104,9,gold);
   for(let x=24;x<112;x+=18){
     beam(x,70,10,38,iron);beam(x-2,73,14,7,gold);beam(x-2,95,14,7,gold)
   }
   beam(15,102,98,10,gold)
 }
 [plaza,cathedral,crypt,abyss,coliseum,prison,furnace,tower][zone]();
 for(const y of [0,117]){
   beam(0,y,128,11);box(0,y+2,128,1,trim[3]);box(0,y+8,128,2,trim[0]);
   for(let x=8;x<128;x+=16)box(x,y+4,3,2,trim[2]);
 }
 for(let i=0;i<pixels.length;i+=4){
   const grain=(rand()-.5)*.19+1;
   pixels[i]*=grain;pixels[i+1]*=grain;pixels[i+2]*=grain;
 }
 ctx.putImageData(image,0,0);
 return c
}
Art.sectors=base.map(([,tint],zone)=>({
 floor:stonework(paving,tint,true),
 walls:[panel(zone,0),panel(zone,1)]
}));
})();
