'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const contexto = { window: {} };
runInNewContext(readFileSync(require.resolve('../src/roster.js'), 'utf8'), contexto);
const { think, roster } = contexto.window.Abismo;
const dt = 1 / 90;

function monstro(kind, x, y = 0) {
  const { hp, r, speed } = roster[kind];
  return {
    kind, x, y, hp, maxHp: hp, r, speed, phase: 1, blink: 5,
    dash: 0, wind: 0, wake: 0, cd: 0, frozen: 0, stun: 0, burn: 0, follow: 0,
    retreat: 0, ghost: 0, flash: 0, calls: 0, volley: 0
  };
}

// Corredor sem paredes. O jogador está atrás do atacante, do lado oposto ao rival.
// Só o atacante pensa: não há interferência da física ou da colisão dos projéteis.
function duelo(tipo, distancia = 1) {
  const jogador = { x: -5, y: 0, a: 0, hp: 100, z: 0, dash: 0, slide: 0, vx: 0, vy: 0 };
  const atacante = monstro(tipo, 0);
  const rival = monstro('demon', distancia);
  const jogo = {
    player: jogador, time: 0, enemies: [atacante, rival], shots: [], pools: [], links: [],
    clear: () => true,
    trace: (o, a, d) => ({ x: o.x + d * Math.cos(a), y: o.y + d * Math.sin(a) }),
    move(o, x, y) { o.x += x; o.y += y; },
    link(a, b, style) { this.links.push({ a, b, style }); },
    hurt(n) { if (!jogador.dash) jogador.hp -= n; },
    damage(o, n) { o.hp -= n; },
    friendly(a, b, n) {
      assert.notEqual(a, b);
      assert.ok(n > 0);
      this.damage(b, n);
      if (!roster[b.kind].boss && a.hp > 0 && b.hp > 0) {
        b.rival = a;
        b.anger = 5.5;
      }
    },
    sfx() {}, burst() {}, ring() {}, pulse() {}
  };
  jogo.friendly(rival, atacante, 1);
  function avancar(segundos, alvo = atacante) {
    for (let i = 0; i < Math.round(segundos / dt); i++) {
      jogo.time += dt;
      think(jogo, alvo, dt);
    }
  }
  return { jogo, jogador, atacante, rival, avancar };
}

test('A mordida provoca retaliação e o rival contra-ataca sem acertar o jogador', () => {
  const { jogador, atacante, rival, avancar } = duelo('hound');
  avancar(.36);
  assert.equal(rival.rival, atacante);
  const antes = atacante.hp;
  avancar(.65, rival);
  assert.equal(atacante.hp, antes - 13);
  assert.equal(jogador.hp, 100);
});

test('Mordida, investidas, drenagem, foice e impactos em área usam o rival real', () => {
  for (const [tipo, dano] of Object.entries({
    demon: 13, knight: 24, hound: 10, leech: 9, reaper: 17, golem: 22, crawler: 19
  })) {
    const { jogo, jogador, atacante, rival, avancar } = duelo(tipo);
    avancar(1.2);
    assert.equal(rival.hp, rival.maxHp - dano, tipo);
    assert.equal(jogador.hp, 100, tipo);
    if (tipo === 'leech') assert.equal(jogo.links[0].b, rival);
    if (tipo === 'crawler') assert.equal(jogo.pools[0].owner, atacante);
  }
});

test('Um corpo no caminho intercepta a investida de um cavaleiro', () => {
  const { jogo, rival, atacante, avancar } = duelo('knight', 5);
  const escudo = monstro('hound', 2);
  jogo.enemies.push(escudo);
  avancar(1.7);
  assert.equal(escudo.hp, escudo.maxHp - 24);
  assert.equal(escudo.rival, atacante);
  assert.equal(rival.hp, rival.maxHp);
});

test('Laser atravessa os corpos alinhados, respeita paredes e passa sobre o deslize', () => {
  const { jogo, jogador, rival, avancar } = duelo('eye', 4);
  const perto = monstro('hound', 2), longe = monstro('demon', 9), fora = monstro('leech', 3, 1);
  jogo.enemies.push(perto, longe, fora);
  jogo.trace = () => ({ x: 6, y: 0 });
  jogador.x = 3;
  jogador.slide = .3;
  avancar(1.2);
  assert.equal(jogador.hp, 100);
  assert.equal(perto.hp, perto.maxHp - 14);
  assert.equal(rival.hp, rival.maxHp - 14);
  assert.equal(longe.hp, longe.maxHp);
  assert.equal(fora.hp, fora.maxHp);
});

