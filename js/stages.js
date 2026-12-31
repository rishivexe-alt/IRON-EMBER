// Twelve original stages, written left to right with a small builder. Heights count up from the ground.
(function (QS) {
  'use strict';
  const { T } = QS, V = T.VEIL;
  class Build {
    constructor(h, top) { this.h = h; this.c = 0; this.s = 0; this.t = 0; this.cells = []; this.ents = []; this.top = top || T.ROCK; }
    set(x, y, v) { this.cells.push([x, y, v]); }
    box(x, y, w, h, v) { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) this.set(x + i, y + j, v == null ? T.ROCK : v); return this; }
    ent(k, x, y, o) { this.ents.push(Object.assign({ k, x, y }, o)); return this; }
    // g: ground n wide, t high. gap: n wide, floored with thorns (3), slag (4) or nothing.
    g(n, t, v) { this.s = this.c; this.t = t; this.box(this.c, 0, n, t); if ((v || this.top) !== T.ROCK) this.box(this.c, t - 1, n, 1, v || this.top); this.c += n; return this; }
    gap(n, v) { if (v === T.THORN) { this.box(this.c, 0, n, 1); this.box(this.c, 1, n, 1, v); } else if (v === T.SLAG) this.box(this.c, 0, n, 2, v); this.s = this.c; this.c += n; return this; }
    // Everything below is placed relative to the last ground or gap: dx along, up above the ground line.
    p(dx, up, n, v) { return this.box(this.s + dx, this.t + up, n, 1, v || T.LEDGE); }
    r(dx, up, w, h, v) { return this.box(this.s + dx, this.t + up, w, h, v); }
    e(k, dx, up, o) { return this.ent(k, this.s + dx, this.t + (up || 0), o); }
    o(dx, up, n, st) { for (let i = 0; i < n; i++) this.e('spark', dx + i, up + (st || 0) * i); return this; }
    arc(dx, up, n) { for (let i = 0; i < n; i++) this.e('spark', dx + i, up + Math.round(Math.sin((i + 0.5) / n * Math.PI) * 2)); return this; }
    sign(dx, text, touch) { return this.e('sign', dx, 0, { text, touch }); }
    end(o) { const w = this.c, map = new Array(w * this.h).fill(0); for (const [x, y, v] of this.cells) if (x >= 0 && x < w && y >= 0 && y < this.h) map[(this.h - 1 - y) * w + x] = v; return Object.assign({ w, h: this.h, map, ents: this.ents }, o); }
  }
  const B = (h, top) => new Build(h, top), { THORN: TH, SLAG: SL, ICE: IC, CRUMB: CR, RIGHT: RT, LEFT: LF, MELT: ME, CRATE: CT, LEDGE: LE } = T;

  // ----- Ashwood ---------------------------------------------------------------------------------
  const a1 = B(20).g(16, 5).e('start', 4).sign(6, 'Run with the arrows or A and D. Space jumps, and holding it jumps higher.', 'Move with your left thumb. Tap Jump, and hold it to go higher.').o(10, 0, 4)
    .g(6, 7).o(1, 0, 4).gap(3).arc(0, 1, 3).g(14, 6).e('soot', 9).sign(2, 'Drop onto a sootling, or dash through it.').p(5, 2, 4).o(5, 3, 4)
    .gap(4, TH).arc(0, 2, 4).g(12, 6).sign(3, 'X dashes. Add a direction to dash that way, even upwards.', 'Tap Dash. Push the stick to dash that way, even upwards.').r(8, 0, 2, 3, CT).o(9, 0, 3)
    .g(8, 9).e('soot', 5).gap(7).arc(0, 2, 7).g(10, 8).e('brazier', 3).sign(5, 'Braziers save your place and mend your hearts.').o(6, 0, 3)
    .g(9, 6).p(1, 3, 3).p(5, 6, 3).e('rune', 6, 7).e('soot', 6).gap(3).g(7, 6).r(4, 0, 3, 7).sign(1, 'Lean on a wall and jump to climb it.').o(1, 3, 3).r(-2, 6, 2, 7)
    .g(10, 13).e('moth', 6, 3).o(3, 0, 5).gap(4).p(1, -2, 2).g(8, 10).e('soot', 3).e('soot', 6).gap(6, TH).p(2, 1, 2).arc(0, 3, 6)
    .g(16, 8).r(0, -7, 5, 3, 0).r(-1, -7, 1, 3, V).e('rune', 2, -7).e('soot', 8).o(6, 0, 4).p(9, 3, 4).o(9, 4, 4)
    .g(5, 11).gap(4).arc(0, 1, 4).g(6, 11).e('moth', 3, 3).gap(8).p(3, 1, 2).e('rune', 3, 7).p(3, 5, 2).e('lamp', 1, 3).g(9, 9).e('soot', 4).o(2, 0, 5).g(16, 6).e('forge', 9).o(3, 0, 4).r(14, 0, 2, 12);
  const a2 = B(24).g(12, 6).e('start', 3).o(6, 0, 4).e('soot', 9).gap(5).p(0, 0, 5, CR).sign(-3, 'Old leaves give way. Keep moving.').arc(0, 2, 5).g(5, 6).e('bellows', 3).sign(1, 'Bellows throw you high and give your dash back.')
    .g(12, 12).o(2, 0, 4).e('soot', 7).e('soot', 10).gap(10, TH).p(0, 0, 3, CR).p(5, 1, 2, CR).e('moth', 8, 3).arc(1, 2, 8).g(9, 11).e('kettle', 6).p(1, 3, 4).e('rune', 1, 7).p(0, 6, 3)
    .g(10, 8).e('brazier', 3).o(5, 0, 4).r(9, 0, 1, 3, CT).g(12, 8).r(2, -6, 10, 4, 0).r(0, -6, 2, 4, 0).r(0, -2, 2, 2, CT).e('spark', 5, -6).e('spark', 6, -6).e('spark', 7, -6).e('rune', 10, -6).e('bellows', 1, -6).e('soot', 7)
    .gap(9).e('lamp', 4, 3).arc(0, 3, 9).g(4, 9).gap(9).e('lamp', 3, 2).p(6, 5, 2).arc(0, 2, 9).g(12, 10).e('urchin', 7).sign(2, 'Never touch an iron urchin. Jump over it.').p(4, 3, 5).o(4, 4, 5)
    .g(8, 13).e('moth', 5, 3).gap(5).p(1, -4, 3).g(3, 13).r(0, 0, 3, 8).r(-6, 5, 1, 9).e('spark', -3, 3).e('spark', -3, 5).e('spark', -3, 7)
    .g(12, 17).e('brazier', 3).e('kettle', 9).gap(12).p(1, -2, 2, CR).p(5, -1, 2, CR).p(9, 0, 2, CR).e('moth', 6, 3).arc(1, 1, 10).g(8, 15).e('soot', 5).r(0, -5, 4, 3, 0).r(-1, -5, 1, 3, V).p(-4, -6, 3).e('rune', 2, -5)
    .g(8, 11).e('soot', 3).e('soot', 6).gap(6, TH).e('lamp', 3, 2).arc(0, 2, 6).g(18, 9).e('urchin', 4).o(7, 0, 5).e('forge', 13).r(16, 0, 2, 15);
  // ----- Frostmere ---------------------------------------------------------------------------------
  const f1 = B(20, IC).g(12, 5, T.ROCK).e('start', 3).o(6, 0, 4).g(18, 5).sign(1, 'Ice is slow to start on and slow to stop on.').e('soot', 12).o(5, 0, 5).gap(4).arc(0, 1, 4).g(10, 6).e('soot', 6).r(8, 0, 2, 4, ME).sign(2, 'Your dash melts blue ice.')
    .g(13, 6).r(2, 6, 10, 2).e('icicle', 4, 5).e('icicle', 7, 5).e('icicle', 10, 5).o(3, 0, 8).gap(6, TH).p(2, 1, 2, IC).arc(0, 3, 6).g(8, 7).e('moth', 4, 4).e('brazier', 2).g(8, 10).e('urchin', 4)
    .gap(9).p(3, 1, 3, ME).arc(0, 3, 9).g(12, 10).r(3, 5, 8, 3).e('icicle', 5, 4).e('icicle', 9, 4).e('soot', 7).e('rune', 6, 8).p(0, 3, 2).g(4, 7).gap(5, TH).arc(0, 2, 5).g(7, 7).e('ram', 5).sign(1, 'A clockwork ram is armoured in front. Let it hit a wall, or come from above.')
    .g(8, 9).o(2, 0, 4).gap(3).r(0, -7, 3, 2).r(3, -5, 5, 3, 0).e('rune', 6, -5).e('bellows', 1, -5).g(10, 9).r(0, -5, 5, 3, 0).e('ram', 6).r(9, 0, 1, 3, ME)
    .g(9, 7).e('brazier', 3).o(4, 0, 4).gap(10).e('lamp', 3, 3).e('moth', 6, 1).p(5, 5, 2, ME).e('rune', 5, 6).arc(0, 2, 10).g(9, 8).e('kettle', 6).gap(5, TH).g(10, 8).r(2, 6, 7, 2).e('icicle', 3, 5).e('icicle', 5, 5).e('icicle', 7, 5).e('soot', 6).g(16, 6).o(2, 0, 5).e('forge', 10).r(14, 0, 2, 13);
  const f2 = B(26, IC).g(12, 12, T.ROCK).e('start', 3).r(0, 9, 30, 5).o(5, 0, 4).g(14, 9).e('icicle', 6, 11).e('icicle', 9, 11).e('soot', 10).gap(4).arc(0, 1, 4).g(8, 9).r(0, 7, 8, 10).e('moth', 4, 3).r(6, 0, 2, 7, ME)
    .g(10, 9).r(0, 7, 10, 10).e('kettle', 7).gap(8, TH).e('lamp', 2, 3).p(5, 1, 2, ME).arc(0, 3, 8).g(8, 10).e('brazier', 2).r(6, 0, 2, 4).e('rune', 6, 10).p(1, 5, 2, IC).e('lamp', 5, 7)
    .g(10, 14).e('ram', 7).r(9, 0, 1, 2).gap(6).arc(0, 1, 6).g(12, 11).r(1, 5, 10, 3).e('icicle', 3, 4).e('icicle', 5, 4).e('icicle', 7, 4).e('icicle', 9, 4).e('urchin', 6).gap(12).e('lamp', 3, 2).e('lamp', 7, 4).arc(0, 3, 12).g(6, 12).e('moth', 3, 4)
    .g(5, 5).r(0, 0, 1, 7, 0).g(12, 5).e('brazier', 3).r(4, 4, 8, 6).e('soot', 8).e('kettle', 10).r(1, 0, 1, 3, ME).gap(5, TH).p(0, 3, 2, ME).e('rune', 1, 5).r(0, 9, 3, 3).arc(0, 2, 5).g(7, 6).e('bellows', 5).g(9, 14).e('ram', 6).e('rune', 1, 6).p(0, 5, 3, ME)
    .gap(9, TH).p(2, 0, 2, ME).p(6, 1, 2, ME).e('moth', 4, 4).arc(0, 3, 9).g(10, 13).e('urchin', 4).e('soot', 7).g(8, 10).gap(8).e('lamp', 3, 2).arc(0, 2, 8).g(16, 8).o(2, 0, 5).e('forge', 10).r(14, 0, 2, 16);
  // ----- Clockspire ---------------------------------------------------------------------------------
  const c1 = B(22).g(13, 6).e('start', 3).o(6, 0, 4).gap(12).e('plat', 1, 0, { w: 3, dx: 7, T: 260 }).sign(-4, 'Platforms keep perfect time. Watch one full trip.').arc(2, 2, 8).g(10, 6).r(1, -1, 9, 1, RT).e('soot', 7).g(8, 7).e('saw', 4, 4, { dy: -4, T: 150 }).sign(1, 'Gears never stop turning.')
    .gap(5, TH).arc(0, 2, 5).g(12, 8).r(1, -1, 11, 1, LF).e('urchin', 6).o(3, 2, 6).p(3, 3, 6).e('rune', 11, 7).p(10, 6, 2).g(6, 8).e('brazier', 2).gap(14, TH).e('plat', 0, 0, { w: 3, dx: 4, T: 200 }).e('plat', 8, 1, { w: 3, dx: 3, dy: 2, T: 200, f: 0.5 }).e('saw', 7, 4, { dy: -3, T: 170 }).arc(2, 3, 10)
    .g(9, 10).e('ram', 6).g(4, 10).gap(4).r(0, -10, 4, 5).r(4, -5, 6, 3, 0).e('rune', 8, -5).e('bellows', 2, -5).g(12, 10).r(0, -5, 6, 3, 0).e('kettle', 9).e('saw', 5, 2, { dx: 4, T: 220 }).g(3, 13).gap(11).e('plat', 1, 0, { w: 2, dy: 5, T: 220 }).e('plat', 6, 0, { w: 2, dy: 5, T: 220, f: 0.5 }).e('moth', 9, 5).arc(1, 4, 9)
    .g(8, 13).e('brazier', 3).o(4, 0, 3).gap(6).p(0, 0, 6, CR).e('saw', 3, 3, { dx: -3, T: 160 }).g(14, 12).r(1, -1, 12, 1, RT).e('urchin', 6).e('saw', 11, 3, { dy: -3, T: 130 }).gap(10).e('lamp', 3, 2).e('plat', 5, 0, { w: 2, dx: 2, T: 180 }).p(3, 6, 2).e('rune', 3, 7).arc(0, 2, 10).g(8, 11).e('soot', 4).e('soot', 6).g(16, 8).o(2, 0, 5).e('forge', 10).r(14, 0, 2, 14);
  const c2 = (() => {
    const b = B(66); b.box(0, 0, 3, 66).box(29, 0, 3, 66).box(3, 0, 26, 3); b.c = 32; const z = (x, y, w, v) => b.box(x, y, w, 1, v || LE), e = (k, x, y, o) => b.ent(k, x, y, o), row = (x, y, n) => { for (let i = 0; i < n; i++) e('spark', x + i, y); };
    e('start', 6, 3); e('sign', 8, 3, { text: 'The way out is up.' }); row(12, 3, 5); b.box(20, 3, 9, 3); row(22, 6, 4); z(12, 8, 6); e('soot', 15, 9); z(4, 11, 6); row(5, 12, 4); e('plat', 11, 13, { w: 3, dx: 9, T: 240 }); z(23, 15, 6); e('saw', 21, 19, { dy: 4, T: 180 }); b.box(3, 14, 2, 6); e('rune', 3, 20);
    b.box(12, 18, 8, 2); e('urchin', 15, 20); row(13, 21, 6); z(4, 22, 5, CR); z(10, 25, 5, CR); b.box(18, 26, 11, 2); e('brazier', 25, 28); row(19, 28, 4); e('kettle', 21, 28);
    b.box(11, 30, 4, 1, RT); e('saw', 8, 33, { dx: 8, T: 200 }); z(3, 32, 5); e('bellows', 4, 33); e('spark', 4, 36); e('spark', 4, 38); e('spark', 4, 40); b.box(8, 41, 9, 2); e('ram', 14, 43); row(9, 43, 5); e('plat', 18, 43, { w: 3, dy: 5, T: 220 }); z(24, 47, 5); e('moth', 24, 51); b.box(27, 48, 2, 5); e('rune', 27, 53);
    z(15, 50, 6); e('soot', 18, 51); e('saw', 12, 52, { dy: 4, T: 160 }); b.box(3, 51, 6, 2); e('brazier', 6, 53); row(4, 55, 4); z(11, 56, 3, CR); z(16, 58, 3, CR); e('lamp', 21, 60); b.box(24, 60, 5, 1); e('forge', 26, 61); e('rune', 5, 61); z(3, 60, 4); e('lamp', 9, 59); b.box(3, 65, 26, 1);
    return b;
  })();
  // ----- Deep Foundry ---------------------------------------------------------------------------------
  const d1 = B(22).g(12, 6).e('start', 3).o(6, 0, 4).gap(6, SL).p(2, 0, 2).arc(0, 3, 6).g(9, 6).e('jet', 5, 0, { len: 4, T: 170 }).sign(1, 'Flame jets sputter before they fire.').gap(9, SL).e('lamp', 3, 3).arc(0, 3, 9).g(9, 7).e('ram', 6).g(4, 9).gap(12, SL).e('plat', 1, 0, { w: 2, dx: 3, T: 170 }).e('plat', 7, 0, { w: 2, dx: 3, T: 170, f: 0.5 }).e('jet', 6, -5, { len: 7, T: 200, f: 0.4 }).arc(1, 3, 10)
    .g(8, 9).e('brazier', 3).e('kettle', 6).p(1, 3, 3).p(4, 6, 3).e('rune', 5, 7).g(12, 9).r(1, -1, 10, 1, LF).e('jet', 4, 0, { len: 4, T: 150 }).e('jet', 8, 0, { len: 4, T: 150, f: 0.5 }).o(2, 0, 8).gap(7, SL).p(0, 0, 7, CR).e('moth', 4, 3).g(6, 10).e('urchin', 3).gap(14, SL).e('lamp', 3, 3).e('lamp', 7, 4).e('lamp', 11, 3).arc(0, 4, 14)
    .g(7, 9).e('brazier', 2).r(5, 0, 2, 4, CT).g(11, 9).r(0, 4, 11, 7).e('ram', 8).e('saw', 4, 3, { dx: 4, T: 150 }).gap(4, SL).g(6, 9).r(0, -4, 6, 3, 0).r(-4, -5, 4, 1).e('rune', 4, -4).e('soot', 3).gap(10, SL).e('saw', 5, 5, { dy: -4, T: 150 }).p(1, 1, 2, CR).p(7, 1, 2, CR).e('rune', 5, 7).p(5, 6, 1).arc(0, 3, 10).g(9, 9).e('kettle', 5).e('jet', 2, 0, { len: 4, T: 160 }).gap(6, SL).p(2, 1, 2).g(16, 7).o(2, 0, 5).e('forge', 10).r(14, 0, 2, 14);
  const d2 = (() => {
    const b = B(74); b.box(0, 0, 3, 74).box(27, 0, 3, 74).box(3, 0, 24, 3); b.c = 30; const z = (x, y, w, v) => b.box(x, y, w, 1, v || LE), e = (k, x, y, o) => b.ent(k, x, y, o), row = (x, y, n) => { for (let i = 0; i < n; i++) e('spark', x + i, y); };
    e('start', 6, 3); e('sign', 8, 3, { text: 'The slag wakes when you climb. Do not stop.' }); row(11, 3, 5); b.box(19, 3, 8, 3); z(11, 8, 6); row(12, 9, 4); z(4, 10, 5); z(10, 14, 7); e('soot', 13, 15); z(20, 16, 7); row(21, 17, 4); e('rune', 25, 21); z(24, 20, 3);
    z(12, 19, 5, CR); z(4, 21, 6); e('kettle', 5, 22); z(12, 24, 6); z(20, 26, 7); e('jet', 22, 27, { len: 3, T: 170 }); e('spark', 25, 29); e('spark', 25, 31); e('spark', 25, 33); b.box(24, 30, 1, 6); e('bellows', 25, 27); b.box(13, 35, 11, 1); e('brazier', 19, 36); row(14, 36, 4);
    e('plat', 7, 36, { w: 3, dy: 5, T: 200 }); b.box(3, 40, 2, 4); e('rune', 3, 45); b.box(11, 42, 8, 1, RT); e('saw', 15, 45, { dx: 4, T: 150 }); z(22, 45, 5); e('moth', 23, 49); z(14, 49, 6, CR); z(5, 51, 6); e('jet', 8, 52, { len: 3, T: 160, f: 0.3 }); row(5, 54, 3); e('lamp', 12, 55); z(15, 55, 4, CR); b.box(20, 58, 7, 1); e('ram', 24, 59);
    z(12, 61, 5); e('lamp', 9, 63); e('rune', 4, 66); z(3, 65, 3); e('lamp', 14, 65); b.box(18, 67, 9, 1); e('forge', 23, 68); row(19, 68, 3); b.box(3, 73, 24, 1);
    return b;
  })();
  // ----- keepers ---------------------------------------------------------------------------------------
  const arena = (k, w, floor, x, extra) => { const b = B(18, floor); b.g(w, 4); b.box(0, 4, 2, 14).box(w - 2, 4, 2, 14); b.ent('start', 5, 4).ent('forge', w / 2 - 0.5, 4).ent('boss', x, 4, { b: k }); if (extra) extra(b); return b; };
  const K1 = arena('stag', 34, T.ROCK, 26, (b) => b.box(8, 7, 4, 1, LE).box(22, 7, 4, 1, LE)), K2 = arena('owl', 32, IC, 22, (b) => b.box(5, 7, 3, 1, LE).box(24, 7, 3, 1, LE)), K3 = arena('clock', 32, T.ROCK, 27, (b) => b.box(6, 3, 9, 1, RT).box(17, 3, 9, 1, LF)), K4 = arena('king', 34, T.ROCK, 24, (b) => b.box(4, 7, 3, 1, LE).box(27, 7, 3, 1, LE));
  const S = (world, name, b, o) => Object.assign(b.end(o), { world, name });
  QS.STAGES = [S(0, 'First Light', a1, { par: 55 }), S(0, 'Hollow Oak', a2, { par: 75 }), S(0, 'Bramblehorn', K1, { par: 45, boss: 'stag' }), S(1, 'Thin Ice', f1, { par: 65 }), S(1, 'The Glass Cavern', f2, { par: 80, dark: 1 }), S(1, 'The Rime Owl', K2, { par: 50, boss: 'owl' }),
    S(2, 'Gearworks', c1, { par: 80 }), S(2, 'The Long Ascent', c2, { par: 60 }), S(2, 'Grandfather', K3, { par: 60, boss: 'clock' }), S(3, 'Slag Road', d1, { par: 75, dark: 1 }), S(3, 'Rising Heat', d2, { par: 55, rise: 0.42 }), S(3, 'The Slag King', K4, { par: 75, boss: 'king', dark: 1 })];
})(globalThis.QS);
