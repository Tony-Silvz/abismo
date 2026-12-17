'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const window={};
for(const name of ['roster','dungeon','game']){
  runInNewContext(readFileSync(require.resolve('../src/'+name+'.js'),'utf8'),{window});
}
function scene(kind='demon',range=4){
  const game=new window.Horde(()=>{},1,null,{seed:134});
  game.enemies=[];game.items=[];game.queue=[];
  const p=game.player;
  game.spawn(kind,{x:p.x+range,y:p.y},true);
  const e=game.enemies[0];
  e.wake=100;
  return {game,p,e}
}
test('A altura da mira decide o acerto e permite passar por cima de um alvo baixo',()=>{
  for(const gun of [0,1,2,4,5,6,7]){
    const {game,p,e}=scene('crawler',3);
    p.weapon=gun;
    for(const pitch of [.45,-.45]){
      p.pitch=pitch;
      assert.equal(game.aimedAt(e,3),false);
      game.fire();assert.equal(e.hp,e.maxHp);
    }
    p.pitch=Math.atan((.24-game.eyeHeight)/3);
    assert.equal(game.aimedAt(e,3),true);
    game.fire();assert.ok(e.hp<e.maxHp,'arma '+gun)
  }
});
test('A mira horizontal mantém a assistência para aranhas e o virote alcança criaturas voadoras',()=>{
  const {game,p,e}=scene('crawler',2);
  assert.equal(game.aimedAt(e,2),true);
  game.spawn('skull',{x:p.x+4,y:p.y},true);
  const flying=game.enemies[1];
  p.pitch=Math.atan((.98-game.eyeHeight)/4);
  p.weapon=9;game.fire();
  assert.ok(game.shots[0].vz>0);
  for(let i=0;i<36;i++)game.projectiles(1/90);
  assert.equal(e.hp,e.maxHp);assert.ok(flying.hp<=0);
});
test('O foguete pode acertar o chão ou cruzar o céu acima da arena',()=>{
  for(const pitch of [-.6,.6]){
    const {game,p,e}=scene('demon',6);
    p.pitch=pitch;p.weapon=3;game.fire();
    for(let i=0;i<540&&game.shots.length;i++)game.projectiles(1/90);
    assert.equal(game.shots.length,0);
    assert.equal(game.bits.some(b=>b.kind==='blast'),pitch<0);
    assert.equal(p.hp<100,pitch<0);assert.equal(e.hp,e.maxHp)
  }
});
test('Atirar acima ou abaixo da parede não quebra o atalho',()=>{
  const {game,p}=scene();game.enemies=[];
  const b=game.layout.breaches[0];
  Object.assign(p,{x:b.x-2.5,y:b.y+.5});
  for(const pitch of [.62,-.62]){
    p.pitch=pitch;game.fire();
    assert.equal(game.map[b.y][b.x],5);
  }
  p.pitch=0;game.fire();assert.equal(game.map[b.y][b.x],0)
});
test('A altura da câmera considera salto e deslize, e a inclinação persiste entre hordas',()=>{
  const {game,p}=scene();
  p.pitch=.22;p.z=.65;
  assert.ok(game.eyeHeight>1&&game.viewTilt<Math.tan(.22));
  p.z=0;p.crouch=1;
  assert.ok(game.eyeHeight<.4);
  assert.equal(game.next().player.pitch,.22);
  game.startExecution(game.enemies[0]);
  assert.equal(p.pitch,0)
});
