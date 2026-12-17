// Texturas do chão em RGBA. Cada peça equivale a uma casa inteira.
(() => {
'use strict';
const {rng,clamp}=Art;
const tile=()=>new Uint8ClampedArray(128*128*4);
function pixel(dst,x,y,col,light=1){
 const i=((y&127)*128+(x&127))*4;
 dst[i]=(col>>16)*light;dst[i+1]=(col>>8&255)*light;
 dst[i+2]=(col&255)*light;dst[i+3]=255;
}
// Interpola ruído periódico. A crosta e as fendas continuam na peça vizinha.
function magma(){
 const random=rng(1027),table=Float32Array.from({length:1024},random);
 function wave(x,y,scale){
   x/=scale;y/=scale;
   const u=Math.floor(x),v=Math.floor(y),a=x-u,b=y-v,mask=64/scale-1;
   const l=u&mask,r=(u+1)&mask,t=(v&mask)*32,d=((v+1)&mask)*32;
   return (table[t+l]*(1-a)+table[t+r]*a)*(1-b)+(table[d+l]*(1-a)+table[d+r]*a)*b;
 }
 const colors=[0x250e18,0x42121b,0x5d1318,0x871415,0xbc1e0b,0xe73008,0xff510b,
   0xff7010,0xff8c11,0xffac17,0xffcf2e,0xffe858,0xfff7bd];
 const frames=[tile(),tile(),tile(),tile()];
 for(let y=0;y<64;y+=.5)for(let x=0;x<64;x+=.5){
   const grit=wave(x,y,2)-.5,soft=wave(x,y,16);
   const u=x+10*wave(x,y,8)+3*grit,v=y+7*wave(y,x,8)+2*grit;
   const vein=Math.abs(.7*wave(u,v,8)+.3*wave(v,u,4)-.5);
   const heat=.83-2.9*vein+(soft-.48)*.47+grit*.13;
   const pulse=soft*9+wave(v,u,8)*3;
   const light=.9+random()*.21;
   for(let i=0;i<4;i++){
     const t=heat+.081*Math.sin(i*Math.PI/2+pulse);
     const color=colors[clamp(Math.floor(t*colors.length),0,colors.length-1)];
     pixel(frames[i],x*2,y*2,color,light);
   }
 }
 return frames
}
function rivet(dst,x,y){
 for(let v=-6;v<=6;v++)for(let u=-6;u<=6;u++){
   const d=Math.hypot(u,v),edge=u+v<0;
   if(d<=6)pixel(dst,x+u,y+v,d>5?0x140d17:d>3?(edge?0xbc9480:0x3e2a31):edge?0x6a5052:0x251d28)
 }
}
function walkway(side){
 const dst=tile(),random=rng(820+side);
 // Pranchas atravessam as três faixas da ponte na mesma altura.
 for(let y=0;y<128;y++){
   const v=y%32,shade=[1,.81,.94,.89][y>>5];
   let grain=random();
   for(let x=0;x<128;x++){
     if(random()<.055)grain=random();
     const edge=side<0?x:side>0?127-x:128;
     const streak=Math.sin(.083*(x+128*side)+v*1.4);
     let color=v<3?0x1c1017:v===3?0xf39c4a:v>=29?0x4b201b:0xa14d2a;
     if(edge<4)color=edge<2?0xff7719:0xc34315;
     if(edge>=4&&edge<28)color=edge===5?0xd17631:edge<9?0x572e25:0x311e21;
     pixel(dst,x,y,color,shade*(.75+.32*grain+streak*.08+random()*.19))
   }
 }
 if(!side)return dst;
 const cx=side<0?17:110;
 // Desenho periódico dos elos deitados e verticais, com reflexos do rio.
 for(let i=0;i<4;i++){
   const y=32*i;
   for(let v=-14;v<=14;v++)for(let u=-10;u<=10;u++){
     const d=Math.hypot(u,Math.max(0,Math.abs(v)-4));
     if(d<4||d>10)continue;
     const col=d>9||d<5?0x0e0b16:d>8?0xd88650:d<6?0x322634:u<0?0x927573:0x59464e;
     pixel(dst,cx+u,y+v,col);
   }
   for(let v=7;v<=25;v++)for(let u=-4;u<=4;u++){
     const col=Math.abs(u)===4||v===7||v===25?0x180d18:u===-3?0xf2aa64:u<=0?0x997660:0x46313b;
     pixel(dst,cx+u,y+v,col)
   }
   rivet(dst,cx-side*21,y+16)
 }
 return dst
}
function grate(state){
 const dst=tile(),random=rng(610);
 const slots=[ [0x080712,0x0e0913,0x190b16], [0x7a190e,0xd93707,0xff6409], [0xff6504,0xffda21,0xfff798] ][state];
 const bars=[ [0x201421,0x594752,0x8f7d76], [0x51171b,0x82402b,0xfe8222], [0x9e2609,0xed5107,0xffbc24] ][state];
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const edge=Math.min(x,y,127-x,127-y),v=(y+4)%16;
   let color;
   if(edge<2)color=0x120e19;
   else if(edge<5)color=x===edge||y===edge?0xb7a08c:0x2d202b;
   else if(edge<15)color=(x+y)&8?0xbc701e:0x251a20;
   else if(edge<19)color=edge===15?0x1c1118:0x553540;
   else if(Math.abs(x-64)<5)color=x<61?bars[2]:x<66?bars[1]:bars[0];
   else if(v<7)color=v<2?bars[2]:v<5?bars[1]:bars[0];
   else{
     const heat=Math.sin(x*.16+y*.72)+random()*.6;
     color=slots[heat<-.28?0:heat>.78?2:1]
   }
   pixel(dst,x,y,color,.86+random()*.28)
 }
 for(const x of [10,117])for(const y of [10,117])rivet(dst,x,y);
 return dst
}
Art.crossing={lava:magma(),bridge:[-1,0,1].map(walkway),vent:[0,1,2].map(grate)};
})();
