// Decoração das arenas em sprites recortados. O contorno é aplicado
// depois da pintura, inclusive por dentro das asas, grades e correntes.
(() => {
'use strict';
const {canvas,rng,sprites}=Art;
const stone=[0x17111c,0x282335,0x454253,0x655e69,0x908689,0xb7a99b,0xdacbb4,0xfbe3bd];
const brass=[0x1c0f18,0x3a1d20,0x64331f,0x985428,0xbe7c3b,0xeba847,0xffdb78,0xffefa2];
const wood=[0x190c15,0x35161b,0x622820,0x863e26,0xa75e35,0xe19653,0xffbf62];
const blood=[0x240914,0x460716,0x6f0716,0x97161a,0xc6251d,0xf45821];
const ink=stone[0];
function sprite(w,h,paint){
 const c=canvas(w,h),ctx=c.getContext('2d'),im=ctx.createImageData(w,h);
 const rand=rng(w*4321+h),int=n=>Math.floor(rand()*n);
 const raw=new Uint32Array(w*h);
 let reverse=false;
 function box(x,y,a,b,color){
   x=Math.round(x);y=Math.round(y);
   if(reverse)x=w-x-a;
   const left=Math.max(0,x),right=Math.min(w,x+a);
   if(right<=left)return;
   for(let j=Math.max(0,y);j<Math.min(h,y+b);j++)raw.fill(color,j*w+left,j*w+right);
 }
 function both(fn){fn(0);reverse=true;fn(1);reverse=false}
 function line(x,y,u,v,col,size=1){
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
   for(let j=0;j<=n;j++)box(x+(u-x)*j/n,y+(v-y)*j/n,size,size,col)
 }
 function poly(col,...p){
   const ys=p.filter((_,i)=>i%2);
   for(let y=Math.min(...ys);y<Math.max(...ys);y++){
     const edges=[];
     for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
       const a=p[i+1],b=p[j+1];
       if((a>y)!==(b>y))edges.push(Math.round(p[i]+(p[j]-p[i])*(y+.5-a)/(b-a)));
     }
     edges.sort((a,b)=>a-b);
     for(let i=0;i<edges.length;i+=2)box(edges[i],y,edges[i+1]-edges[i],1,col)
   }
 }
 function ring(x,y,rx,ry,col,size=1){
   for(let i=0;i<=128;i++){
     const t=i*Math.PI/64;
     box(x+rx*Math.cos(t),y+ry*Math.sin(t),size,size,col)
   }
 }
 function beam(x,y,a,b,m=stone,d=0){
   box(x,y,a,b,m[0]);box(x+1,y+1,a-2,b-2,m[2-d]);
   box(x+1,y+1,a-3,b-3,m[3-d]);box(x+1,y+1,a-3,1,m[5-d]);
   box(x+1,y+1,1,b-3,m[4-d]);
   if(Math.min(a,b)>=8){
     box(x+3,y+3,a-6,b-6,m[1]);box(x+4,y+4,a-7,b-7,m[2]);
   }
 }
 function skull(x,y){
   const m=stone;
   poly(ink,x-6,y,x+5,y,x+9,y+4,x+8,y+11,x+5,y+13,x+5,y+18,x-5,y+18,x-5,y+13,x-9,y+10,x-9,y+4);
   box(x-7,y+3,14,8,m[3]);box(x-5,y+1,10,11,m[4]);
   box(x-6,y+3,10,8,m[5]);box(x-3,y+1,6,5,m[6]);box(x-4,y+2,5,2,m[7]);
   for(const s of [-1,1]){
     box(x-2+4*s,y+6,4,4,ink);box(x-2+4*s,y+10,4,1,m[4]);
     box(x-1+4*s,y+7,2,2,0x090714);box(x-2+3*s,y+11,4,2,m[5]);
   }
   box(x-1,y+10,2,3,ink);
   for(let i=-4;i<=3;i+=2)box(x+i,y+13,1,3,m[5]);
   box(x-3,y+16,6,1,m[4]);
 }
 function flame(x,y,k){
   poly(0xb3200d,x-k,y,x-k-1,y-2*k,x-2,y-k,x+1,y-4*k,x+k,y-k,x+k+1,y);
   poly(0xff660c,x-k,y,x,y-3*k,x+k,y-k,x+k,y);
   poly(0xffce1e,x-k+1,y,x,y-2*k,x+k-1,y);
   line(x,y-k,x,y,0xfffbc2,2)
 }
 paint({box,poly,line,ring,beam,skull,flame,int,both});
 for(let i=0;i<raw.length;i++){
   let color=raw[i];
   if(!color){
     if(!(i%w&&raw[i-1])&&!(i%w<w-1&&raw[i+1])&&!raw[i-w]&&!raw[i+w])continue;
     color=0x0c0711;
   }
   const k=.89+rand()*.22;
   im.data[4*i]=(color>>16)*k;im.data[4*i+1]=(color>>8&255)*k;
   im.data[4*i+2]=(color&255)*k;im.data[4*i+3]=255;
 }
 ctx.putImageData(im,0,0);
 return c
}

sprites.statue=sprite(124,160,({box,poly,line,ring,beam,int,both})=>{
 const m=stone,b=brass;
 // Auréola fendida, penas quebradas e manto entalhado na pedra.
 for(const [r,col,size] of [[23,b[1],3],[22,b[4],2],[21,b[6],1]]){
   ring(61,28,r,r,col,size);
 }
 for(let i=0;i<20;i++){
   const t=i*Math.PI/10;
   line(62+Math.cos(t)*22,28+Math.sin(t)*22,62+Math.cos(t)*26,28+Math.sin(t)*26,b[4],1);
 }
 box(70,4,5,7,0);box(39,20,4,4,0);
 both(d=>{
   poly(ink,51,49,23,27,9,10,7,36,14,53,25,62,42,78);
   // Vexilos longos na borda e penas curtas sobrepostas na raiz.
   for(let j=0;j<8;j++){
     const x=13+j*3,y=23+j*6,u=2+(j>4?(j-4)*4:0),v=j*14+1+(d&&j===4?-7:0);
     poly(ink,x+8,y-2,u,v,u+1,v+13,x-3,y+8,x+13,y+13);
     poly(m[4-d],x+7,y,u+1,v+3,u+4,v+13,x,y+7,x+11,y+11);
     poly(m[2-d],x,y+5,u+3,v+9,x,y+9,x+10,y+12);
     line(u+1,v+4,x+7,y+2,m[6-d]);
     line(u+5,v+10,x+5,y+5,m[3-d]);
   }
   for(let j=0;j<7;j++){
     const x=33+Math.min(j,3)*3,y=31+j*7;
     poly(ink,x+6,y+2,x-18,y-12,x-14,y+3,x-6,y+10,x+8,y+14);
     poly(m[4-d],x+5,y+4,x-16,y-8,x-11,y+4,x+5,y+12);
     line(x-15,y-7,x+5,y+5,m[6-d]);line(x-12,y+1,x-1,y+7,m[2-d],2)
   }
   poly(ink,62,42,41,49,41,84,25,128,32,137,62,137);
   poly(m[2-d],62,49,45,50,43,85,28,126,39,134,62,133);
   poly(m[4-d],48,54,37,110,27,128,36,123,47,91,52,80);
   poly(m[3-d],49,81,39,120,33,134,50,137,62,131,62,78);
   poly(m[1],49,89,37,128,44,126,43,135,52,124);
   poly(m[5-d],53,88,46,125,51,121,52,130,57,85);
   line(46,86,36,119,m[5-d]);line(46,106,43,121,m[3]);
   poly(ink,47,122,41,129,38,136,56,136,58,129,55,121);
   poly(m[3-d],50,122,43,130,40,134,55,134,55,125);
   box(44,130,8,2,m[5-d]);line(46,129,53,127,m[4-d]);
 });
 // Capuz e máscara votiva quebrada.
 poly(ink,62,14,51,18,45,31,46,42,37,50,52,60,72,60,87,50,78,41,78,30,71,18);
 both(d=>{
   poly(m[4-d],62,16,52,20,46,35,49,42,40,50,55,56,62,55);
   poly(m[2-d],62,20,49,33,52,41,47,49,59,53,62,50);
   poly(m[6-d],62,16,53,20,47,32,56,23,62,21);
   poly(m[1],62,23,51,33,53,42,62,50);
   poly(m[5-d],62,18,50,32,47,40,56,28,62,25);
   poly(0x0d0b17,62,26,51,36,56,45,62,47);
   poly(m[3-d],62,37,55,36,56,41,62,46);
   line(54,33,59,35,blood[4],2);line(56,34,59,35,0xff6f27);
   line(52,43,59,48,m[5-d]);line(44,48,53,51,m[2-d],2);
   poly(ink,62,57,44,43,36,46,28,55,32,65,43,67,48,83,62,90);
   poly(m[4-d],62,59,44,45,36,48,30,55,33,63,44,64,49,82,62,87);
   poly(m[2-d],62,62,41,49,35,56,45,62,50,79,62,86);
   for(let j=0;j<3;j++){
     const y=57+j*6;
     line(45,y,61,y+10,ink,3);line(45,y,61,y+10,m[5-d]);
   }
   // Ombreiras, braços cruzados e manoplas.
   poly(ink,42,44,31,46,25,58,27,64,40,66,51,58,49,49);
   poly(m[3-d],41,46,32,48,27,57,29,62,40,64,49,57,47,50);
   poly(m[5-d],41,47,33,49,28,56,41,54,47,51);
   line(27,60,42,58,b[4-d],2);line(30,59,42,57,b[5-d]);
   poly(ink,28,63,42,62,44,69,58,66,60,76,40,82,32,79);
   poly(m[3-d],30,65,40,64,42,70,57,68,56,75,39,80,33,77);
   line(30,66,33,74,m[5-d],2);
   for(let j=0;j<4;j++){
     const x=35+j*5;
     line(x,71,x+2,78-j,ink,2);line(x,71,x+2,76-j,m[5-d]);
   }
 });
 // Espada cravada no pedestal.
 box(58,57,8,32,ink);box(60,58,4,28,b[3]);
 beam(57,53,10,9,brass);
 both(d=>{
   for(let i=0;i<3;i++){
     const y=65+i*4;
     box(53,y,10,5,ink);box(54,y+1,8,3,m[4-d]);box(55,y+1,6,1,m[6-d]);
   }
   poly(ink,62,81,54,84,56,121,62,136);
   poly(m[5-d*2],62,84,56,86,58,120,62,133);
   line(57,86,59,122,m[7-d]);
   poly(ink,62,78,46,78,40,85,42,89,51,85,62,86);
   poly(b[4-d],62,80,47,80,42,86,51,83,62,85);
   line(48,80,61,80,b[6-d]);
 });
 poly(b[2],62,76,68,81,62,91,56,81);
 poly(b[5],62,77,67,81,62,88,57,81);
 poly(blood[3],62,79,65,81,62,86,59,81);
 line(62,80,62,83,0xff691e);
 line(61,95,61,121,m[3]);
 beam(28,134,68,8);beam(32,140,60,14);beam(25,151,74,8);
 for(let i=0;i<8;i++)box(37+i*7,143,3,6,m[1]);
 for(const [x,y] of [[40,49],[15,37],[45,92],[69,118],[83,138],[74,24]]){
   for(let i=0,j=x;i<9;i++,j+=int(3)-1)box(j,y+i,2,1,ink);
 }
});

// Encosto de madeira rachado e estilhaços de uma travessa.
sprites.pew=sprite(104,52,({box,line,poly,beam,int,both})=>{
 const m=wood;
 beam(5,9,53,16,m);beam(65,12,34,13,m);
 poly(m[3],55,9,68,11,56,14,63,15,54,18);
 poly(m[2],69,13,60,19,67,17,58,24,71,22);
 line(51,10,64,11,m[5]);line(60,23,65,19,m[4]);
 for(let i=0;i<36;i++)box(11+int(33)+(i%2?0:37),12+int(10),3+int(8),1,m[int(3)+1]);
 poly(ink,8,25,96,25,101,36,3,36);
 poly(m[4],10,26,94,26,99,35,5,35);
 box(8,29,88,1,m[1]);box(8,30,88,1,m[5]);box(8,35,88,1,m[5]);
 beam(3,35,98,6,m);
 both(d=>{
   beam(3,7,10,42,m,d);beam(1,44,16,7,m,d);beam(1,5,15,7,m,d);
   poly(m[3-d],7,1,3,5,7,10,12,5);box(6,3,3,3,brass[5-d]);
   beam(1,24,16,11,m,d);box(7,28,3,3,brass[4]);
 });
 for(let i=0;i<21;i++){
   const x=21+int(22);
   box(x,27+int(8),2+int(4),2,blood[1+int(3)]);
   if(!int(4))box(x,34,1,3+int(6),blood[2]);
 }
});
sprites.altar=sprite(132,76,({box,poly,line,skull,beam,flame,int,both})=>{
 beam(14,36,104,32);beam(10,63,112,8);beam(6,69,120,6);
 both(d=>{
   for(let i=0;i<2;i++){
     const x=17+i*14;
     beam(x,35,13,31,stone,d);beam(x+3,37,7,27,brass,d);
     for(const y of [38,57])beam(x-2,y,17,6,stone,d);
   }
 });
 beam(2,26,128,12);beam(7,34,118,6,brass);
 poly(stone[3],3,27,12,19,120,19,129,27);
 line(4,27,127,27,stone[6]);
 // Sangue escorre entre a laje e o pano cerimonial.
 for(let x=32;x<100;x++){
   const drop=10+Math.floor(9*Math.sin(x*.42))+int(11);
   box(x,24,1,drop,blood[1+int(2)]);box(x,23,1,2,blood[3]);
 }
 poly(blood[0],41,24,90,24,90,55,66,70,41,55);
 poly(blood[2],43,25,88,25,88,54,66,67,43,54);
 both(d=>{
   line(46,26,46,53,brass[4-d]);line(46,53,65,65,brass[4-d]);
   line(50,28,51,56,blood[1],2);
   for(let j=0;j<4;j++){
     const x=12+7*j,y=12+(j===1?0:4+int(5));
     box(x-2,y,6,26-y,brass[2]);box(x-1,y,4,25-y,0xffd587);box(x,y,1,23-y,0xfff4b6);
     flame(x,y-1,2)
   }
 });
 poly(brass[3],66,27,82,42,66,60,50,42);
 poly(blood[0],66,29,80,42,66,58,52,42);skull(66,34);
 for(let i=0;i<40;i++)box(40+int(50),19+int(6),2+int(7),2,blood[1+int(4)]);
 skull(53,9);skull(71,7);
 poly(ink,82,21,85,6,90,5,86,22);
 line(85,19,87,7,stone[5],2);line(81,10,92,11,brass[4],2);line(87,7,88,1,brass[3],2);
});
sprites.torchStand=sprite(52,108,({box,poly,line,beam,flame,int,both})=>{
 beam(16,54,20,48);beam(19,56,14,43,brass);
 beam(20,62,12,31);beam(22,61,6,31,brass);
 for(const y of [59,86,92])beam(14,y,24,7,brass);
 beam(10,96,32,7);beam(6,101,40,6);
 poly(ink,1,35,51,35,44,54,34,63,18,63,8,54);
 both(d=>{
   poly(brass[3-d],4,39,16,41,27,59,18,59,9,52);
   line(5,43,10,51,brass[6-d]);line(11,52,19,58,brass[4-d]);
   line(14,43,23,57,brass[5-d],2);
 });
 flame(25,40,10);flame(12,38,6);flame(40,39,6);flame(29,39,7);
 for(let i=0;i<16;i++)box(5+int(42),4+int(34),1+int(2),1+int(3),0xff9312);
 beam(1,38,50,7,brass);
 poly(brass[2],26,36,34,44,26,60,18,44);
 poly(brass[5],26,39,32,44,26,56,20,44);
 poly(blood[3],26,41,30,44,26,52,22,44);
 box(24,43,4,3,0xffb525);
});
sprites.post=sprite(40,76,({box,beam,line,ring})=>{
 beam(11,23,18,47);beam(14,29,8,32,brass);
 beam(6,64,28,7);beam(3,70,34,5);
 for(const y of [25,56])beam(7,y,26,8,brass);
 ring(18,13,11,11,ink,5);ring(19,13,11,11,stone[3],3);ring(19,13,11,11,stone[5]);
 line(9,20,16,24,brass[4],2);
 for(let i=0;i<6;i++){
   const x=26+Math.floor(i*1.6),y=13+i*7;
   ring(x,y,i%2?2:4,5,ink,3);ring(x,y,i%2?2:4,5,stone[4]);
   box(x-2,y-4,2,2,brass[5]);
 }
});
sprites.rail=sprite(88,56,({box,beam,ring,both})=>{
 for(let i=0;i<5;i++){
   const x=i*16+8;
   beam(x,7,9,44);beam(x+2,9,5,39,brass);
   for(const y of [12,37])beam(x-2,y,13,7,brass);
   if(i<4)ring(x+12,28,6,9,brass[3],2);
 }
 beam(1,4,86,9);beam(1,47,86,8);
 both(d=>{
   beam(3,3,15,50,stone,d);beam(1,1,19,8,brass,d);
   box(8,24,4,6,brass[5-d]);
 })
});
sprites.remains=sprite(54,26,({box,skull,line,int})=>{
 for(let i=0;i<92;i++)box(2+int(46),12+int(11),1+int(5),1+int(3),blood[1+int(4)]);
 for(let i=0;i<2;i++){
   line(31,6+10*i,51,20-10*i,stone[2],3);line(31,6+10*i,51,20-10*i,stone[5],2)
 }
 for(let i=0;i<5;i++){
   const x=19+i*4,y=3+Math.abs(i-2);
   line(x,y,x+4,10,stone[2],3);line(x,y,x+4,10,stone[5],2);
   line(x+4,10,x+2,17,stone[4],2);line(x+2,17,x-1,18,blood[3],2)
 }
 skull(11,2);line(9,4,13,8,stone[3]);
 box(13,16,2,5,blood[3]);box(10,18,2,3,blood[2]);
});
})();
