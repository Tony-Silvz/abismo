'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const makeDungeon=new Function('window',readFileSync(require.resolve('../src/dungeon.js'),'utf8')+
  '\nreturn window.makeDungeon;')({});

const directions=[[1,0],[0,1],[-1,0],[0,-1]];
const index=(x,y)=>y*32+x;
const id=({x,y})=>index(Math.floor(x),Math.floor(y));
const seeds=256;

// O mesmo percurso ortogonal usado pelo campo dos inimigos, com a opção
// de mover uma caixa 2 × 2 para verificar a folga nas curvas dos corredores.
function search(map,start,size=1){
  const visited=new Map([[id(start),0]]);
  const queue=[id(start)];
  for(let i=0;i<queue.length;i++){
    const k=queue[i],x=k%32,y=k>>5;
    for(const [dx,dy] of directions){
      const a=x+dx,b=y+dy,next=index(a,b);
      if(visited.has(next)||map[b][a])continue;
      if(size===2&&(map[b+1][a]||map[b][a+1]||map[b+1][a+1]))continue;
      queue.push(next);visited.set(next,visited.get(k)+1);
    }
  }
  return visited;
}
function checkPassages(map,rooms){
  // Encontra os intervalos entre alas pelas caixas das próprias salas.
  const bands=[...new Set(rooms.map(a=>a.y))].sort((a,b)=>a-b);
  let corridors=0;
  for(let i=1;i<bands.length;i++){
    const above=rooms.filter(a=>a.y===bands[i-1]);
    const from=Math.max(...above.map(a=>a.y+a.h)),to=bands[i];
    assert.ok(to-from>=2&&to-from<=3);
    const row=map[from];
    for(let x=1;x<row.length-1;){
      if(row[x]){x++;continue}
      const start=x;
      while(!row[x])x++;
      assert.ok(x-start>=2);
      for(let j=from;j<to;j++){
        assert.ok(map[j][start-1]&&map[j][x]);
        for(let u=start;u<x;u++)assert.equal(map[j][u],0);
      }
      for(let u=start;u<x;u++){
        assert.equal(map[from-1][u],0);
        assert.equal(map[to][u],0);
      }
      corridors++;
    }
  }
  assert.ok(corridors>=6);
}
function check(layout){
  const {map,spawn,rooms,items,spaces,gates,secrets,breaches}=layout;
  const w=map[0].length,h=map.length;
  assert.ok(w<=31&&h<=25);
  assert.ok(rooms.length>=6);
  checkPassages(map,rooms);
  assert.ok(secrets.length>=2);
  assert.ok(breaches.length>=4);
  assert.equal(spawn.a,0);
  const sx=spawn.x|0,sy=spawn.y|0;
  const closed=search(map,spawn),secretCells=new Set(secrets.flatMap(s=>s.cells.map(id)));
  const clear=new Set();
  for(const k of search(map,spawn,2).keys()){
    for(const d of [0,1,32,33])clear.add(k+d);
  }
  const walls=new Set(),entrances=new Set();
  for(let y=0;y<h;y++){
    assert.equal(map[y].length,w);
    for(let x=0;x<w;x++){
      const t=map[y][x],k=index(x,y);
      assert.ok(Number.isInteger(t)&&t>=0&&t<=6);
      if(!x||!y||x===w-1||y===h-1)assert.ok(t>0&&t<5);
      if(t===0&&!secretCells.has(k)){
        assert.ok(closed.has(k),'Chão isolado');
        assert.ok(clear.has(k),'Corredor estreito');
      }
      if(t===5)walls.add(k);
      if(t===6)entrances.add(k);
    }
  }
  assert.ok(closed.size>300);
  for(let y=sy-2;y<=sy+2;y++)for(let x=sx;x<=sx+8;x++)assert.equal(map[y][x],0);
  const checkNormal=point=>{
    assert.ok(point.x%1===.5&&point.y%1===.5&&closed.has(id(point)));
  };
  checkNormal(spawn);
  const occupied=new Set([id(spawn)]);
  for(const item of items){
    checkNormal(item);
    assert.ok(!occupied.has(id(item)));
    occupied.add(id(item));
    assert.ok(['health','ammo','armor','barrel','torch'].includes(item.kind));
    if(item.kind==='barrel'){
      assert.equal(item.hp,22);
      assert.ok(Math.hypot(item.x-spawn.x,item.y-spawn.y)>4);
    }
    assert.ok(item.x>spawn.x+8||Math.abs(item.y-spawn.y)>2);
  }
  const spots=new Set(spaces.map(id));
  assert.equal(spots.size,spaces.length);
  for(const s of spaces){checkNormal(s);assert.ok(!occupied.has(id(s)))}
  assert.equal(spots.size+occupied.size,closed.size);
  assert.ok(gates.length>=12);
  for(const gate of gates){
    checkNormal(gate);assert.ok(spots.has(id(gate)));
    assert.ok(gate.x>spawn.x+8||Math.abs(gate.y-spawn.y)>2);
  }
  // Abrir qualquer brecha deve unir dois pisos antes separados por um
  // desvio. Nem todas as brechas em conjunto podem revelar um segredo.
  for(const {x,y} of breaches){
    assert.ok(Number.isInteger(x)&&Number.isInteger(y)&&walls.delete(index(x,y)));
    const horizontal=!map[y][x-1]&&!map[y][x+1];
    const dx=horizontal?1:0,dy=horizontal?0:1;
    const from={x:x-dx,y:y-dy},to=index(x+dx,y+dy);
    assert.ok(closed.has(id(from))&&closed.has(to));
    assert.ok(search(map,from).get(to)>=6);
    map[y][x]=0;
    assert.equal(search(map,from).get(to),2);
    map[y][x]=5;
  }
  assert.equal(walls.size,0);
  for(const {x,y,cells,loot} of secrets){
    assert.ok(Number.isInteger(x)&&Number.isInteger(y)&&entrances.delete(index(x,y)));
    assert.ok(cells.length>=6&&cells.some(c=>id(c)===id(loot)));
    assert.ok(loot.x%1===.5&&loot.y%1===.5);
    map[y][x]=0;
    const revealed=search(map,spawn);
    assert.equal(revealed.size,closed.size+cells.length+1);
    for(const c of cells){
      assert.ok(Number.isInteger(c.x)&&Number.isInteger(c.y));
      assert.ok(revealed.has(id(c)));
    }
    map[y][x]=6;
  }
  assert.equal(entrances.size,0);
  for(const {x,y} of breaches)map[y][x]=0;
  const opened=search(map,spawn);
  for(const k of secretCells)assert.ok(!opened.has(k));
}

test('Chaves de partida reproduzem a mesma arena e variam entre regiões',()=>{
  for(const seed of [0,-1,1,123456789,0x7fffffff,0xffffffff]){
    assert.deepEqual(makeDungeon(seed),makeDungeon(seed,0));
    assert.notDeepEqual(makeDungeon(seed,0).map,makeDungeon(seed,1).map);
  }
});
for(let level=0;level<3;level++){
  test(`Região ${level+1}: conexões, combate, atalhos e segredos em ${seeds} sementes`,()=>{
    const layouts=new Set(),shapes=new Set();
    for(let i=0;i<seeds;i++){
      const seed=Math.imul(i,0x9e3779b9);
      const layout=makeDungeon(seed,level);
      layouts.add(layout.map.map(row=>row.map(t=>t?1:0).join('')).join('/'));
      for(const a of layout.rooms)shapes.add(a.w+'x'+a.h);
      try{check(layout)}catch(error){error.message+=' (seed '+seed+')';throw error}
    }
    assert.equal(layouts.size,seeds);
    assert.ok(shapes.size>=12);
  });
}