test('Choque empurra todos no raio visível e poupa alvos atrás de paredes', () => {
  const { jogo, jogador, rival, avancar } = duelo('golem');
  const perto = monstro('hound', -1), oculto = monstro('demon', -2);
  jogo.enemies.push(perto, oculto);
  jogo.clear = (a, b) => b !== oculto;
  jogador.x = 1.5;
  jogador.z = .55;
  avancar(1.1);
  assert.equal(jogador.hp, 100);
  assert.equal(jogador.x, 1.5);
  assert.ok(rival.x > 1 && perto.x < -1);
  assert.equal(perto.hp, perto.maxHp - 22);
  assert.equal(oculto.hp, oculto.maxHp);
});

test('Esquivas só evitam o dano enquanto o movimento está ativo', () => {
  for (const [tipo, movimento] of [
    ['eye', { slide: .4 }], ['eye', { z: .68 }], ['hound', { z: .6 }],
    ['demon', { z: .69 }], ['knight', { z: 1.15 }], ['crawler', { z: .55 }],
    ['reaper', { z: 1.15 }], ['leech', { dash: .1 }], ['golem', { z: .3 }]
  ]) {
    for (const ativo of [true, false]) {
      const { jogo, atacante, jogador, avancar } = duelo(tipo);
      jogo.enemies = [atacante];
      jogador.x = 1;
      if (ativo) Object.assign(jogador, movimento);
      avancar(1.2);
      assert.equal(jogador.hp === 100, ativo, tipo);
    }
  }
});

test('Feitiços e rajadas têm dono, direção finita e visam o rival, exceto os chefes', () => {
  for (const [tipo, quantidade] of Object.entries({
    skull: 1, witch: 3, brood: 3, shaman: 1, boss: 5, leviathan: 5
  })) {
    const { jogo, atacante, avancar } = duelo(tipo, 2);
    avancar(1.15);
    assert.equal(jogo.shots.length, quantidade, tipo);
    for (const tiro of jogo.shots) {
      assert.equal(tiro.owner, atacante);
      assert.ok(Number.isFinite(tiro.vx) && Number.isFinite(tiro.vy));
      assert.ok(roster[tipo].boss ? tiro.vx < 0 : tiro.vx > 0, tipo);
    }
  }
});

test('A troca do alvo cancela o disparo anterior e recomeça o aviso de laser', () => {
  const { jogo, atacante, rival, jogador, avancar } = duelo('eye', 4);
  atacante.rival = null;
  avancar(.9);
  assert.ok(atacante.wind > 0 && Math.cos(atacante.aim) < 0);
  jogo.friendly(rival, atacante, 1);
  avancar(.5);
  assert.ok(atacante.wind > 0 && Math.cos(atacante.aim) > 0);
  assert.equal(jogo.links.length, 0);
  avancar(.8);
  assert.equal(rival.hp, rival.maxHp - 14);
  assert.equal(jogador.hp, 100);
});

test('A perseguição e o teleporte de flanco passam a usar o novo alvo', () => {
  const { atacante, avancar } = duelo('demon', 5);
  avancar(.25);
  assert.ok(atacante.x > 0);
  const briga = duelo('witch', 5);
  briga.atacante.blink = 0;
  briga.jogo.spaces = [{ x: -5, y: 5 }, { x: 5, y: 5 }];
  briga.avancar(dt);
  assert.equal(briga.atacante.x, 5);
  assert.equal(briga.atacante.y, 5);
});

test('A raiva termina por tempo, morte, distância ou perda de visão prolongada', () => {
  for (const causa of ['tempo', 'morte', 'distância', 'parede']) {
    const { jogo, atacante, rival, avancar } = duelo('eye', 3);
    avancar(.1);
    if (causa === 'morte') rival.hp = 0;
    if (causa === 'distância') rival.x = 15;
    if (causa === 'parede') {
      jogo.clear = (a, b) => b !== rival;
      avancar(.7);
      assert.equal(atacante.rival, rival);
    }
    avancar(causa === 'tempo' ? 5.5 : .65);
    assert.ok(!atacante.rival, causa);
    assert.equal(atacante.anger, 0);
  }
});
