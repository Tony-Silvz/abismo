'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { Script } = require('node:vm');
const motor = ['roster.js', 'dungeon.js', 'game.js'].map(nome =>
  new Script(readFileSync(require.resolve('../src/' + nome), 'utf8'), { filename: nome }));
const dt = 1 / 90;

// Cenário fixo para checar distâncias, esquinas e frames exatos de cada ataque.
function arenaDeTeste() {
  const rows = [
 '#################',
 '#t.....h.......t#',
 '#...##....##...f#',
 '#.a.##.d..##..a.#',
 '#...t....b.t....#',
 '#.....d......d..#',
 '#.@......f.....t#',
 '#....b..........#',
 '#...t...d..t....#',
 '#.v.##....##..b.#',
 '#...##....##..d.#',
 '#t.....h.......t#',
 '#################'];
  const items=[], spaces=[], gates=[];
  const kinds={h:'health',a:'ammo',v:'armor',b:'barrel',t:'torch'};
  const map=rows.map((row,y)=>Array.from(row,(char,x)=>{
    if(char==='#')return 2;
    const pos={x:x+.5,y:y+.5},kind=kinds[char];
    if(kind)items.push({...pos,kind,...(kind==='barrel'?{hp:22}:{})});
    else if(char!=='@'){
      spaces.push(pos);
      if(char!=='.')gates.push(pos);
    }
    return 0;
  }));
  return {map,items,spaces,gates,spawn:{x:2.5,y:6.5,a:0},secrets:[],breaches:[]};
}

function partida(horda = 1, som = () => {}, fixa = true) {
  // Gerador isolado para repetir as mesmas posições e decisões da IA.
  let semente = 1;
  const contexto = { window: {}, Math: Object.create(Math) };
  contexto.Math.random = () => (semente = (Math.imul(1664525, semente) + 1013904223) >>> 0) / 2 ** 32;
  for (const script of motor) script.runInNewContext(contexto);
  return new contexto.window.Horde(som, horda, null, {layout: fixa ? arenaDeTeste() : null, seed: 79});
}

function avancar(jogo, segundos, teclas = {}) {
  let estado = 'play';
  for (let i = 0; i < Math.round(segundos / dt) && estado === 'play'; i++) estado = jogo.tick(dt, teclas);
  return estado;
}

// Isola cada habilidade no corredor da primeira arena, sem atrasos aleatórios.
function duelo(tipo, x) {
  const jogo = partida();
  jogo.enemies = [];
  jogo.queue = [];
  jogo.items = [];
  jogo.spawn(tipo, { x, y: 6.5 }, true);
  const inimigo = jogo.enemies[0];
  inimigo.wake = inimigo.cd = 0;
  jogo.total = 1;
  return { jogo, inimigo };
}

test('Paredes detêm a corrida, e os ataques podem encerrar a partida', () => {
  const jogo = partida();
  avancar(jogo, 1, { forward: -1, run: true });
  assert.ok(jogo.player.x >= 1.21 && jogo.player.x < 1.27);
  assert.equal(avancar(jogo, 25), 'dead');
  assert.equal(jogo.player.hp, 0);
});

test('Carniceiro avisa, salta e causa dano no contato', () => {
  const { jogo, inimigo } = duelo('demon', 4);
  avancar(jogo, .3);
  assert.ok(inimigo.wind > 0);
  assert.equal(jogo.player.hp, 100);
  avancar(jogo, .1);
  assert.ok(inimigo.dash > 0 && inimigo.x < 4);
  avancar(jogo, .3);
  assert.equal(jogo.player.hp, 87);
});

test('Caveira antecipa o deslocamento lateral na hora de mirar', () => {
  const { jogo } = duelo('skull', 6.5);
  jogo.tick(dt, { strafe: 1 });
  avancar(jogo, .5);
  assert.equal(jogo.shots.length, 1);
  const [bola] = jogo.shots;
  assert.equal(bola.kind, 'ball');
  assert.ok(bola.vx < 0 && bola.vy > .6);
});

