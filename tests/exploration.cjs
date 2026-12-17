'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const window={};
for(const file of ['roster','dungeon','game']){
  runInNewContext(readFileSync(require.resolve('../src/'+file+'.js'),'utf8'),{window});
}
const dt=1/90;
function room(seed=134){
  const game=new window.Horde(()=>{},1,null,{seed});
  game.enemies=[];game.items=game.items.filter(i=>i.kind==='relic');
  game.spawn('demon',game.gates[0],true);
  game.enemies[0].wake=100;
  game.queue=[];
  return game
}
function approach(game,wall,side=1){
  const dx=wall.loot?Math.sign(wall.loot.x-wall.x):side;
  Object.assign(game.player,{x:wall.x+.5-dx,y:wall.y+.5,a:dx<0?Math.PI:0});
  assert.equal(game.wall(game.player.x,game.player.y),false);
  game.refreshPath();
}
function advance(game,time,input={}){
  for(let i=0;i<Math.round(time/dt);i++)game.tick(dt,input)
}

test('Cada atalho reduz a distância da horda imediatamente e não fecha na rodada seguinte',()=>{
  for(let seed=1;seed<=48;seed++){
    const game=room(seed);
    for(const [index,b] of game.layout.breaches.entries()){
      const side=index%2?-1:1;
      approach(game,b,side);
      const before=game.field[b.y][b.x+side];
      assert.ok(before>2&&Number.isFinite(before));
      game.fire();
      assert.equal(game.map[b.y][b.x],0);
      assert.equal(game.field[b.y][b.x+side],2);
      advance(game,.56,{forward:1});
      assert.equal(Math.floor(game.player.x),b.x+side);
    }
    const next=game.next();
    for(const b of game.layout.breaches)assert.equal(next.map[b.y][b.x],0);
  }
});
test('Dano parcial, dash e explosões abrem paredes frágeis, sem romper alvenaria comum',()=>{
  for(const method of ['dash','barrel','rocket','machine','saw','bolt']){
    const game=room(),b=game.layout.breaches[0];
    approach(game,b);
    if(method==='dash'){
      game.tick(dt,{dash:true});advance(game,.18);
      assert.ok(game.player.x>b.x+1);
    }else if(method==='barrel'){
      const item={x:b.x-.3,y:b.y+.5,hp:22,kind:'barrel'};
      game.items.push(item);game.damage(item,70,'shotgun')
    }else{
      game.player.weapon={machine:1,rocket:3,saw:8,bolt:9}[method];
      game.fire();
      if(method==='machine'){
        assert.equal(game.map[b.y][b.x],5);assert.equal(b.hp,56);
        game.fire();game.fire();game.fire();
      }
      if(method==='saw'){game.fire();game.fire()}
      advance(game,.15);
    }
    assert.equal(game.map[b.y][b.x],0,method);
    const row=game.map[0].slice();
    game.explode({x:6.5,y:1.5},true);
    assert.deepEqual(game.map[0],row);
  }
});
test('Os selos bloqueiam visão e passagem. Relíquia única recupera recursos e não reaparece',()=>{
  for(let seed=0;seed<24;seed++){
    let game=room(seed);
    for(const secret of game.secrets){
      approach(game,secret);
      const {loot}=secret;
      assert.equal(game.clear(game.player,loot),false);
      assert.equal(game.field[loot.y|0][loot.x|0],Infinity);
      advance(game,.15,{forward:1});assert.equal(game.player.x|0,secret.x-Math.sign(loot.x-secret.x));
      game.fire();
      assert.equal(game.map[secret.y][secret.x],0);
      assert.equal(game.clear(game.player,loot),true);
      assert.ok(Number.isFinite(game.field[loot.y|0][loot.x|0]));
      game.player.hp=22;game.player.armor=4;game.player.ammo[1]=0;
      advance(game,.84,{forward:1});
      assert.equal(secret.found,true);
      assert.equal(game.player.hp,100);assert.equal(game.player.armor,100);
      assert.equal(game.player.ammo[1],50);
    }
    const next=game.next();
    assert.equal(next.player.treasures,2);assert.equal(next.player.score,1500);
    assert.ok(!next.items.some(o=>o.kind==='relic'));
    for(const secret of next.secrets)assert.equal(next.map[secret.y][secret.x],0)
  }
});
test('O gerador só troca de mapa ao mudar de arena. Barris destruídos permanecem destruídos',()=>{
  let game=new window.Horde(()=>{},1,null,{seed:325});
  const arena=game.layout,item=game.items.find(i=>i.kind==='barrel');
  game.damage(item,50,'shotgun');
  for(let i=2;i<=5;i++){
    game=game.next();
    assert.equal(game.layout,arena);
    assert.ok(!game.items.some(v=>v.kind==='barrel'&&v.x===item.x&&v.y===item.y));
  }
  game=game.next();
  assert.notEqual(game.layout,arena);
  assert.equal(game.level,1);
  assert.equal(game.items.filter(o=>o.kind==='relic').length,2);
});
