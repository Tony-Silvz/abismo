(() => {
'use strict';
// As texturas estáticas são pintadas uma vez. Guarde os pixels fora dos
// canvas para poder reconstruí-los quando o navegador descartar superfícies.
const originals=[];
function canvas(w,h,keep=true) {
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 if(keep)queueMicrotask(()=>{
   // Cada fábrica termina a pintura de forma síncrona, antes desta microtarefa.
   const pixels=ctx.getImageData(0,0,w,h);
   const restore=()=>{if(!ctx.isContextLost?.())ctx.putImageData(pixels,0,0)};
   c.addEventListener('contextrestored',restore);
   originals.push(restore);
 });
 return c;
}
function restoreImages(){
 for(const restore of originals)restore()
}
function rng(seed) {
 return () => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
const rnd=rng(2187), int=n=>Math.floor(rnd()*n);
const clamp = (a,min=0,max=1)=> Math.min(max, Math.max(min,a));
function tint(base,level){
 return 'rgb('+base.map(n=>clamp(n*level|0,0,255)).join(',')+')';
}
function noiseField(){
 const table=Float32Array.from({length:16384},rnd);
 return (x,y)=>{
   const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
   const a=(j&127)*128,b=((j+1)&127)*128,s=i&127,t=(i+1)&127;
   return (table[a+s]*(1-u)+table[a+t]*u)*(1-v)+(table[b+s]*(1-u)+table[b+t]*u)*v;
 };
}
const noise=noiseField();
function sky(){
 const c=canvas(1536,256),g=c.getContext('2d'),im=g.createImageData(c.width,c.height);
 const shades=[[12,7,19],[30,12,26],[53,15,26],[84,17,29],[121,24,25],[159,31,23],[199,44,20],[232,66,18],[255,105,22],[255,154,45],[255,207,74]];
 const strength=Array.from({length:6},(_,i)=>Math.pow(1.8,-i));
 for(let y=0;y<256;y++)for(let x=0;x<c.width;x++){
   let q=0;
   for(let i=0;i<6;i++){
     const scl=1<<i;
     q+=(noise(x*scl/96,y*scl/45)-.5)*strength[i];
   }
   const br=y/246 + q*.65 + Math.sin(x/61)*.06;
   const rgb=shades[clamp(Math.floor(br*10),0,10)],pos=(y*c.width+x)*4;
   for(let k=0;k<3;k++)im.data[pos+k]=rgb[k];
   im.data[pos+3]=255;
 }
 g.putImageData(im,0,0);
 function block(col,x,y,w,h){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function tower(x,y,w,col,lit){
   block(col,x-w/2,y,w,256-y);block(col,x-w*.6,y-6,w*1.2,8);
   for(let i=0;i<w*2;i++){
     let h=1+Math.floor(w*.45*Math.pow(1-i/(w*2),1.8));
     block(col,x-h,y-6-i,h*2,1);
   }
   block(col,x-1,y-w*2-16,2,15);
   for(let i=-1;i<2;i+=2){
     block(col,x+i*w*.5-1,y-20,2,19);
     for(let j=y;j<250;j+=12)if(rnd()>.48)block(lit,x+w*.22*i-1,j,2,3+int(7))
   }
 }
 for(let z=0;z<3;z++){
   const col=['#a32a22','#651923','#30101f'][z];
   for(let x=0;x<c.width;x++){
     const h=multiple(x,z);
     block(col,x,256-h,1,h);
     if(int(68)===1){
       let w=5+int(12);
       tower(x,256-h-int(42),w,col,'#ff711d')
     }
   }
 }
 function multiple(x,z){
   return (73-21*z)*(.3+noise(x/88,z*4)+noise(x/17,z*2)*.24)+int(4)
 }
 for(const x of [57,489,907,1348]) {
   for(const [of,h,w] of [[-50,68,14],[47,76,11],[-27,114,17],[26,98,18],[0,128,24],[-14,81,15],[15,73,11]]){
     tower(x+of,256-h-int(19),w,'#210e1b','#e44c20');
   }
 }
 // Fecha a volta do panorama sem salto na iluminação.
 for(let i=0;i<60;i++){
   g.globalAlpha=1-i/60;
   g.drawImage(c,i,0,1,256,c.width-1-i,0,1,256);
 }
 g.globalAlpha=1;
 return c;
}
function stone(floor=false,warm=false){
 const c=canvas(128,128), g=c.getContext('2d'), im=g.createImageData(128,128);
 const base=floor?[77,66,73]:warm?[121,75,63]:[102,88,94];
 const w=floor?32:32,h=floor?32:16;
 const values = Array.from({length:32},()=>.8+rnd()*.38);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const idY=y/h|0, ax=(x+(!floor&&idY%2?16:0))%128;
   const u=ax%w,v=y%h, chip=noise(x*.25,y*.25)*2;
   let br=values[idY*4+Math.floor(ax/w)];
   br+=.44*(noise(x/6,y/6)-.5)+.22*(rnd()-.5)+.23*(noise(x/2,y/2)-.5);
   if(u===0||v===0||Math.min(w-u,h-v)<chip*.64)br*=.35;
   else if(v===1||u===1&&chip>.7)br*=1.45;
   else if(v>h-chip-1||u>w-chip)br*=.58;
   if(noise(x/10,y/10)>.72)br*=.77;
   const i=(y*128+x)*4;
   for(let n=0;n<3;n++)im.data[i+n]=base[n]*br;
   im.data[i+3]=255;
 }
 g.putImageData(im,0,0);
 g.fillStyle='#180e1888';
 for(let n=0;n<36;n++){
   let x=int(128),y=int(128);
   for(let i=0;i<int(16);i++){
     g.fillRect(x,y,1,1);x+=int(3)-1;y++;
   }
 }
 return c;
}
function ornate(type){
 const c=stone(false,type===3),g=c.getContext('2d');
 function r(col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h)}
 function beam(x,y,w,h){
   r('#100c13',x,y,w,h); r('#3f323a',x+1,y+1,w-2,h-3);
   r('#a68a78',x+1,y+1,w-2,1); r('#695358',x+1,y+1,2,h-3);
   r('#281f2a',x+w-3,y+2,2,h-4);
   if(w>6&&h>6){r('#251b22',x+3,y+3,w-6,h-6); r('#54404a',x+4,y+4,w-8,h-8)}
 }
 if(type===1||type===2){
   for(let x=0;x<128;x+=32){
     r('#190f1aa6',x,0,16,128);
     beam(x,0,12,128);
     for(let y=26;y<110;y+=40){beam(x-1,y,14,7)}
   }
 }
 if(type===2||type===3){
   let center=type===3?64:48;
   // Recessos com arcos e grades da fortaleza
   for(let x=center-31;x<center+32;x++){
     const dx=Math.abs(center-x),y=14+Math.floor(dx*.7+dx*dx/40);
     r('#170e19',x,y,1,110-y); r('#987568',x,y+1,1,2);r('#54404a',x,y+3,1,6);
     if(dx<25)r('#090811',x,y+11,1,98-y);
     if(dx<23&&type===3){
       for(let i=y+12;i<108;i++){
         const fire=clamp((i-50)/50+.9*noise(x*.14,i*.07)-.4);
         r(tint([255,65*fire,23],fire+.1),x,i,1,1);
       }
     }
   }
   for(let x=center-24;x<=center+24;x+=8){
     const dx=Math.abs(center-x),y=24+Math.floor(dx*.7+dx*dx/40);
     r('#25141c',x,y,4,108-y);r('#6c3932',x,y,1,108-y);r('#120d15',x+3,y,1,108-y);
   }
   beam(center-29,65,60,5);beam(center-29,101,60,8);
 }
 for(let y of [0,10,110,120])beam(0,y,128,y===0||y===110?10:7);
 for(let i=0;i<2800;i++)r(rnd()<.5?'#00000021':'#fed3ad11',int(128),int(128),1+int(2),1);
 return c;
}
function spark(col){
 const c=canvas(80,80),g=c.getContext('2d');
 const grad=g.createRadialGradient(40,40,0,40,40,40);
 grad.addColorStop(0,col+'ec');grad.addColorStop(.28,col+'77');grad.addColorStop(1,col+'00');
 g.fillStyle=grad; g.fillRect(0,0,80,80); return c;
}
function fireball(){
 const c=canvas(36,36),g=c.getContext('2d');
 for(let y=0;y<36;y++)for(let x=0;x<36;x++){
   const h=Math.hypot(x-18,y-18)+rnd()*4;
   if(h<19){
     g.fillStyle=['#fffede','#ffed6f','#ffb51a','#ff7312','#fa330b','#a6100d'][Math.floor(h/3.2)];
     g.fillRect(x,y,1,1);
   }
 }
 return c;
}
window.Art={canvas,restoreImages,rng,clamp,sky:sky(),floor:stone(true),walls:[stone(),ornate(1),ornate(2),ornate(3)],glow:spark('#ff570d'),ball:fireball()};
})();
