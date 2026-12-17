(() => {
  "use strict";

  const W = 180, H = 140;
  const ink = "#090910";
  const steel = [ink, "#151521", "#252638", "#3a3e53", "#555e74", "#7a879c", "#afb9c6", "#e4e8e3"];
  const fire = ["#32131b", "#75201c", "#b53218", "#fa4a15", "#ff8521", "#ffc449", "#ffed97", "#ffffe4"];
  const gold = ["#34191c", "#69301f", "#a15323", "#e79034", "#ffcc6a", "#fff2ae"];
  const hide = ["#130f17", "#23151c", "#3b2021", "#602e25", "#87412c", "#b36038"];
  const ion = ["#081427", "#0b2845", "#094976", "#0879af", "#0fbbdf", "#23f6ff", "#a9ffff", "#f4ffff"];
  const olive = ["#121719", "#232823", "#3a422e", "#55603c", "#757c4c", "#959964", "#b6b97e", "#ecdc9b"];
  const enamel = ["#230f18", "#471220", "#831b1a", "#ac2a1b", "#dc4121", "#f66b2a", "#ffad5d", "#ffe09a"];
  const guns = [], flares = [], pilots = [];

  function raster(width, height, paint) {
    const canvas = Art.canvas(width, height);
    const c = canvas.getContext("2d");
    paint((x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x + width / 2, y, w, h);
    });
    return canvas;
  }

  // All distances are in sprite pixels, measured outwards from the optical axis.
  function paintGun(type, lit) {
    return raster(W, H, (box) => {
      function pair(x, y, w, h, color) {
        box(x, y, w, h, color);
        box(-x - w, y, w, h, color);
      }
      const bar = (y, r, h, color) => box(-r, y, 2 * r, h, color);
      // A pair of tapered panels, from [left, right) to [endLeft, endRight).
      function facet(y, left, right, end, endLeft, endRight, color) {
        for (let row = y; row <= end; row++) {
          const t = (row - y) / (end - y || 1);
          const x = Math.round(left + (endLeft - left) * t);
          pair(x, row, Math.round(right + (endRight - right) * t) - x, 1, color);
        }
      }
      const plate = (y, r, end, s, color) => facet(y, 0, r, end, 0, s, color);
      function disc(x, y, radius, color) {
        for (let j = -radius; j <= radius; j++) {
          const half = Math.round(Math.sqrt(radius * radius - j * j));
          box(x - half, y + j, half * 2 + 1, 1, color);
        }
      }
      function bolt(x, y) {
        pair(x - 3, y - 2, 6, 5, ink);
        pair(x - 2, y - 3, 4, 7, ink);
        pair(x - 2, y - 1, 4, 3, steel[4]);
        pair(x - 1, y - 2, 2, 4, steel[5]);
        pair(x - 1, y - 2, 2, 1, steel[7]);
        pair(x - 2, y, 4, 1, steel[1]);
      }

      function grip() {
        // Leather foregrips, knuckles, seams and riveted wrist guards.
        facet(53, 27, 44, 91, 35, 71, ink);
        facet(55, 28, 43, 98, 36, 67, hide[4]);
        facet(58, 25, 42, 105, 34, 60, hide[3]);
        for (let k = 0; k < 4; k++) {
          const y = 59 + k * 11, x = 56 + k * 6;
          facet(y, 29, x, y + 5, 31, x + 5, ink);
          facet(y + 6, 31, x + 5, y + 14, 39, x + 2, ink);
          facet(y + 1, 30, x - 1, y + 6, 31, x + 3, hide[4]);
          facet(y + 3, 33, x - 3, y + 9, 36, x + 2, hide[3]);
          facet(y + 6, 35, x - 6, y + 11, 36, x, hide[2]);
          facet(y + 1, x - 6, x - 1, y + 5, x, x + 3, hide[5]);
          pair(x - 5, y + 1, 5, 1, gold[3]);
          pair(x - 2, y + 2, 3, 1, gold[4]);
          pair(x - 7, y + 5, 2, 1, hide[5]);
        }
        facet(101, 34, 77, 111, 43, 82, ink);
        facet(111, 43, 82, 139, 50, 90, ink);
        facet(103, 40, 75, 126, 39, 85, hide[1]);
        facet(103, 50, 72, 118, 57, 78, hide[3]);
        facet(103, 70, 75, 114, 76, 80, hide[4]);
        for (let i = 0; i < 5; i++) pair(63 + i * 2, 105 + i * 3, 2, 1, gold[2]);
        for (let i = 0; i <= 31; i++) {
          const r = 50 + i, y = 130 - Math.floor(i * .52);
          pair(r, y - 2, 1, 33, ink);
          pair(r, y, 1, 28, steel[2]);
          pair(r, y, 1, 2, steel[5]);
          pair(r, y + 3, 1, 1, steel[1]);
          pair(r, y + 5, 1, 6, steel[3]);
          pair(r, y + 12, 1, 2, ink);
        }
        facet(115, 80, 81, 139, 81, 88, fire[1]);
        facet(114, 79, 81, 139, 84, 87, fire[3]);
        bolt(73, 126);
      }

      function barrels() {
        // Cylindrical highlights and curved hoops share the same projected surface.
        const ramp = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0];
        for (let y = 5; y < 87; y++) {
          const w = Math.round(24 + (y - 5) * .425);
          for (let x = 0; x < w; x++) {
            const u = (x + .5) / w;
            const d = y - Math.floor(w * .19 * (1 - Math.sqrt(4 * u * (1 - u))));
            if (d < 5) continue;
            const collar = d < 14 ? d - 5 : d >= 45 && d <= 55 ? d - 45 : -1;
            const s = ramp[Math.floor(u * ramp.length)];
            let color = steel[s];
            if (u > .78 && u < .97)
              color = fire[u < .86 ? 0 : u < .91 ? 1 : u < .95 ? 3 : 2];
            if (u > .225 && u < .255 && d > 22) color = steel[7];
            if ((d === 17 || d === 41) && u < .76) color = steel[Math.max(0, s - 2)];
            if (collar >= 0) {
              const bevel = [0, 2, 0, -2, -2, -1, 0, -3, -6, -5, -4][collar];
              const level = Math.max(0, Math.min(5, Math.floor(s * .8) + bevel));
              color = collar === 0 || collar === 7 ? ink : gold[level];
            }
            if (lit && d < 40 && s >= 5 && collar < 0) color = fire[Math.min(7, s + (d < 28 ? 0 : -2))];
            if (x < 1 || x > w - 3) color = ink;
            pair(x, y, 1, 1, color);
          }
        }
        plate(6, 2, 76, 6, ink);
        plate(8, 1, 72, 4, steel[3]);
        facet(15, 0, 1, 72, 1, 3, steel[5]);
        for (let i = 0; i < 7; i++) bar(17 + i * 5, i < 4 ? 2 : 3, 1, steel[1]);
        // Clamps around the lower barrel band.
        pair(24, 46, 9, 8, gold[0]);
        pair(25, 46, 7, 7, gold[2]);
        pair(25, 46, 7, 1, gold[4]);
        bolt(28, 50);
        // Breech collars and stepped shoulders.
        plate(70, 43, 81, 62, ink);
        plate(72, 42, 82, 60, steel[5]);
        plate(74, 41, 83, 58, steel[3]);
        for (let i = 0; i < 3; i++) {
          const y = 76 + i * 3;
          pair(19, y, 24 + i * 4, 2, steel[1]);
        }
      }

      function machineGun() {
        // Muzzle brake and fluted heat shield.
        plate(5, 12, 50, 33, ink);
        plate(6, 10, 48, 30, steel[4]);
        facet(7, 7, 10, 39, 15, 26, steel[2]);
        facet(7, 4, 6, 39, 10, 14, steel[6]);
        for (let y = 11; y < 27; y += 5) {
          const radius = 9 + Math.floor(y * .46);
          bar(y, radius, 3, ink);
          pair(4, y, radius - 7, 1, fire[2]);
        }
        plate(22, 24, 30, 31, ink);
        plate(30, 31, 88, 53, ink);
        plate(24, 23, 31, 29, steel[5]);
        plate(31, 29, 86, 50, steel[3]);
        facet(28, 21, 26, 82, 33, 48, steel[1]);
        facet(30, 26, 28, 82, 44, 48, fire[2]);
        facet(26, 17, 21, 82, 30, 36, steel[6]);
        for (let n = 0; n < 5; n++) {
          const y = 31 + n * 7 + Math.round(.4 * n * n);
          pair(11 + n * 2, y, 16 + n * 2, 5 + n, ink);
          pair(13 + n * 2, y + 1, 11 + n * 2, 2 + n, fire[1]);
          pair(13 + n * 2, y + 1, 9 + n * 2, 1 + n, fire[3]);
          pair(14 + n * 2, y + 1, 6 + n, 1 + n, fire[5]);
        }
        plate(23, 9, 83, 19, ink);
        plate(24, 7, 80, 16, steel[4]);
        for (let i = 0; i < 8; i++) {
          const y = 28 + 4 * i + Math.round(i * i * .38);
          bar(y, 7 + i, 3 + (i >> 2), steel[1]);
          bar(y, 7 + i, 1, steel[6]);
        }
        // Belt links feed the left side of the receiver.
        for (let i = 0; i < 5; i++) {
          const x = -89 + i * 9, y = 88 - Math.round(Math.sqrt(i) * 6);
          box(x, y + 7, 11, 29, ink);
          box(x + 3, y, 4, 8, fire[2]);
          box(x + 2, y + 3, 6, 5, gold[2]);
          box(x + 1, y + 8, 8, 25, gold[2]);
          box(x + 2, y + 8, 2, 25, gold[4]);
          box(x + 1, y + 18, 9, 8, steel[2]);
          box(x + 1, y + 18, 8, 1, steel[5]);
          box(x + 1, y + 31, 8, 2, gold[4]);
        }
        box(-68, 84, 12, 27, ink);
        box(-67, 85, 9, 23, steel[3]);
        box(-67, 85, 9, 2, steel[5]);
        box(-67, 91, 9, 9, steel[2]);
        box(-67, 94, 9, 3, fire[3]);
      }

      function sights() {
        bar(0, 3, 8, ink);
        bar(1, 1, 4, fire[5]);
        bar(1, 1, 1, fire[7]);
        bar(5, 5, 4, ink);
        bar(6, 4, 1, steel[5]);
        if (type) {
          pair(10, 0, 4, 10, ink);
          pair(9, 1, 3, 8, steel[3]);
          pair(9, 1, 2, 1, steel[6]);
        }
        plate(63, 13, 78, 22, ink);
        pair(4, 58, 10, 9, ink);
        pair(5, 59, 8, 7, steel[4]);
        pair(6, 59, 6, 1, steel[7]);
        pair(7, 61, 4, 3, fire[3]);
        pair(8, 61, 2, 2, fire[6]);
        plate(66, 13, 75, 18, steel[3]);
        bar(66, 11, 1, steel[6]);
        bar(69, 9, 4, steel[1]);
      }

      function receiver() {
        const trim = type ? steel : gold;
        plate(81, 62, 139, 66, ink);
        plate(82, 60, 139, 63, steel[2]);
        facet(82, 55, 59, 139, 54, 62, fire[2]);
        facet(84, 56, 58, 139, 59, 61, fire[4]);
        plate(84, 55, 139, 55, steel[4]);
        plate(86, 54, 139, 54, steel[2]);
        // Two long cast side rails, with bevels and sunk fasteners.
        for (let i = 0; i < 2; i++) {
          const y = 87 + i * 39;
          pair(35, y, 18, 34, ink);
          pair(36, y + 1, 16, 31, steel[3]);
          pair(36, y + 1, 16, 2, steel[6]);
          pair(37, y + 4, 2, 27, steel[4]);
          pair(48, y + 5, 4, 27, steel[2]);
          bolt(44, y + 9);
        }
        for (let i = 0; i < 4; i++) {
          pair(39, 103 + i * 4, 9, 3, steel[1]);
          pair(39, 103 + i * 4, 9, 1, trim[3]);
        }
        // Nicks interrupt the long straight edges of the forged metal.
        box(-50, 88, 4, 1, steel[7]);
        box(-50, 89, 2, 1, steel[4]);
        box(37, 127, 5, 1, steel[7]);
        box(38, 128, 2, 1, steel[4]);
        pair(54, 99, 2, 1, steel[1]);
        pair(53, 100, 2, 1, steel[5]);
        plate(77, 21, 87, 35, ink);
        plate(87, 35, 139, 40, ink);
        plate(79, 21, 88, 33, trim[4]);
        plate(88, 33, 139, 38, trim[2]);
        plate(82, 19, 90, 31, trim[1]);
        plate(90, 31, 139, 35, trim[1]);
        plate(83, 18, 91, 29, steel[1]);
        plate(91, 29, 139, 32, steel[1]);
        plate(85, 18, 92, 27, steel[3]);
        plate(92, 27, 139, 30, steel[2]);
        bar(86, 14, 1, steel[5]);
        bolt(21, 96);
        bolt(23, 131);
        if (type) {
          bar(99, 16, 33, ink);
          for (let i = 0; i < 5; i++) {
            bar(101 + 6 * i, 13, 4, fire[2]);
            bar(101 + 6 * i, 10, 3, fire[4]);
            bar(101 + 6 * i, 8, 1, fire[6]);
          }
        } else {
          // Inlaid, glowing sigil on the back of the shotgun.
          facet(99, 0, 2, 113, 12, 16, ink);
          facet(113, 12, 16, 130, 0, 2, ink);
          facet(100, 0, 1, 113, 13, 15, gold[3]);
          facet(113, 13, 15, 128, 0, 1, gold[2]);
          facet(104, 17, 22, 113, 7, 10, fire[3]);
          facet(104, 18, 22, 113, 9, 10, fire[5]);
          plate(106, 1, 114, 7, fire[3]);
          plate(114, 7, 125, 1, fire[3]);
          plate(109, 1, 114, 4, fire[6]);
          plate(114, 4, 121, 1, fire[5]);
          bar(112, 1, 5, fire[7]);
        }
      }

      function plasmaCannon() {
        const glow = lit ? 7 : 5;
        // Exposed field coils between two swept-back emitter rails.
        plate(10, 17, 75, 36, ink);
        plate(11, 14, 72, 32, ion[2]);
        plate(11, 10, 72, 24, ion[lit ? 6 : 4]);
        plate(10, 3, 70, 8, ion[6]);
        for (let i = 0; i < 6; i++) {
          const y = 14 + i * 6 + Math.round(i * i * .45), r = 17 + i * 3;
          plate(y, r, y + 4, r + 3, ink);
          plate(y + 1, r - 1, y + 3, r + 1, ion[3]);
          bar(y + 1, r - 4, 2, ion[glow]);
          bar(y + 1, r - 9, 1, ion[7]);
        }
        facet(1, 13, 22, 15, 16, 32, ink);
        facet(15, 16, 32, 84, 31, 57, ink);
        facet(3, 15, 21, 18, 18, 30, steel[5]);
        facet(18, 18, 30, 78, 32, 53, steel[3]);
        facet(3, 15, 17, 77, 31, 36, ion[glow]);
        facet(5, 18, 20, 77, 37, 47, steel[6]);
        facet(13, 23, 27, 80, 44, 53, steel[2]);
        for (let i = 0; i < 3; i++) {
          const y = 22 + i * 10, x = 23 + i * 3;
          facet(y, x, x + 8, y + 5, x + 4, x + 10, steel[1]);
          pair(x + 3, y + 2, 5, 1, ion[5]);
        }
        // Interlocking shoulder armor with recessed cooling slots.
        facet(51, 33, 45, 68, 18, 58, ink);
        facet(68, 18, 58, 139, 24, 67, ink);
        facet(54, 34, 44, 70, 20, 56, steel[6]);
        facet(70, 20, 56, 139, 26, 64, steel[3]);
        facet(54, 38, 42, 68, 43, 51, steel[4]);
        facet(69, 45, 55, 139, 51, 63, steel[1]);
        facet(72, 49, 53, 139, 56, 60, ion[3]);
        facet(72, 49, 51, 139, 56, 58, ion[glow]);
        bolt(39, 72);
        for (let i = 0; i < 5; i++) {
          const y = 81 + i * 9;
          facet(y, 31, 46 + i, y + 6, 36, 47 + i, ink);
          pair(36, y + 2, 8 + i, 2, ion[4]);
        }
        // The lens and its retaining collar sit above the receiver.
        plate(67, 16, 92, 40, ink);
        plate(92, 40, 139, 43, ink);
        plate(70, 15, 93, 37, steel[5]);
        plate(93, 37, 139, 40, steel[2]);
        plate(73, 13, 93, 33, steel[1]);
        plate(93, 33, 139, 36, steel[1]);
        bolt(30, 92);
        bolt(32, 126);
        for (const [radius, color] of [[27,ink], [25,steel[4]], [23,ion[2]], [21,ion[glow]], [18,ion[2]], [16,ion[1]], [13,ion[0]]])
          disc(0, 104, radius, color);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4;
          disc(Math.round(20 * Math.cos(a)), 104 + Math.round(20 * Math.sin(a)), 2, steel[1]);
        }
        for (let i = 0; i < 12; i++) {
          box(1 - i, 93 + i, 6 + (i >> 1), 1, ion[6]);
          box(-1 - i, 104 + i, 11 - (i >> 1), 1, ion[glow]);
        }
      }

      function rocketLauncher() {
        // Curved muzzle flange, enamel tube and striped band share a projected cylinder.
        const ramp = [5,5,5,6,6,5,5,4,4,4,3,3,3,2,2,1,1,2,1];
        for (let y = 10; y < H; y++) {
          const r = Math.round(30 + .26 * y);
          for (let x = 0; x < r + 7; x++) {
            const u = Math.min(.998, (x + .5) / (r + 6));
            const d = y - Math.floor(r * .32 * (1 - Math.sqrt(1 - u * u)));
            const band = d < 26 ? d - 10 : d >= 66 && d < 80 ? d - 66 : d >= 122 ? d - 122 : -1;
            const w = r + (band >= 0 ? 6 : 0);
            if (d < 10 || x >= w) continue;
            const shade = ramp[Math.floor(x / w * ramp.length)];
            let color = olive[shade];
            if (band >= 0) {
              const bevel = band < 2 || band >= 12 ? -6 : band < 4 ? 1 : band < 10 ? -2 : -1;
              color = steel[Math.max(0, shade + bevel)];
              if (lit && d < 16) color = fire[shade];
            } else if (d >= 36 && d < 52) {
              color = d === 36 || d === 51 || (Math.floor(55 * Math.asin(u)) + d) % 19 < 9
                ? ink : gold[Math.min(5, Math.ceil(shade * .75))];
            } else if (d === 28 || d === 56 || d === 81 || d === 118) color = olive[shade - 1];
            if (x === w - 4 || x === w - 5) color = fire[2];
            if (x >= w - 2) color = ink;
            pair(x, y, 1, 1, color);
          }
        }
        // High front post and a side-mounted, amber-tinted optic.
        pair(33, 29, 7, 11, ink);
        pair(34, 30, 4, 8, steel[2]);
        pair(34, 30, 1, 6, steel[5]);
        pair(35, 34, 2, 2, ink);
        pair(9, 0, 5, 16, ink);
        pair(10, 1, 3, 11, steel[4]);
        pair(10, 1, 3, 2, gold[4]);
        bar(3, 2, 9, ink);
        bar(4, 1, 4, fire[5]);
        box(-51, 44, 25, 17, ink);
        box(-50, 46, 23, 9, steel[3]);
        box(-49, 46, 22, 2, steel[6]);
        box(-54, 17, 16, 10, ink);
        box(-53, 19, 14, 3, steel[3]);
        for (const [radius, color] of [[19,ink], [17,steel[4]], [15,steel[2]], [13,ink], [11,fire[1]], [9,fire[2]]])
          disc(-46, 40, radius, color);
        disc(-48, 37, 6, fire[3]);
        disc(-50, 35, 3, gold[5]);
        box(-56, 40, 21, 1, ink);
        box(-46, 30, 1, 21, ink);
        disc(-46, 40, 2, fire[6]);
        pair(39, 68, 15, 17, ink);
        pair(40, 69, 12, 13, olive[3]);
        pair(40, 69, 12, 2, olive[6]);
        bolt(46, 76);
        // Recessed fins and the high-explosive warning plate.
        facet(82, 28, 43, 120, 35, 52, olive[1]);
        for (let i = 0; i < 6; i++) {
          pair(29 + i, 83 + i * 6, 13, 4, ink);
          pair(29 + i, 83 + i * 6, 12, 1, olive[4]);
        }
        bar(81, 24, 39, ink);
        bar(82, 23, 37, olive[2]);
        bar(82, 23, 2, olive[6]);
        plate(85, 1, 116, 19, ink);
        plate(89, 1, 113, 15, gold[4]);
        bar(96, 2, 10, ink);
        bar(108, 2, 3, ink);
        bolt(18, 89);
        bolt(48, 132);
      }

      function flamethrower() {
        // Twin pressure lines run into the flame head.
        facet(13, 4, 16, 30, 8, 29, ink);
        facet(30, 8, 29, 85, 13, 51, ink);
        facet(15, 6, 15, 30, 10, 26, gold[2]);
        facet(30, 10, 26, 76, 15, 44, gold[2]);
        facet(18, 8, 10, 75, 19, 26, gold[4]);
        facet(19, 15, 17, 75, 34, 42, gold[1]);
        for (let i = 0; i < 4; i++) {
          const x = 6 + i, y = 22 + i * 11;
          pair(x, y, 16 + 4 * i, 5, ink);
          pair(x + 1, y + 1, 14 + 4 * i, 2, steel[4]);
          pair(x + 3, y + 1, 5, 1, steel[7]);
        }
        plate(7, 16, 18, 21, ink);
        plate(8, 14, 16, 18, lit ? fire[4] : steel[3]);
        for (let x = 0; x < 14; x += 5) pair(x, 11, 3, 4, ink);
        plate(6, 7, 15, 10, ink);
        bar(7, 6, 2, lit ? fire[6] : gold[4]);
        plate(15, 6, 80, 17, steel[1]);
        for (let i = 0; i < 9; i++) {
          const y = 20 + i * 4 + Math.round(i * i * .32);
          bar(y, 6 + i, 2, steel[4]);
          bar(y, 3 + i, 1, steel[6]);
        }
        // Twin red fuel cylinders with steel collars, straps and knurled caps.
        pair(36, 32, 18, 16, ink);
        pair(37, 34, 16, 10, gold[2]);
        for (let i = 0; i < 4; i++) pair(38 + i * 4, 34, 2, 7, gold[4]);
        for (let y = 42; y < H; y++) {
          const mid = Math.round(45 + (y - 42) * .135);
          const r = Math.round(12 + Math.min(8, (y - 42) * .66) + (y - 42) * .036);
          const strap = (y >= 63 && y <= 72) || (y >= 111 && y <= 124) || y < 48;
          const width = r + (strap ? 2 : 0);
          for (let i = 0; i < 2 * width; i++) {
            const s = Math.floor(i * 16 / (width * 2));
            const tone = [0,1,2,3,4,5,6,5,4,4,3,3,2,1,4,1][s];
            let color = (strap ? steel : enamel)[tone];
            if (y === 64 || y === 112 || y === 43) color = steel[Math.min(7, tone + 1)];
            if (y === 63 || y === 111 || y === 42 || i < 2 || i >= width * 2 - 2) color = ink;
            pair(mid - width + i, y, 1, 1, color);
          }
        }
        bolt(48, 68);
        bolt(56, 118);
        // White flame stencil.
        facet(80, 53, 54, 94, 46, 58, gold[5]);
        facet(88, 46, 47, 94, 44, 50, gold[5]);
        facet(86, 59, 60, 94, 55, 61, gold[5]);
        facet(94, 44, 61, 101, 48, 58, gold[5]);
        facet(91, 53, 54, 101, 50, 56, enamel[4]);
        plate(61, 16, 82, 36, ink);
        plate(82, 36, 139, 42, ink);
        plate(64, 15, 84, 34, steel[4]);
        plate(84, 34, 139, 39, steel[2]);
        facet(87, 30, 32, 139, 32, 37, gold[2]);
        bar(68, 13, 9, ink);
        bar(69, 12, 5, gold[3]);
        for (let i = 1; i < 12; i += 3) pair(i, 70, 1, 4, gold[1]);
        bar(69, 11, 1, gold[5]);
        bolt(26, 86);
        bolt(29, 130);
        // Brass pressure gauge. The needle swings into the red as the flame ignites.
        for (const [r, color] of [[26,ink], [24,gold[2]], [22,gold[4]], [20,ink], [17,"#ebdbb0"]])
          disc(0, 105, r, color);
        for (let j = -6; j <= 6; j++) {
          const a = j * .36;
          for (let r = 11 + (j % 2 ? 2 : 0); r <= 16; r++)
            box(Math.round(Math.sin(a) * r) - 1, 105 - Math.round(Math.cos(a) * r), 2, 2, j > 2 ? fire[2] : steel[1]);
        }
        for (let i = 0; i < 14; i++) box(lit ? i : Math.round(i * .35), 105 - (lit ? i >> 2 : i), 2, 2, fire[2]);
        disc(0, 105, 3, ink);
        bar(113, 5, 2, gold[1]);
      }

      grip();
      if (type === 2) return plasmaCannon();
      if (type === 3) return rocketLauncher();
      if (type === 4) return flamethrower();
      if (type) machineGun();
      else barrels();
      receiver();
      sights();
      if (lit) {
        // Firelight stays clipped to the weapon silhouette.
        plate(5, type ? 12 : 22, 7, type ? 12 : 23, fire[6]);
        pair(type ? 9 : 17, 8, 4, 1, fire[4]);
        pair(6, 59, 6, 1, fire[6]);
        bar(79, 21, 2, fire[5]);
        pair(35, 82, 24, 1, fire[4]);
      }
    });
  }

  function flash(frame, electric) {
    const palette = electric ? ion : fire;
    let seed = 4099 * (frame + 1);
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    return raster(152, 132, (box) => {
      const spokes = Array.from({length: 21}, () => random() ** 2 * 44 + 6);
      for (let x = -74; x < 74; x++) {
        for (let y = -86; y < 43; y++) {
          const theta = (Math.atan2(y, x) / (2 * Math.PI) + .5) * spokes.length;
          const a = Math.floor(theta);
          const ray = spokes[a % spokes.length] * (1 - Math.abs(theta - a - .5) * 2) ** 4;
          const r = Math.hypot(x, y) / ((21 + ray + random() * 4) * (1 - .5 * Math.sin(theta * 2 * Math.PI / spokes.length - Math.PI)));
          if (r < 1) box(x, y + 86, 1, 1, palette[r < .46 ? 7 : r < .63 ? 6 : r < .75 ? 5 : r < .9 ? 4 : 3]);
        }
      }
      for (let i = 0; i < 31; i++) {
        const x = Math.round(random() * 110 - 55), y = Math.round(random() * 91 + 6);
        box(x, y, 1 + (i % 2), 1 + (i % 3), palette[4 + (i % 3)]);
      }
      if (electric) {
        for (const side of [-1, 1]) {
          let y = 82, slope = 0;
          for (let x = 0; x < 69; x++) {
            if (x % 6 === 0) slope = Math.floor(random() * 5) - 2;
            y += slope;
            box(x * side, y - 2, 1, 6, ion[4]);
            box(x * side, y, 1, 2, ion[7]);
          }
        }
      }
    });
  }

  function pilot(frame) {
    return raster(20, 24, (box) => {
      const h = [17, 21, 19, 23][frame];
      for (let y = 0; y < h; y++) {
        const x = Math.round(Math.sin(y * .35 + frame) * 2 * y / h);
        const w = Math.round(4 * Math.sin((1 - y / h) * 2.3));
        box(x - w, 23 - y, w * 2 + 1, 1, y < 5 ? ion[4] : fire[4]);
        if (w > 1) box(x - w + 1, 23 - y, w * 2 - 1, 1, y < 5 ? ion[7] : fire[6]);
      }
    });
  }

  const kickStrength = [1, .46, .72, 1.35, .18];
  const flashLimit = [.66, .66, .64, .8, .22];
  const flashScale = [1.1, .8, 1.13, 1.5, .84];
  const muzzle = [8, 8, 10, 12, 8];

  // Seis tubos giram sob o freio de boca da metralhadora.
  const rotor = [];
  function tubes(frame) {
    return raster(W, H, box => {
      for(let y=9;y<=30;y++){
        const radius=8+y*.37;
        for(let x=-Math.floor(radius);x<radius;x++){
          const u=Math.asin((x+.5)/(radius+.5))*3/Math.PI+frame/12;
          const i=Math.floor((u-Math.floor(u))*12);
          box(x,y,1,1,steel[[0,1,3,6,5,4,4,3,2,1,2,0][i]]);
        }
      }
      for(const [y,r] of [[8,13],[25,21]]){
        box(-r,y,2*r,6,ink);
        box(1-r,y+1,2*r-2,3,steel[3]);
        box(3-r,y+1,r-2,1,steel[6]);
        for(let x=-r+2;x<r-1;x+=6)box(x,y+3,3,1,fire[4]);
      }
    });
  }
  window.drawWeapon = function (ctx, x, bottom, width, type = 0, recoil = 0, time = 0, moving = 0, serial = 0, state) {
    if (!Number.isInteger(type) || type < 0 || type >= kickStrength.length) type = 0;
    const kick = Math.max(0, Math.min(1, recoil));
    const bright = kick > flashLimit[type];
    const key = type * 2 + Number(bright);
    const gun = guns[key] || (guns[key] = paintGun(type, bright));
    const scale = width / W;
    const cx = Math.round(x + Math.sin(time * 8) * moving * 6 * scale);
    const bob = 1 + Math.sin(time * 2.6) + 4 * moving * Math.abs(Math.cos(time * 8));
    // Lift the muzzle first, then let it dip and settle. Keep the stock at the screen edge.
    const travel = kick * (21 - 32 * kick * kick) * kickStrength[type];
    const top = Math.round(bottom - (H - bob - travel) * scale);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (bright) {
      const frame = Math.floor(time * 55) & 3;
      const index = frame + (type === 2 ? 4 : 0);
      const burst = flares[index] || (flares[index] = flash(frame, type === 2));
      const size = flashScale[type] * (type === 4 ? .45 + .55 * kick : kick) * scale;
      for (const offset of type === 0 ? [-13, 13] : [0]) {
        ctx.drawImage(burst, Math.round(cx + offset * scale - 76 * size), Math.round(top + muzzle[type] * scale - 86 * size),
          Math.round(152 * size), Math.round(132 * size));
      }
    } else if (type === 4) {
      const frame = Math.floor(time * 18) & 3;
      const flame = pilots[frame] || (pilots[frame] = pilot(frame));
      ctx.drawImage(flame, Math.round(cx - 10 * scale), Math.round(top - 17 * scale),
        Math.round(20 * scale), Math.round(24 * scale));
    }
    const left=Math.round(cx-width/2), height=Math.max(Math.ceil(H*scale),Math.ceil(bottom-top))+1;
    ctx.drawImage(gun,left,top,Math.round(width),height);
    if(type===1){
      const spin=state?.spin||0;
      const frame=spin||kick?Math.floor(time*(spin>.65?126:61))%12:0;
      ctx.drawImage(rotor[frame]||(rotor[frame]=tubes(frame)),left,top,Math.round(width),height);
    }
    if(type===2&&state?.charge>0){
      const size=(.24+state.charge*.82)*scale;
      const frame=Math.floor(time*38)%4+4;
      const aura=flares[frame]||(flares[frame]=flash(frame-4,true));
      ctx.drawImage(aura,Math.round(cx-76*size),Math.round(top+9*scale-86*size),Math.round(152*size),Math.round(132*size));
    }
    ctx.restore();
  };
})();