test('Aranha detona, deixa ácido temporário e não conta como abate do jogador', () => {
  const { jogo } = duelo('crawler', 3.5);
  // A última morte encerraria a horda e limparia a poça.
  jogo.spawn('demon', { x: 14.5, y: 6.5 }, true);
  avancar(jogo, .6);
  assert.equal(jogo.remaining, 1);
  assert.equal(jogo.player.kills, 0);
  assert.equal(jogo.player.hp, 76);
  assert.equal(jogo.pools.length, 1);
  avancar(jogo, .6);
  assert.equal(jogo.player.hp, 71);
  avancar(jogo, 3.8);
  assert.equal(jogo.pools.length, 0);
});

test('Feiticeira muda de flanco e lança três orbes em direções diferentes', () => {
  const { jogo, inimigo } = duelo('witch', 7.5);
  inimigo.blink = 0;
  jogo.tick(dt, {});
  assert.ok(Math.abs(inimigo.y - jogo.player.y) > 2.5);
  assert.ok(jogo.clear(jogo.player, inimigo));
  avancar(jogo, 1.35);
  assert.equal(jogo.shots.length, 3);
  assert.ok(jogo.shots.every(s => s.kind === 'orb'));
  assert.equal(new Set(jogo.shots.map(s => s.vx)).size, 3);
});

test('Cavaleiro bloqueia chumbo, erra a investida e fica vulnerável na parede', () => {
  const { jogo, inimigo } = duelo('knight', 6.5);
  jogo.tick(dt, { fire: true });
  assert.equal(inimigo.hp, 158);
  assert.ok(inimigo.wind > 0);
  avancar(jogo, .9, { strafe: 1 });
  assert.ok(inimigo.dash > 0);
  avancar(jogo, .8, { strafe: 1 });
  assert.equal(jogo.player.hp, 100);
  assert.ok(inimigo.x < 1.5 && inimigo.stun > 1);
  jogo.damage(inimigo, 25, 'machine');
  assert.equal(inimigo.hp, 133);
});

test('Guardião dispara em leque, invoca reforços e passa a lançar anéis', () => {
  const { jogo, inimigo } = duelo('boss', 8.5);
  avancar(jogo, .62);
  assert.equal(jogo.shots.length, 5);
  assert.ok(jogo.shots.every(s => s.vx < 0));
  jogo.damage(inimigo, 560, 'plasma');
  avancar(jogo, .95);
  assert.equal(jogo.total, 3);
  assert.deepEqual(Array.from(jogo.enemies, e => e.kind), ['boss', 'crawler', 'skull']);
  avancar(jogo, 1.61);
  const anel = jogo.shots.filter(s => s.power === 15);
  assert.equal(anel.length, 15);
  assert.ok(anel.some(s => s.vx > 0) && anel.some(s => s.vx < 0));
});

test('Cão infernal morde uma vez e se afasta antes do próximo ataque', () => {
  const { jogo, inimigo } = duelo('hound', 3.4);
  avancar(jogo, .31);
  assert.equal(jogo.player.hp, 90);
  const x = inimigo.x;
  avancar(jogo, .4);
  assert.ok(inimigo.x > x + .6);
  assert.equal(jogo.player.hp, 90);
});

test('Xamã prioriza o aliado mais ferido e cria o elo de cura', () => {
  const { jogo } = duelo('shaman', 6);
  jogo.spawn('demon', { x: 7.5, y: 7.5 }, true);
  jogo.spawn('golem', { x: 8.5, y: 5.5 }, true);
  const [, menor, maior] = jogo.enemies;
  jogo.damage(menor, 48);
  jogo.damage(maior, 56);
  avancar(jogo, .8);
  assert.equal(menor.hp, 86);
  assert.equal(maior.hp, 224);
  assert.ok(jogo.links.some(l => l.style === 'heal'));
  assert.equal(jogo.shots.length, 0);
});

test('Colosso anuncia o impacto, tira vida e empurra para fora do círculo', () => {
  const { jogo } = duelo('golem', 4.5);
  avancar(jogo, .85);
  assert.equal(jogo.player.hp, 100);
  avancar(jogo, .15);
  assert.equal(jogo.player.hp, 78);
  assert.ok(jogo.player.x < 1.6 && jogo.player.x >= 1.21);
  assert.equal(jogo.rings[0].style, 'quake');
});

