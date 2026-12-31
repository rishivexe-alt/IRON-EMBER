// Every creature and prop, drawn in code at pixel size and cached with a dark outline.
(function (QS) {
  'use strict';
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, OUT = '#160d14';
  class Pen {
    constructor(w, h) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.g = this.c.getContext('2d', { willReadFrequently: true }); this.w = w; this.h = h; }
    px(x, y, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), 1, 1); return this; }
    R(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); return this; }
    // Shaded ellipse: c = colour or [light, mid, dark].
    E(cx, cy, rx, ry, c, a) { const A = Array.isArray(c), ca = cos(a || 0), sa = sin(a || 0), m = Math.ceil(Math.max(rx, ry)) + 1; for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const X = Math.round(cx) + x, Y = Math.round(cy) + y, dx = X - cx, dy = Y - cy, u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry, d = u * u + v * v; if (d > 1.04) continue; const l = -dx / rx * 0.35 - dy / ry * 0.8; this.px(X, Y, A ? (l > 0.42 ? c[0] : l < -0.4 ? c[2] : c[1]) : c); } return this; }
    L(x0, y0, x1, y1, w, c) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1; this.g.fillStyle = c; for (let i = 0; i <= n; i++) { const k = i / n; this.g.fillRect(Math.round(x0 + (x1 - x0) * k - w / 2), Math.round(y0 + (y1 - y0) * k - w / 2), Math.max(1, Math.round(w)), Math.max(1, Math.round(w))); } return this; }
    P(pts, c) { const ys = pts.map((p) => p[1]), a = Math.floor(Math.min(...ys)), b = Math.ceil(Math.max(...ys)); this.g.fillStyle = c; for (let y = a; y <= b; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0)); } xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) this.g.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1); } return this; }
    outline(col) { const d = this.g.getImageData(0, 0, this.w, this.h), a = d.data, w = this.w, h = this.h, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 0, add = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) add.push(x, y); for (let i = 0; i < add.length; i += 2) this.px(add[i], add[i + 1], col || OUT); return this; }
  }
  const cache = new Map();
  // sprite(key, w, h, draw): canvas facing right, plus its mirror image and an all-white copy for hits.
  function sprite(key, w, h, draw, col) {
    let s = cache.get(key); if (s) return s; const p = new Pen(w, h); draw(p); p.outline(col); const mk = (f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
    s = { r: p.c, l: mk((g) => { g.translate(w, 0); g.scale(-1, 1); g.drawImage(p.c, 0, 0); }), w, h }; const white = (q) => mk((g) => { g.drawImage(q, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }); s.R = white(s.r); s.L = white(s.l); cache.set(key, s); return s;
  }

  // ----- Wick, a sprite made of living flame ----------------------------------------------------------------
  const GLOW = ['#ffe6a8', '#ff9270', '#dc4a70'], DEEP = '#a82f60', COAL = '#33233c', COAL2 = '#5b4462', SASH = '#2fb8a6', SASH2 = '#1b7c7c';
  // Pose: hips above the ground, chest and head offsets from the hips, boots and gloves (x, height), sash tail.
  function pose(anim, i) {
    const f = i / 6 * PI * 2, w = sin(f); switch (anim) {
      case 'run': { const c = cos(f); return { hip: 9.5 + Math.abs(c), ch: [2.5, 6], hd: [4.5, 13], feet: [[w * 8, Math.max(0, c) * 5], [-w * 8, Math.max(0, -c) * 5]], hands: [[-w * 8 + 3, 13], [w * 8 + 2, 13]], tail: [-9, 2 + w] }; }
      case 'jump': return { hip: 11, ch: [1, 6], hd: [2, 13], feet: [[5, 8], [-5, 0]], hands: [[11, 21], [-8, 12]], tail: [-7, -4 + w] }; case 'fall': return { hip: 12, ch: [0, 6], hd: [1, 13], feet: [[5, 4], [-4, 6]], hands: [[10, 22], [-10, 21]], tail: [-6, 7 + w] };
      case 'dash': return { hip: 12, ch: [6, 2], hd: [12, 5], feet: [[-10, 11], [-13, 7]], hands: [[-1, 9], [2, 19]], tail: [-11, 3 + w] }; case 'wall': return { hip: 11, ch: [0, 6], hd: [0, 13], feet: [[6, 4], [6, 10]], hands: [[8, 25], [8, 13]], tail: [-7, -3 + w] };
      case 'hurt': return { hip: 10, ch: [-3, 5], hd: [-6, 11], feet: [[7, 5], [3, 0]], hands: [[6, 20], [-10, 9]], tail: [7, 3], shut: 1 }; case 'sit': return { hip: 6, ch: [0, 6], hd: [0, 13 + w * 0.4], feet: [[6, 0], [-5, 0]], hands: [[5, 8], [-4, 7]], tail: [-7, -4], shut: 1 };
      default: return { hip: 9, ch: [0, 6 + w * 0.4], hd: [0.5, 13 + w * 0.6], feet: [[4, 0], [-3, 0]], hands: [[7, 9 + w * 0.5], [-6, 9 - w * 0.5]], tail: [-8, -2 + w], shut: i === 5 };
    }
  }
  QS.hero = (anim, i) => sprite('hero' + anim + i, 48, 40, (p) => {
    const q = pose(anim, i), X = 23, G = 36, hx = X, hy = G - q.hip, cx = hx + q.ch[0], cy = hy - q.ch[1], x = hx + q.hd[0], y = hy - q.hd[1], fl = [0, 1, 2, 1, 0, -1][i];
    const limb = (ax, ay, bx, by, bend, w, col) => { const kx = (ax + bx) / 2 + bend, ky = (ay + by) / 2; p.L(ax, ay, kx, ky, w, col).L(kx, ky, bx, by, w - 0.6, col); };
    const leg = (k, col, boot) => { const [fx, h] = q.feet[k]; limb(hx + (k ? -1 : 1), hy, X + fx, G - h - 3, 1.5, 3.4, col); p.R(X + fx - 2, G - h - 4, 4, 4, boot).R(X + fx - 1, G - h - 2, 5, 2, boot); }, arm = (k, col, glove) => { const [ax, h] = q.hands[k]; limb(cx + (k ? -2 : 2), cy - 1, X + ax, G - h, -1, 2.8, col); p.E(X + ax, G - h, 2.4, 2.4, glove); };
    p.L(hx, hy - 1, hx + q.tail[0] * 0.5, hy - 1 - q.tail[1] * 0.3, 2.6, SASH2).L(hx + q.tail[0] * 0.5, hy - 1 - q.tail[1] * 0.3, hx + q.tail[0], hy - q.tail[1], 2, SASH);
    arm(1, DEEP, COAL); leg(1, DEEP, COAL);
    // Tapered body with a bright core, tied at the waist.
    const dx = cx - hx, dy = cy - hy, n = Math.hypot(dx, dy) || 1, ux = -dy / n, uy = dx / n; p.P([[cx + ux * 4.6, cy + uy * 4.6 - 2], [cx - ux * 4.6, cy - uy * 4.6 - 2], [hx - ux * 2.8, hy - uy * 2.8 + 1], [hx + ux * 2.8, hy + uy * 2.8 + 1]], GLOW[1]).E(cx, cy, 4.6, 3.6, GLOW).E((cx + hx) / 2 + 0.5, (cy + hy) / 2, 1.6, 2.4, GLOW[0]); p.E(hx, hy - 0.5, 3.4, 1.6, SASH); leg(0, GLOW[1], COAL2);
    // Teardrop head: a round face under licking points of flame.
    // Every lick sweeps back from the brow, so it reads as one blaze.
    const d = anim === 'dash', lick = (x0, x1, tx, ty, c) => p.P([[x + x0, y + (d ? 1 : 0)], [x + tx + (d ? -5 : 0) + fl * 0.6, y + (d ? ty * 0.4 : ty)], [x + x1, y - 4]], c); lick(-6, 0, -10, -4, GLOW[2]); lick(-6, 2, -8, -9, GLOW[2]); lick(-5, 5, -4, -12, GLOW[1]); lick(-3, 3, -4, -8, GLOW[0]); p.E(x, y, 6, 5.4, GLOW).E(x + 1.5, y + 0.6, 4, 3.4, GLOW[0]);
    if (q.shut) p.R(x + 1, y + 1, 2, 1, COAL).R(x + 4, y + 1, 2, 1, COAL); else p.R(x + 1, y - 1, 2, 3, COAL).R(x + 4, y - 1, 2, 3, COAL).px(x + 2, y - 1, '#ffffff').px(x + 5, y - 1, '#ffffff'); p.R(x + 3, y + 3, 2, 1, DEEP);
    arm(0, GLOW[1], COAL2);
  }, '#2a1024');
  QS.HERO_FRAMES = { idle: 6, run: 6, jump: 6, fall: 6, dash: 6, wall: 6, hurt: 6, sit: 6 };

  // ----- creatures -------------------------------------------------------------------------------------
  const FOE = {
    soot: (i) => sprite('soot' + i, 30, 26, (p) => { const b = i & 1, y = 13 + b, S = ['#5a5266', '#38323f', '#211c28']; for (const [x, k] of [[-5, i], [5, i + 2]]) p.L(15 + x * 0.7, y + 6, 15 + x + sin(k * PI / 2) * 2, 23, 2, '#38323f').R(14 + x + sin(k * PI / 2) * 2, 23, 4, 1, '#38323f'); p.E(15, y, 8.5, 7.6, S); for (let a = 0; a < 12; a++) p.L(15 + cos(a * 0.524) * 7, y + sin(a * 0.524) * 6.4, 15 + cos(a * 0.524 + 0.2) * (9.6 + (a + i) % 2), y + sin(a * 0.524 + 0.2) * (8.4 + (a + i) % 2), 1.4, a > 6 ? '#5a5266' : '#2b2632'); p.E(17, y - 1, 2.6, 3, '#ffd76a').E(22, y - 1, 1.8, 2.7, '#ffd76a').R(17, y - 1, 2, 3, '#38160c').R(22, y - 1, 1, 3, '#38160c'); }),
    moth: (i) => sprite('moth' + i, 40, 34, (p) => { const f = [1, 0.55, 0.1, 0.55][i], y = 19, w = (s, c) => { p.P([[20, y - 2], [20 + s * 15, y - 15 * f + 2], [20 + s * 17, y - 5 * f + 4], [20 + s * 4, y + 3]], c[0]); p.P([[20, y], [20 + s * 12, y + 8 * (1.2 - f)], [20 + s * 4, y + 9]], c[1]); p.E(20 + s * 11, y - 8 * f + 3, 2.4, 2.4, c[2]); }; w(-1, ['#8d83b8', '#6b6296', '#ffd76a']); w(1, ['#b6aede', '#8d83b8', '#ffd76a']); p.E(20, y + 2, 3.4, 7, ['#f2ecff', '#cfc7e8', '#8d83b8']).E(21, y - 5, 3.6, 3.2, ['#f2ecff', '#cfc7e8', '#8d83b8']).L(20, y - 8, 16, y - 13, 1, '#cfc7e8').L(22, y - 8, 27, y - 13, 1, '#cfc7e8').R(22, y - 6, 2, 2, '#241018'); }),
    urchin: (i) => sprite('urch' + i, 34, 30, (p) => { const a0 = i * 0.196; for (let k = 0; k < 10; k++) { const a = a0 + k * PI / 5; p.P([[17 + cos(a - 0.3) * 7, 17 + sin(a - 0.3) * 7], [17 + cos(a) * 13, 17 + sin(a) * 12.4], [17 + cos(a + 0.3) * 7, 17 + sin(a + 0.3) * 7]], sin(a) < 0 ? '#c9d2dc' : '#77828f'); } p.E(17, 17, 7.8, 7.8, ['#9aa6b4', '#5e6874', '#353c47']); p.E(18, 16, 3.4, 2.4, '#1a1016').R(18, 15, 2, 3, '#ff5a4a'); }),
    kettle: (i) => sprite('kett' + i, 40, 36, (p) => { const sq = i ? 2 : 0, y = 21 + sq * 0.6, C = ['#ffb47a', '#c96f3f', '#7d3a24']; p.L(13, 30, 11, 33, 2.6, '#4a2a22').L(25, 30, 27, 33, 2.6, '#4a2a22'); p.L(28, y, 34, y - 8, 4, C[1]).R(33, y - 11, 4, 3, C[0]); p.E(19, y, 11 + sq * 0.5, 9.6 - sq * 0.6, C); p.R(12, y - 10 + sq * 0.6, 14, 2, C[2]).E(19, y - 11 + sq * 0.3 - (i ? 2 : 0), 5, 2.2, C[0]).R(18, y - 15 - (i ? 2 : 0), 3, 3, '#4a2a22'); p.L(9, y - 5, 6, y - 11, 2, '#4a2a22').L(6, y - 11, 14, y - 15, 2, '#4a2a22'); p.R(20, y - 4, 3, 4, '#fff3d6').R(26, y - 4, 2, 4, '#fff3d6').R(21, y - 3, 2, 2, '#1a1016').R(26, y - 3, 2, 2, '#1a1016').L(20, y - 6, 23, y - 5, 1, '#4a1c14').L(28, y - 6, 26, y - 5, 1, '#4a1c14').R(22, y + 2, 4, i ? 3 : 1, '#4a1c14'); }),
    ram: (i) => sprite('ram' + i, 46, 38, (p) => { const run = i < 4, y = 21, C = ['#ffe08a', '#cf9c3c', '#845a20']; [[-8, 0], [-5, 2], [7, 1], [10, 3]].forEach(([x, o]) => { const k = run ? sin((i + o) * PI / 2) * 3 : 0; p.L(22 + x, y + 5, 22 + x + k, 33, 3, o > 1 ? '#5a3c18' : '#845a20').R(21 + x + k, 33, 4, 2, '#3a2a1c'); }); p.E(20, y, 13, 8.6, C); for (let k = 0; k < 4; k++) p.R(10 + k * 6, y - 4, 2, 2, '#845a20').R(12 + k * 5, y + 3, 2, 2, '#845a20'); p.R(17, y - 13, 2, 5, '#77828f').E(15, y - 15, 2.4, 2.4, '#c9d2dc').E(21, y - 15, 2.4, 2.4, '#c9d2dc'); const hy = i === 5 ? y + 4 : y - 2; p.E(33, hy, 6.4, 6, C).R(36, hy + 1, 5, 4, C[1]).E(31, hy - 2, 5, 5, ['#e8edf2', '#a7b2bf', '#66707e']).E(31, hy - 2, 2.2, 2.2, '#4a525e').L(31, hy + 3, 36, hy + 5, 2.4, '#a7b2bf').R(36, hy - 2, 2, 2, i === 6 ? '#ffffff' : '#c22a1a'); }),
  };
  QS.foeSprite = (k, i) => FOE[k](i);

  // ----- keepers -----------------------------------------------------------------------------------------
  const BOSS = {
    stag: (st, i) => sprite('stag' + st + i, 112, 100, (p) => {
      const y = 64, C = ['#8a9a5a', '#5d6b3c', '#333f28'], W = ['#b98a5a', '#7d5636', '#452c22'], low = st === 'paw' || st === 'charge' ? 10 : st === 'dazed' ? 16 : 0; [[-22, 0], [-16, 2], [14, 1], [20, 3]].forEach(([x, o]) => { const k = st === 'charge' ? sin((i + o) * PI / 2) * 9 : st === 'leap' ? (x < 0 ? -8 : 8) : st === 'paw' && o === 1 ? (i & 1) * 7 : 0; p.L(52 + x, y + 8, 52 + x + k * 0.4, y + 20, 7, o > 1 ? W[2] : W[1]).L(52 + x + k * 0.4, y + 20, 52 + x + k, 93, 5, o > 1 ? W[2] : W[1]).R(49 + x + k, 93, 8, 4, '#1f1720'); });
      p.E(50, y, 27, 15, W); p.E(44, y - 9, 22, 8, C); for (let k = 0; k < 9; k++) p.P([[26 + k * 5, y - 10], [27 + k * 5, y - 20 - (k % 3) * 3], [31 + k * 5, y - 10]], k % 2 ? C[0] : C[1]); const hx = 84, hy = y - 14 + low; p.L(70, y - 4, hx - 4, hy, 13, W[1]).E(hx, hy, 10, 8, W).P([[hx + 2, hy - 4], [hx + 18, hy + 3], [hx + 17, hy + 9], [hx, hy + 7]], W[1]).R(hx + 15, hy + 3, 4, 4, '#1f1720');
      const tilt = low * 0.05; for (const [s, c] of [[-1, W[2]], [1, '#d8c29a']]) { const A = (x, yy) => { const X = x * cos(tilt) - yy * sin(tilt), Y = x * sin(tilt) + yy * cos(tilt); return [hx + s * 2 + X, hy - 6 + Y]; }, l = (a, b, w) => p.L(...A(...a), ...A(...b), w, c); l([0, 0], [-6 + s * 3, -14], 4); l([-6 + s * 3, -14], [-2 + s * 8, -30], 3); l([-6 + s * 3, -14], [10 + s * 4, -20], 3); l([-3 + s * 5, -22], [-14 + s * 4, -32], 2.4); l([10 + s * 4, -20], [16 + s * 3, -30], 2); }
      if (st === 'dazed') p.L(hx + 3, hy - 3, hx + 8, hy + 2, 1.6, '#1f1720').L(hx + 8, hy - 3, hx + 3, hy + 2, 1.6, '#1f1720'); else p.R(hx + 4, hy - 3, 5, 4, '#ffcf4a').R(hx + 6, hy - 3, 2, 4, '#5a1c10');
    }),
    owl: (st, i) => sprite('owl' + st + i, 124, 92, (p) => {
      const F = ['#f4fbff', '#b4d6ea', '#6a93b8'], X = 62, y = st === 'dazed' ? 60 : 46, up = st === 'dazed' ? -0.5 : st === 'dive' || st === 'hang' ? 1.25 : [0.9, 0.3, -0.35, 0.3][i & 3];
      for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) { const a = up - k * 0.2, L = 47 - k * 4.4; p.P([[X + s * 12, y - 8 + k * 3], [X + s * (12 + cos(a) * L), y - sin(a) * L + k * 3], [X + s * (10 + cos(a) * L * 0.9), y - sin(a) * L * 0.8 + 9 + k * 3], [X + s * 12, y + 3 + k * 3]], k % 2 ? F[1] : F[0]); } p.L(X + s * 7, y + 18, X + s * 8, y + 27, 4, '#e0a94a').L(X + s * 8, y + 27, X + s * 13, y + 29, 2.4, '#e0a94a').L(X + s * 8, y + 27, X + s * 3, y + 29, 2.4, '#e0a94a'); }
      p.E(X, y + 4, 18, 19, F); for (let r = 0; r < 4; r++) for (let c = -2; c <= 2; c++) p.L(X + c * 6 + (r % 2) * 3 - 2, y + r * 5, X + c * 6 + (r % 2) * 3 + 1, y + 2 + r * 5, 1.4, F[2]); p.E(X, y - 14, 17, 13, F); p.P([[X - 16, y - 18], [X - 20, y - 33], [X - 6, y - 24]], F[1]).P([[X + 16, y - 18], [X + 20, y - 33], [X + 6, y - 24]], F[1]);
      for (const s of [-1, 1]) { p.E(X + s * 7, y - 14, 6.6, 6.6, '#30506e').E(X + s * 7, y - 14, 5, 5, st === 'dazed' ? '#8fb4cc' : '#ffd76a').R(X + s * 7 - 1, y - 16, 3, 5, '#14202e').L(X + s * 14, y - 23, X + s * 2, y - 18, 2, F[2]); } p.P([[X - 3, y - 11], [X + 3, y - 11], [X, y - 3]], '#e0a94a');
    }),
    clock: (st, i) => sprite('clock' + st + i, 84, 96, (p) => {
      const X = 42, W = ['#a86a3c', '#74402a', '#42222a'], Bz = ['#ffe9a0', '#d8a440', '#8a5c22'], op = st === 'wind'; for (const s of [-1, 1]) { p.L(X + s * 12, 84, X + s * (13 + (st === 'hop' ? 3 : 0)), 91, 6, W[2]).R(X + s * 13 - 5, 90, 10, 4, Bz[1]); p.L(X + s * 20, 48, X + s * (op ? 28 : 31), op ? 66 : 52 - i * 3, 4, W[2]).E(X + s * (op ? 28 : 31), op ? 68 : 50 - i * 3, 4, 4, Bz); }
      p.R(X - 18, 34, 36, 52, W[1]).R(X - 18, 34, 4, 52, W[0]).R(X + 14, 34, 4, 52, W[2]).R(X - 21, 83, 42, 5, W[0]).R(X - 21, 33, 42, 4, W[0]); p.R(X - 10, 42, 20, 38, op ? '#ffb13d' : '#2a1720'); if (op) { p.R(X - 8, 44, 16, 34, '#fff1b8').E(X, 60, 6, 6, ['#fff', '#ff8a2b', '#c2391a']); p.R(X - 24, 42, 13, 38, W[0]).R(X - 22, 44, 9, 34, W[2]); } else { const a = sin(i * PI / 2) * 0.35; p.L(X, 43, X + sin(a) * 26, 43 + cos(a) * 26, 1.6, Bz[1]).E(X + sin(a) * 27, 43 + cos(a) * 27, 4.4, 4.4, Bz); }
      p.P([[X - 20, 33], [X, 6], [X + 20, 33]], W[0]).E(X, 7, 3, 3, Bz).E(X, 24, 15, 13.5, Bz).E(X, 24, 12, 11, '#fff3d6'); for (let k = 0; k < 12; k++) p.px(X + cos(k * PI / 6) * 10, 24 + sin(k * PI / 6) * 9, '#5a3420'); const h = i * 0.8; p.L(X, 25, X + cos(h) * 7, 25 + sin(h) * 6, 1.4, '#241018'); p.R(X - 6, 20, 3, 4, '#241018').R(X + 4, 20, 3, 4, '#241018').L(X - 8, 17, X - 3, 19, 1.4, '#5a3420').L(X + 8, 17, X + 3, 19, 1.4, '#5a3420').L(X - 6, 30, X, 29, 2, '#8a929c').L(X, 29, X + 6, 30, 2, '#8a929c');
    }),
    king: (st, i) => sprite('king' + st, 76, 62, (p) => {
      const hot = st !== 'cool', S = hot ? ['#8a5a50', '#5a343a', '#331f28'] : ['#9a94a0', '#67616f', '#3d3946'], M = hot ? '#ff8a2b' : '#c2553a'; p.R(24, 0, 28, 22, S[1]).R(24, 0, 6, 22, S[0]); for (let k = 0; k < 4; k++) p.E(16 + k * 15, 44, 9, 13, S); p.E(38, 28, 31, 17, S); p.E(66, 36, 8, 10, S); for (const [a, b, c, d] of [[14, 20, 22, 30], [22, 30, 18, 40], [36, 16, 40, 28], [40, 28, 34, 38], [54, 20, 58, 32], [30, 4, 36, 14], [46, 2, 42, 16]]) p.L(a, b, c, d, 2, M); if (hot) for (let k = 0; k < 4; k++) p.R(13 + k * 15, 50, 6, 3, '#ffd76a');
    }),
  };
  QS.bossSprite = (k, st, i) => BOSS[k](st, i);
  // The Slag King's face, looming behind his arena.
  QS.kingHead = () => sprite('khead', 190, 150, (p) => { const S = ['#6e4650', '#472a36', '#2a1a26']; p.E(95, 90, 72, 60, S); for (const s of [-1, 1]) { p.P([[95 + s * 40, 50], [95 + s * 80, 6], [95 + s * 66, 66]], S[0]); p.P([[95 + s * 12, 74], [95 + s * 52, 58], [95 + s * 48, 86], [95 + s * 18, 90]], '#ff8a2b').P([[95 + s * 20, 78], [95 + s * 44, 68], [95 + s * 42, 82], [95 + s * 24, 86]], '#ffe27a'); } p.P([[42, 108], [148, 108], [136, 134], [54, 134]], '#ff5a1f').P([[52, 113], [138, 113], [130, 129], [60, 129]], '#ffd23f'); for (let k = 0; k < 8; k++) p.P([[48 + k * 13, 107], [60 + k * 13, 107], [54 + k * 13, 121]], S[1]).P([[52 + k * 11, 135], [62 + k * 11, 135], [57 + k * 11, 123]], S[1]); for (const [a, b, c, d] of [[70, 38, 80, 52], [80, 52, 74, 64], [116, 36, 108, 50], [30, 84, 40, 96], [156, 80, 150, 96]]) p.L(a, b, c, d, 3, '#ff7a2a'); });

  // ----- props ----------------------------------------------------------------------------------------------
  QS.prop = {
    spark: (i) => sprite('spk' + i, 14, 14, (p) => { const w = [4, 3, 1.5, 3][i]; p.P([[7, 1.5], [7 + w, 7], [7, 12.5], [7 - w, 7]], '#ffc23d').P([[7, 3.5], [7 + w * 0.5, 7], [7, 10.5], [7 - w * 0.5, 7]], '#fff3c4'); }, '#8a3a12'),
    rune: (i) => sprite('rune' + i, 26, 26, (p) => { const w = [10, 8, 4, 8][i]; p.P([[13 - w * 0.6, 3], [13 + w * 0.6, 3], [13 + w, 9], [13 + w, 17], [13 + w * 0.6, 23], [13 - w * 0.6, 23], [13 - w, 17], [13 - w, 9]], '#6b7b8c').P([[13 - w * 0.4, 5], [13 + w * 0.4, 5], [13 + w * 0.7, 10], [13 + w * 0.7, 16], [13 + w * 0.4, 21], [13 - w * 0.4, 21], [13 - w * 0.7, 16], [13 - w * 0.7, 10]], '#3c4858'); p.L(13, 7, 13, 19, 1.6, '#7df0ff').L(13, 10, 13 + w * 0.45, 7, 1.4, '#7df0ff').L(13, 15, 13 - w * 0.45, 12, 1.4, '#7df0ff'); }),
    lamp: (on) => sprite('lamp' + on, 24, 30, (p) => { p.L(12, 1, 12, 5, 1.4, '#8a929c').R(7, 5, 10, 3, '#c98a3a').R(6, 23, 12, 3, '#c98a3a').R(7, 8, 10, 15, on ? '#ffd76a' : '#3a4250').R(9, 10, 6, 11, on ? '#fff6d0' : '#4c5666').R(6, 8, 1, 15, '#8a5a22').R(17, 8, 1, 15, '#8a5a22'); }),
    heart: () => sprite('heart', 20, 22, (p) => { p.P([[10, 1], [16, 9], [16, 14], [12, 19], [8, 19], [4, 14], [4, 9], [8, 8]], '#ff6a2a').P([[10, 7], [13, 12], [12, 17], [8, 17], [7, 12]], '#ffe08a'); }),
    bellows: (t) => sprite('bell' + (t > 10 ? 2 : t > 4 ? 1 : 0), 40, 28, (p) => { const u = t > 10 ? 6 : t > 4 ? 2 : 0, y = 13 - u; p.R(5, 23, 30, 4, '#7d5636').R(5, 23, 30, 1, '#b98a5a'); for (let k = 0; k < 3; k++) p.R(8 + (k % 2) * 2, y + 4 + k * (3 + u * 0.4), 24 - (k % 2) * 4, 3 + u * 0.3, k % 2 ? '#7a2a1c' : '#b8452a'); p.R(4, y, 32, 4, '#b98a5a').R(4, y, 32, 1, '#e8c08a').R(17, y - 2, 6, 2, '#c9d2dc'); }),
    brazier: () => sprite('braz', 34, 34, (p) => { p.L(17, 20, 9, 32, 2.4, '#5e6874').L(17, 20, 25, 32, 2.4, '#5e6874').R(12, 26, 11, 2, '#9aa6b4').P([[5, 11], [29, 11], [23, 21], [11, 21]], '#5e6874').R(4, 9, 26, 3, '#9aa6b4').R(9, 14, 3, 2, '#9aa6b4'); }),
    forge: () => sprite('forge', 80, 70, (p) => { p.R(12, 22, 56, 46, '#5a4650').R(8, 64, 64, 5, '#3d3040').R(8, 18, 64, 6, '#7a6470').R(26, 2, 28, 18, '#4a3a46').R(23, 1, 34, 4, '#7a6470'); for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) p.R(14 + c * 9 + (r % 2) * 4, 26 + r * 8, 7, 1, '#7a6470'); p.E(40, 50, 17, 15, '#160d14').R(23, 50, 34, 14, '#160d14'); for (let a = 0; a <= 8; a++) { const k = PI + a * PI / 8; p.R(38 + cos(k) * 19, 48 + sin(k) * 17, 5, 5, a % 2 ? '#9a8490' : '#7a6470'); } p.R(62, 40, 12, 3, '#9aa6b4').R(66, 43, 4, 22, '#5e6874'); }),
    saw: (r, i) => sprite('saw' + r + i, r * 2 + 12, r * 2 + 12, (p) => { const c = r + 6; for (let k = 0; k < 9; k++) { const a = k * PI * 2 / 9 + i * 0.175; p.P([[c + cos(a - 0.2) * (r - 2), c + sin(a - 0.2) * (r - 2)], [c + cos(a - 0.1) * (r + 4), c + sin(a - 0.1) * (r + 4)], [c + cos(a + 0.12) * (r + 4), c + sin(a + 0.12) * (r + 4)], [c + cos(a + 0.24) * (r - 2), c + sin(a + 0.24) * (r - 2)]], '#d8a440'); } p.E(c, c, r - 1, r - 1, ['#ffe08a', '#cf9c3c', '#845a20']).E(c, c, r * 0.5, r * 0.5, '#4a3218'); for (let k = 0; k < 3; k++) { const a = k * PI * 2 / 3 + i * 0.175; p.L(c, c, c + cos(a) * r * 0.7, c + sin(a) * r * 0.7, 3, '#cf9c3c'); } p.E(c, c, 3, 3, '#fff3d6'); }),
    icicle: () => sprite('icic', 18, 26, (p) => { p.P([[2, 1], [16, 1], [11, 13], [9, 24], [7, 13]], '#8fc6e6').P([[4, 1], [9, 1], [9, 18]], '#e8faff'); }, '#2c4a6a'),
    gear: (i) => sprite('gear' + i, 28, 28, (p) => { for (let k = 0; k < 8; k++) { const a = k * PI / 4 + i * 0.2; p.L(14, 14, 14 + cos(a) * 11, 14 + sin(a) * 11, 4, '#a7b2bf'); } p.E(14, 14, 8.6, 8.6, ['#e8edf2', '#a7b2bf', '#66707e']).E(14, 14, 3.4, 3.4, '#353c47'); }),
    jet: () => sprite('jet', 24, 12, (p) => { p.R(3, 5, 18, 6, '#5e6874').R(3, 5, 18, 1, '#9aa6b4').R(7, 2, 10, 4, '#353c47'); }),
    sign: () => sprite('sign', 30, 32, (p) => { p.R(13, 14, 4, 17, '#7d5636').R(3, 3, 24, 14, '#b98a5a').R(3, 3, 24, 2, '#e8c08a').R(3, 15, 24, 2, '#7d5636').L(9, 12, 14, 7, 1.4, '#452c22').L(14, 7, 20, 7, 1.4, '#452c22').L(20, 7, 18, 11, 1.4, '#452c22'); }),
  };
  QS.Pen = Pen; QS.sprite = sprite;

  // ----- 5x7 lettering, used for pop-ups in the picture --------------------------------------------------------
  const GLYPHS = { ' ': '0000000000', '!': '00005F0000', '&': '3649562050', "'": '0008070300', '+': '08083E0808', '-': '0808080808', '.': '0060600000', '/': '2010080402', ':': '0000140000',
    0: '3E5149453E', 1: '00427F4000', 2: '7249494946', 3: '2141494D33', 4: '1814127F10', 5: '2745454539', 6: '3C4A494931', 7: '4121110907', 8: '3649494936', 9: '464949291E',
    A: '7C1211127C', B: '7F49494936', C: '3E41414122', D: '7F4141413E', E: '7F49494941', F: '7F09090901', G: '3E41415173', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F021C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '2649494932', T: '03017F0103', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0304780403', Z: '6159494D43' };
  QS.textWidth = (s, k) => s.length * 7 * (k || 1) - (k || 1);
  QS.pixText = function (g, s, x, y, color, k, sy) {          // bold: each column doubled
    k = k || 1; sy = sy || k; g.fillStyle = color; s = String(s).toUpperCase();
    for (let i = 0; i < s.length; i++) {
      const h = GLYPHS[s[i]] || GLYPHS[' '];
      let prev = 0;
      for (let c = 0; c <= 5; c++) {
        const v = c < 5 ? parseInt(h.substr(c * 2, 2), 16) : 0, m = v | prev; prev = v;
        for (let r = 0; r < 7; r++) if (m >> r & 1) g.fillRect(x + (i * 7 + c) * k, y + r * sy, k, sy);
      }
    }
  };
})(globalThis.QS);
