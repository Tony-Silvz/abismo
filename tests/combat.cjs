'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const contexto = { window: {} };
for (const arquivo of ['roster', 'dungeon', 'game']) {
  const nome = require.resolve('../src/' + arquivo + '.js');
  runInNewContext(readFileSync(nome, 'utf8'), contexto, { filename: nome });
}
const { Horde, Abismo: { guns } } = contexto.window;
const dt = 1 / 90;

// A semente 79 tem uma linha de tiro livre à frente do ponto inicial.
// Mantemos mapa, navegação, IA, armas e colisões. Só trocamos a formação da horda.
function arena() {
  const sons = [];
  const jogo = new Horde(id => sons.push(id), 1, null, { seed: 79 });
  const { player: p, layout: { spawn } } = jogo;
  jogo.items = [];
  jogo.enemies = [];
  jogo.queue = [];
  jogo.total = 0;
  function criar(kind, dx, dy = 0, espera = 0) {
    const pos = { x: spawn.x + dx, y: spawn.y + dy };
    assert.ok(!jogo.wall(pos.x, pos.y));
    jogo.spawn(kind, pos, true);
    jogo.total++;
    const e = jogo.enemies.at(-1);
    e.wake = jogo.time + espera;
    e.cd = 0;
    return e;
  }
  function avancar(segundos, entrada = {}) {
    let estado = 'play';
    for (let i = 0; i < Math.round(segundos / dt) && estado === 'play'; i++) {
      estado = jogo.tick(dt, entrada);
    }
    return estado;
  }
  return { jogo, p, sons, criar, avancar };
}

test('O projétil encontra o primeiro monstro e provoca uma investida contra o atirador', () => {
  const { jogo, p, criar, avancar, sons } = arena();
  const caveira = criar('skull', 8);
  const cavaleiro = criar('knight', 4, 0, 5);
  avancar(.5);
  assert.equal(jogo.shots.length, 1);
  assert.equal(jogo.shots[0].owner, caveira);
  assert.equal(caveira.hp, caveira.maxHp);
  avancar(1);
  assert.equal(jogo.shots.length, 0);
  assert.equal(cavaleiro.hp, cavaleiro.maxHp - Math.ceil(11 * 1.65));
  assert.equal(cavaleiro.rival, caveira);
  assert.ok(cavaleiro.anger > 5 && cavaleiro.wind > 0);
  assert.ok(Math.cos(cavaleiro.aim) > .9);
  assert.ok(sons.includes('rage'));
  avancar(1.3);
  assert.ok(caveira.hp < caveira.maxHp);
  assert.equal(caveira.rival, cavaleiro);
  assert.equal(p.hp, 100);
});

test('Um projétil em voo sobrevive à morte do dono, sem iniciar uma briga com cadáver', () => {
  const { jogo, p, criar, avancar } = arena();
  const atirador = criar('skull', 6);
  const vitima = criar('golem', 2.5, 0, 5);
  avancar(.5);
  assert.equal(jogo.shots[0].owner, atirador);
  jogo.damage(atirador, atirador.hp, 'shotgun');
  avancar(1);
  assert.ok(vitima.hp < vitima.maxHp);
  assert.ok(!vitima.rival);
  assert.equal(p.kills, 1);
  assert.equal(p.score, 100);
  assert.equal(jogo.combo, 1);
});

test('A morte por fogo amigo reduz a horda sem conceder abate, pontos ou combo', () => {
  const { jogo, p, criar, avancar } = arena();
  criar('skull', 6);
  const vitima = criar('hound', 2.5, 0, 5);
  vitima.hp = 1;
  avancar(1.6);
  assert.equal(jogo.remaining, 1);
  assert.ok(vitima.hp <= 0);
  assert.equal(p.kills, 0);
  assert.equal(p.score, 0);
  assert.equal(jogo.combo, 0);
});

test('O veneno deixa uma poça com dono e atinge o chefe sem trocar seu alvo', () => {
  const { jogo, p, criar, avancar } = arena();
  const xama = criar('shaman', 6);
  const chefe = criar('boss', 3, 0, 5);
  avancar(1.2);
  assert.equal(jogo.pools.length, 1);
  assert.equal(jogo.pools[0].owner, xama);
  assert.equal(chefe.hp, chefe.maxHp - Math.ceil(9 * 1.65) - Math.ceil(5 * 1.65));
  assert.ok(!chefe.rival);
  const hp = chefe.hp;
  avancar(.32);
  assert.equal(chefe.hp, hp);
  avancar(.28);
  assert.equal(chefe.hp, hp - Math.ceil(5 * 1.65));
  assert.ok(!chefe.rival);
  assert.equal(p.hp, 100);
});