test('O laser do olho sentinela pode ser evitado saindo da linha de mira', () => {
  for (const desviar of [false, true]) {
    const { jogo } = duelo('eye', 7.5);
    avancar(jogo, .6);
    assert.equal(jogo.player.hp, 100);
    avancar(jogo, .5, { strafe: desviar ? 1 : 0 });
    assert.equal(jogo.links[0].style, 'laser');
    assert.equal(jogo.player.hp, desviar ? 100 : 86);
  }
});

test('Sanguessuga drena vida de perto, mas perde o vínculo ao aumentar a distância', () => {
  for (const fugir of [false, true]) {
    const { jogo, inimigo } = duelo('leech', 5);
    jogo.damage(inimigo, 35);
    jogo.tick(dt, {});
    avancar(jogo, .64, { forward: fugir ? -1 : 0 });
    assert.equal(jogo.player.hp, fugir ? 100 : 91);
    assert.equal(inimigo.hp, fugir ? 44 : 63);
    assert.equal(jogo.links.some(l => l.style === 'drain'), !fugir);
  }
});

test('Ceifador em névoa evita chumbo, mas sofre com eletricidade', () => {
  const { jogo, inimigo } = duelo('reaper', 6);
  jogo.tick(dt, { fire: true });
  assert.equal(inimigo.hp, 137);
  assert.ok(jogo.hit <= 0, 'O tiro atravessou a névoa sem causar dano');
  assert.equal(jogo.rings[0].style, 'phase');
  jogo.swapGun(5);
  avancar(jogo, .71, { fire: true });
  assert.equal(inimigo.hp, 40);
  const perto = duelo('reaper', 4);
  avancar(perto.jogo, .62);
  assert.equal(perto.jogo.player.hp, 83);
  assert.ok(perto.inimigo.ghost > 0);
});

test('Matriarca gera duas ninhadas e depois cospe três projéteis venenosos', () => {
  const { jogo, inimigo } = duelo('brood', 8);
  for (let i = 1; i <= 2; i++) {
    inimigo.cd = 0;
    avancar(jogo, 1);
    assert.equal(jogo.enemies.filter(e => e.kind === 'crawler').length, i * 2);
    assert.equal(jogo.total, 1 + i * 2);
  }
  inimigo.cd = 0;
  avancar(jogo, .62);
  assert.equal(jogo.shots.filter(s => s.kind === 'venom').length, 3);
});

test('Leviatã alterna veneno, três raios e uma onda com 14 orbes', () => {
  const { jogo } = duelo('leviathan', 6.5);
  avancar(jogo, .82);
  assert.equal(jogo.shots.filter(s => s.kind === 'venom').length, 5);
  avancar(jogo, 2.6);
  assert.ok(jogo.pools.length > 0);
  assert.equal(jogo.links.filter(l => l.style === 'laser').length, 3);
  avancar(jogo, 2.2);
  assert.equal(jogo.shots.filter(s => s.kind === 'orb').length, 14);
  assert.ok(jogo.rings.some(r => r.style === 'quake'));
});

test('Metralhadora esgota 70 balas, troca para a escopeta e aceita recarga', () => {
  const sons = [];
  const jogo = partida(1, som => sons.push(som));
  jogo.player.a = Math.PI; // Esvazia o carregador na parede, sem bônus de combo.
  jogo.swapGun(1);
  for (let i = 0; i < 10 * 90 && !sons.includes('shotgun'); i++) {
    assert.equal(jogo.tick(dt, { fire: true }), 'play');
  }
  assert.equal(sons.filter(s => s === 'machine').length, 70);
  assert.ok(sons.includes('shotgun'));
  assert.equal(jogo.player.weapon, 0);
  assert.deepEqual([...jogo.player.ammo].slice(0,12), [Infinity, 0, 12, 5, 55, 18, 9, 60, Infinity, 8, 6, 3]);
  jogo.cycle();
  assert.equal(jogo.player.weapon, 2);
  assert.ok(jogo.pickup({ kind: 'ammo' }));
  assert.deepEqual([...jogo.player.ammo].slice(0,12), [Infinity, 50, 19, 8, 93, 28, 14, 96, Infinity, 13, 10, 5]);
});

