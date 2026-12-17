'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const window={};
for(const file of ['roster','dungeon','game'])
  new Function('window',readFileSync(require.resolve('../src/'+file+'.js'),'utf8'))(window);
function scene(){
  const g=new window.Horde(()=>{},1,null,{seed:64});
  g.enemies.length=g.items.length=g.queue.length=0;
  const place=(type)=>{
    const y=g.layout.terrain.findIndex(row=>row.includes(type));
    assert.ok(y>=1,type);
    const x=g.layout.terrain[y].indexOf(type);
    Object.assign(g.player,{x:x+.5,y:y+.5});
  };
  return {g,p:g.player,place};
}
test('Uma ponte protege da lava e o salto evita queimaduras',()=>{
  const {g,p,place}=scene();
  place('bridge');
  for(let i=0;i<95;i++)g.tick(1/90,{});
  assert.equal(p.hp,100);
  place('lava');
  p.z=.6;
  g.tick(.01,{});
  assert.equal(p.hp,100);
  p.z=0;
  g.tick(.01,{});
  assert.ok(p.hp<100);
});
test('Uma queimadura letal não é desfeita pela Devoradora no mesmo quadro',()=>{
  const {g,p,place}=scene();
  place('lava');
  g.spawn('demon',{x:p.x,y:p.y},true);
  g.damage(g.enemies[0],200);
  p.hp=7;p.weapon=16;
  assert.equal(g.tick(1/90,{fire:true}),'dead');
  assert.equal(p.hp,0)
});
test('A Fragmentadora atinge o piso da sacada sem enterrar os estilhaços',()=>{
  const {g,p,place}=scene();
  place('balcony');
  p.weapon=15;p.a=0;p.pitch=-.57;
  g.fire();
  for(let i=0;i<9;i++)g.projectiles(1/90);
  const pieces=g.shots.filter(o=>o.kind==='shard');
  assert.ok(pieces.length>=5);
  for(const o of pieces)assert.ok(o.z>g.floorAt(o.x,o.y));
});
test('A caveira mira na altura da sacada, sem fazer a bola de fogo seguir o jogador',()=>{
  const {g,p,place}=scene();
  place('balcony');
  g.spawn('skull',{x:p.x-5,y:p.y},true);
  const e=g.enemies[0];e.wake=e.cd=e.speed=0;
  for(let i=0;i<56;i++)g.tick(1/90,{});
  const shot=g.shots[0];
  assert.ok(shot.vz>0&&shot.z>.56);
  const vz=shot.vz;
  p.y+=1;
  for(let i=0;i<42;i++)g.tick(1/90,{});
  assert.equal(shot.vz,vz);
  assert.ok(shot.z>1);
  for(let i=0;i<80;i++)g.tick(1/90,{});
  assert.equal(p.hp,100)
});
test('Dardos de veneno partem da sacada acima dos degraus e alcançam o jogador no térreo',()=>{
  const {g,p,place}=scene();
  place('balcony');
  g.spawn('shaman',{x:p.x,y:p.y},true);
  const e=g.enemies[0];e.wake=e.cd=e.speed=0;
  p.x-=6;
  for(let i=0;i<54;i++)g.tick(1/90,{});
  assert.ok(g.shots[0].z>1.1&&g.shots[0].vz<0);
  for(let i=0;i<135;i++)g.tick(1/90,{});
  assert.ok(p.hp<100)
});
test('Mudar de altura depois do aviso do laser permite esquivar',()=>{
  const {g,p,place}=scene();
  place('balcony');
  g.spawn('eye',{x:p.x-7,y:p.y},true);
  const e=g.enemies[0];e.wake=e.cd=e.speed=0;
  p.x-=6;g.tick(1/90,{});
  assert.ok(e.wind>0);
  p.x+=6;
  for(let i=0;i<96;i++)g.tick(1/90,{});
  assert.equal(p.hp,100)
});
test('A prensa térmica avisa antes de disparar e permite travessia sem dano',()=>{
  const {g,p,place}=scene();
  place('vent');
  g.time=0;
  for(let i=0;i<40;i++)g.tick(.01,{});
  assert.equal(p.hp,100);
  for(let i=0;i<340;i++)g.tick(.01,{});
  assert.ok(p.hp<100&&p.hp>=60);
});
test('A escada eleva a linha de tiro. Para acertar um alvo baixo no pátio é preciso mirar para baixo',()=>{
  const {g,p,place}=scene();
  place('balcony');
  assert.ok(g.eyeHeight>1.4);
  const y=p.y;
  let x=p.x;
  while(g.floorAt(x,y)>0){
    assert.ok(!g.wall(x,y));
    const drop=g.floorAt(x,y)-g.floorAt(x-1,y);
    assert.ok(drop>=0&&drop<=.18);
    x--;
  }
  g.spawn('crawler',{x,y},true);
  const e=g.enemies[0];
  p.a=Math.PI;
  g.fire();assert.equal(e.hp,e.maxHp);
  p.pitch=Math.atan2(.27-g.eyeHeight,p.x-x);
  g.fire();assert.ok(e.hp<e.maxHp);
  assert.ok(g.shotTrace({x,y,z:.2},p.x-x,0,0).stopped,'O piso elevado intercepta projéteis');
});
test('A rota marcada contorna lava e portas fechadas, persiste nas hordas e termina ao chegar',()=>{
  const {g,p}=scene();
  for(const [i,point] of g.layout.landmarks.entries()){
    if(!i)continue;
    g.markRegion(i);
    assert.ok(g.route.length>3);
    let last=p;
    for(const step of g.route){
      assert.equal(Math.abs(last.x-step.x)+Math.abs(last.y-step.y),1);
      assert.ok(!g.wall(step.x,step.y));
      assert.ok(!['vent','lava'].includes(g.layout.terrain[step.y|0][step.x|0]));
      last=step;
    }
    assert.equal(last.x,point.x);assert.equal(last.y,point.y);
    assert.equal(g.next().destination,i);
  }
  Object.assign(p,g.layout.landmarks[7]);
  g.tick(.01,{});
  assert.equal(g.destination,null);
});
