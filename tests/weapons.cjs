'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const window={};
for(const name of ['roster','dungeon','game'])
  runInNewContext(readFileSync(require.resolve('../src/'+name+'.js'),'utf8'),{window});

const dt=1/90;
// Corredor aberto, onde a parede leste fica a 9,5 m da arma.
function scene(weapon){
  const map=Array.from({length:13},(_,y)=>Array.from({length:15},(_,x)=>
    x===0||x===14||y===0||y===12?2:0));
  const gates=[{x:2.5,y:1.5},{x:13.5,y:10.5}];
  const game=new window.Horde(()=>{},1,null,{layout:{
    map,gates,spaces:gates,items:[],breaches:[],secrets:[],spawn:{x:4.5,y:6.5,a:0}
  }});
  const p=game.player;
  p.weapon=weapon;
  game.enemies=[];game.queue=[];
  const add=(dx,dy=0,kind='golem')=>{
    game.spawn(kind,{x:4.5+dx,y:6.5+dy},true);
    const e=game.enemies.at(-1);
    e.wake=60;e.speed=0;e.cd=60;
    return e
  };
  const step=(seconds=dt,keys={})=>{
    for(let i=0;i<Math.round(seconds/dt);i++)game.tick(dt,keys)
  };
  return {game,p,add,step}
}