test('Plasma atravessa o escudo do cavaleiro e o inimigo atrás dele', () => {
  const { jogo, inimigo } = duelo('knight', 4.5);
  inimigo.cd = 1;
  jogo.spawn('demon', { x: 6.5, y: 6.5 }, true);
  jogo.swapGun(2);
  avancar(jogo, .25, { fire: true });
  assert.equal(inimigo.hp, 89);
  assert.equal(jogo.remaining, 1);
  assert.equal(jogo.player.kills, 1);
  assert.equal(jogo.player.ammo[2], 11);
});

test('Foguete atinge o grupo e o próprio jogador se disparado de perto', () => {
  const { jogo } = duelo('demon', 4.5);
  jogo.spawn('skull', { x: 5.5, y: 7.5 }, true);
  jogo.swapGun(3);
  avancar(jogo, .25, { fire: true });
  assert.equal(jogo.shots[0].kind, 'rocket');
  avancar(jogo, .25);
  assert.equal(jogo.shots.length, 0);
  assert.equal(jogo.player.kills, 2);
  assert.ok(jogo.player.hp < 100);
});

test('Lança-chamas incendeia alvos próximos e continua queimando após o disparo', () => {
  const { jogo, inimigo } = duelo('demon', 5);
  jogo.spawn('demon', { x: 5, y: 7.5 }, true);
  jogo.spawn('demon', { x: 8, y: 6.5 }, true);
  jogo.swapGun(4);
  avancar(jogo, .25, { fire: true });
  const vida = inimigo.hp;
  assert.ok(vida < 96 && jogo.enemies[1].burn > 0);
  assert.equal(jogo.enemies[2].hp, 96);
  avancar(jogo, .4);
  assert.ok(inimigo.hp < vida);
  assert.equal(jogo.player.ammo[4], 54);
});

test('Tesla salta entre quatro alvos próximos e perde potência a cada salto', () => {
  const { jogo } = duelo('golem', 5);
  for (let x = 6; x <= 9; x++) jogo.spawn('golem', { x, y: 7.5 }, true);
  jogo.swapGun(5);
  avancar(jogo, .25, { fire: true });
  assert.deepEqual(jogo.enemies.map(e => e.hp), [183, 196, 209, 222, 280]);
  assert.equal(jogo.links.filter(l => l.style === 'tesla').length, 4);
  assert.equal(jogo.player.ammo[5], 17);
});

test('Criocanhão congela um grupo e o segundo tiro estilhaça o gelo', () => {
  const { jogo, inimigo } = duelo('golem', 6);
  jogo.spawn('demon', { x: 6, y: 7.5 }, true);
  jogo.swapGun(6);
  avancar(jogo, .25, { fire: true });
  assert.equal(inimigo.hp, 237);
  assert.ok(jogo.enemies.every(e => e.frozen > 0));
  const x = inimigo.x;
  avancar(jogo, .5);
  assert.equal(inimigo.x, x);
  avancar(jogo, .2, { fire: true });
  assert.equal(inimigo.hp, 12);
  assert.equal(inimigo.frozen, 0);
  assert.equal(jogo.remaining, 1);
});

test('Pistolas alternam os disparos e recompensam a mira central', () => {
  const { jogo, inimigo } = duelo('golem', 6);
  inimigo.wake = 1;
  jogo.swapGun(7);
  avancar(jogo, .25, { fire: true });
  assert.equal(inimigo.hp, 219);
  assert.equal(jogo.serial, 1);
  avancar(jogo, .022, { turn: 1 });
  avancar(jogo, .13, { fire: true });
  assert.equal(inimigo.hp, 188);
  assert.equal(jogo.serial, 2);
});

test('Motosserra interrompe e corta vários alvos, mas tem alcance curto', () => {
  const { jogo, inimigo } = duelo('demon', 3.8);
  jogo.spawn('hound', { x: 3.6, y: 7.15 }, true);
  jogo.spawn('demon', { x: 5, y: 6.5 }, true);
  jogo.swapGun(8);
  avancar(jogo, .25, { fire: true });
  assert.ok(inimigo.stun > 0);
  assert.deepEqual(jogo.enemies.map(e => e.hp), [57, 23, 96]);
  assert.equal(jogo.player.ammo[8], Infinity);
});

