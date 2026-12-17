(() => {
  'use strict';
  const palette = row => row.split(' ').map(c => '#' + c);
  const steel = palette('0a0710 171423 292738 42455a 656e83 9fabc0 cfd6dd fff8de');
  const copper = palette('25101a 492021 78301e b65120 f28a2b ffc764 fff5b8');
  const hide = palette('100911 22141b 382023 61312a 934931 ca6c3e');
  const red = palette('29051a 5d071b 890d17 b61118 e7251b ff5741');
  const acid = palette('17220d 27421a 4a6512 70a011 aed60c e6ff77');
  const ink = steel[0], cache = new Map();
  const clamp = v => Math.min(1, Math.max(0,v));
  const lerp = (a,b,t) => a + (b-a)*t;
  const ease = t => t*t*(3-2*t);
  const round = Math.round;

  // Rasteriza polígonos em linhas inteiras. A arte de cada peça fica em cache.
  function sprite(name, width, height, ox, oy, paint) {
    if (cache.has(name)) return cache.get(name);
    const image = Art.canvas(width, height);
    const g = image.getContext('2d');
    function rect(color,x,y,w=1,h=1) {
      g.fillStyle = color;
      g.fillRect(x+ox,y+oy,w,h);
    }
    function shape(color, ...xy) {
      const ys = xy.filter((_,i) => i%2);
      const bottom = Math.max(...ys);
      for (let y = Math.min(...ys); y < bottom; y++) {
        const hits = [];
        for (let i=0,j=xy.length-2; i<xy.length; j=i,i+=2) {
          const a=xy[i+1], b=xy[j+1];
          if ((y>=a) !== (y>=b)) hits.push(round(xy[i]+(xy[j]-xy[i])*(y+.5-a)/(b-a)));
        }
        hits.sort((a,b) => a-b);
        for (let k=0; k<hits.length; k+=2) rect(color,hits[k],y,hits[k+1]-hits[k],1);
      }
    }
    function rivet(x,y,p=copper) {
      rect(ink,x-3,y-2,7,6); rect(ink,x-2,y-3,5,7);
      rect(p[2],x-2,y-2,5,5); rect(p[4],x-2,y-2,4,3);
      rect(p[6],x-1,y-2,2,1); rect(p[1],x-1,y,3,1);
    }
    paint(rect,shape,rivet);
    const result = { image, ox, oy };
    cache.set(name,result);
    return result;
  }

  // Gume chanfrado, dorso serrilhado e canal de metal incandescente.
  function blade(bloody) {
    return sprite('blade'+bloody, 92, 234, 46, 182, (r,p,bolt) => {
      const s=steel, c=copper;
      p(ink, -23,-178, 11,-154, 18,-136, 16,-31, -18,-31, -24,-131);
      p(s[2],-20,-173, 10,-151, 15,-135, 13,-34, -16,-34, -21,-127);
      p(s[4],-18,-168, 7,-149, 10,-138, 8,-45, -8,-45);
      p(s[5],-18,-168, -3,-154, 0,-101, -10,-82);
      p(s[6],-22,-175, -13,-151, -7,-40, -16,-36, -22,-131);
      p(s[7],-22,-175, -19,-140, -14,-59, -17,-44, -23,-131);
      p(s[3],-14,-149, -9,-127, -4,-41, -9,-41);
      p(s[7],-20,-126, -11,-113, -10,-99, -19,-111);
      p(s[5],-17,-83, -8,-69, -7,-63, -17,-74);
      p(c[1],-9,-156, 6,-142, 6,-51, 0,-44);
      p(c[3],-7,-150, 3,-141, 4,-53, 1,-50);
      p(c[5],-5,-145, 0,-138, 2,-61);
      for (let i=0; i<8; i++) {
        const y=-137+i*11;
        p(ink, 10,y-1, 20,y-5, 15,y+7, 10,y+7);
        p(s[3], 10,y+1, 18,y-3, 14,y+4, 10,y+5);
        p(s[6], 11,y, 19,y-4, 17,y-1, 11,y+2);
      }
      for (const y of [-123,-74,-59]) {
        p(s[2],-19,y, -10,y+4, -15,y+4);
        r(s[7],-16,y+4,4);
      }
      if (bloody) {
        p(red[1],-21,-157, -6,-133, -15,-125, -10,-113, -18,-93, -20,-116);
        p(red[3],-21,-153, -9,-134, -17,-131, -13,-119, -19,-109);
        p(red[3],-19,-105, -8,-98, -16,-99, -14,-76, -18,-87);
        for (let i=0;i<32;i++) r(red[1+i%4], -16+(i*11)%23, -150+(i*23)%89, 1+i%3, 1+i%5);
      }
      // Cruzeta de bronze e pomo.
      p(ink,-39,-48,-27,-39,19,-40,35,-48,28,-25,12,-24,10,44,6,50,-10,50,-13,-24,-31,-23);
      p(c[2],-34,-43,-26,-36,21,-37,31,-43,26,-28,-29,-26);
      p(c[5],-34,-43,-26,-36,21,-37,31,-43,26,-34,-27,-32);
      p(c[3],-33,-39,-26,-32,25,-33,20,-29,-27,-28);
      p(ink,-14,-39, 0,-51, 14,-39, 10,-21, -11,-21);
      p(c[3],-11,-38, 0,-48, 11,-38, 8,-24, -9,-24);
      p(c[6],-11,-38, 0,-48, 6,-42, 0,-44, -9,-35);
      p(c[0],-7,-37, 0,-45, 7,-37, 0,-27);
      p(red[4],-4,-37, 0,-42, 4,-37, 0,-30);
      r(c[6],-1,-40,2,5); bolt(-22,-31); bolt(21,-32);
      r(c[2],-9,28,16,18); r(c[4],-8,40,13,3); r(c[6],-8,40,7);
    });
  }

  function forearm() {
    return sprite('arm', 152, 285, 76, 0, (r,p,bolt) => {
      const s=steel, c=copper;
      p(ink,-22,0,20,0,73,285,-75,285);
      p(hide[2],-20,0,17,0,66,285,-69,285);
      for (let i=0;i<5;i++) {
        const y=25+48*i, w=29+9*i, h=52;
        p(ink,-w,y+5,-w+9,y-4,w-9,y-4,w,y+4,w+7,y+h,-w-8,y+h);
        p(s[2],-w+2,y+6,-w+10,y,w-9,y,w-2,y+5,w+4,y+h-3,-w-5,y+h-3);
        p(s[4],-w+1,y+6,-w+10,y,0,y,-8,y+h-4,-w-5,y+h-4);
        p(s[3],-w+11,y+8,-5,y+5,-13,y+h-5,-w+3,y+h-5);
        p(s[6],-w+1,y+6,-w+10,y,-w+16,y,-w+6,y+7,-w-4,y+h-3);
        p(s[1],w-11,y+4,w-2,y+6,w+4,y+h-5,w-9,y+h-5);
        p(c[2],-w+2,y+5,0,y+10,w-1,y+4,w,y+10,0,y+19,-w+2,y+11);
        p(c[5],-w+2,y+4,0,y+10,w-1,y+4,w,y+6,0,y+13,-w+2,y+7);
        for (let j=0;j<3;j++) {
          r(ink,-8,y+23+6*j,20,5);
          r(c[3],-7,y+24+6*j,17,2);
          r(c[5],-7,y+24+6*j,8,1);
        }
        bolt(-w+9,y+15); bolt(w-9,y+15,s);
      }
    });
  }

  function glove(punch,bloody) {
    return sprite('glove'+punch+bloody,126,124,63,63,(r,p,bolt)=>{
      const s=steel, c=copper, h=hide;
      if (punch) {
        p(ink,-47,-21,-32,-40,31,-43,45,-24,43,9,29,40,-29,40,-52,6);
        p(h[3],-45,-18,-29,-37,28,-38,42,-22,39,7,27,38,-27,38,-49,5);
        // Placas dos quatro nós com pontas sobrepostas.
        for (let i=0;i<4;i++) {
          const x=-42+21*i, y=[-33,-39,-38,-31][i];
          p(ink,x-1,y+4,x+4,y-2,x+16,y-2,x+22,y+4,x+20,y+38,x,y+37);
          p(s[2],x+1,y+5,x+5,y,x+15,y,x+19,y+4,x+18,y+34,x+3,y+34);
          p(s[4],x+1,y+5,x+5,y,x+15,y,x+18,y+5,x+16,y+21,x+5,y+24);
          p(s[6],x+1,y+5,x+5,y,x+15,y,x+6,y+4,x+4,y+20);
          r(s[1],x+5,y+20,12,1);r(s[6],x+5,y+21,10,1);
          r(ink,x+4,y+25,14,5);r(c[3],x+5,y+26,12,3);r(c[6],x+5,y+26,7,1);
          p(ink,x,y+11,x+10,y-20,x+20,y+10,x+10,y+17);
          p(c[3],x+2,y+10,x+10,y-16,x+18,y+9,x+10,y+15);
          p(c[5],x+2,y+10,x+10,y-16,x+10,y+9);
          p(c[6],x+2,y+10,x+10,y-16,x+7,y+6);
          p(c[1],x+10,y-9,x+17,y+9,x+10,y+14);
        }
        p(ink,-39,-6,-15,-12,14,-11,39,-3,31,31,3,46,-33,31);
        p(s[3],-36,-4,-13,-9,15,-8,36,-1,28,29,2,43,-30,28);
        p(s[5],-36,-4,-13,-9,13,-8,-12,-5,-30,4,-30,22);
        p(s[1],14,-6,35,0,27,28,2,42,16,22);
        p(ink,-24,4,-3,-5,21,3,16,23,1,38,-18,22);
        p(c[3],-20,5,-3,-2,18,4,13,21,1,33,-16,20);
        p(c[5],-20,5,-3,-2,18,4,-3,2,-17,8,-15,19);
        p(ink,-13,7,-6,11,0,5,5,11,13,6,8,21,1,28,-9,19);
        p(red[4],-9,10,-5,14,0,9,5,14,10,10,5,19,1,24,-6,18);
        p(c[5],-5,14,0,10,5,14,1,21);
        r(c[6],-1,13,2,5);
        bolt(-26,10);bolt(26,10);
        p(ink,-40,-24,-53,-14,-55,3,-37,19,-33,9,-39,-4);
        p(h[3],-41,-20,-51,-12,-52,2,-39,14,-36,10,-43,0);
        p(h[5],-42,-20,-51,-12,-52,2,-48,-9);
      } else {
        p(ink,-21,-19,4,-26,23,-20,32,8,20,30,-13,28,-29,13);
        p(h[2],-17,-16,4,-23,20,-17,28,8,18,27,-13,24,-25,12);
        // De frente, os dedos fecham em volta do couro do cabo.
        for (let i=3;i>=0;i--) {
          const y=-22+i*12, x=[-19,-22,-21,-17][i];
          p(ink,x,y+4,x+7,y-3,16,y-4,25,y+1,25,y+11,13,y+15,x+4,y+14,x,y+10);
          p(h[3],x+2,y+4,x+7,y,16,y-1,22,y+2,22,y+9,11,y+12,x+5,y+11);
          p(h[4],x+2,y+4,x+7,y,15,y-1,17,y+6,x+10,y+8);
          p(h[5],x+2,y+4,x+7,y,9,y-1,7,y+1,x+10,y+3);
          r(h[1],x+14,y+2,1,5);
          p(s[1],7,y-2,17,y-2,24,y+1,24,y+10,16,y+12,9,y+10);
          p(s[4],9,y-1,16,y,22,y+2,22,y+7,14,y+10,10,y+8);
          r(s[6],10,y,7);r(c[4],12,y+4,7,2);r(c[6],13,y+4,3);
        }
        p(ink,-29,8,-29,-10,-19,-23,-12,-26,1,-21,4,-14,-3,-8,-14,-11,-12,1,-17,13);
        p(h[3],-26,7,-26,-9,-17,-21,-11,-23,0,-19,1,-14,-3,-11,-16,-14,-16,0,-19,10);
        p(h[5],-26,-5,-24,-12,-13,-23,-8,-22,-20,-11);
        p(h[4],-18,-16,-12,-22,-2,-19,0,-15,-6,-14);
        bolt(-22,1,s);
      }
      if (bloody) {
        const span = punch ? 80 : 40;
        for (let i=0; i<58; i++) {
          const x=(i*17%span)-span/2, y=(i*i*11%39)-(punch?33:20);
          r(red[(i%4)+1],x,y,1+i%4,1+i%8);
        }
      }
    });
  }

  function draw(ctx, part, x, y, scale, angle) {
    ctx.save();
    ctx.translate(round(x),round(y));ctx.rotate(angle);
    ctx.drawImage(part.image,round(-part.ox*scale),round(-part.oy*scale),
      round(part.image.width*scale),round(part.image.height*scale));
    ctx.restore();
  }

  // Posições do punho, inclinação do gume e escala na preparação, golpe e retorno.
  const slash = [
    [0,212,359,-.17,1.08],[.26,149,150,.09,1.07],[.36,132,135,-.09,1.16],
    [.48,67,173,-.855,1.13],[.525,61,179,-.865,1.16],
    [.72,-34,236,-1.58,1.13],[1,-88,347,-1.87,.99]
  ];
  const punch = [
    [0,108,340,-.52,1.32],[.25,106,204,-.38,1.19],[.31,109,216,-.34,1.26],
    [.48,1,121,-.14,.92],[.53,0,121,-.13,.93],
    [.69,30,143,-.24,1.1],[1,119,339,-.52,1.33]
  ];
  const cross = [
    [0,185,370,.35,.9],[.24,128,201,.16,.95],[.35,137,173,-.18,.98],
    [.48,64,181,-.765,1.04],[.54,55,184,-.79,1.03],
    [.72,15,219,-1.19,1.02],[1,96,369,-1.47,.96]
  ];
  function pose(frames,t) {
    let i=1;
    while (t>frames[i][0]) i++;
    const a=frames[i-1],b=frames[i];
    const f=(t-a[0])/(b[0]-a[0]);
    // Entrada e recolhimento suaves. O instante de corte conserva a velocidade.
    const u = i===3 ? f*f : i===5 ? 1-(1-f)**2 : ease(f);
    return [lerp(a[1],b[1],u),lerp(a[2],b[2],u),lerp(a[3],b[3],u),lerp(a[4],b[4],u)];
  }
  function arm(ctx,pose,fist,hit) {
    const [x,y,a,s]=pose;
    draw(ctx,forearm(),x,y,s,fist?-.58:-.36);
    if (!fist) draw(ctx,blade(hit),x,y,s,a);
    draw(ctx,glove(fist,hit),x,y,s,fist?a:a*.48);
  }

  // O traço segue a ponta da lâmina no intervalo de maior velocidade.
  function streak(ctx,frames,t) {
    if (t<.38 || t>.72) return;
    const [x,y,a,s]=pose(frames,t), [bx,by,b,bs]=pose(frames,t-.065);
    ctx.globalAlpha=.72*(1-clamp((t-.55)/.17));
    for(let j=0; j<3; j++) {
      const r=152-j*34;
      const x1=x+s*(Math.sin(a)*r-13*Math.cos(a));
      const y1=y-s*(Math.cos(a)*r+13*Math.sin(a));
      const x2=bx+bs*Math.sin(b)*r;
      const y2=by-bs*Math.cos(b)*r;
      ctx.fillStyle=[steel[7],copper[5],red[4]][j];
      const steps=Math.ceil(Math.hypot(x1-x2,y1-y2));
      for(let i=0;i<steps;i++) {
        const f=i/steps;
        ctx.fillRect(round(lerp(x1,x2,f)),round(lerp(y1,y2,f)+13*f*(1-f)),2,1+round((1-f)*5));
      }
    }
    ctx.globalAlpha=1;
  }

  let seed=25148;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const spray=Array.from({length:148},(_,i)=>{
    const a=random()*Math.PI*2, speed=120+random()*475;
    return { vx:speed*Math.cos(a), vy:speed*Math.sin(a)-136,
      x:random()*40-20,y:random()*30-15,delay:random()*.063,
      size:1+Math.floor(random()*(i%7===0?8:4)),life:.139+random()*.29 };
  });

  function impact(ctx,t,style,kind) {
    const blood=['crawler','brood','leviathan'].includes(kind)?acid:red;
    const age=(t-.48)*.72;
    const gibs=window.Art?.sprites?.gib;
    for (let i=0;i<spray.length;i++) {
      const item=spray[i], sec=age-item.delay;
      if(sec<0 || sec>item.life)continue;
      const vx=item.vx-(style===0?97:0),vy=item.vy;
      const x=round(item.x+sec*vx), y=round(116+item.y+sec*(vy+570*sec));
      const size=Math.max(1,round(item.size*(1-sec/item.life*.64)));
      ctx.globalAlpha=clamp((item.life-sec)*22)*clamp((1-t)*11);
      if(i%7===0 && gibs && blood===red) {
        ctx.save();ctx.translate(x,y);ctx.rotate(sec*(i%2?16:-21));
        ctx.drawImage(gibs[i%4],-size,-size,size*2,size*2);ctx.restore();
      } else {
        ctx.fillStyle=blood[1+i%3];
        for(let j=1; j<=4 && sec<.144; j++) {
          const f=j*.003, w=Math.max(1,size-j);
          ctx.fillRect(round(x-vx*f),round(y-(vy+1140*sec)*f),w,w);
        }
        ctx.fillRect(x,y,size+1,size);
        ctx.fillStyle=blood[4+i%2];
        ctx.fillRect(x,y,size,Math.ceil(size*.5));
      }
    }
    ctx.globalAlpha=1;
  }

  window.drawFinisher = function(ctx,W,H,progress,style,monsterKind) {
    if (!(progress>0 && progress<1)) return;
    const t=progress, frames=style===1?punch:style===2?cross:slash;
    const current=pose(frames,t), hit=t>=.48;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(round(W/2),0);
    ctx.scale(H/240,H/240);
    if (style===2) {
      ctx.save();ctx.scale(-1,1);
      streak(ctx,frames,t);
      arm(ctx,current,false,hit);
      ctx.restore();
    }
    if (style!==1) streak(ctx,frames,t);
    arm(ctx,current,style===1,hit);
    if (hit) impact(ctx,t,style,monsterKind);
    ctx.restore();
  };
})();
