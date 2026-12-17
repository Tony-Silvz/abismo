// Todos os itens são desenhados uma vez, em pixels inteiros.
(() => {
'use strict';
const {canvas, rng, sprites} = window.Art;
const pal = s => s.split(' ').map(c => '#'+c);
const metal = pal('100d17 26202c 443847 695864 998389 c7b2ab e2d8cb fff3d7');
const red = pal('1b0b17 3a0f1b 671522 942025 c43228 ef4429 ff7843 ffbb68');
const gold = pal('170e18 422113 81401e a96428 d99a32 fcc846 ffe677 fff7bd');
const ink = metal[0];

function draw(w,h,paint) {
  const c=canvas(w,h), ctx=c.getContext('2d'), rand=rng(783);
  function r(color,x,y,w=1,h=1) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  // Polígonos sem antisserrilhamento, espelhados quando necessário.
  function p(color,...xy) {
    const ys=xy.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++) {
      const xs=[];
      for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2) {
        const a=xy[i+1],b=xy[j+1];
        if((a>y)!==(b>y)) xs.push(Math.round(xy[i]+(xy[j]-xy[i])*(y+.5-a)/(b-a)));
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i<xs.length;i+=2) r(color,xs[i],y,xs[i+1]-xs[i]);
    }
  }
  function mirror(fn) {
    fn(r,p,0);
    fn((c,x,y,dx=1,dy=1)=>r(c,w-x-dx,y,dx,dy),
       (c,...xy)=>p(c,...xy.map((v,i)=>i%2?v:w-v)),1);
  }
  function bolt(x,y,k=6) {
    r(ink,x,y,3,3); r(metal[k-2],x,y,2,2); r(metal[k],x,y);
  }
  paint({r,p,mirror,bolt,rand});
  return c;
}

sprites.health=draw(48,32,({r,p,mirror,bolt,rand})=>{
  const m=metal;
  r(ink,14,0,20,7); r(m[3],15,1,18,4); r(m[6],16,1,12);
  r(ink,18,3,12,4);
  p(ink,0,9,4,5,44,5,48,9,48,29,45,32,3,32,0,29);
  p(m[4],1,10,5,6,43,6,47,10,47,28,44,31,4,31,1,28);
  p(m[7],2,10,5,6,42,6,45,10);
  r(m[6],3,10,42,17); r(m[5],3,23,42,5); r(m[3],3,29,42,2);
  r(m[7],3,10,41); r(m[2],1,16,46,2); r(m[7],2,18,44);
  for(let i=0;i<25;i++) r(m[4],4+Math.floor(rand()*39),24+Math.floor(rand()*4));
  mirror((b,q,d)=>{
    q(m[2],1,10,4,6,9,6,7,10,7,16,1,16);
    b(m[5-d],2,10,4,5); b(m[7-d],2,10,3); b(m[3-d],5,11,1,4);
    b(m[2],2,24,5,6); b(m[4-d],2,24,4,4); b(m[6-d],2,24,4);
    b(m[1],8,13,5,8); b(m[4],9,14,3,5); b(m[7-d],9,14,3,2);
    b(m[3],9,17,3); b(d?red[5]:'#86ff90',9,19,3);
  });
  bolt(3,11); bolt(42,11,5); bolt(3,25); bolt(42,25,5);
  r(m[4],15,10,18,18); r(m[7],15,10,17,17);
  for(let i=0;i<2;i++) {
    const c=i?red[5]:red[2];
    r(c,21,11,6,16-i); r(c,16,16,16-i,6);
  }
  r(red[6],21,11,6); r(red[6],16,16,5); r(red[6],27,16,4);
  r(red[4],22,24,5,2); r(red[4],17,21,14);
});

sprites.ammo=draw(48,32,({r,p,mirror,bolt,rand})=>{
  const o=pal('100f18 262120 403921 635c31 887e3f aba357 d0c976 f9e797');
  r(ink,12,1,19,6); r(o[4],13,2,17,4); r(o[7],13,2,14); r(ink,16,4,11,2);
  p(ink,0,9,4,5,39,5,43,9,43,29,40,32,3,32,0,29);
  p(o[4],1,10,5,6,38,6,42,10,42,14,1,14);
  r(o[6],4,6,34); r(o[5],2,9,39); r(o[3],1,11,41,3);
  r(o[2],2,15,39,15); r(o[3],3,16,36,12); r(o[1],3,28,36);
  r(o[5],3,29,36);
  for(let x of [3,9,29,35]) {
    r(o[1],x,13,4,16); r(o[4],x,14,3,14); r(o[5],x,15,1,11);
    bolt(x,25,5);
  }
  for(let x of [7,30]) {
    r(o[0],x,8,6,9); r(o[2],x+1,9,4,7);
    r(o[6],x+1,9,4,2); r(o[4],x+1,13,4,3);
  }
  for(let i=0;i<50;i++) r(o[rand()<.5?4:2],3+Math.floor(rand()*35),18+Math.floor(rand()*10));
  // Pente estampado na lateral e cartuchos de latão em primeiro plano.
  for(let x of [14,19,24]) {
    r(gold[5],x+1,17,1,2); r(gold[5],x,19,3,5); r(gold[5],x,25,3);
  }
  for(const [x,y] of [[40,7],[33,10]]) {
    p(ink,x,y+6,x+2,y,x+5,y,x+7,y+6,x+7,30,x,30);
    p(red[5],x+1,y+6,x+3,y+1,x+4,y+1,x+6,y+6,x+6,y+9,x+1,y+9);
    r(gold[6],x+2,y+4,1,4);
    r(gold[3],x+1,y+8,5,21-y); r(gold[5],x+1,y+8,3,20-y);
    r(gold[7],x+2,y+8,1,18-y); r(gold[2],x+1,27,5);
    r(gold[6],x+1,28,5); r(ink,x+1,29,5);
  }
});