test('Besta vampírica cura no impacto, até o limite de 100', () => {
  for (const [dano, vida] of [[21, 88], [2, 100]]) {
    const { jogo } = duelo('golem', 7);
    jogo.hurt(dano);
    jogo.swapGun(9);
    avancar(jogo, .25, { fire: true });
    assert.equal(jogo.shots[0].kind, 'bolt');
    assert.equal(jogo.player.hp, 100 - dano);
    avancar(jogo, .32);
    assert.equal(jogo.player.hp, vida);
    assert.equal(jogo.enemies[0].hp, 138);
  }
});

test('Mina só explode depois de armada e quando o inimigo se aproxima', () => {
  const { jogo } = duelo('demon', 8.5);
  jogo.swapGun(10);
  avancar(jogo, .25, { fire: true });
  assert.equal(jogo.devices[0].armed, false);
  avancar(jogo, .55);
  assert.equal(jogo.devices[0].armed, true);
  assert.equal(jogo.player.kills, 0);
  avancar(jogo, .65);
  assert.equal(jogo.devices.length, 0);
  assert.equal(jogo.player.kills, 1);
  assert.ok(jogo.player.hp < 100);
});

test('Singularidade puxa alvos fora da mira e só causa dano ao implodir', () => {
  const { jogo } = duelo('golem', 7.5);
  jogo.spawn('demon', { x: 7.5, y: 8.5 }, true);
  const outro = jogo.enemies[1];
  jogo.swapGun(11);
  avancar(jogo, .25, { fire: true });
  assert.equal(jogo.devices[0].kind, 'vortex');
  avancar(jogo, .68);
  assert.ok(outro.y < 7.7);
  assert.equal(outro.hp, 96);
  avancar(jogo, 1.72);
  assert.equal(jogo.player.kills, 2);
  assert.ok(jogo.rings.some(r => r.style === 'void'));
});

test('Um virote no mesmo instante de um golpe fatal não ressuscita o jogador', () => {
  const { jogo } = duelo('demon', 5);
  jogo.hurt(99);
  jogo.shots.push(
    { kind: 'ball', x: 2.65, y: 6.5, vx: -3, vy: 0, power: 12 },
    { kind: 'bolt', x: 4.72, y: 6.5, vx: 17, vy: 0 }
  );
  assert.equal(jogo.tick(dt, {}), 'dead');
  assert.equal(jogo.player.hp, 0);
});

test('Hordas liberam novos monstros, alternam arenas e limitam a fila', () => {
  for (const [onda, arena] of [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 1], [10, 1], [11, 2], [16, 0], [100, 1]]) {
    const jogo = partida(onda, undefined, false);
    const tipos = [...jogo.enemies.map(e => e.kind), ...jogo.queue];
    assert.equal(tipos.includes('witch'), onda >= 2);
    assert.equal(tipos.includes('knight'), onda >= 3);
    assert.ok(tipos.includes('hound'));
    assert.equal(tipos.includes('eye'), onda >= 2);
    assert.equal(tipos.includes('shaman'), onda >= 3);
    assert.equal(tipos.includes('golem'), onda >= 4);
    assert.equal(tipos.includes('leech'), onda >= 4);
    assert.equal(tipos.includes('brood'), onda >= 6);
    assert.equal(tipos.includes('reaper'), onda >= 6);
    assert.equal(tipos.includes('boss'), onda % 10 === 5);
    assert.equal(tipos.includes('leviathan'), onda % 10 === 0);
    assert.equal(jogo.level, arena);
    assert.ok(jogo.remaining <= 55 && jogo.enemies.length <= 15);
  }
});

test('O intervalo começa ao limpar a arena e avança sozinho após cinco segundos', () => {
  const { jogo } = duelo('demon', 4);
  assert.equal(jogo.tick(dt, { skip: true }), 'play');
  assert.equal(jogo.tick(dt, { fire: true }), 'play');
  assert.equal(jogo.remaining, 0);
  assert.equal(avancar(jogo, 4.9), 'play');
  assert.equal(avancar(jogo, .2), 'next');
});

test('Um tiro que raspa dentro da quina é bloqueado nos dois sentidos', () => {
  const jogo = partida();
  const a = { x: 2.5, y: 3.2 }, b = { x: 5.5, y: 4.79 };
  // Em x=4 o raio passa em y=3,995, apenas 0,005 dentro do bloco.
  assert.equal(jogo.clear(a, b), false);
  assert.equal(jogo.clear(b, a), false);
  assert.equal(jogo.clear(a, { x: 5.5, y: 4.81 }), true);
});

