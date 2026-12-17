(() => {
  'use strict';

  // Sintetiza os efeitos e a trilha uma única vez, sem carregar arquivos.
  function render() {
    const rate = 24000;
    const tau = 2 * Math.PI;
    const wave = Float32Array.from({length:8192}, (_, i) => Math.sin(tau * i / 8192));
    const sine = cycles => wave[Math.round(cycles * 8192) & 8191];
    const noise = () => 2 * Math.random() - 1;
    const seconds = duration => new Float32Array(Math.round(duration * rate));
    const hz = midi => 440 * 2 ** ((midi - 69) / 12);
    const clip = x => x / (1 + Math.abs(x));

    // Mistura uma camada à amostra. Rampas curtas evitam estalos nas extremidades.
    function layer(out, at, duration, sample, attack = .001, release = .012) {
      const start = Math.round(at * rate);
      const length = Math.min(out.length - start, Math.round(duration * rate));
      for (let j = 0; j < length; j++) {
        const env = Math.min(1, j / (attack * rate), (length - j - 1) / (release * rate));
        out[start + j] += sample(j / rate) * env;
      }
    }

    function pitch(out, at, length, from, to, level) {
      const glideStep = Math.exp(-7 / (rate * length)), fade = Math.exp(-4 / (rate * length));
      let phase = 0, delta = from - to;
      layer(out, at, length, () => {
        phase += (to + delta) / rate;
        delta *= glideStep;
        level *= fade;
        return level * sine(phase);
      });
    }

    // Ruído filtrado entre duas frequências, para ataques, foles e reverberação.
    function burst(out, at, length, low, high, level, attack = .001) {
      const fade = Math.exp(-5 / (rate * length));
      let a = 0, b = 0;
      const l = 1 - Math.exp(-tau * low / rate);
      const h = 1 - Math.exp(-tau * high / rate);
      layer(out, at, length, t => {
        const n = noise();
        a += l * (n - a);
        b += h * (n - b);
        level *= fade;
        return level * (b - a);
      }, attack);
    }

    // Harmônicos que se movem com desaceleração uniforme, sem recalcular o envelope.
    function glide(out, at, duration, from, to, level, attack = .008, ripple = 0) {
      const slope = (to - from) / (2 * duration);
      layer(out, at, duration, t =>
        level * sine(t * (from + t * slope) + ripple * sine(t * 17)),
        attack, Math.max(.018, duration - attack));
    }

    function shards(out, at, count, duration, base) {
      for (let i = 0; i < count; i++) {
        const start = at + Math.random() ** 2 * duration;
        const freq = base * (1 + Math.random() * 2);
        pitch(out, start, .035 + .17 * Math.random(), freq, freq * .96, .21);
        burst(out, start, .04, 3000, 11200, .26);
      }
    }

    function arsenal(sound) {
      // A descarga salta de um eletrodo a outro em rajadas irregulares.
      const tesla = sound('tesla', .37);
      pitch(tesla, 0, .25, 140, 71, .64);
      for (let i = 0; i < 7; i++) {
        const t = i * .039, f = 460 + noise() * 285;
        burst(tesla, t, .074, 2100, 10400, .72);
        layer(tesla, t, .078, s =>
          .32 * Math.sign(sine(f*s + .48*sine(130*s))) * (1 - s/.078));
      }

      const cryo = sound('cryo', .68);
      burst(cryo, 0, .5, 1200, 8700, .93, .029);
      pitch(cryo, 0, .29, 188, 55, .47);
      [784, 1174, 1661].forEach((f, i) =>
        glide(cryo, i*.053, .49, f*.73, f, .115, .046, .11));
      shards(cryo, .08, 13, .37, 1480);

      const twins = sound('twins', .225);
      burst(twins, 0, .067, 650, 11000, 1.74);
      burst(twins, .003, .163, 220, 3200, 1.31);
      pitch(twins, 0, .172, 305, 94, .72);
      clang(twins, .086, 851, .12, .21);

      // Cada pulso da serra cobre dois disparos e se mistura ao anterior.
      const saw = sound('saw', .19);
      let motor = 0;
      layer(saw, 0, .19, t => {
        motor += (113 + 12*sine(8*t) + 7*noise()) / rate;
        const chain = (motor * 3 % 1) * 2 - 1;
        return sine(t/.38) * clip(1.4*sine(motor) + 1.1*chain + .44*noise());
      });
      for (let i = 0; i < 6; i++) burst(saw, .021 + .024*i, .029, 850, 5000, .75);

      const crossbow = sound('crossbow', .62);
      burst(crossbow, 0, .117, 250, 4500, 1.58);
      for (const f of [151, 299, 460]) pitch(crossbow, .013, .38, f*1.68, f, .43);
      glide(crossbow, .052, .49, 1383, 285, .16, .075);
      burst(crossbow, .087, .45, 510, 4600, .48, .044);

      const mine = sound('mine', .57);
      pitch(mine, 0, .39, 185, 64, .85);
      burst(mine, 0, .27, 62, 1470, 2.13);
      clang(mine, .162, 314, .23, .35);
      clang(mine, .248, 431, .2, .28);

      const abyss = sound('void', 1.45);
      burst(abyss, 0, .74, 48, 850, 1.83);
      pitch(abyss, 0, .87, 124, 36, .82);
      for (const f of [68, 102, 137]) {
        glide(abyss, .046, 1.32, f*2, f*.4, .31, .18, .3);
        glide(abyss, .1, .91, f, f*3.3, .127, .34, .12);
      }
    }

    function relicWeapons(sound) {
      // Ferrolho da pistola, quatro detonações escalonadas e eco da bala de precisão.
      const pistol=sound('gun12', .43);
      pitch(pistol,0,.29,425,58,.94);
      burst(pistol,0,.12,570,11000,1.58);
      burst(pistol,.012,.36,87,2450,2.2);
      clang(pistol,.095,742,.22,.24);
      clang(pistol,.17,353,.12,.25);

      const shell=sound('gun13',.48);
      pitch(shell,0,.39,211,49,.91);
      burst(shell,0,.43,53,1490,2.45);
      burst(shell,0,.11,340,8700,1.43);
      clang(shell,.182,571,.26,.24);
      const quad=sound('quad',1.1);
      for(let i=0;i<4;i++){
        const at=i*.021;
        pitch(quad,at,.39,182+23*i,36+6*i,.65);
        burst(quad,at,.57,45,1340,1.8);
        burst(quad,at,.12,350,9700,1.11);
        clang(quad,.51+i*.091,420+157*i,.26,.19);
      }
      burst(quad,.06,.92,31,660,2.3);

      const rifle=sound('gun14',.98);
      for(const [at,level] of [[0,1],[.18,.37],[.366,.17]]){
        burst(rifle,at,.085,2500,11500,level*2);
        burst(rifle,at,.43,107,4260,level*2.13);
        pitch(rifle,at,.26,606,68,level);
      }
      glide(rifle,.02,.47,1650,381,.18,.002);
      clang(rifle,.57,421,.19,.19);
      clang(rifle,.69,318,.19,.25);

      const fragments=sound('gun15',.62);
      pitch(fragments,0,.36,219,83,.91);
      burst(fragments,0,.31,130,4000,2.32);
      for(let i=0;i<5;i++)glide(fragments,.04+i*.027,.3,1180+157*i,360+531*(i%2),.097);
      shards(fragments,.037,14,.37,1030);

      // Garganta, pulso duplo e coro dissonante das armas orgânicas.
      const maw=sound('gun16',.56);
      crunch(maw,.16);
      voice(maw,0,.51,151,43);
      voice(maw,.054,.38,91,29);
      burst(maw,.04,.46,158,2290,1.35);

      const blood=sound('gun17',.34);
      for(const t of [0,.095]){
        pitch(blood,t,.22,t?182:124,56,.89);
        burst(blood,t,.19,84,1710,1.38);
      }
      glide(blood,0,.22,989,211,.18,.018,.51);
      burst(blood,0,.21,2400,7700,.63);

      const dead=sound('gun18',1.07);
      pitch(dead,0,.54,230,43,.73);
      voice(dead,.014,.91,174,72);
      for(const f of [225,339,451,659])glide(dead,0,.94,1.6*f,f,.117,.075,.18);
      burst(dead,.037,.96,530,3500,.91,.1);

      const sin=sound('gun19',.55);
      burst(sin,0,.35,91,4200,1.53);
      pitch(sin,0,.31,275,51,.83);
      for(const f of [99,142,199])layer(sin,0,.48,t=>
        .21*clip(3*sine(f*t+.34*sine(t*36)))*Math.exp(-5*t));
      clang(sin,.065,290,.44,.28);

      const parasite=sound('gun20',.36);
      burst(parasite,0,.17,680,8100,1.37);
      pitch(parasite,0,.23,325,78,.84);
      for(let i=0;i<4;i++){
        const at=.013+i*.053;
        pitch(parasite,at,.083,267+74*i,1107-63*i,.31);
        burst(parasite,at,.083,770,5000,.77);
      }

      const meteors=sound('gun21',1.48);
      pitch(meteors,0,.87,167,32,.93);
      for(let i=0;i<3;i++){
        const at=.23*i;
        glide(meteors,at,.47,826+112*i,97,.2,.044,.09);
        burst(meteors,at,.72,370,7400,1.13,.11);
        burst(meteors,at+.18,.81,31,890,2.39);
        pitch(meteors,at+.18,.54,142+31*i,42,.61);
      }

      // A lâmina acelera no trilho e sai girando com um assobio metálico.
      const disc=sound('gun22',.59);
      clang(disc,0,512,.44,.41);
      burst(disc,0,.34,270,5150,1.47);
      pitch(disc,.007,.27,305,53,.88);
      layer(disc,0,.54,t=>.35*(1-t/.54)*sine(982*t-704*t*t)*sine(53*t-23*t*t));

      const sphere=sound('gun23',1.14);
      crunch(sphere,.23);
      glide(sphere,0,.55,88,430,.43,.32,.7);
      voice(sphere,.035,.52,52,146);
      burst(sphere,.02,.52,156,4260,1.25,.36);
      pitch(sphere,.55,.47,228,32,.93);
      burst(sphere,.55,.57,35,1880,2.4);

      const judgment=sound('gun24',1.37);
      pitch(judgment,0,.6,279,45,.87);
      burst(judgment,0,.36,320,8300,1.6);
      for(const f of [147,220,294,370])clang(judgment,0,f,1.29,.26);
      for(let i=0;i<3;i++)glide(judgment,.07*i,.83,1140+130*i,587+147*i,.126,.29,.08);

      const rewind=sound('gun25',.87);
      for(let i=0;i<6;i++){
        const at=i*.069+.011*i*i;
        burst(rewind,at,.13,815,6630,.78,.047);
        glide(rewind,at,.127,300+226*i,93+96*i,.39,.047);
        pitch(rewind,at,.14,230,63,.55);
      }
      glide(rewind,0,.81,76,625,.25,.29,.72);
    }

    function creatures(sound) {
      const arm = sound('arm', .24);
      for (const at of [0, .113]) glide(arm, at, .088, 1120, 1120, .28);
      const shatter = sound('shatter', .61);
      burst(shatter, 0, .19, 400, 7400, 1.16);
      shards(shatter, .006, 28, .44, 980);

      const collapse = sound('collapse', 1.28);
      for (const f of [122, 243, 364]) glide(collapse, 0, .36, f, 740, .22, .32);
      burst(collapse, 0, .42, 170, 5200, 1.44, .2);
      pitch(collapse, .362, .88, 183, 35, .95);
      burst(collapse, .36, .88, 24, 550, 3.31);

      const drain = sound('drain', .42);
      for (const f of [147, 220]) glide(drain, 0, .42, f, f*3, .26, .19, .27);
      burst(drain, .012, .39, 120, 2410, .8, .066);

      const stomp = sound('stomp', .57);
      pitch(stomp, 0, .49, 106, 37, .96);
      burst(stomp, 0, .52, 40, 660, 2.28);
      clang(stomp, .025, 174, .19, .32);
      burst(stomp, .155, .26, 650, 4880, .36);

      const heal = sound('heal', .81);
      [69, 74, 78, 81].forEach((n, i) =>
        glide(heal, i*.078, .55, hz(n)*.98, hz(n), .22, .042));
      const laser = sound('laser', .54);
      glide(laser, 0, .32, 1380, 180, .24, .013, .3);
      glide(laser, .017, .49, 695, 80, .32, .019, .22);
      burst(laser, 0, .185, 480, 3450, .69);

      const howl = sound('howl', 1.16);
      voice(howl, 0, .77, 105, 302);
      glide(howl, .21, .91, 354, 132, .28, .28, .25);
      glide(howl, .37, .77, 527, 194, .18, .095, .15);

      const phase = sound('phase', .73);
      for (const f of [329, 466]) {
        glide(phase, 0, .39, f, f*.53, .22, .29, .21);
        glide(phase, .34, .37, f*.53, f, .22, .013, .21);
      }
      burst(phase, .29, .38, 750, 7600, .66);
      const brood = sound('brood', .89);
      for (let i = 0; i < 6; i++) {
        const t = i*.11;
        voice(brood, t, .218, 95 + i*22, 61);
        pitch(brood, t, .109, 792, 174, .27);
        burst(brood, t, .208, 820, 3800, .82);
      }

      const leviathan = sound('leviathan', 2.26);
      for (const f of [46, 70, 91]) {
        voice(leviathan, 0, 2.15, f*1.78, f*.62);
        glide(leviathan, .06, 2.13, f*3, f, .18, .55, .37);
      }
      burst(leviathan, .14, 2.12, 46, 900, 1.93, .44);
      const venom = sound('venom', .435);
      burst(venom, 0, .41, 1400, 9900, .89, .021);
      for (let i = 0; i < 6; i++) pitch(venom, i*.046, .135, 910 - i*80, 103, .26);

      const crush = sound('crush', .56);
      crunch(crush, .39);
      pitch(crush, .034, .51, 134, 36, .86);
      burst(crush, .086, .44, 100, 1330, 1.28);
      const scream = sound('scream', .83);
      voice(scream, 0, .75, 299, 63);
      glide(scream, .023, .78, 554, 86, .32, .064, .54);
      const broken = sound('break', .58);
      for (const at of [0, .069, .164]) {
        burst(broken, at, .105, 260, 6500, 1.08);
        clang(broken, at, 372 - at*974, .38, .32);
      }
      shards(broken, .053, 10, .302, 620);
    }

    function clang(out, at, fundamental, length, level) {
      for (const ratio of [1, 1.48, 2.67, 3.89, 5.43]) {
        const f = fundamental * ratio;
        pitch(out, at, length / Math.sqrt(ratio), f, f, level / ratio);
      }
    }

    function voice(out, at, length, from, to) {
      let phase = 0;
      layer(out, at, length, t => {
        const f = from + (to - from) * t / length;
        phase += f * (1 + .08 * sine(15 * t) + .23 * noise()) / rate;
        const throat = sine(phase) + .6 * sine(phase * 2.01) + .35 * sine(phase * 5.02);
        return (.8 - .45 * t / length) * clip(3 * throat + .35 * noise()) *
          (.85 + .15 * sine(26 * t));
      }, .025, length * .32);
      burst(out, at, length, 100, 1100, .9, .05);
    }

    function crunch(out, length) {
      pitch(out, 0, .22, 180, 47, .92);
      burst(out, 0, length, 100, 2400, 1.15);
      for (let i = 0; i < 15; i++) {
        const at = Math.random() * length * .7;
        pitch(out, at, .052, 380 + 900 * Math.random(), 86, .23);
        burst(out, at, .058, 400, 4900, .28);
      }
    }

    function actions(sound) {
      // A preparação dura até o quadro de impacto (48% dos 720 ms).
      const execute = sound('execute', .348);
      clang(execute, 0, 162, .28, .54);
      glide(execute, 0, .34, 43, 159, .66, .285);
      burst(execute, .085, .26, 140, 3100, 2.2, .18);

      const slash = sound('slash', .66);
      burst(slash, 0, .19, 900, 9700, 1.43);
      glide(slash, 0, .14, 1189, 193, .26);
      clang(slash, .018, 559, .61, .42);
      pitch(slash, .021, .37, 167, 46, .75);
      crunch(slash, .32);
      const fist = sound('fist', .54);
      pitch(fist, 0, .5, 178, 37, 1.32);
      burst(fist, 0, .42, 45, 1160, 3.21);
      burst(fist, .048, .37, 310, 4530, 1.02);
      clang(fist, .039, 210, .19, .46);

      const dash = sound('dash', .37);
      burst(dash, 0, .36, 185, 4700, 2, .038);
      glide(dash, 0, .23, 402, 71, .31, .027);
      const slide = sound('slide', .61);
      burst(slide, 0, .61, 136, 1840, 1.49, .018);
      for (let i = 0; i < 20; i++) burst(slide, .49*Math.random(), .09, 2400, 7300, .42);

      const jump = sound('jump', .245);
      pitch(jump, 0, .18, 153, 68, .62);
      burst(jump, 0, .19, 80, 1600, 1.17);
      glide(jump, .028, .216, 146, 369, .21, .045);
      const double = sound('double', .39);
      burst(double, 0, .34, 220, 5900, 1.17);
      glide(double, 0, .28, 151, 689, .28, .034);
      glide(double, .07, .29, 323, 923, .19, .044);
      const land = sound('land', .3);
      pitch(land, 0, .26, 103, 51, .88);
      burst(land, .004, .25, 67, 1478, 1.62);
      clang(land, .055, 251, .15, .28);

      const combo = sound('combo', .42);
      [62, 69, 74].forEach((note, i) =>
        glide(combo, i*.064, .27, hz(note)*.87, hz(note), .29));
      const secret = sound('secret', 1.58);
      [50, 57, 65, 69, 74].forEach((note, i) =>
        clang(secret, i*.145, hz(note), .98, .32));
      burst(secret, 0, 1.54, 56, 1040, .82, .31);
      const rubble = sound('rubble', .87);
      burst(rubble, 0, .83, 43, 700, 2.39);
      for (let i = 0; i < 24; i++) {
        const t = Math.random()**2 * .7;
        pitch(rubble, t, .145, 157 + 110*noise(), 86, .29);
        burst(rubble, t, .12, 320, 3400, .62);
      }
      const rage = sound('rage', 1.16);
      voice(rage, 0, .92, 66, 144);
      glide(rage, .035, .98, 69, 139, .43, .31, .24);
      for (let i = 0; i < 3; i++) {
        pitch(rage, i*.281, .49, 151, 42, .82);
        burst(rage, i*.281, .27, 140, 2100, 1.2);
      }
    }

    function effects() {
      const bank = {};
      function sound(name, length) {
        return bank[name] = seconds(length);
      }

      arsenal(sound);
      relicWeapons(sound);
      creatures(sound);
      actions(sound);
      const shotgun = sound('shotgun', .96);
      pitch(shotgun, 0, .49, 200, 38, 1.1);
      burst(shotgun, 0, .22, 180, 8800, 1.6);
      burst(shotgun, .009, .71, 38, 1300, 2.7);
      burst(shotgun, .058, .75, 50, 500, 1.6);
      for (const at of [.39, .535]) {
        burst(shotgun, at, .095, 800, 8000, .58);
        clang(shotgun, at + .025, 430, .095, .29);
      }
      const machine = sound('machine', .21);
      pitch(machine, 0, .17, 240, 62, .85);
      burst(machine, 0, .10, 180, 9400, 1.28);
      burst(machine, .004, .20, 75, 1950, 1.57);
      clang(machine, .046, 1120, .06, .17);

      // Descarga elétrica com dois harmônicos que descem em velocidades diferentes.
      const plasma = sound('plasma', .44);
      pitch(plasma, 0, .24, 228, 52, .68);
      pitch(plasma, 0, .32, 1980, 145, .42);
      pitch(plasma, .015, .38, 1530, 258, .27);
      burst(plasma, 0, .085, 2300, 9600, .54);
      layer(plasma, .025, .4, t => .22 * sine(310*t + .9*sine(93*t)) * Math.exp(-8*t));

      const rocket = sound('rocket', .73);
      clang(rocket, 0, 243, .12, .37);
      pitch(rocket, 0, .34, 145, 45, .96);
      burst(rocket, .012, .68, 42, 980, 2.95, .063);
      burst(rocket, .045, .65, 300, 5700, .87, .07);
      layer(rocket, .03, .64, t => .15 * sine(118*t + 315*t*t) * Math.exp(-4*t), .08);

      // Pulsos de 200 ms sobrepostos a cada 100 ms mantêm o jato contínuo.
      const flame = sound('flame', .20);
      let rumble = 0, hiss = 0;
      layer(flame, 0, .20, t => {
        const air = noise();
        rumble += .062 * (air - rumble);
        hiss += .41 * (air - hiss);
        return sine(2.5*t) * (2.2*rumble + .38*hiss + .055*air);
      });
      for (let i = 0; i < 6; i++) burst(flame, Math.random()*.16, .033, 800, 5300, .29);

      // A bruxa desaparece em um assobio ascendente e reaparece num eco agudo.
      const blink = sound('blink', .58);
      layer(blink, 0, .22, t => .31 * sine(280*t + 3100*t*t), .15, .035);
      [1244, 1865, 1318].forEach((f, i) => pitch(blink, .19 + i*.051, .285, f, f*.93, .25));
      burst(blink, .18, .36, 750, 5500, .56);

      const charge = sound('charge', .73);
      for (const at of [0, .14]) {
        burst(charge, at, .145, 450, 7200, .75);
        clang(charge, at, at ? 566 : 409, .55, .44);
      }
      pitch(charge, .14, .44, 167, 61, .48);

      const acid = sound('acid', .76);
      burst(acid, 0, .69, 2000, 10900, 1.06);
      for (let i = 0; i < 22; i++) {
        const f = 130 + Math.random() * 370;
        pitch(acid, Math.random() ** 2 * .62, .09, f, 2.9*f, .21);
      }

      const summon = sound('summon', 1.78);
      voice(summon, 0, 1.62, 46, 119);
      voice(summon, .13, 1.43, 70, 178);
      layer(summon, 0, 1.19, t => .44 * sine(142*t + 71*t*t) * sine(3*t), .9, .19);
      clang(summon, 1.08, 98, .69, .64);
      burst(summon, 1.09, .68, 45, 1300, 1.27);

      // Chamada de metais e tímpanos para anunciar a próxima horda.
      const wave = sound('wave', 1.54);
      [38, 39, 45].forEach((note, i) => {
        const at = i*.225, f = hz(note);
        pitch(wave, at, .31, 122, 43, .59);
        layer(wave, at, i === 2 ? 1.06 : .21, t => {
          const p = f*t + .03*sine(4*t);
          return .54 * clip(1.8*sine(p) + sine(2*p) + .72*sine(3*p) + .35*sine(5*p));
        }, .04, i === 2 ? .76 : .04);
      });

      const hit = sound('hurt', .41);
      crunch(hit, .15);
      voice(hit, .015, .36, 165, 76);
      const kill = sound('kill', .72);
      crunch(kill, .44);
      voice(kill, .03, .63, 122, 28);
      const growl = sound('growl', .98);
      voice(growl, 0, .96, 56, 38);
      voice(growl, .04, .84, 87, 63);
      const die = sound('die', 1.9);
      crunch(die, .35);
      voice(die, .02, 1.36, 162, 32);
      clang(die, .21, hz(38), 1.67, .63);

      const fire = sound('fireball', .76);
      burst(fire, 0, .72, 55, 2200, 2.15, .095);
      pitch(fire, .05, .62, 430, 48, .41);
      const boom = sound('explosion', 1.48);
      pitch(boom, 0, .95, 151, 32, .94);
      burst(boom, 0, .38, 130, 5200, 1.56);
      burst(boom, 0, 1.46, 24, 680, 3.25);
      burst(boom, .12, 1.31, 40, 360, 2.35);
      const door = sound('door', 1.02);
      voice(door, 0, .81, 28, 34);
      burst(door, 0, .93, 140, 1500, .65, .11);
      clang(door, .72, 105, .29, .65);
      burst(door, .72, .26, 30, 1200, 1.5);

      const change = sound('switch', .29);
      burst(change, 0, .22, 180, 3600, .5);
      clang(change, .115, 417, .16, .29);
      burst(change, .115, .13, 500, 7600, .56);
      clang(sound('empty', .12), 0, 664, .11, .26);
      clang(sound('click', .12), 0, 314, .11, .23);
      const pickup = sound('pickup', .46);
      [62, 69, 74].forEach((n, i) => clang(pickup, i * .06, hz(n), .33, .24));
      const finish = sound('finish', 2.42);
      [38, 45, 50, 53, 57, 62].forEach((n, i) => clang(finish, i * .13, hz(n), 1.75, .30));
      const levels = { machine: .64, hurt: .68, kill: .56, growl: .39, door: .54,
        gun12:.74, gun13:.71, quad:.76, gun14:.82, gun15:.68, gun16:.61, gun17:.61, gun18:.53,
        gun19:.65, gun20:.56, gun21:.67, gun22:.61, gun23:.66, gun24:.65, gun25:.55,
        plasma: .81, rocket: .83, flame: .44, blink: .54, charge: .64, acid: .57,
        summon: .47, wave: .57, tesla: .56, cryo: .68, twins: .69, saw: .37,
        crossbow: .68, mine: .78, void: .53, arm: .53, shatter: .52, collapse: .67,
        drain: .56, stomp: .62, heal: .54, laser: .53, howl: .41, phase: .51, brood: .39,
        leviathan: .45, venom: .66, crush: .54, scream: .45, break: .52,
        execute: .52, slash: .68, fist: .79, dash: .56, slide: .53, jump: .5,
        double: .48, land: .53, combo: .5, secret: .67, rubble: .67, rage: .52,
        die: .82, click: .70, fireball: .78, pickup: .76, finish: .78 };
      for (const [name, samples] of Object.entries(bank)) {
        const level = levels[name] || .92;
        for (let i = 0; i < samples.length; i++) {
          samples[i] = level * clip(samples[i] * 1.65);
        }
      }
      return bank;
    }

    // Duas oitavas de órgão, um coro desafinado e sinos de bronze.
    function cathedral() {
      const out = seconds(8);
      for (const note of [38, 45, 50, 53, 57]) {
        // Oito segundos com um número inteiro de ciclos em cada oscilador.
        const f = Math.round(hz(note) * 8) / 8;
        for (let i = 0; i < out.length; i++) {
          const t = i / rate;
          out[i] += .054 * sine(f * t) + .029 * sine((2 * f + .375) * t)
            + .017 * sine((3 * f - .25) * t);
        }
      }
      clang(out, .15, hz(50), 6.4, .21);
      clang(out, 4.65, hz(51), 3.34, .095);
      burst(out, 0, 8, 55, 440, .52, 1.7);
      return [.089, .13].map(time => {
        const delay = Math.round(rate * time);
        const stereo = out.slice();
        for (let i = delay; i < out.length; i++) {
          stereo[i] += .28 * stereo[i - delay] * Math.min(1, (out.length - i) / rate);
        }
        return stereo;
      });
    }

    // Acordes de quinta. A saturação vem antes do filtro da caixa da guitarra.
    function guitar(note, duration, detune) {
      const out = seconds(duration);
      const f = hz(note) * detune;
      let cabinet = 0, dc = 0;
      layer(out, 0, duration, t => {
        const phase = f * t + .031 * (1 - Math.exp(-75 * t));
        const strings = sine(phase) + .69 * sine(phase * 1.499) + .45 * sine(phase * 2.003);
        const pick = .59 * noise() * Math.exp(-170 * t);
        const grit = clip(6 * (pick + strings * Math.exp(-1.85 * t / duration)));
        cabinet += .54 * (grit - cabinet);
        dc += .027 * (cabinet - dc);
        return (cabinet - dc) * (.19 - .094 * t / duration) + .084 * sine(phase / 2);
      }, .001, Math.min(.065, duration / 3));
      return out;
    }

    // Cada símbolo vale uma semicolcheia. Dígitos sobem semitons, _ sustenta.
    function metal() {
      const riffs = [
        '0-0-00-01___3_1_', '0-0-00-06_5_3_1_', '0-0-00-01___3_5_', '6___5_3_1_1-00--',
        '0_00-0-03___1_0_', '0_00-0-05_6_5_3_', '0_00-0-01___3_1_', '6_5_3_1_0---00--'
      ];
      const bars = [0, 1, 2, 3, 0, 1, 2, 7, 4, 5, 6, 3, 4, 5, 6, 7];
      const channels = [seconds(32), seconds(32)];
      // A trilha do chefe soma uma camada sincronizada de baixo e pedal duplo.
      const boss = seconds(32), double = seconds(.135), floorTom = seconds(.21);
      pitch(double, 0, .135, 154, 55, .46);
      burst(double, 0, .033, 1560, 7000, .49);
      pitch(floorTom, 0, .21, 155, 83, .43);
      burst(floorTom, 0, .18, 170, 1430, .4);
      const stabs = new Map();
      const kick = seconds(.26), snare = seconds(.25), hat = seconds(.12);
      pitch(kick, 0, .26, 161, 47, .49);
      burst(kick, 0, .025, 1600, 5400, .42);
      pitch(snare, 0, .17, 226, 155, .24);
      burst(snare, 0, .25, 330, 7600, .48);
      burst(hat, 0, .12, 4900, 11400, .28);
      const crash = seconds(1.12);
      burst(crash, 0, 1.12, 3500, 10500, .24);
      const refrain = [62, 63, 65, 68, 69, 68, 63, 62];
      const notes = new Map();
      function mix(channel, offset, sample) {
        for (let j = 0; j < sample.length; j++) {
          channel[(offset + j) % channel.length] += sample[j];
        }
      }
      bars.forEach((riff, bar) => {
        const row = riffs[riff];
        if (bar >= 8) {
          channels.forEach((ch, side) => {
            const f = hz(refrain[bar - 8]) + (side ? .7 : -.7);
            layer(ch, bar * 2, 2, t => {
              const p = f * t + .029 * sine(5.7 * t);
              return .045 * sine(p) + .024 * sine(2 * p) + .017 * sine(3 * p);
            }, .18, .37);
          });
        }
        for (let i = 0; i < 16; i++) {
          const pos = (bar * 16 + i) * rate / 8;
          const note = Number(row[i]);
          if (i % 4 !== 0 && (i % 2 === 1 || bar % 4 > 1)) mix(boss, pos, double);
          if (i % 4 === 0 || (bar % 4 === 3 && i > 12)) mix(boss, pos, floorTom);
          const root = Number.isNaN(note) ? 0 : note;
          if (!stabs.has(root)) {
            const bass = seconds(.12), f = hz(26 + root);
            layer(bass, 0, .12, t => {
              const p = f*t;
              return .28*clip(3*sine(p) + sine(2*p) + 1.7*sine(3*p)) + .09*sine(p);
            }, .004, .048);
            stabs.set(root, bass);
          }
          if (i % 2 === 0 || !Number.isNaN(note)) mix(boss, pos, stabs.get(root));
          channels.forEach((ch, side) => {
            if (i === 0 && bar % 4 === 0) mix(ch, pos, crash);
            if (i % 2 === 0 || (i >= 12 && bar % 4 === 3)) mix(ch, pos, hat);
            if (i === 4 || i === 12 || (i === 15 && bar % 4 === 3)) mix(ch, pos, snare);
            if (Number.isNaN(note)) return;
            if (i % 4 !== 0 || i % 8 === 0) mix(ch, pos, kick);
            let length = 1;
            while (row[i + length] === '_') length++;
            const key = [side, note, length].join('/');
            if (!notes.has(key)) {
              notes.set(key, guitar(38 + note, length / 8 - .016, side ? 1.004 : .996));
            }
            mix(ch, pos + side * 126, notes.get(key));
          });
        }
      });
      // Suaviza a soma dos impactos de caixa, bumbo e baixo no mesmo pulso.
      for (let i = 0; i < boss.length; i++) boss[i] /= 1 + .38 * Math.abs(boss[i]);
      return { music: channels, boss: [boss] };
    }

    return {rate, fx: effects(), ambient: cathedral(), ...metal()};
  }

  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx, output, ambient, music, boss, bank, samples;
  let enabled = true, focused = true, scene = 'menu';
  const audible = () => enabled && focused && !document.hidden;

  // O worker pode preparar as amostras enquanto o menu está aberto.
  // Apenas unlock(), chamado por um gesto, inicializa a reprodução.
  function prepare() {
    let worker, url;
    function done(data) {
      if (worker) worker.terminate();
      if (url) URL.revokeObjectURL(url);
      samples = data || render();
      install();
    }
    try {
      // Transfere os buffers sem fazer uma cópia adicional da trilha.
      const script = new Blob(['const data = (', render.toString(), ')();',
        'postMessage(data,[...Object.values(data.fx),...data.ambient,...data.music,...data.boss].map(a=>a.buffer))'
      ], {type:'text/javascript'});
      url = URL.createObjectURL(script);
      worker = new Worker(url);
      worker.onmessage = event => done(event.data);
      worker.onerror = event => { event.preventDefault(); done(); };
    } catch {
      // Mesmo em navegadores sem suporte a workers locais.
      setTimeout(done, 0);
    }
  }

  function install() {
    if (!ctx || !samples) return;
    function buffer(tracks) {
      const data = ctx.createBuffer(tracks.length, tracks[0].length, samples.rate);
      tracks.forEach((track, i) => data.getChannelData(i).set(track));
      return data;
    }
    const start = ctx.currentTime + .027;
    function loop(tracks) {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.buffer = buffer(tracks);
      source.loop = true;
      source.connect(gain).connect(output);
      source.start(start);
      return gain;
    }
    bank = Object.create(null);
    for (const [name, mono] of Object.entries(samples.fx)) bank[name] = buffer([mono]);
    ambient = loop(samples.ambient);
    music = loop(samples.music);
    boss = loop(samples.boss);
    samples = null;
    sync();
  }

  function sync() {
    if (!ctx) return;
    const now = ctx.currentTime;
    output.gain.setTargetAtTime(audible() ? .78 : 0, now, .012);
    if (audible() && ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!music) return;
    const battle = scene === 'boss';
    const playing = scene === 'play' || battle;
    const paused = scene === 'pause';
    ambient.gain.setTargetAtTime(paused ? 0 : playing ? .18 : .46, now, .13);
    music.gain.setTargetAtTime(playing ? .52 : scene === 'menu' ? .085 : 0, now, .07);
    boss.gain.setTargetAtTime(battle ? .44 : 0, now, .09);
  }

  function unlock() {
    if (!Audio) return;
    if (!ctx) {
      try { ctx = new Audio({latencyHint: 'interactive'}); } catch { return; }
      output = ctx.createGain();
      output.gain.value = 0;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -7;
      limiter.knee.value = 5;
      limiter.ratio.value = 12;
      limiter.attack.value = .002;
      limiter.release.value = .16;
      output.connect(limiter).connect(ctx.destination);
      install();
    }
    if (ctx.state !== 'running') sync();
  }

  const varied = new Set(['machine', 'shotgun', 'kill', 'hurt', 'growl', 'explosion',
    'gun12', 'gun13', 'gun14', 'gun15', 'gun16', 'gun17', 'gun19', 'gun20', 'gun22',
    'plasma', 'rocket', 'flame', 'acid', 'blink', 'tesla', 'twins', 'saw', 'crossbow',
    'shatter', 'stomp', 'venom', 'howl', 'crush', 'scream', 'break',
    'slash', 'fist', 'slide', 'land', 'rubble']);
  // Uma explosão pode atingir vários inimigos no mesmo instante. Agrupa sons iguais.
  const spacing = { kill: .105, hurt: .085, growl: .25, explosion: .19, fireball: .11,
    acid: .15, blink: .12, charge: .16, summon: .5, wave: .5, pickup: .07,
    arm: .12, shatter: .12, collapse: .28, drain: .18, stomp: .2, heal: .25, laser: .13,
    howl: .35, phase: .19, brood: .26, leviathan: .7, venom: .13, crush: .14,
    scream: .23, break: .14, land: .12, combo: .19, rubble: .135, rage: .48 };
  const nextPlay = Object.create(null);
  // Um grupo de monstros não deve abafar os tiros, a música nem os alertas.
  const crowd = new Set(['kill', 'crush', 'scream', 'break', 'growl', 'fireball', 'acid',
    'blink', 'shatter', 'stomp', 'laser', 'howl', 'phase', 'brood', 'venom', 'explosion']);
  const voices = new Float64Array(10);
  function sfx(name) {
    if (!bank || !bank[name] || !audible()) return;
    if (spacing[name]) {
      if (ctx.currentTime < nextPlay[name]) return;
      nextPlay[name] = ctx.currentTime + spacing[name];
    }
    const speed = varied.has(name) ? .928 + Math.random() * .144 : 1;
    if (crowd.has(name)) {
      const slot = voices.findIndex(end => end <= ctx.currentTime);
      if (slot < 0) return;
      voices[slot] = ctx.currentTime + bank[name].duration / speed;
    }
    const src = ctx.createBufferSource();
    src.buffer = bank[name];
    src.playbackRate.value = speed;
    src.connect(output);
    src.start();
  }

  document.addEventListener('visibilitychange', sync);
  window.addEventListener('focus', () => { focused = true; sync(); });
  window.addEventListener('blur', () => { focused = false; sync(); });
  window.infernoAudio = {
    unlock,
    setEnabled(value) { enabled = Boolean(value); sync(); },
    mode(value) { scene = value; sync(); },
    sfx
  };

  if (Audio) prepare();
})();