sprites.armor=draw(48,32,({r,p,mirror,bolt})=>{
  const b=pal('080f26 112047 1d3976 245eb4 2c8fea 58c9ff ace8ff f0fcff');
  r(ink,10,0,28,16); r(b[2],11,1,26,7); r(b[4],12,1,24);
  r(ink,15,3,18,8);
  mirror((R,P,d)=>{
    P(ink,0,10,3,4,12,0,16,0,20,7,24,8,24,32,13,32,8,29,8,15,2,15);
    P(b[3-d],1,10,4,5,12,1,15,1,18,7,15,12,3,14);
    P(b[6-d],2,9,4,5,12,1,15,1,6,6,3,10);
    P(b[4-d],4,10,7,6,14,3,15,6,8,8);
    P(b[1],2,12,10,9,13,10,9,12,2,14);
    P(b[2-d],9,14,24,9,24,31,14,31,9,28);
    P(b[4-d],10,17,24,20,24,30,14,29,10,27);
    for(let y=21;y<=26;y+=5) {
      P(b[1],10,y,24,y+2,24,y+4,10,y+2);
      P(b[5-d],11,y+2,24,y+4,24,y+5,11,y+3);
    }
    P(ink,8,14,14,6,21,9,24,9,24,22,12,20);
    P(b[4-d],9,14,14,7,21,10,24,10,24,21,13,19);
    P(b[5-d],10,14,15,8,19,10,14,12,13,16);
    P(b[6-d],9,14,14,7,21,10,16,9,12,14);
    P(b[2-d],11,16,19,18,24,14,24,21,13,19);
    P(b[6-d],17,11,24,14,24,17,21,16);
    R(b[1],13,3,3,7); R(b[5-d],13,3,2,5); R(metal[7],13,8,3);
    R(metal[3],11,23,2,2); R(metal[7],11,23);
  });
  bolt(5,8); bolt(40,8,5);
});

sprites.barrel=draw(48,64,({r,p,rand})=>{
  const m=metal;
  // As faixas acompanham a curvatura do cilindro.
  const curve=x=>Math.round(5*Math.pow((x-23.5)/23.5,2));
  for(let x=2;x<46;x++) {
    const a=curve(x);
    const k=x<=3?2:x<=7?4:x<=12?5:x<=17?6:x<=23?5:x<=30?4:x<=36?3:x<=42?2:3;
    r(ink,x,5,1,59-a);
    for(let y=9;y<60;y++) {
      let f=k;
      if(rand()<.07) f--;
      if(y<14 || y>55 || (y>=20 && y<24) || (y>=49 && y<53)) f--;
      if((x===13 || x===21) && rand()<.7) f++;
      r(red[Math.max(1,f)],x,y-a);
    }
  }
  for(let i=0;i<65;i++) {
    const x=3+Math.floor(rand()*41),y=12+Math.floor(rand()*47);
    r(rand()<.65?red[2]:red[6],x,y-curve(x),1+Math.floor(rand()*3),1);
  }
  for(let y=0;y<11;y++) {
    const dx=Math.round(23.5*Math.sqrt(1-((y-5)/5.5)**2));
    r(ink,24-dx,y,2*dx);
    if(y>0)r(y<3?m[5]:red[2],26-dx,y,2*dx-4);
    if(y>1)r(red[4],28-dx,y,2*dx-8);
  }
  r(red[5],9,3,15,2); r(red[5],6,5,13);
  r(ink,30,3,8,4); r(m[3],31,3,6,3); r(m[6],31,3,5); r(m[1],32,4,3);
  for(let y of [9,17,46,59]) {
    for(let x=0;x<48;x++) {
      const a=curve(x),k=x<3?1:x<8?3:x<13?5:x<18?6:x<27?4:x<34?3:x<42?2:x<47?3:1;
      r(ink,x,y-a,1,5);
      if(x===0 || x===47)continue;
      r(m[k+1],x,y+1-a); r(m[k],x,y+2-a); r(m[k-1],x,y+3-a);
    }
  }
  p(ink,10,42,22,23,26,23,38,42,38,44,10,44);
  p(gold[5],12,42,23,25,25,25,36,42);
  p(gold[6],12,42,23,25,25,25,16,42);
  p(ink,22,30,26,30,25,37,23,37);
  r(ink,22,38,4,3);
});

