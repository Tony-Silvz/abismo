(() => {
  'use strict';
  const original = window.drawWeapon;
  const black = '#090910';
  const iron = [black,'#151521','#252638','#3a3e53','#555e74','#7a879c','#afb9c6','#e4e8e3'];
  const brass = ['#22111a','#4c251f','#813e1f','#b76725','#e79034','#ffbc54','#ffdd8a','#fff2be'];
  const copper = ['#230f18','#471220','#831b1a','#ac2a1b','#dc4121','#f66b2a','#ffad5d','#ffe09a'];
  const leather = ['#130f17','#23151c','#3b2021','#602e25','#87412c','#b36038','#d48750','#efac68'];
  const volt = ['#10102f','#242060','#4439bd','#4c63f6','#458fff','#8ccfff','#d4fcff','#ffffff'];
  const frost = ['#071a32','#0d3852','#145978','#168aab','#32bee1','#74efff','#d1ffff','#fcffff'];
  const ruby = ['#260c1a','#5b1024','#9a0c26','#cf1129','#ff273b','#ff7771','#ffc99b','#ffffff'];
  const voids = ['#160e28','#351450','#622097','#8e30df','#b34fff','#e28aff','#efbbff','#fff4ff'];
  const amber = ['#2d1513','#792117','#ba3a10','#ef580d','#ff881f','#ffca48','#ffed96','#fff9e2'];
  const tau = Math.PI * 2, round = Math.round;
  const W = 260, H = 250, origin = 90;
  let pen;
  const stage = Art.canvas(W,H,false), cache = new Map();
  function layer(key, paint, dx = 0, dy = 0) {
    if (!cache.has(key)) {
      const canvas = Art.canvas(W,H), saved = pen;
      pen = canvas.getContext('2d');
      paint();
      cache.set(key, canvas);
      pen = saved;
    }
    pen.drawImage(cache.get(key), round(dx), round(dy));
  }
  const box = (x, y, w, h, color) => {
    pen.fillStyle = color;
    pen.fillRect(round(x) + W / 2, round(y) + origin, round(w), round(h));
  };
  const bar = (y, r, h, color) => box(-r, y, 2 * r, h, color);
  const pair = (x, y, w, h, color) => {
    box(x,y,w,h,color);
    box(-x-w,y,w,h,color);
  };
  function facet(y, l, r, end, ll, rr, color) {
    for (let i = y; i <= end; i++) {
      const t = (i-y) / (end-y || 1), a = round(l+(ll-l)*t);
      pair(a, i, round(r+(rr-r)*t)-a, 1, color);
    }
  }
  const plate = (y,a,end,b,color) => facet(y,0,a,end,0,b,color);
  function disc(x,y,r,color) {
    for (let i = -r; i <= r; i++) {
      const a = round(Math.sqrt(r*r - i*i));
      box(x-a, y+i, 2*a+1, 1, color);
    }
  }
  function line(x,y,u,v,size,color) {
    const n = Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));
    const d = size >> 1;
    for (let i=0; i<=n; i++) box(x+(u-x)*i/n-d,y+(v-y)*i/n-d,size,size,color);
  }
  function stud(x,y) {
    disc(x,y,3,black);
    disc(x,y,2,iron[4]);
    box(x-1,y-2,3,1,iron[6]);
    box(x-2,y,5,1,iron[1]);
  }
  function rivets(x,y) { stud(x,y); stud(-x,y) }
  function light(x,y,r,p) {
    disc(x,y,r,p[2]);
    disc(x,y,round(.72*r),p[4]);
    disc(x,y,round(.42*r),p[6]);
    box(x-1,y-1,2,2,p[7]);
  }
  function sparkle(x,y,r,p) {
    x=round(x); y=round(y);
    box(x-r,y,2*r+1,1,p[5]);
    box(x,y-r,1,2*r+1,p[5]);
    box(x-1,y-1,3,3,p[7]);
  }
  // The two cylinders share one tapered, highlight-mapped cross section.
  function tubes(y,mid,r,end,last,r2,p) {
    const ramp = [0,1,2,3,4,5,6,7,6,5,4,4,4,3,3,2,2,1,3,1,0];
    for (let row=y;row<=end;row++) {
      const f=(row-y)/(end-y||1), m=round(mid+(last-mid)*f), radius=round(r+(r2-r)*f);
      for (let i=0;i<radius*2;i++) {
        const level=ramp[Math.floor(i*ramp.length/(radius*2))];
        pair(m-radius+i,row,1,1,i===0||i===radius*2-1?black:p[level]);
      }
    }
  }
  function cuff(x,y,w,p=iron) {
    pair(x-w-1,y-1,w*2+2,9,black);
    tubes(y,x,w,y+5,x,w,p);
    pair(x-w+2,y,w+1,1,p[6]);
    pair(x-w+1,y+4,2*w-3,1,p[1]);
  }
  function gloves() {
    facet(58,20,52,114,39,82,black);
    for(let i=0;i<4;i++){
      const x=53+i*7,y=58+i*11;
      facet(y,25,x,y+6,30,x+6,black);
      facet(y+6,30,x+6,y+15,37,x+2,black);
      facet(y+1,27,x-1,y+6,33,x+4,leather[4]);
      facet(y+3,30,x-4,y+10,34,x+2,leather[3]);
      facet(y+5,30,x-6,y+12,34,x,leather[2]);
      facet(y+1,x-8,x-2,y+6,x,x+4,leather[5]);
      pair(x-4,y+1,4,1,brass[4]);
      pair(x-5,y+5,3,1,leather[5]);
    }
    facet(102,38,75,159,47,91,black);
    facet(103,39,74,152,48,88,leather[3]);
    for(let i=0;i<5;i++)pair(69+i,104+i*3,2,1,leather[5]);
    for(let i=0;i<33;i++) {
      const x=49+i,y=132-round(i*.56);
      pair(x,y-2,1,45,black);
      pair(x,y,1,42,iron[2]);
      pair(x,y,1,2,iron[5]);
      pair(x,y+4,1,7,iron[3]);
      pair(x,y+12,1,2,black);
    }
    facet(116,80,82,159,84,90,black);
    facet(117,80,81,159,85,88,copper[5]);
    rivets(74,125);
  }
  function frame(y, r, p) {
    // Raked receiver flanked by locking rails.
    plate(y,r,y+14,r+17,black);
    plate(y+14,r+17,159,r+24,black);
    plate(y+2,r-1,y+15,r+15,p[5]);
    plate(y+15,r+15,159,r+21,p[2]);
    plate(y+4,r-1,y+17,r+10,p[3]);
    plate(y+17,r+10,159,r+14,iron[2]);
    plate(y+8,r-3,y+18,r+6,black);
    plate(y+18,r+6,159,r+9,iron[1]);
    facet(y+16,r+10,r+13,159,r+15,r+19,p[4]);
    rivets(r+10,y+23);
    rivets(r+13,132);
  }
  function hazard(y,r,height) {
    bar(y-2,r+1,height+4,black);
    for(let j=0;j<height;j++)for(let x=-r;x<r;x++){
      if((x+j+2*r)%16<8)box(x,y+j,1,1,brass[j<2?6:j<height-2?4:3]);
    }
  }

  // Static metalwork is cached separately from live discharges, slides and moving links.
  function tesla() {
    gloves();
    frame(66,34,brass);
    tubes(22,26,8,92,47,15,iron);
    for(let i=0;i<8;i++){
      const y=27+i*6+Math.floor(i*i*.25), x=round(26+(y-22)*.30), r=10+round(i*.73);
      cuff(x,y,r,i%2?brass:copper);
    }
    for(const sign of [-1,1]) {
      const x=sign*25;
      disc(x,15,14,black);
      disc(x,15,12,iron[3]);
      disc(x-sign*2,13,10,iron[5]);
      disc(x-sign*4,10,6,iron[6]);
      disc(x-sign*5,9,3,iron[7]);
      box(x-11,20,23,2,iron[1]);
      box(x-10,22,21,1,volt[4]);
      disc(x-sign*10,13,4,volt[4]);
    }
    plate(40,7,61,17,black);
    plate(41,6,61,14,volt[3]);
    plate(42,2,61,7,volt[6]);
    for(let i=0;i<4;i++)bar(46+i*5,11+i*2,2,iron[2]);
    plate(55,16,80,32,black);
    plate(57,15,79,29,brass[4]);
    frame(60,15,iron);
    pair(36,89,16,45,black);
    for(let i=0;i<6;i++) {
      pair(37,91+7*i,14,5,brass[3]);
      pair(37,91+7*i,11,1,brass[6]);
      pair(45,92+7*i,6,3,brass[2]);
    }
    for(const [r,c] of [[25,black],[23,brass[4]],[21,brass[2]],[19,iron[2]],[17,volt[1]],[15,volt[2]],[12,volt[0]]])
      disc(0,104,r,c);
    for(let i=0;i<8;i++) {
      const a=tau*i/8;
      disc(round(21*Math.cos(a)),104+round(21*Math.sin(a)),1,black);
    }
    for(let i=0;i<3;i++)bar(70+i*3,9+i*2,2,iron[3]);
  }
  function arc(x,y,u,v,seed,height) {
    let a=x,b=y;
    for(let i=1;i<=9;i++){
      const t=i/9, dev=i===9?0:Math.sin((seed+1)*13+i*89)*height;
      const xx=x+(u-x)*t+dev*.42, yy=y+(v-y)*t+dev;
      line(a,b,xx,yy,4,volt[3]);
      line(a,b,xx,yy,2,volt[5]);
      line(a,b,xx,yy,1,volt[7]);
      a=xx;b=yy;
    }
  }
  function teslaFX(t,k) {
    const phase=Math.floor(t*32), r=round(3+Math.sin(t*6)+4*k);
    arc(-15,13,15,13,phase,3+7*k);
    for(const s of [-1,1]){
      light(s*15,13,r,volt);
      if(k>.57) {
        arc(s*15,13,0,-30,phase+s,9);
        arc(s*17,11,s*55,-23,phase+s*3,13);
        sparkle(s*55,-23,6,volt);
      }
    }
    for(let i=0;i<7;i++){
      const y=32+i*6+Math.floor(i*i*.25),x=round(26+(y-22)*.3);
      pair(x-8-i,y,16+i*2,1,volt[(i+phase)%7<2?6:3]);
    }
    for(let i=0;i<3;i++) {
      const a=t*2.3+tau*i/3;
      light(round(14*Math.cos(a)),104+round(14*Math.sin(a)),3,volt);
    }
    light(0,104,round(6+3*k+Math.sin(6*t)),volt);
    sparkle(0,104,11,volt);
  }

  function cryo() {
    gloves();
    plate(6,21,31,31,black);
    plate(7,19,31,28,iron[5]);
    plate(10,16,38,23,frost[2]);
    plate(10,10,41,15,frost[4]);
    for(let i=0;i<4;i++){
      bar(12+i*5,23+i*2,3,black);
      bar(12+i*5,19+i*2,1,iron[6]);
    }
    plate(31,30,91,51,black);
    plate(32,26,87,43,iron[6]);
    plate(34,10,82,21,frost[1]);
    plate(35,6,78,14,frost[4]);
    plate(35,2,78,6,frost[6]);
    for(let i=0;i<4;i++)pair(13+2*i,36+i*8,9,3,iron[3]);
    pair(31,24,19,16,black);
    pair(33,26,15,6,iron[4]);
    pair(34,26,12,1,iron[6]);
    tubes(31,41,11,44,44,19,iron);
    tubes(43,44,18,127,57,20,frost);
    for(let i=0;i<8;i++){
      const x=35+i*2;
      pair(x,54+(i%3)*2,2,4+(i*11)%9,frost[5]);
    }
    cuff(44,43,20);
    cuff(49,77,21);
    cuff(55,112,22);
    for(let i=0;i<6;i++){
      pair(46+Math.floor(i*.6),87+i*4,9-i%2*4,1,frost[1]);
    }
    for(let i=0;i<5;i++){
      const x=27+i*7;
      facet(49,x,x+5,55+((i*7)%10),x+2,x+3,frost[6]);
    }
    frame(61,18,iron);
    plate(65,13,84,26,iron[6]);
    plate(84,26,159,32,iron[5]);
    plate(73,12,90,23,frost[2]);
    plate(90,23,135,23,frost[1]);
    disc(0,104,23,frost[0]);
    disc(0,104,20,frost[2]);
    disc(0,104,18,frost[1]);
    for(let i=0;i<6;i++){
      const a=i*tau/6+Math.PI/2, co=Math.cos(a),si=Math.sin(a);
      line(0,104,16*co,104+16*si,3,frost[5]);
      for(const s of [-1,1])line(8*co,104+8*si,12*co+4*s*si,104+12*si-4*s*co,2,frost[6]);
    }
    bar(0,3,9,black);
    bar(1,1,4,frost[6]);
    pair(19,2,4,10,black);
    pair(20,3,2,7,frost[4]);
  }
  function cryoFX(t,k) {
    for(let i=0;i<9;i++) {
      const y=109-round((i*17+t*10)%59);
      if(y<76||y>85)pair(41+round((y-44)*.155)+i%5,y,2,2,frost[6]);
    }
    sparkle(0,104,round(4+Math.sin(t*5)+6*k),frost);
    pair(3,69,6,2,frost[k>.2?7:4]);
    if(k>.45){
      light(0,6,round(13*k),frost);
      for(let i=0;i<19;i++){
        const a=(i-9)*.103, d=10+((t*120+i*33)%45);
        const dx=Math.sin(a),dy=-Math.cos(a);
        line(d*dx,6+d*dy,(d+10)*dx,6+(d+10)*dy,2,frost[4+i%3]);
        if(i%3===0)sparkle((d+10)*dx,6+(d+10)*dy,4,frost);
      }
    }
  }
  function pistol(sign) {
    const rect=(x,y,w,h,c)=>box(sign>0?x:-x-w,y,w,h,c);
    // Canted slides converge on the same vanishing point.
    for(let y=22;y<160;y++) {
      const m=round(37+(y-22)*.255),w=round(12+Math.min(12,(y-22)*.155));
      if(y>=82){
        const r=round(24+Math.min(17,(y-82)*.5));
        rect(m-r,y,2*r,1,black);
        rect(m-r+2,y,2*r-4,1,leather[2]);
        rect(m-r+3,y,r*.56,1,leather[4]);
        rect(m+r-13,y,9,1,leather[3]);
      }
      rect(m-w,y,w*2,1,black);
      rect(m-w+2,y,w*2-4,1,iron[3]);
      rect(m-w+2,y,4,1,brass[4]);
      rect(m+w-6,y,4,1,brass[2]);
      rect(m-w+6,y,w*2-12,1,y<77?iron[5]:iron[1]);
      if(y<77){
        rect(m-w+6,y,2,1,iron[7]);
        rect(m+w-9,y,3,1,iron[4]);
        if(y>=38&&y<55)rect(m-w+9,y,w*2-18,1,iron[2]);
        if(y>57&&y%4<2)rect(m-w+10,y,w*2-20,1,iron[3]);
      }
    }
    rect(35,17,5,14,black);
    rect(36,18,3,5,amber[5]);
    rect(29,28,19,2,iron[2]);
    rect(36,75,33,9,black);
    for(const a of [37,58]){
      rect(a,70,10,12,black);
      rect(a+1,71,8,8,iron[3]);
      rect(a+2,71,6,2,iron[6]);
      rect(a+3,74,4,3,amber[5]);
    }
    rect(41,84,29,20,iron[3]);
    rect(42,84,26,2,iron[6]);
    rect(44,91,23,13,black);
    rect(48,88,14,19,black);
    rect(50,90,10,15,iron[4]);
    rect(51,90,7,2,iron[7]);
    rect(52,94,6,9,iron[2]);
    for(let i=0;i<4;i++){
      const x=27-i*2,y=93+11*i;
      rect(x,y,15,12,black);
      rect(x+1,y+1,13,9,leather[4]);
      rect(x+3,y+4,11,6,leather[2]);
      rect(x+2,y+2,4,1,leather[6]);
    }
    for(let i=0;i<3;i++){
      const x=46+3*i,y=109+7*i;
      line(sign*x,y,sign*(x+11),y+6,3,brass[4]);
      line(sign*(x+11),y+6,sign*(x+22),y,3,brass[4]);
    }
    stud(sign*79,111);
    rect(26,136,81,25,black);
    rect(27,138,78,18,iron[3]);
    rect(28,138,77,2,iron[6]);
  }
  function burst(x,y,t,p,scale) {
    const phase=Math.floor(t*43);
    for(let i=0;i<13;i++){
      const a=tau*(i+.5)/13, length=(26+15*Math.sin(i*74+phase))*scale;
      const u=x+length*Math.cos(a),v=y+length*Math.sin(a);
      line(x,y,u,v,3,p[4]);
      line(x,y,u,v,1,p[6]);
      box(x+1.15*(u-x),y+1.15*(v-y),2,2,p[5]);
    }
    light(x,y,round(18*scale),p);
  }
  function twins(t,k,serial) {
    for(const s of [-1,1]){
      const firing=s===(serial%2?-1:1);
      const dy=round(Math.sin(4*t)*s*2-(firing?k*k*16:0));
      const dx=round(Math.cos(t*3)*s);
      if(firing&&k>.5)burst(s*37+dx,22+dy,t,amber,k);
      layer('pistol'+s,()=>pistol(s),dx,dy);
      if(firing&&k>0){
        box(s*46-6+dx,44+dy+round(5*k),12,7,brass[4]);
        box(s*46-6+dx,45+dy+round(5*k),12,2,brass[6]);
        const x=s*(52+58*(1-k)), y=53-38*Math.sin(k*3);
        line(x,y,x+s*7*Math.cos(k*9),y+7*Math.sin(k*9),4,brass[3]);
        line(x,y,x+s*7*Math.cos(k*9),y+7*Math.sin(k*9),2,brass[6]);
      }
    }
  }

  function saw() {
    gloves();
    disc(0,12,11,black);
    disc(0,12,8,iron[5]);
    plate(12,11,91,22,black);
    plate(10,9,82,19,iron[3]);
    plate(10,6,82,14,iron[5]);
    plate(13,3,82,8,iron[4]);
    stud(0,11);
    for(let i=0;i<7;i++){
      const x=(i%2?1:-1)*(4+i),y=21+i*8;
      line(x,y,x-3,y+8,2,ruby[2]);
      box(x-2,y,3,2,ruby[4]);
    }
    // Wraparound rubber safety bar, raised left handle and two engine banks.
    box(-72,39,17,54,black);
    box(-70,40,13,46,iron[3]);
    box(-68,41,3,45,iron[5]);
    box(-70,37,39,14,black);
    box(-67,39,34,10,iron[3]);
    box(-66,39,32,2,iron[6]);
    box(-41,48,9,20,black);
    for(let i=0;i<4;i++){
      box(-79,50+i*9,23,10,black);
      box(-78,51+i*9,19,7,leather[3]);
      box(-76,51+i*9,11,2,leather[5]);
    }
    facet(59,24,55,75,16,66,black);
    facet(61,25,54,75,20,63,amber[4]);
    plate(74,67,159,73,black);
    plate(75,65,159,70,amber[3]);
    plate(79,60,150,65,amber[2]);
    pair(28,80,29,48,black);
    for(let i=0;i<7;i++){
      pair(30,82+6*i,25,4,iron[3]);
      pair(30,82+6*i,23,1,iron[5]);
      pair(47,83+6*i,8,3,iron[1]);
    }
    pair(58,82,5,47,amber[4]);
    rivets(61,99);
    plate(75,17,85,26,black);
    bar(84,26,76,black);
    bar(85,24,75,amber[4]);
    hazard(89,23,10);
    disc(0,124,21,black);
    disc(0,124,18,iron[4]);
    disc(0,124,16,iron[2]);
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      line(7*Math.cos(a),124+7*Math.sin(a),15*Math.cos(a+.44),124+15*Math.sin(a+.44),4,black);
    }
    stud(0,124);
  }
  function sawFX(t,k) {
    const phase=t*33+k*24;
    // Each tooth follows the full guide, around the nose and back down the far side.
    for(let i=0;i<21;i++){
      const d=(i*8+phase)%168;
      let x,y;
      if(d<64){ y=76-d;x=-11-(y-12)*.16 }
      else if(d<104){ const a=(d-64)*Math.PI/40; x=-11*Math.cos(a);y=12-12*Math.sin(a) }
      else { y=d-92;x=11+(y-12)*.16 }
      const r=round(3+y*.025),s=Math.sign(x);
      disc(x,y,r,black);
      box(x-r+1,y-r+1,r*2-2,r*2-2,iron[4]);
      box(x-1,y-1,2,2,iron[1]);
      line(x+s*r,y,x+s*(r+2),y+s*3,3,iron[2]);
      line(x+s*r,y-1,x+s*(r+2),y+s*3-1,1,iron[7]);
    }
    if(k>0)for(let i=0;i<14;i++){
      const a=i*.73,d=14+(i*17+t*210)%39;
      line(d*Math.cos(a),5+d*Math.sin(a),(d+9)*Math.cos(a),5+(d+9)*Math.sin(a),1,amber[i%3+4]);
    }
  }

  function bow() {
    gloves();
    for(const s of [-1,1]){
      const path=[[6,22],[44,18],[77,25],[99,39],[107,55],[115,45]];
      for(const [j,w,p] of [[0,17,black],[0,13,brass[3]],[-2,10,leather[3]],[-4,6,ruby[2]],[-5,2,ruby[5]]]){
        for(let i=1;i<path.length;i++){
          const [x,y]=path[i-1],[u,v]=path[i];
          line(s*x,y+j,s*u,v+j,w,p);
        }
      }
      for(const [x,y] of [[48,18],[78,26],[107,55]]){
        disc(s*x,y,10,black);
        disc(s*x,y,8,brass[4]);
        disc(s*x,y,6,brass[1]);
        stud(s*x,y);
      }
      for(let i=0;i<4;i++) {
        const x=52+i*6,y=13+round(i*1.5);
        line(s*x,y,s*(x-3),y+13,2,brass[5]);
      }
      line(s*96,38,s*103,16,6,brass[2]);
      line(s*96,38,s*103,16,2,brass[5]);
    }
    plate(16,15,90,52,black);
    plate(19,14,91,49,leather[4]);
    facet(22,9,12,88,32,47,leather[2]);
    facet(29,13,16,91,41,46,brass[4]);
    frame(66,32,leather);
    plate(15,7,104,22,black);
    facet(22,5,7,91,14,18,iron[4]);
    for(let i=0;i<3;i++){
      const x=22+7*i,y=46+13*i;
      facet(y,x,x+9,y+13,x+8,x+11,brass[3]);
      facet(y+1,x+1,x+8,y+8,x+6,x+9,brass[5]);
    }
    facet(86,31,41,131,8,19,brass[3]);
    facet(90,33,37,127,13,16,brass[5]);
    plate(94,2,118,23,black);
    plate(118,23,148,1,black);
    plate(98,1,118,19,brass[4]);
    plate(118,19,142,1,brass[3]);
    plate(102,1,118,14,ruby[3]);
    plate(118,14,137,1,ruby[1]);
    plate(104,1,118,7,ruby[5]);
  }
  function bowFX(t,k) {
    const drawn=1-Math.min(1,k*1.26), end=round(26+68*drawn);
    for(const s of [-1,1]){
      line(s*107,55,0,end,4,black);
      line(s*107,54,0,end-1,2,brass[5]);
    }
    if(k<.72){
      const shift=round(72*k*k), y=9+shift;
      plate(y,1,y+19,12,black);
      plate(y+3,1,y+17,9,ruby[4]);
      plate(y+5,1,y+16,4,ruby[6]);
      bar(y+16,4,65,black);
      bar(y+16,2,63,ruby[4]);
      bar(y+16,1,60,ruby[6]);
      facet(y+54,3,5,y+78,4,13,ruby[3]);
      facet(y+54,3,4,y+78,10,13,ruby[5]);
      sparkle(-2,y+12,round(4+Math.sin(t*5)),ruby);
    }else burst(0,18,t,ruby,(k-.71)*2.4);
    light(0,117,round(5+Math.sin(t*4)),ruby);
  }
  function mines() {
    gloves();
    plate(12,32,92,60,black);
    plate(14,30,89,57,iron[4]);
    facet(15,15,27,86,24,55,iron[2]);
    facet(15,10,14,86,14,22,iron[6]);
    facet(15,27,29,86,51,54,copper[4]);
    for(const [y,r] of [[5,36],[25,39],[53,48]]){
      plate(y,r-7,y+6,r,black);
      bar(y+6,r,8,black);
      plate(y+1,r-8,y+6,r-2,iron[5]);
      bar(y+5,r-2,6,iron[3]);
      pair(r-14,y+5,11,6,iron[2]);
      pair(r-5,y+5,2,6,copper[3]);
      pair(7,y+1,14,2,iron[7]);
    }
    bar(1,4,14,black);
    bar(2,2,6,amber[5]);
    hazard(41,39,9);
    frame(62,33,iron);
    for(const s of [-1,1]){
      // Two spare mines seated in external feed drums.
      const x=52*s;
      disc(x,83,24,black);
      disc(x,83,22,iron[4]);
      disc(x,83,20,iron[1]);
      disc(x,83,17,amber[2]);
      disc(x,81,15,amber[4]);
      disc(x,80,12,amber[5]);
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        line(x+9*Math.cos(a),82+9*Math.sin(a),x+15*Math.cos(a+.19),82+15*Math.sin(a+.19),5,iron[1]);
      }
      disc(x,82,9,iron[1]);
      light(x,82,6,amber);
    }
    pair(42,110,18,27,black);
    for(let i=0;i<4;i++)pair(44,112+i*6,14,3,iron[4]);
    disc(0,104,39,black);
    disc(0,104,36,iron[3]);
    disc(0,104,33,iron[1]);
    disc(0,104,17,black);
    disc(0,104,14,amber[3]);
    disc(0,104,11,iron[2]);
    stud(0,104);
  }
  function minesFX(t,k){
    const angle=Math.min(1,Math.max(0,(k-.12)*1.6))*tau/6;
    for(let i=0;i<6;i++){
      const a=i*tau/6+angle, x=round(25*Math.sin(a)), y=104-round(25*Math.cos(a));
      disc(x,y,10,black);
      disc(x,y,8,amber[3]);
      disc(x,y-1,6,amber[5]);
      disc(x,y,4,iron[1]);
      disc(x,y,2,amber[6]);
    }
    sparkle(52,82,round(3+Math.sin(t*4)*2),amber);
    if(k>.73)burst(0,8,t,amber,k*1.55);
  }
  function singularity(){
    gloves();
    // Heavy containment forks, split to expose the rotating core.
    facet(2,23,33,31,29,52,black);
    facet(31,29,52,78,32,61,black);
    facet(4,24,32,32,31,49,iron[5]);
    facet(32,31,49,76,35,58,iron[3]);
    facet(5,24,28,74,34,41,voids[3]);
    facet(7,24,26,74,34,37,voids[6]);
    facet(9,31,34,76,44,54,iron[1]);
    facet(18,39,41,75,54,58,brass[4]);
    for(let i=0;i<4;i++){
      const x=35+i*3,y=25+i*10;
      facet(y,x,x+12,y+6,x+5,x+15,black);
      pair(x+4,y+2,7,2,voids[4]);
    }
    frame(66,42,iron);
    pair(46,78,16,55,black);
    tubes(83,53,7,131,55,8,voids);
    cuff(53,80,9,brass);
    cuff(55,123,9,brass);
    plate(69,22,97,43,black);
    plate(71,21,98,41,brass[4]);
    plate(74,20,100,38,iron[3]);
    plate(99,38,159,40,iron[2]);
    for(let i=0;i<3;i++){
      const y=88+i*14;
      facet(y,14,25,y+20,2,9,black);
      facet(y+1,15,23,y+17,3,7,voids[3]);
      facet(y+2,17,20,y+17,4,6,voids[5]);
    }
    rivets(32,103);
    rivets(34,131);
    for(const [r,c] of [[37,black],[35,iron[4]],[33,iron[2]],[31,voids[2]],[29,voids[0]]])
      disc(0,48,r,c);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      disc(round(34*Math.cos(a)),48+round(34*Math.sin(a)),2,brass[4]);
    }
  }
  function gravityFX(t,k){
    const phase=t*1.7+k*6, r=round(14+Math.sin(t*4)*2-6*k);
    for(let i=0;i<3;i++){
      for(let j=0;j<36;j++){
        const a=phase+tau*i/3+j*.082, d=30-j*.49;
        box(round(d*Math.cos(a))-2,46+round(d*Math.sin(a)),4,4,voids[2+Math.floor(j/9)]);
      }
      const a=phase+tau*i/3;
      light(round(27*Math.cos(a)),48+round(27*Math.sin(a)),4,voids);
    }
    disc(0,48,r+3,voids[4]);
    disc(0,48,r+1,voids[7]);
    disc(0,48,r,black);
    for(let i=0;i<5;i++){
      const a=-phase+i*tau/5;
      light(round(30*Math.cos(a)),48+round(10*Math.sin(a)+8*Math.cos(a)),i%2?2:3,voids);
    }
    if(k>.67){
      burst(0,8,t,voids,k);
      arc(-25,8,0,-9,Math.floor(t*50),7);
      arc(25,8,0,-9,Math.floor(t*50)+1,7);
    }
  }
  const models = [
    [tesla,teslaFX,.72], [cryo,cryoFX,.76], [null,twins,0], [saw,sawFX,.19],
    [bow,bowFX,.6], [mines,minesFX,1.22], [singularity,gravityFX,1.32]
  ];
  window.drawWeapon = function(ctx,x,bottom,width,type=0,recoil=0,time=0,moving=0,serial=0) {
    const model=models[type-5];
    if(!model)return original(ctx,x,bottom,width,type,recoil,time,moving);
    const [body,fx,strength]=model;
    const k=Math.min(1,Math.max(0,recoil)), scale=width/180;
    pen=stage.getContext('2d');
    pen.clearRect(0,0,W,H);
    if(body)layer(type,body);
    fx(time,k,serial);
    const shake=type===8?k*3:0;
    const drift=Math.sin(time*8)*moving*6+Math.sin(time*2.1)*.9+shake*Math.sin(time*96);
    const breath=2+Math.sin(time*2.6)*1.6+4*moving*Math.abs(Math.cos(time*8));
    const kick=k*(20-32*k*k)*strength+shake*Math.cos(time*82);
    const left=round(x+(drift-W/2)*scale), top=round(bottom+(breath+kick-140-origin)*scale);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(stage,left,top,round(W*scale),Math.ceil(H*scale));
    ctx.restore();
  };
})();
