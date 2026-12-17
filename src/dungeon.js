// O traçado geral é uma rosa dos ventos. As dimensões, saídas, câmaras,
// obstáculos e a distribuição dos reforços variam com a semente.
(() => {
'use strict';
const areas=[
 ['Praça central','#ffc16d','Pilares e estátuas protegem o pátio aberto.'],
 ['Catedral profanada','#ff5952','Atravesse a nave até o altar de sacrifícios.'],
 ['Catacumbas','#a794df','Procure um selo dourado nas galerias escuras.'],
 ['Abismo','#ff863e','Use as pontes para cruzar o rio de lava.'],
 ['Coliseu','#ebb375','Lute na arena circular ou recue pelas saídas laterais.'],
 ['Prisão','#90abaf','Entre as celas há uma câmara selada.'],
 ['Fornalha','#ef6650','Salte quando as grelhas começarem a brilhar.'],
 ['Torre','#54d1da','Suba os degraus até a sacada para mirar de cima.']
];
window.makeDungeon=function makeDungeon(seed,level=0){
  let state=(seed^Math.imul(level+1,0x9e3779b9))>>>0;
  function int(n){
    state=(state+0x6d2b79f5)>>>0;
    let a=Math.imul(state^state>>>15,1|state);
    a^=a+Math.imul(a^a>>>7,61|a);
    return Math.floor(((a^a>>>14)>>>0)*n/4294967296);
  }
  const pick=list=>list[int(list.length)];
  const center=(x,y)=>({x:x+.5,y:y+.5});
  const west=17+int(3),middle=19+2*int(3),east=17+int(3);
  const north=13+int(3),court=17+2*int(2),south=13+int(3);
  const L=west+1,R=L+1+middle,w=R+east+2;
  const top=north+3+int(2),bottom=top+court+2+int(2),h=bottom+south+1;
  const cx=L+1+(middle>>1),cy=top+(court>>1),westX=1+(west>>1);
  const southY=bottom+(south>>1);
  const grid=fill=>Array.from({length:h},()=>Array(w).fill(fill));
  const map=grid(2),zones=grid(0),heights=grid(0),terrain=grid(''),floors=grid(0);
  const items=[],gates=[],rooms=[],spaces=[],secrets=[],breaches=[],props=[],special=[];
  const landmarks=areas.map(([name,color,hint])=>({name,color,hint}));
  const mark=(zone,x,y)=>Object.assign(landmarks[zone],center(x,y));
  const spawn={...center(L+4,cy),a:0};
  const adj=[[1,0],[0,1],[-1,0],[0,-1]];
  const key=(x,y)=>y*w+x;
  const reserved=new Set([key(spawn.x|0,cy)]);
  function prop(kind,x,y,size,flip=false){
    props.push({kind,...center(x,y),size,flip});
    reserved.add(key(x,y));
  }
  function room(zone,x,y,width,height){
    const a={zone,x,y,w:width,h:height};
    rooms.push(a);
    for(let j=y;j<y+height;j++){
      map[j].fill(0,x,x+width);
      zones[j].fill(zone,x,x+width);
    }
    return a;
  }
  function block(x,y,t=2,height=0){map[y][x]=t;heights[y][x]=height}
  // Porta permanente e parede quebrável em lados opostos da divisória.
  function seam(x,y,len,zone,doors){
    const size=2+int(2),flip=int(2);
    const gap=doors??(flip?len-size:0);
    const breaker=gap>=(len-size)/2?0:len-1;
    for(let j=y+gap;j<y+gap+size;j++){map[j][x]=0;zones[j][x]=zone}
    const row=y+breaker;
    map[row][x]=5;breaches.push({x,y:row});
  }
  function secret(right,y,zone){
    const wall=right?w-4:3,x=right?w-3:1,cells=[];
    for(let j=y-1;j<=y+1;j++)for(let i=x;i<x+2;i++){
      map[j][i]=0;zones[j][i]=zone;cells.push({x:i,y:j});
      reserved.add(key(i,j));
    }
    block(wall,y,6);
    zones[y][wall]=zone;
    secrets.push({x:wall,y,cells,loot:center(right?w-2:1,y)});
  }
  secret(true,3+int(2),5);secret(false,3+int(2),2);
  secret(false,h-4-int(2),6);secret(true,h-4-int(2),3);
  // Galerias e blocos de celas com duas ligações transversais.
  function galleries(zone,x,width){
    const cut=x+5+int(width-11),y=7+int(north-11);
    for(const [j,len] of [[1,y-1],[y+1,north-y]]){
      room(zone,x,j,cut-x,len);
      room(zone,cut+1,j,x+width-cut-1,len);
      seam(cut,j,len,zone);
    }
    for(const [a,b] of [[x,cut],[cut+1,x+width]]){
      const u=a+int(b-a-1);
      for(let i=u;i<u+2;i++){map[y][i]=0;zones[y][i]=zone}
    }
    // Nervuras de duas casas alternam as linhas de visão sem fechar a passagem.
    const col=zone===2?x+2:x+width-3;
    for(const [a,b] of [[1,y],[y+1,north+1]]){
      const yy=a+2+int(b-a-4);
      if(yy===3||yy===4)continue;
      block(col,yy,1);if(zone===2&&b-a>=6&&cut-x>=6)block(col+(col<cut?1:-1),yy,1);
    }
    mark(zone,cut-1,y-2);
    return cut;
  }
  const leftCut=galleries(2,4,west-3),rightCut=galleries(5,R+1,east-3);
  room(1,L+1,1,middle,north);
  seam(L,1,north,1,north-4);
  seam(R,1,north,1,north-4);
  // Naves laterais, rosácea e bancos quebrados ao longo do corredor central.
  for(const sign of [-1,1]){
    for(let y=4;y<=north-3;y+=3){
      block(cx+sign*6,y,3,3.7);
      prop('pew',cx+sign*(2+int(2)),y+1,1.62,sign<0);
    }
    prop('torchStand',cx+sign*2,2,1.55);
  }
  prop('altar',cx,2,2.4);
  mark(1,cx,5);
  room(4,1,top,west,court);
  // Contorno em degraus simétricos, com patamares de arquibancada.
  for(let y=top;y<top+court;y++)for(let x=1;x<L;x++){
    const radius=Math.hypot((x-west*.5-.5)/(west*.5),(y-cy)/(court*.5));
    if(radius>1.045)block(x,y,3,2.9);
  }
  mark(4,westX,cy);
  room(0,L+1,top,middle,court);
  mark(0,cx,cy);
  for(const sign of [-1,1]){
    for(const x of [L+3,cx-2,R-5,R-3]){
      if(x===R-5&&middle<21)continue;
      const y=cy+sign*(x===R-5?6:4);
      block(x,y,3,3.65+int(3)*.48);
    }
    prop('statue',cx+3,cy+sign*4,3.38,sign<0);
    prop('torchStand',cx+2,cy+sign*3,1.5);
  }
  room(7,R+1,top,east,court);
  // A plataforma sobe em seis níveis. Nas laterais outra escada dá
  // acesso à varanda pelas saídas norte e sul.
  for(let y=top;y<top+court;y++)for(let x=R+1;x<w-1;x++){
    const step=Math.min(6,x-(w-11),y-top,top+court-1-y);
    if(step>0){
      floors[y][x]=step*.14;
      terrain[y][x]=step===6?'balcony':'step';
    }
  }
  for(const sign of [-1,1]){
    block(w-4,cy+sign*5,1,3.5);block(R+5,cy+sign*5,3,3.4);
    prop('rail',w-5,cy+sign*2,1.34);
  }
  mark(7,w-4,cy);
  for(const x of [L,R]){
    const gap=cy-1+int(2);
    for(let j=gap;j<gap+3;j++){map[j][x]=0;zones[j][x]=0}
    const y=cy-3;
    map[y][x]=5;breaches.push({x,y});
  }
  const cut=9+int(3);
  room(6,4,bottom,cut-4,south);
  room(6,cut+1,bottom,L-cut-1,south);
  seam(cut,bottom,south,6,2);
  mark(6,cut+2,southY);
  for(const x of [6,cut+3])for(let dx=0;dx<2;dx++)for(let dy=0;dy<3;dy++){
    const y=southY+dy-1;
    terrain[y][x+dx]='vent';special.push({x:x+dx,y,kind:'vent'});
  }
  for(const y of [bottom+2,h-4])block(cut+3,y,4,2.4);
  room(3,L+1,bottom,middle,south);
  room(3,R+1,bottom,east-3,south);
  seam(L,bottom,south,3,1);
  seam(R,bottom,south,3,1);
  // Duas faixas do rio, cada uma com pontes de tábuas e correntes.
  for(const [lo,hi] of [[L+1,R],[R+1,w-4]]){
    const tracks=[lo+2+int(2),hi-5-int(2)];
    if(lo===L+1)tracks.push(cx-1);
    for(let y=southY-2;y<=southY+2;y++)for(let x=lo;x<hi;x++){
      const bridge=tracks.some(a=>x>=a&&x<a+3);
      terrain[y][x]=bridge?'bridge':'lava';
      special.push({x,y,kind:terrain[y][x]});
    }
    for(const x of tracks)for(const n of [-1,1]){
      prop('post',x-1,southY+3*n,1.12);
      prop('post',x+3,southY+3*n,1.12);
    }
  }
  mark(3,cx,southY);
  // As travessias externas nunca dependem de segredos ou atalhos.
  function passage(a,b,y,end,width,zone,cut=-1){
    const options=[];
    for(let x=a;x+width<=b;x++){
      if(x<=cut&&cut<x+width)continue;
      if(map[y-1].slice(x,x+width).some(Boolean)||map[end].slice(x,x+width).some(Boolean))continue;
      options.push(x);
    }
    const x=pick(options);
    if(x===undefined)throw new Error('Travessia sem saída');
    for(let j=y;j<end;j++)for(let i=x;i<x+width;i++){
      map[j][i]=0;zones[j][i]=zone;
    }
  }
  passage(westX-3,westX+4,north+1,top,2,2,leftCut);
  passage(R+2,w-5,north+1,top,2,5,rightCut);
  passage(cx-3,cx+4,north+1,top,3+int(2),1);
  const end=top+court;
  passage(westX-3,westX+4,end,bottom,2,6,cut);
  passage(cx-3,cx+4,end,bottom,3+int(2),3);
  passage(R+2,w-5,end,bottom,3,7);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(!map[y][x]||heights[y][x])continue;
    const adjacent=adj.map(([dx,dy])=>zones[y+dy]?.[x+dx]);
    if(adjacent.includes(2))heights[y][x]=2.15;
    else if(adjacent.includes(1))heights[y][x]=3.4;
    else if(adjacent.includes(4))heights[y][x]=2.9;
    else if(adjacent.includes(7))heights[y][x]=3.1;
    if(map[y][x]<5&&int(3))map[y][x]=pick([1,3,4]);
  }
  const danger=t=>t==='vent'||t==='lava';
  const sight=(x,y)=>Math.abs(x-(spawn.x|0))<=8&&Math.abs(y-cy)<=2;
  const supplies=['health','ammo','armor','ammo','health'];
  for(const [i,a] of rooms.entries()){
    const spots=[];
    for(let y=a.y;y<a.y+a.h;y++)for(let x=a.x;x<a.x+a.w;x++){
      if(map[y][x]||reserved.has(key(x,y))||sight(x,y)||Math.hypot(x+.5-spawn.x,y+.5-spawn.y)<=4||terrain[y][x]||
         adj.some(([dx,dy])=>map[y+dy][x+dx]>=5))continue;
      spots.push({x,y});
    }
    function place(kind){
      if(!spots.length)return;
      const wall=spots.filter(({x,y})=>adj.some(([dx,dy])=>map[y+dy][x+dx]));
      const spot=pick(kind==='torch'&&wall.length?wall:spots);
      spots.splice(spots.indexOf(spot),1);
      const {x,y}=spot;
      items.push({kind,...center(x,y),...(kind==='barrel'?{hp:22}:{})});
      reserved.add(key(x,y));
    }
    place('torch');place(supplies[(i+level)%supplies.length]);
    if(a.w>10)place('torch');
    if(i%2||int(3))place('barrel');
    for(let j=0;j<(a.w>10?4:2);j++){
      const choices=spots.filter(c=>gates.every(g=>Math.hypot(g.x-c.x-.5,g.y-c.y-.5)>2.5));
      if(choices.length){
        const {x,y}=pick(choices);gates.push(center(x,y));
      }
    }
  }
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)
    if(!map[y][x]&&!reserved.has(key(x,y))&&!danger(terrain[y][x]))spaces.push(center(x,y));
  return {map,spawn,spaces,gates,items,secrets,rooms,breaches,zones,landmarks,heights,terrain,floors,props,special};
};
})();