function torch(frame) {
  return draw(48,100,({r,p,mirror,rand})=>{
    const m=pal('100912 25131c 432329 6c3630 995136 cc7743 f5af59 ffe49a');
    const f=pal('781019 b61910 ea330c ff5f0b ff8f10 ffb811 fff659 ffffc9');
    const t=frame*Math.PI*.5;
    // Pé de pedra, coluna canelada, correntes e cesto de ferro.
    mirror((R,P,d)=>{
      P(ink,3,100,3,94,8,91,8,89,15,85,19,79,19,57,24,57,24,100);
      P(metal[2],4,99,4,94,13,91,24,91,24,99);
      P(metal[4-d],4,94,11,91,24,91,24,94);
      P(metal[3-d],10,90,19,84,24,84,24,93,10,93);
      R(metal[5-d],11,90,13); R(ink,10,93,14);
      R(metal[3-d],6,95,4,3); R(metal[1],13,94,1,5);
      P(m[2],14,88,20,80,20,57,24,57,24,88);
      R(m[4-d],20,61,2,20);R(m[5-d],21,61,1,17);
      P(m[4-d],15,88,21,81,23,81,18,88);
      for(const y of [61,77,82]) {
        R(ink,17,y,7,4);R(m[3-d],18,y+1,6,2);R(m[5-d],18,y+1,6);
      }
      for(let j=0;j<7;j++) {
        const x=6+Math.round(j*j*.24), y=54+j*4, w=j%2?3:5;
        R(ink,x,y,w,6);R(m[4-d],x+1,y+1,1,4);
        R(m[5-d],x+1,y+1,w-2);R(m[3-d],x+w-2,y+2,1,3);
        R(m[3-d],x+1,y+4,w-2);
      }
      P(ink,0,43,9,45,24,45,24,63,15,60,5,53);
      P(m[2],4,47,24,47,24,61,16,59,6,52);
      P(m[4-d],7,49,12,49,20,59,17,59);
    });
    const noise=rng(431+frame);
    // As línguas se curvam em fases diferentes enquanto as brasas sobem.
    for(const [cx,height,width,bend,phase] of [[15,30,9,-3,1],[33,34,9,3,3],[23,45,11,1,0],[10,24,5,-4,2],[38,25,5,1,4]]) {
      const h=height+Math.round(3*Math.sin(t+phase));
      for(let j=h-1;j>=0;j--) {
        const y=47-j, u=j/h;
        const a=Math.round(cx+u*(bend+4*Math.sin(t+phase+6*u))+1.5*Math.sin(t+phase+10*u));
        const w=Math.max(1,Math.round(width*(1-u**1.45)*(1+.19*Math.sin(t+phase+12*u))+noise()*1.4));
        for(let x=-w;x<=w;x++) {
          const heat=Math.floor(7.7-4.8*(x/w)**2-4.9*u+noise()*.8);
          r(f[Math.max(1,Math.min(7,heat))],a+x,y);
        }
      }
    }
    for(let i=0;i<22;i++) {
      const x=4+Math.floor(rand()*39), y=(Math.floor(rand()*40)+40-10*frame)%40;
      r(f[2+Math.floor(rand()*5)],x,y,1,1+Math.floor(rand()*3));
    }
    mirror((R,P,d)=>{
      P(ink,1,36,10,47,24,47,24,51,5,51);
      P(m[4-d],3,41,9,47,5,47);
      P(ink,10,38,16,48,11,48);
      P(m[5],11,41,15,48,12,48);
      R(m[5-d],3,47,21,2); R(m[7-d],7,47,17); R(m[3],4,49,20);
      for(let i=0;i<3;i++) {
        const x=6+i*6;
        R(ink,x,48,3,3);R(m[5],x,48,2,2);R(m[7],x,48);
      }
      P(ink,19,45,24,38,24,60,19,55);
      P(m[4-d],20,46,24,41,24,58,20,55);
      P(m[6-d],20,46,24,41,24,44,20,47);
      P(ink,21,49,24,46,24,55);
      R(f[4],23,49,1,3);
    });
  });
}
sprites.torch=Array.from({length:4},(_,i)=>torch(i));

sprites.gib=Array.from({length:4},(_,i)=>draw(14,12,({r,p,rand})=>{
  const c=pal('190a16 460919 810e20 ab0e1f db1920 ff4032 ff8462 ffc48e');
  p(c[0],0,7,3,2+i,8,1,14,4,12,10,5,12,1,10);
  p(c[2],1,7,4,3+i,8,2,13,4,11,9,6,11,2,9);
  p(c[4],1,7,5,3+i,9,2,12,5,8,6+i,4,8);
  for(let j=0;j<14;j++) {
    const x=2+Math.floor(rand()*10), y=3+Math.floor(rand()*6);
    r(c[1+Math.floor(rand()*5)],x,y,1+Math.floor(rand()*2));
  }
  r(c[6],5+i,4,3);r(c[5],4+i,5,2);
  if(i%2) {
    p(metal[5],7,6,10,0,14,0,13,3);
    r(metal[7],10,1,3);
  } else {
    r(c[3],2+i,1,2,5);r(c[5],2+i,1,3);r(c[4],12-i,8,1,4);
  }
}));
})();