test('Pulo, deslize e dash atravessam o disparo que atingiria um jogador parado', () => {
  for (const esquiva of ['', 'jump', 'slide', 'dash']) {
    const { jogo, p, criar, avancar } = arena();
    criar('skull', 3.6);
    avancar(1.06);
    assert.equal(jogo.shots.length, 1);
    assert.ok(jogo.shots[0].x > p.x);
    if (esquiva) avancar(dt, { [esquiva]: true });
    avancar(.42);
    assert.equal(p.hp, esquiva ? 100 : 89, esquiva || 'parado');
  }
});

test('O segundo salto ganha altura, um terceiro é recusado e o pouso libera outro salto', () => {
  const { p, criar, avancar, sons } = arena();
  criar('demon', 7, 0, 5);
  avancar(dt, { jump: true });
  avancar(.25);
  assert.ok(p.z > .6 && p.z < .75);
  avancar(dt, { jump: true });
  avancar(.2);
  assert.ok(p.z > 1.1);
  const antes = p.vz;
  avancar(dt, { jump: true, slide: true });
  assert.ok(p.vz < antes);
  assert.equal(p.jumps, 2);
  assert.equal(p.slide, 0);
  avancar(.7);
  assert.equal(p.z, 0);
  assert.equal(p.jumps, 0);
  avancar(dt, { jump: true });
  assert.equal(p.jumps, 1);
  assert.deepEqual(sons.filter(id => ['jump', 'double', 'land'].includes(id)),
    ['jump', 'double', 'land', 'jump']);
});

test('Deslizar evita o laser. Saltar evita o dano e o empurrão do choque', () => {
  for (const tipo of ['eye', 'golem']) {
    for (const evitar of [false, true]) {
      const { criar, p, avancar } = arena();
      const olho = tipo === 'eye';
      criar(tipo, olho ? 6 : 2.35);
      const inicio = p.x;
      avancar(.77);
      if (evitar) avancar(dt, olho ? { slide: true } : { jump: true });
      avancar(.36);
      assert.equal(p.hp, evitar ? 100 : olho ? 86 : 78);
      if (!olho) assert.equal(p.x < inicio, !evitar);
    }
  }
});

test('O dash lateral mantém sua direção e respeita a recarga antes de repetir', () => {
  const { criar, p, avancar, sons } = arena();
  criar('demon', 6, 0, 5);
  const { x, y } = p;
  avancar(dt, { dash: true, strafe: 1 });
  avancar(.2, { forward: 1 });
  assert.ok(p.y - y > 2 && p.x - x < .15);
  assert.equal(p.dash, 0);
  avancar(dt, { dash: true });
  assert.equal(p.dash, 0);
  avancar(1.1);
  avancar(dt, { dash: true });
  assert.ok(p.dash > 0);
  assert.equal(sons.filter(s => s === 'dash').length, 2);
});

test('Um monstro atrás do jogador não absorve o dash em direção ao alvo da frente', () => {
  const { criar, p, avancar, jogo } = arena();
  const costas = criar('golem', -.65, 0, 5);
  const frente = criar('knight', 2.6, 0, 5);
  const inicio = p.x;
  avancar(dt, { dash: true, forward: 1 });
  avancar(.25);
  assert.equal(costas.exposed, 0);
  assert.ok(p.x - inicio > 1.45);
  assert.ok(frente.exposed > 0);
  assert.equal(jogo.finishTarget(), frente);
});

test('O impacto escolhe o mais próximo na direção do dash, independentemente da ordem da horda', () => {
  const { criar, avancar } = arena();
  const lateral = criar('demon', .45, .82, 5);
  const distante = criar('knight', 1.1, -.35, 5);
  const proximo = criar('hound', .86, .22, 5);
  avancar(dt, { dash: true });
  assert.equal(lateral.exposed, 0);
  assert.equal(distante.exposed, 0);
  assert.ok(proximo.exposed > 0);
});

