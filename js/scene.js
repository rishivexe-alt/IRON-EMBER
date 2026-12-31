// The four worlds: terrain, parallax backdrops and coloured light.
(function (QS) {
  'use strict';
  const { TS, T, clamp } = QS, { H } = QS.VIEW, BW = 960;
  const mix = (a, b, k) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.substr(i, 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const LOOKS = [
    { sky: ['#2b1b46', '#7a2f58', '#e0693f', '#ffc46a'], far: ['#8a3a55', '#5e2850', '#3a1b3e'], rock: ['#6e4a3a', '#4e3130', '#2c1b26'], cap: ['#f0983a', '#c2542a', '#7d2e24'], edge: '#1c1019', amb: '#d8b8c0', grade: { tint: [1.04, 0.99, 0.95], lift: [0.012, 0, 0.012], sat: 1.12, con: 1.05, glow: 0.8 } },
    { sky: ['#071330', '#123a63', '#2f7d96', '#a6e4dc'], far: ['#2f6286', '#1f4468', '#122a48'], rock: ['#4c6f94', '#304c70', '#182a48'], cap: ['#ffffff', '#cfeaf6', '#86b8d8'], edge: '#0c162a', amb: '#b4c8e6', grade: { tint: [0.96, 1.0, 1.05], lift: [0, 0.008, 0.02], sat: 1.05, con: 1.05, glow: 0.85 } },
    { sky: ['#33224a', '#8a4452', '#e09a52', '#ffe9a8'], far: ['#a86a4c', '#7a4646', '#4a2c3e'], rock: ['#8a6a4c', '#634638', '#38262e'], cap: ['#ffe08a', '#cf9c3c', '#7d5626'], edge: '#1e131c', amb: '#e2cdb8', grade: { tint: [1.04, 1.0, 0.94], lift: [0.012, 0.006, 0], sat: 1.06, con: 1.05, glow: 0.8 } },
    { sky: ['#0d0812', '#260e1c', '#5c1a1e', '#c23f1c'], far: ['#4a1c24', '#33141f', '#1c0d18'], rock: ['#5a525e', '#3c3543', '#211b28'], cap: ['#a59aa8', '#6e6674', '#443c4a'], edge: '#0c0810', amb: '#8f7684', grade: { tint: [1.04, 0.97, 0.95], lift: [0.012, 0, 0.006], sat: 1.12, con: 1.07, glow: 1.0 } }];

  class Scene {
    constructor(stage) { this.s = stage; this.d = stage.def; this.k = this.d.world; this.L = LOOKS[this.k]; this.look = this.L.grade; this.amb = this.d.dark ? mix(this.L.amb, '#1c1a3a', 0.66) : this.L.amb; this.chunks = new Map(); this.bg = BACK[this.k] || (BACK[this.k] = [0, 1, 2].map((i) => layer(this.k, this.L, i))); this.veil = 1; }
    // Paint terrain and creatures up front so nothing hitches mid-run.
    warm() {
      const n = 16; for (let y = 0; y <= Math.floor((this.d.h - 1) / n); y++) for (let x = 0; x <= Math.floor((this.d.w - 1) / n); x++) this.chunk(x, y);
      for (const k in QS.HERO_FRAMES) for (let i = 0; i < QS.HERO_FRAMES[k]; i++) QS.hero(k, i); for (const f of new Set(this.s.foes.map((q) => q.k))) for (let i = 0; i < (f === 'ram' ? 7 : f === 'kettle' ? 2 : 4); i++) QS.foeSprite(f, i); for (const q of this.s.traps) if (q.k === 'saw') for (let i = 0; i < 4; i++) QS.prop.saw(q.r, i);
      const B = { stag: [['paw', 4], ['charge', 4], ['dazed', 1], ['leap', 1], ['rest', 1]], owl: [['fly', 4], ['dazed', 1], ['dive', 1], ['hang', 1]], clock: [['wind', 4], ['hop', 4], ['tick', 4]], king: [['hot', 1], ['cool', 1]] }, b = this.s.boss; if (b) { for (const [st, c] of B[b.k]) for (let i = 0; i < c; i++) QS.bossSprite(b.k, st, i); if (b.k === 'king') QS.kingHead(); }
      for (let i = 0; i < 4; i++) { QS.prop.spark(i); QS.prop.rune(i); QS.prop.gear(i); } QS.prop.forge(); QS.prop.brazier(); QS.prop.lamp(0); QS.prop.lamp(1); QS.prop.icicle();
    }
    at(x, y) { const d = this.d; return x < 0 || x >= d.w ? 1 : y < 0 ? 0 : y >= d.h ? this.at(x, d.h - 1) : d.map[y * d.w + x]; }
    hard(x, y) { const t = this.at(x, y); return t === T.ROCK || t === T.ICE || t === T.RIGHT || t === T.LEFT || t === T.VEIL; }
    back(g, cx, cy, W, t) {
      g.drawImage(this.bg[0], 0, 0, 1, 400, 0, -20 - cy * 0.02, W, 400); const F = [0.06, 0.22, 0.46], Y = [0.03, 0.07, 0.13], low = Math.max(0, this.s.ph - H);
      for (let i = 0; i < 3; i++) { const o = -((cx * F[i]) % BW + BW) % BW, y = Math.round((low - cy) * Y[i]); for (let x = o; x < W; x += BW) g.drawImage(this.bg[i], Math.round(x), y - 20); if (i === 1 && this.k === 2) this.gears(g, cx, y, W, t); }
    }
    gears(g, cx, y, W, t) { for (let i = 0; i < 4; i++) { const r = 34 + i * 13, x = ((i * 337 - cx * 0.3) % 1300 + 1300) % 1300 - 120; if (x > W + 120) continue; g.save(); g.translate(x, y + 90 + (i * 71) % 150); g.rotate(t * (i % 2 ? 0.2 : -0.14)); g.strokeStyle = g.fillStyle = 'rgba(74,44,62,.75)'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.fillRect(r, -5, 12, 10); if (k % 3 === 0) g.fillRect(0, -3, r, 6); } g.restore(); } }
    // Fixed terrain is painted once per 16-tile block.
    chunk(ix, iy) {
      const key = ix + ',' + iy; let c = this.chunks.get(key); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 16 * TS; const g = c.getContext('2d'), L = this.L, rng = QS.makeRng(ix * 7919 + iy * 104729 + this.k * 31 + 5), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        const x = ix * 16 + i, y = iy * 16 + j, t = this.at(x, y), X = i * TS, Y = j * TS; if (!t || x < 0 || x >= this.d.w) { if (x >= 0 && x < this.d.w) continue; } const up = this.hard(x, y - 1), dn = this.hard(x, y + 1), lf = this.hard(x - 1, y), rt = this.hard(x + 1, y);
        if (t === T.ROCK || t === T.ICE || t === T.RIGHT || t === T.LEFT) {
          let dep = 0; while (dep < 5 && this.hard(x, y - dep - 1) && this.hard(x - dep - 1, y) && this.hard(x + dep + 1, y) && this.hard(x, y + dep + 1)) dep++; const base = mix(L.rock[1], L.rock[2], Math.min(1, dep * 0.3)), hi = mix(L.rock[0], base, 0.35 + Math.min(0.6, dep * 0.2)), lo = mix(base, L.edge, 0.4); R(X, Y, TS, TS, base);
          if (this.k === 2 || this.k === 3) { const o = y % 2 ? 0 : 10; if (this.k === 2) { R(X, Y + 9, TS, 1, lo); R(X, Y + 19, TS, 1, lo); R(X + o, Y, 1, 9, lo); R(X + (o + 10) % 20, Y + 10, 1, 9, lo); R(X, Y, TS, 1, hi); R(X, Y + 10, TS, 1, hi); if (rng() < 0.2) R(X + 3, Y + 3, 6, 3, hi); } else { R(X, Y, TS, 1, hi); R(X, Y, 1, TS, hi); R(X, Y + 19, TS, 1, lo); R(X + 19, Y, 1, TS, lo); for (const [a, b] of [[3, 3], [15, 3], [3, 15], [15, 15]]) R(X + a, Y + b, 2, 2, (x + y) % 2 ? hi : lo); if (rng() < 0.12) for (let k = 0; k < 3; k++) R(X + 5, Y + 7 + k * 3, 10, 1, lo); } }
          else for (let k = 0; k < 5; k++) { const a = rng() * 16 | 0, b = rng() * 16 | 0, w = 2 + rng() * 5 | 0; R(X + a, Y + b, w, 2, rng() < 0.5 ? hi : lo); if (this.k === 1 && rng() < 0.3) for (let q = 0; q < 5; q++) R(X + Math.min(19, a + q), Y + Math.min(19, b + q), 1, 1, hi); }
          if (!lf) { R(X, Y, 2, TS, L.edge); R(X + 2, Y, 1, TS, hi); } if (!rt) R(X + 18, Y, 2, TS, L.edge); if (!dn) { R(X, Y + 18, TS, 2, L.edge); if (this.k === 1 && rng() < 0.5) for (let q = 0; q < 4; q++) R(X + 4 + q * 4, Y + 18, 2, 2 + (rng() * 7 | 0), L.cap[1]); }
          if (!up) this.cap(R, X, Y, t, lf, rt, rng, L);
        } else if (t === T.LEDGE) { const a = this.at(x - 1, y) === T.LEDGE, b = this.at(x + 1, y) === T.LEDGE, w = ['#8a5a3a', '#5d7fa3', '#a87a40', '#6e6674'][this.k], h = ['#c98a55', '#d6efff', '#ffe08a', '#a59aa8'][this.k]; R(X, Y, TS, 8, L.edge); R(X + (a ? 0 : 1), Y + 1, TS - (a ? 0 : 1) - (b ? 0 : 1), 6, w); R(X + (a ? 0 : 1), Y + 1, TS - (a ? 0 : 1) - (b ? 0 : 1), 2, h); R(X + 9, Y + 3, 1, 4, L.edge); if (!a || !b) { R(X + (a ? 11 : 6), Y + 8, 3, 6, L.edge); } if (this.k === 0 && rng() < 0.4) R(X + 4, Y - 2, 7, 3, L.cap[0]); }
        else if (t === T.THORN) for (let k = 0; k < 3; k++) { const h = 11 + (rng() * 5 | 0); for (let q = 0; q < h; q++) { const w = Math.max(1, Math.round((q / h) * 6)); R(X + 3 + k * 6 - (w >> 1) + (q < h / 2 ? 1 : 0), Y + TS - h + q, w, 1, q < 3 ? '#ffffff' : k % 2 ? '#8792a0' : '#aab5c2'); } R(X + 1 + k * 6, Y + 18, 6, 2, '#3c4350'); }
      }
      // Undergrowth and other dressing along the ground line.
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const x = ix * 16 + i, y = iy * 16 + j; if (this.at(x, y) !== 0 || !this.hard(x, y + 1) || rng() > 0.34) continue; this.dress(R, i * TS, j * TS + TS, rng); }
      this.chunks.set(key, c); return c;
    }
    cap(R, X, Y, t, lf, rt, rng, L) {
      const c = L.cap; if (t === T.ICE) { R(X, Y, TS, 6, '#9fdcf5'); R(X, Y, TS, 2, '#f4fdff'); R(X, Y + 6, TS, 1, '#5fa8d0'); R(X + (rng() * 12 | 0), Y + 3, 6, 1, '#f4fdff'); }
      else if (this.k === 0 || this.k === 1) { R(X, Y, TS, 5, c[1]); R(X, Y, TS, 2, c[0]); for (let q = 0; q < 5; q++) R(X + q * 4, Y + 5, 3, rng() * 5 | 0, c[1]); R(X, Y + 5, TS, 1, c[2]); if (this.k === 0) for (let q = 0; q < 3; q++) R(X + rng() * 18, Y - 1 - rng() * 2, 2, 2, rng() < 0.5 ? c[0] : '#ffcf6a'); }
      else { R(X, Y, TS, 6, c[1]); R(X, Y, TS, 2, c[0]); R(X, Y + 5, TS, 1, c[2]); R(X + 4, Y + 3, 2, 1, c[2]); R(X + 14, Y + 3, 2, 1, c[2]); }
      if (!lf) R(X, Y, 1, 3, L.edge); if (!rt) R(X + 19, Y, 1, 3, L.edge); R(X, Y - 1, TS, 1, L.edge);
    }
    dress(R, X, Y, rng) {
      const k = rng(); if (this.k === 0) { if (k < 0.6) for (let i = 0; i < 6; i++) { const h = 3 + rng() * 8 | 0; R(X + i * 3 + 1, Y - h, 1, h, rng() < 0.5 ? '#c2542a' : '#e0913a'); } else if (k < 0.8) { R(X + 8, Y - 7, 3, 7, '#d9c7a8'); R(X + 4, Y - 11, 11, 4, '#7a3f6a'); R(X + 6, Y - 12, 7, 1, '#a8608f'); } else { R(X + 2, Y - 6, 15, 6, '#5d5260'); R(X + 4, Y - 8, 10, 2, '#7d7080'); R(X + 4, Y - 8, 6, 1, '#a092a4'); } }
      else if (this.k === 1) { if (k < 0.6) { const h = 6 + rng() * 12 | 0; for (let q = 0; q < h; q++) R(X + 9 - (q >> 2), Y - h + q, 1 + (q >> 1), 1, q % 3 ? '#a6dcf4' : '#e8faff'); } else { R(X + 2, Y - 4, 16, 4, '#e6f5fb'); R(X + 5, Y - 6, 9, 2, '#ffffff'); } }
      else if (this.k === 2) { if (k < 0.5) { R(X + 5, Y - 8, 9, 8, '#845a20'); R(X + 7, Y - 10, 5, 12, '#cf9c3c'); R(X + 8, Y - 6, 3, 3, '#38262e'); } else { R(X + 8, Y - 14, 3, 14, '#845a20'); R(X + 5, Y - 16, 9, 3, '#cf9c3c'); } }
      else if (k < 0.5) { R(X + 3, Y - 9, 13, 9, '#443c4a'); R(X + 3, Y - 9, 13, 2, '#6e6674'); R(X + 6, Y - 6, 7, 2, '#c2391a'); } else for (let i = 0; i < 4; i++) R(X + 2 + i * 4, Y - 2 - (rng() * 4 | 0), 4, 6, '#2a2230');
    }
    front(g, e, cx, cy, W, t) {
      const s = this.s, C = 16 * TS; for (let y = Math.floor(cy / C); y <= Math.floor((cy + H) / C); y++) for (let x = Math.floor(cx / C); x <= Math.floor((cx + W) / C); x++) g.drawImage(this.chunk(x, y), x * C - cx, y * C - cy);
      const x0 = Math.max(0, Math.floor(cx / TS)), x1 = Math.min(s.w - 1, Math.floor((cx + W) / TS)), y0 = Math.max(0, Math.floor(cy / TS)), y1 = Math.min(s.h - 1, Math.floor((cy + H) / TS)); this.hid = [];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const v = s.map[y * s.w + x], X = x * TS - cx, Y = y * TS - cy, R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(X + a, Y + b, w, h); };
        if (v === T.CRUMB) { const k = s.crumb.get(y * s.w + x), j = k != null ? (k % 4 < 2 ? 1 : -1) : 0, q = [['#c2542a', '#f0983a'], ['#7fb4d6', '#e8faff'], ['#a87a40', '#ffe08a'], ['#4a3a46', '#c2553a']][this.k]; R(j, 0, 20, 9, this.L.edge); R(j + 1, 1, 18, 7, q[0]); R(j + 1, 1, 18, 2, q[1]); R(j + 6, 3, 1, 5, this.L.edge); R(j + 13, 2, 1, 4, this.L.edge); }
        else if (v === T.MELT) { R(0, 0, 20, 20, '#2c6ea0'); R(1, 1, 18, 18, '#5fb4e6'); R(1, 1, 18, 2, '#e8faff'); R(1, 1, 2, 18, '#bfe9fb'); R(6 + (x * 7 + y * 3) % 6, 6, 2, 7, '#bfe9fb'); R(4, 15, 9, 1, '#9fdcf5'); e.fillStyle = 'rgba(60,150,220,.16)'; e.fillRect(X, Y, 20, 20); }
        else if (v === T.CRATE) { R(0, 0, 20, 20, this.L.edge); R(1, 1, 18, 18, '#8a5a34'); R(1, 1, 18, 3, '#c98a55'); R(1, 16, 18, 3, '#6a4028'); for (let q = 0; q < 12; q++) R(4 + q, 4 + q, 2, 1, '#5a3420'); R(3, 5, 1, 10, '#c98a55'); }
        else if (v === T.RIGHT || v === T.LEFT) { const d = v === T.RIGHT ? 1 : -1; R(0, 0, 20, 7, '#241c26'); for (let q = -1; q < 3; q++) { const o = ((t * 75 * d) % 10 + 10) % 10; const a = q * 10 + o; for (let r = 0; r < 4; r++) { const A = Math.round(a + (d > 0 ? r : 3 - r)); if (A >= 0 && A < 20) R(A, 1 + r, 2 > 20 - A ? 20 - A : 2, 1, '#ffd23f'); } } R(0, 6, 20, 1, '#8a929c'); }
        else if (v === T.SLAG) { const top = s.at(x, y - 1) !== T.SLAG; this.slag(g, e, X, Y, TS, TS, top, t, x); } else if (v === T.VEIL) this.hid.push([x, y]);
      }
      if (s.slag && s.slag.y < cy + H + 20) { const Y = Math.floor(s.slag.y - cy); for (let X = -(cx % TS); X < W; X += TS) this.slag(g, e, X, Y, TS, H - Y + 20, true, t, Math.floor((X + cx) / TS)); }
    }
    slag(g, e, X, Y, w, h, top, t, x) { g.fillStyle = '#c2391a'; g.fillRect(X, Y, w, h); g.fillStyle = '#ff6a1f'; const q = Math.sin(t * 1.4 + x * 1.7); g.fillRect(X + 4 + q * 3, Y + 8, 9, 3); g.fillRect(X + 9 - q * 3, Y + 15, 7, 2); e.fillStyle = 'rgba(255,80,20,.5)'; e.fillRect(X, Y, w, h); if (top) { for (let i = 0; i < 5; i++) { const a = Math.sin(t * 2.4 + (x * 5 + i) * 0.6) * 2; g.fillStyle = '#ffd23f'; g.fillRect(X + i * 4, Y + a, 4, 3); g.fillStyle = '#ff8a2b'; g.fillRect(X + i * 4, Y + a + 3, 4, 3); } e.fillStyle = 'rgba(255,150,50,.7)'; e.fillRect(X, Y - 3, w, 9); } }
    // Rock that hides a way through, fading as Wick steps in.
    veils(g, cx, cy) { const s = this.s, p = s.p, L = this.L; let inside = false; for (const [x, y] of this.hid) if (Math.abs((x + 0.5) * TS - p.x) < 42 && Math.abs((y + 0.5) * TS - p.y + 9) < 60) inside = true; this.veil += ((inside ? 0.12 : 1) - this.veil) * 0.12; g.globalAlpha = this.veil; for (const [x, y] of this.hid) { const X = x * TS - cx, Y = y * TS - cy; g.fillStyle = L.rock[1]; g.fillRect(X, Y, TS, TS); g.fillStyle = mix(L.rock[0], L.rock[1], 0.4); g.fillRect(X + 3, Y + 5, 7, 2); g.fillRect(X + 11, Y + 13, 5, 2); g.fillStyle = L.rock[2]; g.fillRect(X + 6, Y + 10, 6, 2); if (!this.hard(x, y - 1)) { g.fillStyle = L.cap[1]; g.fillRect(X, Y, TS, 5); g.fillStyle = L.cap[0]; g.fillRect(X, Y, TS, 2); } } g.globalAlpha = 1; }
  }
  const BACK = [];
  function layer(k, L, n) {
    const c = document.createElement('canvas'); c.width = BW; c.height = 460; const g = c.getContext('2d'), rng = QS.makeRng(100 + k * 10 + n), R = (x, y, w, h, col) => { g.fillStyle = col; for (const o of [-BW, 0, BW]) if (x + o < BW && x + w + o > 0) g.fillRect(Math.round(x + o), Math.round(y), Math.ceil(w), Math.ceil(h)); };
    const wave = (a, b, d, s) => (x) => a + Math.sin(x / BW * 6.283 * b + s) * d + Math.sin(x / BW * 6.283 * (b * 2 + 1) + s * 2.3) * d * 0.45;
    if (n === 0) {
      for (let y = 0; y < 460; y += 4) { const f = clamp(y / 330, 0, 0.999) * 3, i = f | 0, st = Math.floor((f - i) * 6) / 6; R(0, y, BW, 4, mix(L.sky[i], L.sky[i + 1], st)); }
      if (k === 1 || k === 3 || k === 0) for (let i = 0; i < (k === 1 ? 150 : 60); i++) R(rng() * BW, rng() * 170, rng() < 0.2 ? 2 : 1, 1, k === 3 ? '#7a2a24' : '#ffffff');
      if (k === 1) for (let i = 0; i < BW; i += 3) { const y = 90 + Math.sin(i / BW * 12.566) * 26 + Math.sin(i / BW * 31.4) * 9; for (let q = 0; q < 14; q++) { g.globalAlpha = 0.11 * (1 - q / 14); R(i, y - q * 6, 3, 6, q < 7 ? '#5af0c0' : '#7a9af0'); } g.globalAlpha = 1; }
      if (k === 0 || k === 2) { const X = 650, Y = k ? 170 : 205; for (let r = 54; r > 0; r -= 9) { g.globalAlpha = r > 36 ? 0.18 : 1; for (let y = -r; y <= r; y++) { const w = Math.sqrt(r * r - y * y); R(X - w, Y + y, w * 2, 1, r > 36 ? '#ffd9a0' : '#fff0c0'); } } g.globalAlpha = 1; }
      if (k === 1) { for (let y = -20; y <= 20; y++) { const w = Math.sqrt(400 - y * y); R(300 - w, 70 + y, w * 2, 1, '#eafcff'); } R(292, 62, 7, 5, '#c4e4ee'); R(304, 74, 9, 6, '#c4e4ee'); }
      const f = wave(k === 3 ? 250 : 262, 2, k === 1 ? 34 : 24, 1 + k); for (let x = 0; x < BW; x++) { const pk = k === 1 || k === 3 ? Math.abs(((x * 7) % 137) / 137 - 0.5) * 46 : 0; R(x, f(x) - pk, 1, 460, mix(L.far[0], L.sky[2], 0.42)); if (k === 1) R(x, f(x) - pk, 1, 7, '#cfeaf6'); }
      return c;
    }
    const col = n === 1 ? L.far[0] : L.far[1], dk = n === 1 ? L.far[1] : L.far[2], f = wave(n === 1 ? 300 : 340, n + 1, n === 1 ? 20 : 14, n * 2 + k); for (let x = 0; x < BW; x += 2) R(x, f(x), 2, 460, col);
    const N = n === 1 ? 26 : 15; for (let i = 0; i < N; i++) {
      const x = (i + rng() * 0.7) * BW / N, y = f(((x % BW) + BW) % BW) + 8, z = n === 1 ? 1 : 1.9;
      if (k === 0) { const h = (70 + rng() * 60) * z; R(x - 2 * z, y - h, 4 * z, h, dk); for (let q = 0; q < 9; q++) { const a = rng() * 6.28, r = 13 * z * rng(), s = (9 + rng() * 9) * z; for (let yy = -s; yy <= s; yy += 2) { const w = Math.sqrt(s * s - yy * yy); R(x + Math.cos(a) * r * 1.5 - w, y - h + Math.sin(a) * r + yy, w * 2, 2, q % 3 ? col : mix(col, L.cap[1], 0.3)); } } }
      else if (k === 1) { const h = (60 + rng() * 60) * z, w = 17 * z; for (let q = 0; q < 5; q++) for (let r = 0; r < h / 4; r += 2) R(x - (r / (h / 4)) * w * (0.4 + q * 0.15), y - h + q * h / 5.6 + r, (r / (h / 4)) * w * 2 * (0.4 + q * 0.15), 2, r < 6 ? mix(col, '#e8faff', 0.55) : q % 2 ? col : dk); }
      else if (k === 2) { const h = (80 + rng() * 110) * z * 0.8, w = (22 + rng() * 20) * z; R(x - w / 2, y - h, w, h + 20, i % 2 ? col : dk); for (let q = 0; q < w / 2; q += 2) R(x - q, y - h - (w / 2 - q) * 1.4, q * 2, 3, dk); for (let a = 8; a < h - 12; a += 17) for (let b = 5; b < w - 6; b += 10) if (rng() < 0.4) R(x - w / 2 + b, y - h + a, 3, 7, '#ffd98a'); }
      else { const h = (70 + rng() * 120) * z * 0.8, w = (12 + rng() * 18) * z; R(x - w / 2, y - h, w, h + 20, i % 2 ? col : dk); R(x - w / 2 - 3, y - h, w + 6, 7, dk); if (rng() < 0.5) { for (let q = 0; q < 6; q++) { g.globalAlpha = 0.3; R(x - w / 2 + rng() * w, y - h - q * 9 - 9, 12 + q * 3, 8, '#5a3440'); g.globalAlpha = 1; } } for (let a = 14; a < h; a += 24) if (rng() < 0.6) R(x - w / 4, y - h + a, w / 2, 4, '#ff7a2a'); }
    }
    return c;
  }
  QS.Scene = Scene; QS.LOOKS = LOOKS;
})(globalThis.QS);
