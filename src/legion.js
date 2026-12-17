// Legião. A animação troca poses já desenhadas em canvases transparentes.
(() => {
'use strict';
const {canvas,paint,rng,sprites}=window.Art;
const colors=s=>s.split(' ').map(c=>'#'+c);
const I='#090711';
const B=colors('120916 33182b 714135 9d644c bb8c6a e2b785 ffdfaa fff9e4');
const A=colors('15091b 43172b 702e23 9f4e26 c4802c f2ac36 ffe370 fffbc8');
const F=colors('22091a 721027 b7131c f03918 ff6b0d ffad17 ffe05c ffffeb');
const R=colors('110819 380d23 610d22 841726 af1e25 dc3523 ff6137 ffab69');
const G=colors('07151c 0d2923 0e4736 086745 0e9963 30d56f 75ff91 e6ffb5');
const S=colors('110d19 231f2c 3e3441 614f53 846863 a78673 d4ae8f ffdbad');
const P=colors('160e23 3c1035 6e0d4a 99105f cc126d fd2884 ff88d2 fff2ff');
const C=colors('0a0c1d 131934 212f54 274c78 467fab 69bede abedfc f5ffff');
const T=colors('070e1d 0a2035 123458 0b4c64 10748a 22afb2 66f6df e3ffff');
const V=colors('0d111b 202136 3a2743 54335e 7a4581 a666ac da96d5 fbd5ca');
const L=colors('10131a 25331c 405717 557815 7ca618 a9e71f d7ff41 fbffbb');

function animate(name,w,h,body,remains,palette,ghost=false){
  sprites[name]=Array.from({length:8},(_,frame)=>{
    const c=canvas(w,h), art=paint(c), {shift,r,p,flesh,both}=art;
    const rand=rng(141+frame);
    const step=[0,1,-1,0,0,0,0,0][frame];
    const charge=frame===3, hit=frame===4, hurt=frame===5, fall=frame===6;
    const heat=hit?2:charge?1:0;
    function beam(pal,x,y,x2,y2,size,shine=4){
      const n=Math.max(1,Math.abs(x2-x),Math.abs(y2-y));
      for(let layer=0;layer<3;layer++)for(let i=0;i<=n;i++){
        const a=Math.round(x+(x2-x)*i/n)-Math.floor(size/2), b=Math.round(y+(y2-y)*i/n)-Math.floor(size/2);
        if(layer===0)r(pal[0],a,b,size,size);
        if(layer===1)r(pal[shine-2],a+1,b+1,size-2,size-2);
        if(layer===2)r(pal[shine],a+1,b+1,size-4,size-4);
      }
    }
    function gem(pal,x,y,size,light=0){
      const u=Math.round(size*.67);
      p(I,x,y-size-1,x+u+1,y,x,y+size+1,x-u-1,y);
      p(pal[3+light],x,y-size,x+u,y,x,y+size,x-u,y);
      p(pal[5+light],x,y-size,x+u,y,x-1,y+2,x-u,y);
      r(pal[7],x-1,y-2,2,3);
    }
    const pose={...art,step,charge,hit,hurt,fall,heat,beam,gem,rand};
    if(frame!==7) body(pose);
    else {
      // Restos exclusivos junto ao chão e partículas da dissipação.
      shift(0,h);
      for(let i=0;i<22;i++){
        const x=Math.round((rand()-.5)*(w-28)),y=Math.round(rand()*8);
        if(!ghost)flesh(palette,x,-y-7,5+Math.floor(rand()*7),6,0,2);
        r(palette[5+i%3],x,-6-Math.floor(rand()*h*.37),1+i%2,2+i%3);
      }
      remains(pose);
    }
    if(hurt||fall){
      shift(0,0);
      for(let i=0;i<23;i++){
        const x=Math.round((rand()-.5)*(w-14)),y=Math.round((.15+rand()*.65)*h);
        r((ghost?palette:R)[i%3+4],x,y,1+i%3,1+i%4);
      }
    }
    return c;
  });
}

animate('hound',112,92,({p,r,both,shift,horn,flesh,step,charge,hit,hurt,fall,heat})=>{
  const y=fall?20:charge?9:hit?-4:hurt?4:Math.abs(step)*2;
  // Cauda de fogo, jarretes e garras.
  shift(hurt?-4:0,y);
  p(I,6,46,26,17,32,18,40,9,39,24,50,19,45,34,25,44);
  p(F[3],13,40,28,20,33,21,39,13,37,30,46,23,43,31,28,41);
  p(F[6],23,36,31,25,31,30,40,28,35,35);
  both(d=>{
    shift(0,0);
    const s=d*step;
    flesh(R,24,32+y,22,26,3,3);
    p(I,27,43+y,44,46+y,43,60+s*5,50,67+s*5,34,67+s*5,29,60+s*4);
    p(R[3],30,49+y,42,53+y,39,59+s*5,47,65+s*5,35,65+s*5);
    shift(0,y);
    flesh(R,1,23,35,39,-5,4);
    p(R[2],11,33,39,25,34,36,50,44,32,45,13,53);
    p(R[5],24,31,38,27,28,35,40,37,18,40);
    const u=hit?41:fall?43:31+s*3,v=fall?87:hit?69:85-s*5;
    shift(0,0);
    p(I,15,42+y,36,42+y,u+6,v-18,u+12,v-6,u+11,v, u-11,v, u-10,v-11,17,62+y);
    flesh(R,14,36+y,23,26,2,4);
    p(R[3],19,50+y,32,44+y,u+3,v-18,u+9,v-5,u-8,v-5,u-6,v-14);
    p(R[5],19,54+y,28,48+y,u-4,v-12);
    for(let i=-1;i<=1;i++){
      const a=u+i*6;
      flesh(R,a-4,v-13,9,11,1,4);
      p(B[6],a-2,v-6,a+2,v-7,a+3,v);
    }
    shift(0,y);
    horn(25,33,7,19,12,F);
    p(I,0,51,26,31,33,36,30,48,11,62,0,64);
    p(S[2],0,53,27,34,31,37,29,45,10,60,0,62);
    p(A[4],10,58,30,41,29,46);
    for(let i=0;i<3;i++){
      const x=13+7*i,b=53-5*i;
      p(B[3],x-2,b,x+2,b-5,x+8,b+3);
      p(B[6],x,b-3,x+2,b-5,x+8,b+3);
    }
  });
  // Orelhas altas e focinho de molosso.
  shift(hurt?6:0,fall?22:y+(hit?10:charge?4:0));
  const jaw=hit?12:charge?4:0;
  both(()=>{
    p(I,4,16,26,3,25,23,32,33,25,34,28,45,15,41,10,54,0,61);
    p(R[4],6,16,24,6,23,26,30,32,23,31,26,42,12,39,0,55);
    p(R[1],12,20,23,9,19,26);
    p(R[6],5,18,24,6,11,21,21,26,7,23);
    p(R[2],0,14,14,18,22,26,14,34,15,45,0,49);
    p(R[5],0,15,13,18,19,25,6,22,0,33);
    p(I,0,32,20,23,16,34,4,38);
    p(F[4+heat],2,32,17,26,13,33,4,36);
    if(!hurt&&!fall)p(F[7],4,32,14,28,10,33,5,34);
    p(R[5],14,36,23,30,19,36,22,39);
    p(I,0,39,15,36,13,51+jaw,7,58+jaw,0,59+jaw);
    p(R[4],0,53+jaw,9,52+jaw,13,47+jaw,10,56+jaw,0,58+jaw);
    p(R[4],0,32,13,39,13,44,0,47);
    p(I,0,35,9,38,7,42,0,45);
    r(S[4],1,36,4,2);
    for(let i=0;i<3;i++){
      const x=2+4*i;
      p(B[6],x-2,45-i,x+2,44-i,x+1,50+(i===2?5:0));
      p(B[4],x-2,54+jaw,x+2,53+jaw,x,50+jaw);
    }
    if(hit)p(F[5],0,53,7,54,3,63,0,58);
  });
},({p,r,flesh,both})=>{
  flesh(R,-26,-24,52,22,2,3);
  both(()=>{
    p(R[4],5,-16,22,-33,17,-14,35,-9,0,-6);
    p(I,2,-12,17,-19,13,-11);
    p(B[5],7,-9,11,-11,10,-3);
    r(A[4],20,-10,6,3);
  });
},R);

animate('shaman',120,144,({p,r,both,shift,horn,flesh,beam,gem,step,charge,hit,hurt,fall,heat})=>{
  const y=fall?37:hurt?8:hit?5:charge?-4:Math.abs(step)*2;
  both(d=>{
    const x=16+step*d*5;
    p(I,4,80+y,22,84+y,x+8,128,x+16,140,x-5,140,3,119);
    p(G[2],8,88+y,20,90+y,x+4,130,x+13,138,x-3,138);
    if(!fall){
      p(G[4],8,88+y,17,91+y,x+1,118,x-4,129);
      for(let i=0;i<3;i++)p(B[4],x-6,114+5*i,x+4,111+5*i,x+4,114+5*i,x-5,117+5*i);
    }
    r(B[4],x,133,6,3);
    shift(0,y);
    p(I,0,40,29,36,37,57,23,73,31,101,23,94,19,105,0,99);
    p(G[3],0,44,27,39,34,57,20,70,28,97,22,91,18,102,0,94);
    p(G[5],9,58,27,41,18,64,20,84,10,74);
    p(G[1],0,55,8,60,13,96,5,88,0,98);
    p(G[5],0,68,6,76,0,92);
    p(B[3],0,74,20,71,22,78,0,84);
    p(A[5],0,75,20,72,21,74,0,78);
    for(let i=0;i<4;i++)r(A[6],i*5,80-i,3,2);
    // Manto de folhas e placas de osso.
    for(let i=0;i<4;i++){
      const a=12+i*5;
      p(G[1],a,37,a+8,40+i,a+12,56-i,a+7,51,a+6,62-i);
      p(G[5],a,40,a+7,42+i,a+10,53-i);
      p(B[5],a,43,a+3,44,a+4,56-i);
    }
    shift(0,0);
  });
  const sy=fall?9:hit?8:charge?-5:step*3;
  shift(39,sy);
  beam(B,0,26,-8,130,7);
  for(let i=0;i<4;i++)r(A[5],-6,43+i*5,8,2);
  both(()=>{
    p(I,0,48,13,23,17,7,6,12,5,27,0,31);
    p(B[4],0,45,12,22,15,10,8,14,7,27,0,33);
    p(B[6],9,16,15,10,7,29);
    p(A[4],0,37,18,24,13,33,0,42);
  });
  gem(G,0,22,13+heat*2,heat);
  if(heat){r(G[7],-16,21,32,2);r(G[6],-1,6,2,30)}
  shift(0,y);
  gem(A,0,78,8);
  both(d=>{
    const u=d>0?35:41,v=d>0?63+sy-y:hit?43:charge?31:73+step*6;
    beam(G,25,51,u,v,14,3);flesh(G,u-8,v-6,15,16,0,4);
    for(let i=0;i<3;i++)r(B[5],u-5+i*4,v-4,3,6);
    if(d<0){
      gem(G,u,v-9,8+heat*2,heat);
      if(heat)for(let j=0;j<3;j++)r(G[6],u-7+j*6,v-22-(j%2)*4,2,5);
    }
  });
  shift(hurt?-6:0,y);
  both(()=>{
    horn(12,31,9,23,13,B);
    p(I,0,13,14,18,20,35,12,45,9,62,0,68);
    p(B[4],0,15,13,19,18,34,10,45,7,60,0,65);
    p(B[6],0,19,12,21,15,29,5,27,0,35);
    p(I,0,34,14,27,16,37,6,43,0,38);
    p(G[5+heat],3,35,13,31,9,38,4,38);
    p(G[7],4,35,10,33,6,37);
    p(B[6],0,35,5,42,4,53,0,55);
    p(I,1,41,4,46,1,49);
    p(B[7],6,46,10,43,8,59);
    r(I,1,56,2,7);r(I,5,53,2,6);
  });
  gem(G,0,20,11,heat);
},({p,r,beam,flesh,gem,both})=>{
  beam(B,-43,-3,32,-16,6);
  gem(G,34,-15,10);
  flesh(G,-28,-26,43,24,0,4);flesh(B,-20,-25,25,19);
  p(B[5],-17,-15,1,-13,5,-3,-9,-5);
  r(I,-15,-18,6,5);r(I,-6,-18,6,5);
},G);

// Basalto rachado e juntas de lava.
function stone({p,r,rand},x,y,w,h,k=3){
  const u=x+w,v=y+h,m=x+(w>>1);
  p(I,x,y+4,m,y-2,u-5,y,u+1,y+6,u-2,v-2,m,v+2,x-2,v-5);
  p(S[k],x+1,y+5,m,y,u-5,y+2,u-1,y+6,u-4,v-3,m,v,x,v-6);
  p(S[k+2],x,y+5,m,y,u-5,y+2,u-10,y+6,m-4,y+8);
  p(S[k+3],x,y+5,m,y,m+5,y+2,x+6,y+5);
  p(S[k-1],m-3,y+9,u-2,y+5,u-4,v-3,m,v);
  p(S[1],x,v-6,m,v-4,u-4,v-10,u-4,v-3,m,v);
  for(let i=0;i<w*.28;i++)r(S[k+i%2],x+3+Math.floor(rand()*(w-9)),y+5+Math.floor(rand()*(h-10)),2);
}
animate('golem',150,144,a=>{
  const {p,r,shift,both,step,hit,charge,hurt,fall,heat,gem}=a;
  const y=fall?35:charge?-7:hit?17:hurt?6:Math.abs(step)*3;
  both(d=>{
    shift(d*step*3,step*d*3);
    stone(a,9,78,26,34);stone(a,14,105,24,25);
    p(F[4+heat],18,108,30,117,21,113,27,124);
    stone(a,11,124,36,14);
    shift(0,y);
    p(I,1,17,37,29,47,49,25,91,0,103);
    p(F[3+heat],0,22,34,31,38,50,22,88,0,100);
    for(let i=0;i<3;i++)stone(a,1,52+i*16,30-i*3,15);
    stone(a,0,33,35,29,4);
    p(F[4+heat],25,34,16,47,24,46,8,60,19,49,11,50);
    const arm=charge?8:hit?108:fall?105:69+step*d*7;
    p(I,38,26,56,37,62,61,36,69);
    stone(a,27,22,28,34);
    shift(0,0);
    p(F[3+heat],41,48+y,59,41+y,64,arm+10,41,arm+19);
    stone(a,34,Math.floor((arm+39+y)/2),31,24);
    stone(a,42,arm,30,29,4);
    p(F[3+heat],46,arm+5,62,arm+13,55,arm+16,64,arm+25,50,arm+15,56,arm+12);
    for(let i=0;i<3;i++)stone(a,39+i*12,arm+20-i%2*2,10,13);
    if(hit)for(let i=0;i<4;i++){
      const x=38+i*9;
      p(F[4+i%3],x,143,x+4,132-i*6,x+6,143);
    }
    shift(0,y);
    stone(a,22,23,33,22,4);
    stone(a,41,32,24,19);
    p(F[5],30,24,44,30,36,33,45,43,32,33,40,30);
    p(S[1],0,8,13,12,20,32,14,51,0,54);
    p(S[4],0,10,12,13,18,28,14,46,0,53);
    p(S[6],0,10,12,13,17,22,9,17,0,19);
    p(S[2],0,23,16,26,13,43,0,46);
    p(I,0,30,19,22,15,36,4,40);
    p(F[4+heat],1,31,16,25,12,34,3,36);
    p(F[7],3,31,12,29,5,34);
    p(S[4],0,37,14,41,10,50,0,53);
    r(S[1],2,42,2,8);r(S[1],7,43,2,5);
  });
  gem(F,0,65,12+heat*3,heat);
},a=>{
  for(let i=0;i<5;i++)stone(a,i*21-56,-19-(i%2)*12,25,15);
  stone(a,-15,-36,32,24,4);
  a.p(F[5],-14,-29,4,-24,-3,-14,0,-22);
},S);

animate('eye',132,106,({both,p,r,flesh,shift,step,charge,hit,hurt,fall,heat,beam,gem})=>{
  const y=fall?32:hurt?9:charge?-3:hit?6:step*3;
  both(d=>{
    const s=step*d;
    // Tentáculos articulados que se dobram em arcos distintos.
    for(let i=0;i<3;i++){
      const pts=[
        [[20,40+y],[42,32+y],[47,18+y],[60,12+y+s*4],[55,5+y]],
        [[26,43+y],[49,54+y],[58,45+y+s*6],[62,33+y]],
        [[14,58+y],[28,Math.min(99,79+y)],[43+s*6,84],[48+s*6,74],[44+s*7,65]]
      ][i];
      for(let j=0;j<pts.length-1;j++)beam(V,...pts[j],...pts[j+1],13-3*j,4);
      for(let j=1;j<pts.length-1;j++){
        const [x,z]=pts[j];flesh(V,x-4,z-5,9,10,1,3);r(P[6],x-3,z-2,3,2);
      }
    }
    if(!fall){
      beam(V,9,63+y,11,86+s*5,10);
      beam(P,11,86+s*5,6+s*4,99+s*4,6);
    }
    shift(0,0);
  });
  shift(hurt?7:0,y);
  flesh(V,-36,7,72,66,0,5);
  both(()=>{
    for(let i=0;i<3;i++){
      const x=6+i*12,z=16+i*i*2;
      p(I,x-6,z+6,x+4,z-9,x+9,z+5);
      p(V[5],x-4,z+5,x+4,z-7,x+5,z+4);
    }
    p(I,0,14,19,17,34,31,35,46,23,60,0,65);
    p(P[3],0,16,18,19,32,31,34,43,20,58,0,62);
    p(V[6],0,20,15,21,32,31,30,38,22,53,0,58);
    p(B[7],0,22,16,24,31,33,26,43,12,50,0,52);
    p(P[5],31,34,23,33,18,28,25,32,29,29);
    p(P[4],27,42,23,47,16,45,19,46,16,52);
  });
  const size=18+heat*2;
  flesh(P,-size,39-size,2*size,2*size,0,5);
  gem(P,0,39,16+heat*2,heat);
  p(I,0,21,-5,38,0,58,5,38);
  r(P[7],-8,26,6,6);r(P[7],-3,32,3,3);
  if(hit){r(P[5],-58,37,116,4);r(P[7],-60,38,120,2);r(P[7],-2,12,4,54)}
  if(hurt||fall)both(()=>{
    p(V[2],0,12,20,19,34,32,0,40+(fall?5:0));
    p(V[3],0,63,18,59,34,38,0,48-(fall?5:0));
  });
},({flesh,beam,r})=>{
  beam(V,-31,-14,-4,-8,8);beam(P,8,-10,37,-15,7);
  flesh(V,-23,-25,46,20);flesh(P,-12,-20,23,13);r(I,-7,-15,13,3);
},P);

animate('leech',168,80,({both,p,r,shift,horn,flesh,step,charge,hit,hurt,fall,heat})=>{
  const y=fall?12:charge?-4:hit?3:step*3;
  both(d=>{
    const x=hit?81:75,z=fall?43:step>0?4:step<0?38:hit?3:20;
    // As pontas das asas acompanham a batida e o mergulho.
    p(I,10,30+y,37,10+y,x,z,x-12,z+13,x-6,z+31,x-19,z+27,49,58+y,32,49+y,23,68+y,7,52+y);
    p(R[3],12,33+y,37,12+y,x-4,z+2,x-14,z+13,x-9,z+28,x-20,z+24,48,55+y,31,46+y,22,64+y,9,51+y);
    p(R[5],36,17+y,x-8,z+4,x-17,z+14,x-12,z+22);
    p(R[4],36,17+y,x-23,z+23,47,50+y);
    p(R[1],29,25+y,39,16+y,48,55+y,32,46+y);
    p(R[4],20,28+y,34,17+y,22,59+y);
    p(I,14,28+y,35,8+y,x,z,x-18,z+9,41,18+y,49,58+y,34,20+y,18,38+y);
    p(V[3],14,28+y,36,10+y,x-3,z+1,40,16+y,35,15+y);
    p(R[6],18,26+y,37,10+y,x-9,z+2,37,13+y);
    horn(38,17+y,7,12,10,B);
    shift(0,y);
    p(I,6,44,17,43,21,55,15,63,14,54,11,62,9,51);
    p(R[4],10,46,16,45,18,53,14,50,11,55);
    shift(0,0);
  });
  shift(hurt?-5:0,y);
  flesh(R,-18,25,36,36,0,5);
  const jaw=hit?10:charge?5:0;
  both(()=>{
    p(I,0,16,11,18,31,6,25,31,20,41,11,58+jaw,0,61+jaw);
    p(R[4],0,18,11,21,29,9,23,30,18,39,9,53+jaw,0,59+jaw);
    p(R[1],14,22,26,14,20,33);
    p(R[6],13,19,28,11,18,20,17,32);
    p(I,0,29,21,22,16,33,3,36);
    p(F[5+heat],2,30,18,25,13,31,5,34);
    p(I,0,35,18,34,12,48+jaw,0,57+jaw);
    p(P[4],0,48,8,49,0,55+jaw);
    for(let i=0;i<3;i++){
      const x=3+i*5;
      p(B[6],x-3,37,x+3,35,x-1,45+(i===2?10:0));
      p(B[5],x-2,55+jaw-i*4,x+2,54+jaw-i*4,x,49+jaw-i*4);
    }
    p(R[6],0,24,6,32,8,39,0,37);r(I,1,32,3,3);
    if(hit)r(R[6],11,54,2,11);
  });
},({p,flesh,both})=>{
  both(()=>{p(R[2],0,-4,29,-22,66,-9,39,-11,43,-4);p(R[5],5,-8,30,-22,53,-12,29,-17)});
  flesh(R,-14,-21,28,18);
},R);

animate('reaper',150,154,({both,p,r,shift,flesh,step,charge,hit,hurt,fall,heat,beam,gem})=>{
  const y=fall?40:hurt?8:charge?-5:hit?12:step*4;
  both(d=>{
    const x=d*step*7;
    p(C[2],0,53+y,24,49+y,25,84+y,47+x,131,32+x,119,21+x,145,8+x,118,0,150);
    p(C[4],0,64+y,16,53+y,16,81+y,31+x,123,22+x,112,19+x,140,9+x,101,0,144);
    p(C[6],2,90+y,8,100,2,140,0,121);
    p(C[5],21,78+y,47+x,131,32+x,118);
    p(C[6],20+x,131,26+x,120,20+x,145);
    r(C[5],8+x,143,2,5);r(C[6],31+x,131,2,6);
    shift(0,y);
    p(I,0,43,30,34,45,55,34,54,29,83,12,73,0,91);
    p(C[2],0,44,29,36,42,53,33,49,27,78,17,66,0,88);
    p(C[4],8,47,30,37,38,47,26,45,17,65);
    p(C[6],13,47,29,37,39,48,29,41);
    p(C[5],16,65,27,47,24,66,19,77);
    for(let i=0;i<3;i++){
      const z=56+i*6;
      p(C[5],0,z,13,z-4,13,z,0,z+4);
      p(C[7],0,z,13,z-4,9,z-1);
    }
    shift(0,0);
  });
  // A foice desce do ombro num arco horizontal.
  const sx=hit?-35:charge?54:45+step*4,sy=fall?52:hit?61:charge?9:14+step*4;
  beam(C,sx,sy,hit?57:-14,fall?141:hit?105:124,7,4);
  shift(sx,sy);
  const sign=hit?-1:1;
  const blade=(c,...xy)=>p(c,...xy.map((v,i)=>i%2?v:v*sign));
  blade(I,10,-6,-18,-9,-50,-4,-81,14,-100,36,-72,22,-38,14,5,15);
  blade(C[4],8,-4,-18,-7,-49,-2,-80,15,-94,32,-73,20,-38,12,4,13);
  blade(C[6],6,1,-29,1,-63,10,-94,32,-70,20,-36,11,3,12);
  blade(C[7],3,6,-37,9,-70,20,-38,12,2,13);
  gem(C,0,4,9,heat);
  shift(0,y);
  both(()=>{
    p(I,0,8,14,16,24,36,14,54,0,64);
    p(C[3],0,10,13,17,22,36,12,52,0,61);
    p(C[6],0,11,12,18,21,35,12,24,0,17);
    p(I,0,19,11,25,16,39,9,52,0,59);
    p(C[5],0,25,10,29,12,38,9,43,6,47,5,53,0,55);
    p(C[7],0,26,8,29,10,35,0,33);
    p(I,0,35,12,33,10,42,2,43);
    p(C[6],2,37,11,35,5,40);
    r(I,1,43,2,4);r(I,1,49,1,5);r(I,4,48,1,5);
    p(C[5],16,32,19,42,8,58,14,47);
  });
  shift(0,0);
  for(const k of [.33,.65]){
    const x=Math.round(sx+((hit?57:-14)-sx)*k),z=Math.round(sy+((fall?141:hit?105:124)-sy)*k);
    beam(C,k<.5?25:-25,54+y,x,z,14,3);
    flesh(C,x-7,z-6,15,14,0,4);
    for(let i=0;i<4;i++)r(C[7],x-6+i*3,z-4,2,8);
  }
  if(hit)p(C[6],-70,78,-22,99,72,94,-19,102);
},({p,r,flesh,both,beam})=>{
  beam(C,-44,-8,24,-20,6);
  p(C[6],22,-22,54,-21,70,-8,52,-15,23,-13);
  flesh(C,-16,-29,29,22);r(I,-10,-21,7,5);r(I,1,-21,7,5);
  both(()=>p(C[6],7,-6,23,-35,19,-19,30,-32,19,-8));
},C,true);

animate('brood',156,132,({both,p,r,shift,flesh,horn,step,charge,hit,hurt,fall,heat,beam,gem})=>{
  const y=fall?25:hurt?8:charge?-4:hit?6:Math.abs(step)*3;
  // Três pares de patas finas e pinças de louva-a-deus.
  both(d=>{
    for(let i=0;i<3;i++){
      const s=d*step*(i===1?-1:1),x=62-i*8+s*4,z=47+i*24+s*4;
      const tip=74-i*11+s*3, foot=96+i*16-Math.max(0,s)*10;
      beam(V,21,66+y,x,z,11,4);
      p(I,x-7,z,x+5,z-6,tip,foot,tip-6,foot-9);
      p(V[4],x-4,z,x+3,z,tip-1,foot-8);
      p(L[5],x,z,x+3,z,tip-3,foot-17);
      flesh(V,x-6,z-5,12,13,0,4);r(L[6],x-2,z-3,4,3);
    }
  });
  shift(0,y);
  // Bolsa ventral translúcida, com ovos em vários estágios.
  flesh(V,-40,32,80,72,0,5);
  flesh(L,-32,40,64,62,0,4+heat);
  for(let row=0;row<3;row++){
    const n=4-row;
    for(let i=0;i<n;i++){
      const x=i*14-7*(n-1), z=60+row*13;
      flesh(L,x-7,z-8,14,17,0,6);
      r(L[7],x-4,z-4,4,3);r(G[3],x+1,z+2,3,4);
    }
  }
  both(()=>{
    for(let i=0;i<3;i++){
      const z=54+i*13;
      p(V[2],36,z-9,28,z+6,13,z+11,22,z+13,35,z+6);
      p(V[5],36,z-9,28,z+6,13,z+11,30,z+8);
    }
    const z=hit?79:charge?28:45;
    p(I,16,44,49,z-15,62,z,46,z+21,41,z+14,49,z+1);
    p(V[4],20,44,48,z-13,60,z,47,z+18,43,z+15,52,z+1);
    p(V[6],21,43,48,z-12,57,z,46,z-6);
    p(B[5],56,z+5,47,z+18,27,z+21,45,z+12);
    horn(15,28,10,22,15,V);
    p(I,0,13,20,19,27,37,19,54,7,59,0,53);
    p(V[4],0,15,18,20,25,36,17,52,7,56,0,52);
    p(V[6],0,16,20,23,13,30,9,24);
    p(I,0,40,13,27,23,29,20,44,5,49);
    flesh(L,6,30,15,14,-2,6);
    r(L[7],10,32,5,4);
    p(I,11,47,21,41,15,61,3,66);
    p(B[5],13,47,19,44,13,59,5,64);
    p(L[6],3,46,8,49,3,57);
  });
  gem(L,0,27,12,heat);
  if(hit)both(()=>{flesh(L,5,95,18,22);r(L[7],9,99,5,4)});
},({flesh,r,both})=>{
  flesh(V,-41,-22,82,17);
  both(()=>{flesh(L,9,-24,17,18);flesh(L,26,-18,13,14);r(L[7],12,-20,5,3)});
},L);

animate('leviathan',204,158,({p,r,both,shift,flesh,horn,beam,gem,heat,hit,charge,step,hurt,fall})=>{
  const sway=hurt?-8:step*5, bob=fall?47:hit?19:charge?-3:hurt?8:Math.abs(step)*3;
  // Cauda enrolada com escamas de cobre e espinhos dorsais.
  both(d=>{
    const s=d*step;
    shift(0,s*2);
    for(let j=0;j<5;j++)horn(43+j*10,113+j,11,19-j,8,A);
    flesh(T,11,96,82,45,1,4);
    flesh(T,2,119,72,35,-3,4);
    for(let j=0;j<6;j++){
      const x=10+j*10,z=126+Math.floor((j-2)**2*.5);
      p(T[2],x,z,x+8,z+6,x+4,z+16,x-4,z+6);
      p(T[5],x,z,x+8,z+6,x+3,z+9,x-3,z+6);
      p(T[6],x,z,x+5,z+3,x,z+4);
      p(A[4],x+3,z+9,x+7,z+7,x+4,z+13);
    }
    shift(0,0);
  });

  // As três cabeças oscilam sobre pescoços articulados separadamente.
  function head(d){
    const center=d===0;
    const x=center?sway:d*(hit?67:charge?47:56)+step*3;
    const y=center?bob:(fall?79:hit?55:charge?20:31+d*step*8);
    const n=center?9:6;
    for(let i=n;i>=0;i--){
      const a=i/n, bend=center?Math.sin(a*5)*sway:d*Math.sin(a*3.3)*12;
      const k=Math.round(x*(1-a)+d*28*a+bend);
      const z=Math.round(y+40+(86-y)*a), size=(center?23:17)+Math.floor(a*5);
      shift(k,z);
      if(i%2===0)both(()=>{
        p(A[3],size-4,-4,size+10,-15,size-1,8);
        p(A[6],size-4,-4,size+10,-15,size,0);
      });
      flesh(T,-size,-15,2*size,28,1,4);
      both(()=>{
        p(T[2],0,-9,size-5,-11,size-7,3,0,10);
        p(T[4],0,-8,size-7,-10,size-9,0,0,7);
        p(i%3===0?A[5]:T[6],0,2,size-9,-4,size-10,0,0,7);
      });
    }
    shift(x,y);
    const jaw=hit?13:charge?6:0;
    both(()=>{
      // Barbatanas, presas e crista dourada.
      p(I,9,26,26,14,33,8,30,25,34,24,25,41,29,49,9,43);
      p(T[4],10,28,31,12,25,31,31,27,23,41,26,47,8,40);
      p(T[6],13,31,31,12,16,36,29,30,21,40,26,45,12,39);
      p(A[4],16,40,24,35,20,42,24,46);
      horn(15,25,10,center?21:16,11,A);
      p(I,0,14,14,19,23,29,18,41,14,50+jaw,0,57+jaw);
      p(T[4],0,16,13,20,21,29,16,40,11,48+jaw,0,55+jaw);
      p(T[6],0,17,10,21,17,25,6,24,0,30);
      p(T[2],0,28,16,23,17,38,4,39);
      p(I,0,31,20,24,16,35,4,40);
      p(F[4+heat],2,31,18,26,14,34,4,37);
      p(F[7],4,32,15,28,10,33,4,35);
      p(I,0,38,16,37,12,48+jaw,0,54+jaw);
      p(T[5],0,49+jaw,13,45+jaw,10,51+jaw,0,54+jaw);
      p(T[4],0,32,10,39,9,44,0,46);
      p(T[6],0,34,6,39,0,38);
      r(I,2,40,3,3);
      for(let j=0;j<3;j++){
        const u=2+j*5;
        p(B[6],u-2,44-j,u+2,43-j,u,48+(j===2?6:0));
        p(B[5],u-2,51+jaw-j,u+2,51+jaw-j,u,47+jaw-j);
      }
      if(heat)p(T[5+heat],0,46,8,51,3,56+jaw,0,51+jaw);
      if(hit)p(T[6],0,58,5,55,3,78);
      if(center){
        p(A[4],0,4,8,15,16,11,12,24,0,29);
        p(A[6],0,4,8,15,16,11,5,20);
      }
    });
    gem(center?T:A,0,center?19:21,center?10:6,heat);
  }
  head(-1);head(1);head(0);
  shift(0,0);
  both(()=>{
    p(I,0,101,27,111,19,135,0,153);
    p(A[4],0,104,24,112,17,134,0,150);
    p(A[6],0,104,24,112,14,113,0,111);
    p(T[1],0,110,19,115,14,132,0,145);
    p(A[4],1,125,17,116,10,127,0,137);
    p(A[6],2,123,17,116,11,123,0,127);
  });
  gem(T,0,125,12+heat,heat);
},({both,p,r,flesh,gem,shift})=>{
  flesh(T,-75,-35,150,30,0,3);
  for(let j=-1;j<=1;j++){
    shift(j*47,158);
    flesh(T,-20,-39,40,32,1,4);
    both(()=>{
      p(A[4],9,-28,23,-44,20,-24);
      p(A[6],10,-30,23,-44,14,-30);
      p(I,0,-20,15,-26,6,-19);
      p(B[6],9,-15,14,-16,11,-5);
      r(T[5],5,-11,4,2);
    });
    gem(A,0,-31,6);
  }
},T);
})();