test('A próxima horda não recoloca um barril sobre o jogador', () => {
  const { jogo } = duelo('demon', 4);
  jogo.tick(dt, { fire: true });
  avancar(jogo, .9, { forward: 1 });
  avancar(jogo, .3, { strafe: 1 });
  const { x, y } = jogo.player;
  assert.ok(Math.hypot(x - 5.5, y - 7.5) < .2);
  assert.equal(jogo.tick(dt, { skip: true }), 'next');
  const barris = jogo.next().items.filter(o => o.kind === 'barrel');
  assert.equal(barris.length, 2);
  assert.ok(barris.every(o => Math.hypot(x - o.x, y - o.y) > 1.25));
});

test('Uma tangência exata ao vértice tem a mesma colisão na ida e na volta', () => {
  const jogo = partida();
  const a = { x: 2.5, y: 2.5 }, b = { x: 5.5, y: 5.5 };
  assert.equal(jogo.clear(a, b), false);
  assert.equal(jogo.clear(b, a), false);
});

function comandos(jogo) {
  const p = jogo.player;
  const distancia = e => Math.hypot(e.x - p.x, e.y - p.y);
  const visiveis = jogo.enemies.filter(e => jogo.clear(p, e));
  const blindado = visiveis.some(e => e.kind === 'knight' || e.kind === 'boss');
  jogo.swapGun(blindado && p.ammo[2] > 0 ? 2 : 0);
  const alvo = visiveis.sort((a, b) => distancia(a) - distancia(b))[0];
  const angulo = alvo ? Math.atan2(alvo.y - p.y, alvo.x - p.x) - p.a : 0;
  const desvio = Math.atan2(Math.sin(angulo), Math.cos(angulo));
  return { fire: true, turn: Math.abs(desvio) < .12 ? 0 : Math.sign(desvio),
    strafe: Math.sign(Math.cos(jogo.time * 2)), skip: jogo.rest > 0 };
}

test('Comandos normais vencem cinco hordas e levam o jogador à arena seguinte', () => {
  let jogo = partida(1, undefined, false);
  for (let onda = 1; onda <= 5; onda++) {
    let estado = 'play';
    for (let i = 0; i < 600 && estado === 'play'; i++) estado = avancar(jogo, .1, comandos(jogo));
    assert.equal(estado, 'next', 'Horda ' + onda);
    assert.equal(jogo.remaining, 0);
    const { hp, kills, x, y } = jogo.player;
    jogo = jogo.next();
    assert.equal(jogo.wave, onda + 1);
    assert.equal(jogo.player.kills, kills);
    assert.equal(jogo.player.hp, Math.min(100, hp + 22));
    if (onda < 5) assert.deepEqual([jogo.player.x, jogo.player.y], [x, y]);
  }
  assert.equal(jogo.level, 1);
  assert.deepEqual([jogo.player.x, jogo.player.y], [jogo.layout.spawn.x, jogo.layout.spawn.y]);
});

test('O gelo interrompe a névoa e permite estilhaçar o Ceifador com chumbo', () => {
  const {jogo, inimigo} = duelo('reaper', 5);
  jogo.swapGun(6);
  avancar(jogo, .26, { fire: true });
  assert.equal(inimigo.ghost <= 0, true);
  assert.ok(inimigo.frozen > 0);
  jogo.swapGun(0);
  avancar(jogo, .75, { fire: true });
  assert.equal(jogo.player.kills, 1);
  assert.ok(jogo.rings.some(r => r.style === 'ice'));
});

test('Xamã sem o aliado que estava curando redireciona veneno ao jogador', () => {
  const {jogo, inimigo} = duelo('shaman', 6);
  jogo.spawn('demon', { x: 7.5, y: 7.5 }, true);
  const outro = jogo.enemies[1];
  jogo.damage(outro, 12);
  avancar(jogo, .22);
  assert.equal(inimigo.patient, outro);
  jogo.damage(outro, 200);
  avancar(jogo, .54);
  assert.equal(jogo.shots.length, 1);
  assert.ok(jogo.shots[0].vx < 0);
  assert.ok(Number.isFinite(jogo.shots[0].vy));
});