test('O dash interrompe a investida e libera uma execução com cura e proteção temporária', () => {
  const { criar, jogo, p, avancar, sons } = arena();
  const alvo = criar('knight', 3);
  p.hp = 38;
  avancar(.22);
  assert.ok(alvo.wind > 0);
  avancar(dt, { dash: true });
  avancar(.18);
  assert.equal(alvo.wind, 0);
  assert.equal(alvo.hp, alvo.maxHp);
  assert.ok(alvo.exposed > 0 && alvo.stun > 0);
  assert.equal(jogo.finishTarget(), alvo);
  avancar(dt, { execute: true, fire: true });
  assert.equal(jogo.execution.target, alvo);
  assert.ok(!sons.includes('shotgun'));
  jogo.hurt(100, alvo);
  avancar(.3);
  assert.equal(p.hp, 38);
  assert.equal(p.kills, 0);
  avancar(.1);
  assert.equal(p.hp, 73);
  assert.equal(p.kills, 1);
  assert.equal(p.executions, 1);
  assert.equal(p.score, 400);
  assert.equal(jogo.combo, 2);
  avancar(.34, { execute: true });
  assert.equal(jogo.execution, null);
  assert.ok(jogo.safeTime > 0);
  jogo.hurt(20, alvo);
  assert.equal(p.hp, 73);
  avancar(.4);
  jogo.hurt(20, alvo);
  assert.equal(p.hp, 53);
  assert.equal(p.executions, 1);
  assert.equal(jogo.remaining, 0);
});

test('Execução exige alcance, visão frontal e vulnerabilidade, inclusive contra chefes', () => {
  const { criar, jogo, p, avancar } = arena();
  const fora = criar('hound', 2.3, 0, 5);
  const atras = criar('demon', -1, 0, 5);
  const fantasma = criar('reaper', 1, 0, 5);
  const chefe = criar('leviathan', 1.8, 0, 5);
  fora.hp = atras.hp = fantasma.hp = 1;
  chefe.hp = Math.floor(chefe.maxHp * .1) + 1;
  assert.ok(!jogo.finishTarget());
  avancar(dt, { execute: true });
  assert.equal(jogo.execution, null);
  chefe.hp--;
  assert.equal(jogo.finishTarget(), chefe);
  p.hp = 92;
  avancar(dt, { execute: true });
  avancar(.74);
  assert.equal(p.hp, 100);
  assert.equal(p.score, 2000);
  assert.equal(p.executions, 1);
  assert.equal(jogo.remaining, 3);
});

test('Uma execução cruza o limiar de três, recarrega armas e preserva o recorde na horda seguinte', () => {
  const { jogo, p, criar, avancar, sons } = arena();
  criar('demon', 1, 0, 5);
  const alvo = criar('golem', 2, 0, 5);
  alvo.hp = 100;
  p.hp = 50;
  p.armor = 98;
  p.ammo[1] = 0;
  p.ammo[11] = guns[11].max;
  avancar(dt, { fire: true });
  assert.equal(jogo.combo, 1);
  avancar(dt, { execute: true });
  avancar(.76);
  assert.equal(jogo.combo, 3);
  assert.equal(p.kills, 2);
  assert.equal(p.score, 700);
  assert.equal(p.bestCombo, 3);
  assert.equal(p.armor, 100);
  assert.equal(p.ammo[1], Math.ceil(guns[1].pack * .25));
  assert.equal(p.ammo[11], guns[11].max);
  assert.equal(p.ammo[0], Infinity);
  assert.equal(sons.filter(id => id === 'combo').length, 1);
  assert.equal(avancar(dt, { skip: true }), 'next');
  const proxima = jogo.next();
  assert.equal(proxima.combo, 0);
  for (const campo of ['kills', 'score', 'bestCombo', 'executions']) {
    assert.equal(proxima.player[campo], p[campo]);
  }
});

test('O plasma em linha pontua cada abate, limita o multiplicador e deixa o combo expirar', () => {
  const { jogo, p, criar, avancar, sons } = arena();
  for (let i = 0; i < 11; i++) criar('skull', 1 + .75 * i, 0, 10);
  criar('golem', 5, 2, 10);
  jogo.swapGun(2);
  avancar(.25, { fire: true });
  assert.equal(jogo.remaining, 1);
  assert.equal(p.kills, 11);
  assert.equal(jogo.combo, 11);
  assert.equal(p.bestCombo, 11);
  assert.equal(p.score, 6500);
  assert.equal(p.armor, 45);
  assert.equal(sons.filter(id => id === 'combo').length, 3);
  avancar(4.8);
  assert.equal(jogo.combo, 11);
  avancar(.25);
  assert.equal(jogo.combo, 0);
  assert.equal(p.bestCombo, 11);
  assert.equal(p.score, 6500);
});