test('A carga da pistola perfura dois alvos ao soltar o secundário',()=>{
  const {p,add,step}=scene(12);
  const first=add(2),last=add(5),ammo=p.ammo[12];
  step(1,{alt:true});
  assert.equal(first.hp,280);
  step();
  assert.ok(first.hp<150&&last.hp<150);
  assert.equal(p.ammo[12],ammo-1)
});
test('Cancelar a carga ao trocar de arma não dispara a arma nova',()=>{
  const {game,p,add,step}=scene(2);
  const target=add(3);
  step(1,{alt:true});
  assert.ok(game.charge>.9);
  game.swapGun(0);
  step(.5);
  assert.equal(p.ammo[2],12);
  assert.equal(target.hp,280)
});
test('Plasma carregado atravessa a fila em voo e não fere o mesmo alvo duas vezes',()=>{
  const {game,add,step}=scene(2);
  const first=add(2),last=add(7);
  step(1.2,{alt:true});step();
  assert.ok(game.shots.some(o=>o.kind==='plasma'));
  step(.23);
  assert.ok(first.hp<140&&last.hp===280);
  const after=first.hp;
  step(.48);
  assert.ok(last.hp<140);
  assert.equal(first.hp,after)
});
test('Os dois modos da escopeta têm efeitos diferentes após o impacto',()=>{
  const {add,step}=scene(0);
  const e=add(3);
  step(dt,{alt:true});const life=e.hp;
  assert.ok(e.burn>0);
  step(.5);assert.ok(e.hp<life)
});
test('Pré-girar a rotativa não gasta balas e aumenta a cadência ao disparar',()=>{
  function spent(alt){
    const {p,step,add}=scene(1);add(5,1);
    step(.9,{alt});
    assert.equal(p.ammo[1],70);
    step(.44,{fire:true,alt});
    return 70-p.ammo[1];
  }
  assert.ok(spent(true)>spent(false))
});
test('Os quatro canos disparam juntos, consomem quatro cartuchos e recuam sem atravessar paredes',()=>{
  const {p,step,add}=scene(13);
  const e=add(2),x=p.x,ammo=p.ammo[13];
  step(.18,{alt:true});
  assert.ok(e.hp<=0&&p.x<x-.6);
  assert.equal(p.ammo[13],ammo-4)
});
test('O visor do rifle revela inimigos atrás de uma parede, mas o tiro para na alvenaria',()=>{
  const {game,p,step,add}=scene(14);
  const e=add(7);game.map[6][9]=2;
  const ammo=p.ammo[14];
  step(.12,{alt:true});
  assert.equal(game.scan,true);assert.equal(p.ammo[14],ammo);
  step(dt,{fire:true});assert.equal(game.scan,false);
  assert.equal(e.hp,280)
});
test('Um degrau mais alto que a linha de tiro protege o inimigo do rifle',()=>{
  const {game,p,add}=scene(14);
  const e=add(7);
  game.layout.floors=game.map.map(row=>row.map(()=>0));
  game.layout.floors[6][8]=.84;
  game.fire();assert.equal(e.hp,e.maxHp);
  p.pitch=.1;game.fire();assert.ok(e.hp<e.maxHp)
});
test('A Fragmentadora divide o projétil na parede, atingindo também quem ficou fora da mira',()=>{
  const {game,add,step}=scene(15);
  const e=add(8,1.5);
  game.fire();step(.84);
  assert.ok(game.shots.filter(o=>o.kind==='shard').length>1);
  step(.5);assert.ok(e.hp<280)
});
test('A Devoradora consome os restos mais próximos uma única vez e fortalece o próximo tiro',()=>{
  const {game,p,add,step}=scene(16);
  const e=add(4,0,'boss');
  p.hp=34;
  game.damage(add(1.5,1),300);step(.5);
  const life=e.hp;
  game.fire();
  assert.ok(p.hp>34);
  const gain=p.hp,boost=life-e.hp;
  game.fire();assert.equal(p.hp,gain);
  assert.ok(boost>life-boost-e.hp&&e.hp<life-boost)
});
test('Hemorragia ignora armadura ao gastar vida e recusa um disparo fatal',()=>{
  const {game,p,add}=scene(17);
  const e=add(5);
  p.armor=100;game.fire();
  assert.ok(p.hp<100&&e.hp<280);assert.equal(p.armor,100);
  p.hp=1;const hp=e.hp;game.fire();
  assert.equal(p.hp,1);assert.equal(e.hp,hp)
});
test('Necromante devolve o mesmo tipo como aliado temporário que combate a horda',()=>{
  const {game,p,add,step}=scene(18);
  const enemy=add(8,0,'boss');
  const ammo=p.ammo[18];
  game.fire();assert.equal(p.ammo[18],ammo);
  game.damage(add(3,1,'hound'),500);step(.5);
  game.fire();assert.equal(p.ammo[18],ammo-1);
  assert.equal(game.allies[0].kind,'hound');
  assert.equal(game.remaining,1);
  step(1.6);
  assert.ok(enemy.hp<enemy.maxHp);
  assert.equal(p.hp,100)
});
test('Pecado evolui de abate em abate e perde a potência ao tomar dano',()=>{
  const {game,add}=scene(19);
  const e=add(5,0,'boss');
  game.fire();const base=e.maxHp-e.hp;
  game.damage(add(2,1),300);
  const first=e.hp;game.fire();assert.ok(first-e.hp>base);
  game.hurt(1);const second=e.hp;game.fire();assert.equal(second-e.hp,base)
});
test('Parasita transmite de um hospedeiro para o próximo, sem atravessar a alvenaria',()=>{
  const {game,add,step}=scene(20);
  const first=add(3),second=add(3,2),third=add(3,4),blocked=add(5);
  game.map[6][8]=2;
  game.fire();step(1.8);
  for(const e of [first,second,third])assert.ok(e.hp<280);
  assert.equal(blocked.hp,280)
});
test('Apocalipse provoca impactos em sequência na área visada',()=>{
  const {game,add,step}=scene(21);
  const e=add(6,0,'boss');
  game.fire();
  assert.ok(game.shots.filter(o=>o.kind==='meteor').length>=5);
  assert.equal(e.hp,e.maxHp);
  step(.68);
  const after=e.hp;assert.ok(after<e.maxHp);
  step(1.3);assert.ok(e.hp<after)
});
test('A serra rebate na parede e corta um alvo às costas do jogador',()=>{
  const {game,add,step}=scene(22);
  const behind=add(-1);
  game.fire();step(1);
  assert.ok(game.shots.some(o=>o.kind==='disc'&&o.vx<0));
  step(1.2);
  assert.ok(behind.hp<280);
  assert.equal(game.player.hp,100)
});
test('A Singularidade atrai inimigos, comprime o grupo e lança a massa contra a retaguarda',()=>{
  const {game,add,step}=scene(23);
  const a=add(3,0,'demon'),b=add(3,1.8,'hound'),behind=add(8);
  game.fire();step(.23);
  assert.ok(b.y<8.3);
  step(.42);
  assert.ok(a.hp<=0&&b.hp<=0);
  assert.ok(game.shots.some(o=>o.kind==='flesh'&&o.vx>0));
  step(.65);assert.ok(behind.hp<280)
});
test('Juízo Final sincroniza as execuções e poupa alvos acima do limiar',()=>{
  const {game,add,step}=scene(24);
  const a=add(3,1),b=add(5,-1),tough=add(6),boss=add(7,1,'boss');
  a.hp=b.hp=60;boss.hp=150;
  game.fire();
  assert.ok(a.marked>0&&b.marked>0&&a.hp===60);
  step(.75);
  assert.ok(a.hp<=0&&b.hp<=0&&boss.hp>0&&tough.hp>0);
  assert.equal(game.player.kills,2)
});
test('Retrocesso reproduz apenas os cinco segundos anteriores, da posição original, sem pagar duas vezes',()=>{
  const {game,p,add,step}=scene(12);
  const e=add(5,0,'boss');
  game.fire();step(5.1);game.fire();step(.4);
  const damage=(e.maxHp-e.hp)/2,life=e.hp,ammo=p.ammo[12];
  p.a=Math.PI;p.weapon=25;
  game.fire();step(2.7);
  assert.ok(damage>0);assert.equal(e.hp,life-damage);
  assert.equal(p.ammo[12],ammo);assert.equal(p.weapon,25);assert.equal(p.a,Math.PI)
});
test('As novas armas recebem munição da arena e a levam para a próxima horda',()=>{
  const {game,p}=scene(12);
  for(let i=12;i<26;i++)assert.ok(p.ammo[i]>0);
  p.ammo[13]=0;p.ammo[22]=0;
  assert.ok(game.pickup({kind:'ammo'}));assert.ok(p.ammo[13]>=4&&p.ammo[22]>=1);
  const next=game.next();
  assert.ok(next.player.ammo[13]>p.ammo[13]&&next.player.ammo[22]>p.ammo[22])
});
test('Os aliados e restos podem ser usados entre hordas no mesmo mapa, até expirarem',()=>{
  const {game,add,step}=scene(18);
  game.damage(add(1),300);game.damage(add(2),300);
  step(.45);game.fire();
  const next=game.next();
  assert.equal(next.allies.length,1);assert.equal(next.remains.length,1);
  const enemy=next.enemies[0];
  enemy.wake=enemy.cd=60;enemy.speed=0;enemy.hp=5000;
  next.enemies=[enemy];next.items=[];next.queue=[];
  for(let i=0;i<17*90;i++)next.tick(dt,{});
  assert.equal(next.allies.length,0);assert.equal(next.remains.length,0)
});
test('Retrocesso usa o tempo restante do tiro na passagem de horda',()=>{
  const {game,add,step}=scene(12);
  game.damage(add(1),300);
  game.fire();step(4.2);
  for(const [elapsed,expected] of [[.3,true],[1.3,false]]){
    const next=game.next();
    next.enemies=[];next.queue=[];
    next.spawn('golem',{x:7.5,y:6.5},true);
    const enemy=next.enemies[0];enemy.wake=90;
    next.player.weapon=25;
    for(let i=0;i<Math.round(elapsed/dt);i++)next.tick(dt,{});
    next.tick(dt,{fire:true});
    assert.equal(enemy.hp<280,expected)
  }
});
