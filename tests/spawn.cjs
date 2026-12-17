'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const context = {window:{}, Math:Object.create(Math)};
let seed=37;
context.Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
for(const file of ['roster','dungeon','game']){
  runInNewContext(readFileSync(require.resolve('../src/'+file+'.js'),'utf8'),context);
}
const {Horde}=context.window;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('Entradas da horda têm caminho curto mesmo nos extremos da arena',()=>{
  for(let i=0;i<32;i++){
    let game=new Horde(()=>{},[1,6,11][i%3],null,{seed:i});
    if(game.wave===1){
      const {x,y}=game.player;
      assert.deepEqual(Array.from(game.enemies.slice(0,3),e=>[e.kind,e.x-x,e.y-y]),
        [['demon',4,-1],['skull',7,0],['crawler',5,2]]);
    }
    const corner=game.spaces.reduce((a,b)=>a.x+a.y>b.x+b.y?a:b);
    Object.assign(game.player,corner);
    game=game.next();
    assert.ok(game.enemies.length>=5);
    for(const e of game.enemies){
      assert.ok(dist(e,game.player)>4.2);
      assert.ok(game.field[e.y|0][e.x|0]<=14,'Reforço a mais de 14 passos de navegação');
      assert.ok(game.spaces.some(p=>dist(e,p)===0));
      assert.ok(game.enemies.every(o=>o===e||dist(o,e)>.85));
    }
  }
});

test('A horda usa flancos livres e evita desvios longos atrás da parede',()=>{
  // O primeiro portão fica a sete casas em linha reta, mas a quarenta e três a pé.
  const map=Array.from({length:41},(_,y)=>Array.from({length:49},(_,x)=>
    +(x===0||y===0||x===48||y===40||(x===19&&y<30))));
  const gates=[[22,12],[5,12],[6,12],[7,12],[15,2],[15,21]]
    .map(([x,y])=>({x:x+.5,y:y+.5}));
  const layout={map,gates,spaces:gates,spawn:{x:15.5,y:12.5,a:0},items:[],secrets:[],breaches:[]};
  const game=new Horde(()=>{},2,null,{layout});
  for(let i=0;i<20;i++){
    game.enemies=[];
    game.queue=['demon','demon','demon'];
    game.deploy(3);
    assert.ok(game.enemies.every(e=>e.x<19));
    assert.deepEqual(Array.from(game.enemies,e=>e.y).sort((a,b)=>a-b),[2.5,12.5,21.5]);
  }
});
