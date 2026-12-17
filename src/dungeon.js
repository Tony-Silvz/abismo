// As três alas formam circuitos. Toda passagem permanente comporta pelo
// menos dois inimigos lado a lado, sem depender de paredes quebráveis.
(() => {
'use strict';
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
  // Reserva travessias de duas a três casas nas duas faixas horizontais.
  // O espaço restante aumenta uma ala ou a arena central.
  const northPass=2+int(2),southPass=2+int(2);
  const extra=6-northPass-southPass;
  const north=5+(extra?int(2):0),south=5+(extra>north-5?int(2):0);
  const mid=7+int(extra-(north-5)-(south-5)+1);
  const w=27+level+int(3),h=north+mid+south+northPass+southPass+2;
  const map=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>
    x===0||x===w-1||y===0||y===h-1 ? [1,3,4,2,1,4][(x+y*3+level)%6] : 2));
  const rooms=[],secrets=[],breaches=[],items=[],spaces=[],gates=[];
  const protectedCells=new Set();
  const key=(x,y)=>y*w+x;
  const protect=(x,y)=>protectedCells.add(key(x,y));
  function room(x,y,width,height){
    const area={x,y,w:width,h:height};
    rooms.push(area);
    for(let j=y;j<y+height;j++)map[j].fill(0,x,x+width);
    return area;
  }
  const split=12+int(w-23);
  const west=room(1,north+1+northPass,split-1,mid);
  const east=room(split+1,west.y,w-split-2,mid);
  const sx=2+int(2), sy=west.y+3+int(mid-6);
  const spawn={...center(sx,sy),a:0};
  const sight=(x,y)=>x<=sx+8&&Math.abs(y-sy)<=2;
  const adj=[[1,0],[0,1],[-1,0],[0,-1]];
  function breach(x,y){
    breaches.push({x,y});
    map[y][x]=5;
    for(const [dx,dy] of adj)protect(x+dx,y+dy);
  }
  function door(x,y,dx,dy,length){
    for(let i=0;i<length;i++){
      const u=x+dx*i,v=y+dy*i;
      map[v][u]=0;
      for(const d of [-2,-1,1,2])protect(u+dy*d,v+dx*d);
    }
  }
  // Cada divisória vertical tem uma porta larga e, no extremo oposto,
  // uma brecha que encurta de fato o caminho entre os seus dois lados.
  function join(a){
    const x=a.x+a.w, size=2+int(Math.min(3,a.h-4));
    const flip=int(2), offset=int(a.h-size-2);
    const y=a.y+(flip?a.h-size-offset:offset);
    door(x,y,0,1,size);
    breach(x,a.y+(flip?0:a.h-1));
  }
  join(west);
  function wing(y,height,seam,length){
    // Uma câmara selada ocupa uma borda. A posição varia em cada ala.
    const left=int(2), x=left?1:w-3, wall=left?3:w-4;
    const cells=[],depth=height-2+int(2),top=y+int(height-depth+1);
    const cy=top+1+int(depth-2);
    for(let j=top;j<top+depth;j++)for(let i=x;i<x+2;i++){
      map[j][i]=0;cells.push({x:i,y:j});
    }
    map[cy][wall]=6;
    protect(left?4:w-5,cy);
    secrets.push({x:wall,y:cy,cells,loot:center(left?1:w-2,cy)});

    const widths=[6,6,6];
    for(let i=0;i<w-25;i++)widths[int(3)]++;
    let start=left?4:1;
    const band=widths.map(width=>{
      const area=room(start,y,width,height);
      start+=width+1;
      return area;
    });
    join(band[0]);join(band[1]);
    for(const a of band){
      // A passagem deve desembocar em área aberta das duas alas.
      const spans=[west,east].map(b=>[Math.max(a.x,b.x),Math.min(a.x+a.w,b.x+b.w)])
        .filter(([lo,hi])=>hi-lo>=2);
      const [lo,hi]=pick(spans),size=2+int(Math.min(3,hi-lo-1));
      const x=lo+int(hi-lo-size+1);
      for(let j=0;j<length;j++)door(x,seam+j,1,0,size);
    }
  }
  wing(1,north,north+1,northPass);
  wing(west.y+mid+southPass,south,west.y+mid,southPass);

  // Só aceita pilares e recortes se uma caixa 2 × 2 ainda puder alcançar
  // todo o chão da sala. Isso elimina passagens estreitas e cantos presos.
  function wide(a){
    const open=(x,y)=>x>=a.x&&x+1<a.x+a.w&&y>=a.y&&y+1<a.y+a.h&&
      !map[y][x]&&!map[y][x+1]&&!map[y+1][x]&&!map[y+1][x+1];
    const seen=new Set(),q=[];
    let floor=0;
    for(let y=a.y;y<a.y+a.h;y++)for(let x=a.x;x<a.x+a.w;x++){
      if(!map[y][x])floor++;
      if(!q.length&&open(x,y)){q.push([x,y]);seen.add(key(x,y))}
    }
    const covered=new Set();
    for(let i=0;i<q.length;i++){
      const [x,y]=q[i];
      for(const k of [0,1,w,w+1])covered.add(key(x,y)+k);
      for(const [dx,dy] of adj){
        const u=x+dx,v=y+dy;
        if(!seen.has(key(u,v))&&open(u,v)){
          seen.add(key(u,v));q.push([u,v]);
        }
      }
    }
    return floor>=a.w*a.h*.68&&covered.size===floor;
  }
  function obstacle(a,corner){
    const width=1+int(Math.min(3,a.w-4)),height=1+int(Math.min(3,a.h-4));
    const x=a.x+(corner?int(2)*(a.w-width):2+int(a.w-width-3));
    const y=a.y+(corner?int(2)*(a.h-height):2+int(a.h-height-3));
    const cells=[];
    for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++){
      if(map[j][i]||protectedCells.has(key(i,j))||sight(i,j))return false;
      cells.push([i,j]);
    }
    const style=pick([1,2,2,3,4]);
    for(const [i,j] of cells)map[j][i]=style;
    if(wide(a))return true;
    for(const [i,j] of cells)map[j][i]=0;
    return false;
  }
  for(const a of rooms){
    const count=a.w>10?2+int(2):1+int(2);
    for(let n=0;n<count;n++)for(let i=0;i<8;i++){
      if(obstacle(a,a===west||n>0||int(3)===0))break;
    }
  }
  const nonSpawn=new Set([key(sx,sy)]);
  function available(a){
    const result=[];
    for(let j=a.y;j<a.y+a.h;j++)for(let i=a.x;i<a.x+a.w;i++){
      if(!map[j][i]&&!nonSpawn.has(key(i,j))&&!sight(i,j))
        result.push({x:i,y:j});
    }
    return result;
  }
  function place(a,kind){
    const free=available(a).filter(({x,y})=>
      !adj.some(([dx,dy])=>map[y+dy][x+dx]>=5)&&
      (kind!=='barrel'||Math.hypot(x-sx,y-sy)>4));
    if(!free.length)return;
    const nearWall=free.filter(({x,y})=>adj.some(([dx,dy])=>map[y+dy][x+dx]));
    const {x,y}=pick(kind==='torch'&&nearWall.length?nearWall:free);
    items.push({kind,...center(x,y),...(kind==='barrel'?{hp:22}:{})});
    nonSpawn.add(key(x,y));
  }
  const supplies=['ammo','health','armor','ammo','health','ammo','armor','health'];
  for(const [i,a] of rooms.entries()){
    place(a,'torch');place(a,supplies[i]);
    if(a.w>10)place(a,'torch');
    if(i===1||int(3))place(a,'barrel');
    // Dois pontos de chegada por sala, com separação espacial.
    const options=available(a);
    for(let j=0;j<2;j++){
      const choices=options.filter(c=>gates.every(g=>Math.hypot(g.x-c.x-.5,g.y-c.y-.5)>2.5));
      if(choices.length){
        const {x,y}=pick(choices);gates.push(center(x,y));
      }
    }
  }
  // Os segredos têm piso normal, mas não são válidos para reforços.
  for(const s of secrets)for(const {x,y} of s.cells)nonSpawn.add(key(x,y));
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)
    if(!map[y][x]&&!nonSpawn.has(key(x,y)))spaces.push(center(x,y));
  return {map,spawn,spaces,gates,items,secrets,rooms,breaches};
};
})();
