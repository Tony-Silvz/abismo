// Sprites do Abismo. As formas usam coordenadas inteiras e paletas de luz e sombra.
(() => {
'use strict';
const {canvas, rng} = window.Art;
const pal = s => s.split(' ').map(c => '#'+c);
const bone = pal('150d18 311925 5c3030 8b503c bd7952 e4ad71 ffdaa1 fff1c4');
const steel = pal('0a0810 18141e 2e2531 433946 665563 97818a ccb6a6 ffe2ab');
const skin = pal('100711 2c0a1b 590f21 861322 b82323 e13826 ff6435 ff9c54');
const coal = pal('090710 210e1a 391626 61202c 8c2e2c b7422b ea6e35 ffab46');
const fire = pal('340917 771023 b92213 f34010 ff7610 ffa815 ffe65c fffff1');
const ink = '#0d0710';

function paint(c) {
 const ctx = c.getContext('2d'), random = rng(205);
 let X = c.width/2, Y = 0, direction = 1;
 function shift(x,y){ X=c.width/2 + x; Y=y }
 function both(fn) { for (const d of [1,-1]) {direction=d;fn(d)} direction=1 }
 function r(col,x,y,w=1,h=1){
   ctx.fillStyle=col;ctx.fillRect(X+(direction===1?x:-x-w),Y+y,w,h)
 }
 function p(col,...coords) {
   let top=999,bottom=-999;
   for(let i=1;i<coords.length;i+=2){top=Math.min(top,coords[i]);bottom=Math.max(bottom,coords[i])}
   for(let y=top;y<bottom;y++){
     const edges=[];
     for(let i=0,j=coords.length-2;i<coords.length;j=i,i+=2){
       const a=coords[i+1],b=coords[j+1];
       if((a>y)===(b>y))continue;
       edges.push(Math.round(coords[i]+(y+.5-a)*(coords[j]-coords[i])/(b-a)));
     }
     edges.sort((a,b)=>a-b);
     for(let i=0;i<edges.length;i+=2)r(col,edges[i],y,edges[i+1]-edges[i]);
   }
 }
 // Volume musculaire composé de facettes
 function flesh(colors,x,y,w,h,k=0,level=4){
   const cx=x+w/2,cy=y+h/2;
   for(let i=0;i<h;i++){
     const dy=(i+.5-h/2)/(h/2), s=Math.sqrt(1-dy*dy);
     const lo=Math.round(cx-s*w/2+k*dy),hi=Math.round(cx+s*w/2+k*dy);
     for(let j=lo;j<hi;j++){
       const dx=(j+.5-cx-k*dy)/(w/2), z=Math.sqrt(Math.max(0,1-dx*dx-dy*dy));
       const f=(z*.84-dy*.6-dx*.28);
       let n=Math.floor(level-3.1+4.4*f+random()*.6);
       if(z<.35)n=dx>.3&&dy<.55?level:1;
       if(z<.13)n=0;
       r(colors[Math.max(0,Math.min(n,7))],j,i+y);
     }
   }
 }
 function horn(x,y,w,h,bend,colors=bone){
   for(let i=0;i<h;i++){
     const t=i/h, x0=x+bend*Math.sin(t*2.45), size=Math.ceil(w*Math.pow(1-t,.72));
     const a=Math.round(x0-size*.5);
     r(ink,a-1,y-i,size+2);
     for(let j=0;j<size;j++){
       const u=j/size, shine=t*.8+Math.sin(.4+u*3.8)*2.5;
       r(colors[Math.min(7,Math.max(1,Math.floor(2.65+shine+(i%5===3?-1.6:0)+random())))],a+j,y-i)
     }
   }
 }
 return {ctx,both,p,r,shift,flesh,horn};
}

function beast(frame,boss){
 const c=canvas(136,144), {both,p,r,shift,flesh,horn}=paint(c);
 const S=boss?coal:skin, B=boss?fire:bone, F=fire, M=steel;
 const attack=frame===3, bob=frame%2;
 both(d=>{
   // Pernas, joelheiras e cascos fendidos
   const step=frame===0 || frame===3 ? 0 : frame===1? d*2 : -d*2;
   shift(0,step);
   p(ink,6,83,29,72,42,94,38,112,37,127,47,136,46,141,14,141,12,135,21,124,15,108,8,101);
   flesh(S,10,77,30,37,5,3);flesh(S,15,78,14,30,5,4);
   flesh(S,25,83,16,22,3,4);
   p(S[5],33,83,41,95,38,92,35,92);
   flesh(S,19,105,18,24,2,3);
   flesh(M,17,100,22,16,1,3);
   p(M[5],19,104,25,100,34,100,38,105,32,103,25,103,22,107);
   p(M[2],21,114,29,117,37,113,35,126,27,131,22,126);
   p(M[4],22,114,28,117,27,127);
   r(B[4],32,119,2,2);
   p(M[2],16,135,24,127,35,127,44,136,44,138,30,137,27,131,27,138,15,138);
   p(M[4],16,135,22,130,26,130,22,133);p(S[4],34,129,42,134,38,133);
   shift(0,bob);
   // Torso e cinturão
   p(ink,0,20,32,29,43,55,26,85,12,99,0,95);
   horn(32,37,10,22,10,B);
   horn(41,44,8,19,11,B);
   flesh(S,7,22,28,32,8,3);
   flesh(S,2,51,24,35,-5,3);
   for(let i=0;i<3;i++){
     let y=58+i*7;
     p(S[4],12,y+7,25-i*2,y-4,21-i*2,y+3);
     flesh(S,0,y,13-i,10,-1,3);
   }
   p(M[1],0,81,23,77,25,83,0,89);
   p(M[4],0,80,24,76,24,78,0,83);
   for(let i=0;i<3;i++)r(B[4],8+5*i,82-i,2,2);
   p(B[2],0,78,7,80,5,86,0,90);
   p(B[5],0,79,6,80,4,83,2,83,2,86,0,87);r(ink,1,81,3,2);
   flesh(S,0,36,33,26,-2,4);
   p(S[5],3,50,19,43,30,43,24,45);
   p(S[2],9,59,29,52,23,57);
   // Braços com ombreiras
   const reach=attack?-14:0;
   shift(d*reach,bob+(attack?-9:0));
   p(ink,22,36,41,30,55,44,59,61,65,79,63,102,46,105,35,91,43,70,31,60);
   flesh(S,34,43,22,32,5,3);flesh(S,35,49,16,23,4,4);
   flesh(S,25,32,29,26,3,4);
   flesh(M,26,32,29,20,4,boss?4:3);
   p(M[5],27,40,32,34,43,33,50,37,42,35,35,36);
   p(B[4],28,46,47,44,55,48,54,51,47,47,30,48);
   for(let i=0;i<3;i++)r(B[6],35+6*i,41-i%2,2,2);
   horn(49,44,6,12,10,B);
   flesh(S,40,63,23,28,-2,4);flesh(S,46,65,13,23,-3,4);
   p(S[5],55,66,66,55,61,70);p(S[6],57,66,65,57,61,64);
   p(M[1],40,78,59,82,60,90,39,86);
   p(M[4],40,78,60,82,60,84,40,80);
   r(B[6],45,82,3,2);r(B[5],52,84,2,2);
   flesh(S,37,85,23,16,-1,3);
   for(let i=0;i<4;i++){
     const x=37+6*i,y=92-(i-1)*(i-1);
     flesh(S,x,y,7,11,0,4);
     p(ink,x-1,y+7,x+7,y+7,x+4,y+15,x-3,y+19,x,y+13);
     p(B[3],x,y+8,x+6,y+8,x+3,y+15,x-2,y+18,x+1,y+13);
     p(B[6],x,y+8,x+3,y+8,x+1,y+14);
   }
   flesh(S,32,87,10,13,-3,4);p(B[5],29,98,35,98,35,106);
 });
 // Cabeça, chifres e mandíbula
 shift(0,bob+(attack?4:0));
 both(()=>{
   const y=attack?7:0;
   horn(15,29,13,28,13,B);
   p(ink,0,16,15,18,21,27,18,39,23,48,15,44,10,57+y,0,62+y);
   p(S[3],0,17,13,19,18,27,12,39,10,48,0,45);
   flesh(S,0,17,14,15,2,4);
   horn(6,23,6,10,4,S);
   p(S[5],0,22,4,27,2,35,0,37);
   p(S[6],5,28,14,22,12,26);
   p(ink,0,35,16,27,13,36,5,40);
   p(F[3],1,35,15,30,12,36,4,38);
   p(F[5],2,35,13,31,11,35,4,37);
   p(F[7],3,35,11,32,9,35,5,36);
   p(S[4],13,35,19,31,16,41,20,46,12,43,8,47,6,41);
   p(S[6],10,40,17,35,14,40);
   p(ink,0,40,6,42,14,40,11,54+y,0,57+y);
   p(S[5],0,34,5,41,0,40);
   p(S[2],0,39,4,41,0,42);r(ink,2,40,2,1);
   p(S[3],0,54+y,10,51+y,13,45+y,13,53+y,6,58+y,0,60+y);
   p(S[5],0,55+y,9,52+y,6,55+y);
   for(let i=0;i<4;i++){
     let x=1+3*i,h=3+i%2+(i===3?4:0);
     p(bone[6],x-1,44-i,x+2,44-i,x,44-i+h);
     p(bone[4],x-1,54-i+y,x+2,54-i+y,x,51-i+y);
   }
   p(bone[6],10,53+y,14,42+y,14,49+y);
   if(boss){
     p(M[2],0,14,10,18,16,23,4,31,0,36);
     p(B[4],0,16,10,20,4,21,0,33);
     r(F[6],0,22,2,4);
     for(let j=0;j<7;j++){
       r(ink,5+j*4,67-j*3,6,5);r(M[5],5+j*4,67-j*3,5,1);
       r(M[3],5+j*4,68-j*3,1,3);r(M[4],9+j*4,68-j*3,1,3);
     }
   }
 });
 return c;
}

function wraith(frame){
 const c=canvas(144,100), {both,p,r,shift,flesh,horn}=paint(c);
 const b=bone,S=skin,F=fire,M=steel;
 both(()=>{
   const dy=[0,12,23,3][frame];
   // Asas e esporões
   p(ink,11,42,39,15+dy,58,10+dy,71,4+dy,64,18+dy,69,47+dy,55,43+dy,51,60+dy,39,54+dy,32,70,16,60);
   p(S[2],19,42,46,19+dy,66,10+dy,61,18+dy,66,42+dy,56,38+dy,50,55+dy,39,48+dy,31,63,20,58);
   for(let i=0;i<3;i++){
     let x=65-i*14,y=40+i*9+dy;
     p(S[4],51,20+dy,x,y,x-9,y-8);
     p(S[5],51,20+dy,x,y,x-5,y-8);
     p(ink,50,18+dy,x-9,y-6,x-12,y+2);
   }
   p(M[4],18,38,39,17+dy,58,12+dy,69,7+dy,58,16+dy,42,20+dy);
   p(b[5],36,21+dy,42,9+dy,42,18+dy);
   p(ink,0,13,18,18,26,35,24,56,15,64,10,78,0,84);
   horn(18,35,10,30,11);
   flesh(b,0,17,22,31,1,4);
   p(b[5],0,20,12,21,19,31,15,28,0,26);
   p(b[3],0,32,19,27,23,42,19,51,9,56,0,55);
   p(ink,0,41,15,33,22,37,17,50,4,49);
   p(F[3],1,42,17,36,15,45,7,49);
   p(F[5],4,42,16,37,13,45,7,47);
   p(F[7],7,42,14,39,11,45,8,45);
   p(b[6],1,37,18,30,14,34,3,40);
   p(b[5],0,41,4,50,19,49,21,56,12,56,10,60,0,57);
   p(b[7],9,52,20,49,18,52);
   p(ink,0,49,3,55,0,54);
   p(S[3],0,61,13,58,9,73,0,77);
   p(ink,0,62,11,60,7,71,0,72);
   for(let i=0;i<4;i++){
     const x=i*3+1;
     p(b[6],x-1,56,x+2,56,x,62+(i%2)*3);
     p(b[5],x-1,75-i,x+2,75-i,x,68-i);
   }
   p(b[4],0,75,13,70,15,60,13,76,0,82);
   p(b[6],0,75,8,73,4,77,0,78);
   p(S[3],20,57,27,66,20,82,23,97,16,83,21,68,16,63);
   p(S[5],21,61,25,66,22,74);
 });
 return c;
}
const sprites = {};
for(const name of ['demon','boss','skull']){
 sprites[name]=Array.from({length:4},(_,i)=>name==='skull'?wraith(i):beast(i,name==='boss'));
}
window.Art.sprites=sprites;
window.Art.paint=paint;
})();
