// Game flow: title demo, stage map, play, results, saving and the frame loop.
(function (QS) {
  'use strict';
  const $ = (id) => document.getElementById(id), { clamp } = QS, R = Math.random, KEY = 'iron-ember-1', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AWARDS = { first: ['Kindling', 'Light your first forge'], runes: ['Rune reader', 'Find all three runes in a stage'], clean: ['Untouched', 'Finish a stage without a hit'], par: ['Wildfire', 'Beat a par time'], boss: ['Keeper no more', 'Defeat a forge keeper'], perfect: ['Not a scratch', 'Defeat a keeper without a hit'], coat: ['Fully stoked', 'Buy every upgrade'], end: ['Iron Ember', 'Relight all four forges'], all: ['Every last rune', 'Find every rune'] };
  QS.FLAMES_AT = [['ember', 'Ember', 0], ['blue', 'Blue', 6], ['green', 'Green', 12], ['white', 'White', 24]];
  for (const d of QS.STAGES) d.runes = d.ents.filter((e) => e.k === 'rune').length; const MAXR = QS.STAGES.reduce((a, d) => a + d.runes, 0);
  const blank = () => ({ open: 0, sparks: 0, best: {}, up: {}, awards: {}, flame: 'ember', settings: { sfx: 0.8, music: 0.45, assist: 'off', speed: 1, shake: !calm, flash: !calm, bloom: true, crt: false } });
  let save = blank(); try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && typeof d === 'object') { Object.assign(save.settings, d.settings); for (const k of ['best', 'up', 'awards']) if (d[k] && typeof d[k] === 'object') save[k] = d[k]; save.open = clamp(d.open | 0, 0, 12); save.sparks = Math.max(0, d.sparks | 0); if (QS.FLAMES[d.flame]) save.flame = d.flame; } } catch (e) { console.warn('[iron-ember] saved data unreadable, starting fresh', e); }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode: play on without saving */ } }, set = save.settings, runeTotal = () => Object.values(save.best).reduce((a, b) => a + b.r.filter(Boolean).length, 0);
  // Recorded runs drive the title demo and the tests. Each move is held for seven steps, or until a rune is found.
  const MOVES = []; for (const x of [1, 0, -1]) for (const [j, d, y] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 1, -1], [1, 0, -1]]) if (!(j && y)) MOVES.push({ x, y, jump: !!j, dash: !!d }); MOVES.push({ x: 0, y: -1, jump: false, dash: true });
  const IDLE = { x: 0, y: 0, jump: false, dash: false };
  class Run {
    constructor(list) { this.list = list; this.i = this.j = 0; this.r = ''; }
    get over() { return this.i > this.list.length + 17; }
    next(s) { const r = s.runes.join(); if (this.j === 7 || this.r && r !== this.r) { this.i++; this.j = 0; } this.r = r; const mv = MOVES[this.list[this.i]], first = this.j++ === 0; if (!mv) return IDLE; if (first && mv.jump && !(s.p.vy < 0 && s.p.held)) return Object.assign({}, mv, { jump: false }); return first && mv.dash ? Object.assign({}, mv, { dash: false }) : mv; }
  }
  QS.Run = Run;

  class Game {
    constructor() {
      this.fx = new QS.FX(); this.snd = new QS.Sound(set); this.rd = new QS.Renderer($('view'), set); this.rd.flame = save.flame; this.ui = new QS.UI((a, v) => this.act(a, v)); this.pop = []; this.paused = false; this.acc = 0; this.last = 0; this.time = 0; this.stop = 0; this.iris = 0; this.demoN = 0; this.errs = 0;
      this.input = new QS.Input($('stage'), $('stick'), $('pads'), { active: () => this.phase === 'play' && !this.paused && !this.ui.open, action: (n, v) => this.action(n, v) });
      for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => this.snd.start(), { capture: true }); new ResizeObserver(() => { this.rd.resize(); }).observe($('view')); this.title(); requestAnimationFrame((t) => this.frame(t));
    }
    get save() { return save; } get set() { return set; }
    load(i, o) { this.i = i; this.def = QS.STAGES[i]; this.s = new QS.Stage(this.def, o); this.sc = new QS.Scene(this.s); this.sc.warm(); this.last = 0; $('hrunes').hidden = !this.def.runes; this.fx.clear(); this.fx.motes.length = 0; this.pop.length = 0; this.stop = 0; this.iris = 0; this.auto = null; this.ui.fresh(); this.rd.snap(this.s); }
    hudOn(v) { $('hud').hidden = $('pads').hidden = !v; }
    title() { this.phase = 'title'; this.paused = false; this.hudOn(false); this.ui.quiet(); this.demo(); this.ui.title(save); }
    demo() { const n = [0, 3, 6, 9][this.demoN++ % 4]; this.rd.bias = this.rd.W > 560 ? 0.16 : 0; this.load(n, {}); this.auto = new Run(QS.DEMO[n]); }
    play(i) { this.phase = 'play'; this.paused = false; this.rd.bias = 0; this.load(i, { hearts: 3 + (set.assist === 'extra' ? 2 : 0), up: save.up, assist: set.assist }); this.input.release(); this.ui.hide(); this.hudOn(true); this.snd.quiet(false); this.ui.shout(this.def.name, QS.WORLDS[this.def.world].name, '', 1600); }
    map(keep) { this.phase = 'map'; this.paused = false; this.hudOn(false); this.ui.quiet(); this.ui.map(save, runeTotal(), MAXR, Object.keys(save.awards).length + ' of ' + Object.keys(AWARDS).length, keep); }
    pause() { this.paused = true; this.input.release(); this.ui.quiet(); this.ui.pause(this.def); }
    award(k) { if (save.awards[k]) return; save.awards[k] = 1; persist(); this.ui.award(AWARDS[k][0], AWARDS[k][1]); this.snd.play('award'); }
    finish() {
      const s = this.s, i = this.i, old = save.best[i], rec = !!old && s.time < old.t; this.phase = 'over'; save.best[i] = { t: old ? Math.min(old.t, s.time) : s.time, r: s.runes.map((v, k) => (v || old && old.r[k] ? 1 : 0)) }; save.sparks += s.sparks; save.open = Math.max(save.open, i + 1); persist();
      this.award('first'); if (this.def.runes && s.runes.every(Boolean)) this.award('runes'); if (!s.hits) this.award('clean'); if (s.time <= this.def.par * 60) this.award('par'); if (this.def.boss) { this.award('boss'); if (!s.hits) this.award('perfect'); } if (i === 11) this.award('end'); if (runeTotal() >= MAXR) this.award('all');
      this.hudOn(false); this.ui.results({ name: this.def.name, t: s.time, par: this.def.par * 60, sparks: s.sparks, runes: s.runes.filter(Boolean).length, hasRunes: this.def.runes > 0, hits: s.hits, rec, next: i < 11, end: i === 11 });
    }

    action(n, v) {
      if (n === 'any') return; if (n === 'blur') { if (this.phase === 'play' && !this.paused && !this.s.done) this.pause(); this.snd.quiet(document.hidden); return; }
      if (n === 'pause') { if (this.sub) return this.act('back'); if (this.phase === 'play') { if (this.paused) this.act('resume'); else if (!this.s.done) this.pause(); } else if (this.phase === 'map') this.act('title'); return; }
      if (n === 'mute') { this.mute = !this.mute; this.snd.set = this.mute ? Object.assign({}, set, { sfx: 0, music: 0 }) : set; this.snd.volumes(); return this.ui.shout(this.mute ? 'Sound off' : 'Sound on', '', '', 700); }
      if (n === 'full') { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => this.ui.shout('Full screen is blocked here', '', '', 1200)); return; }
      if (n === 'ui' && this.ui.open) { if (v === 0) { const a = document.activeElement; if (a && a.dataset.act) a.click(); else this.ui.focusStep(0); } else if (v === 1) this.action('pause'); else if (v >= 12) this.ui.focusStep(v === 12 || v === 14 ? -1 : 1); }
    }
    act(a, v) {
      if (a !== 'set') this.snd.play('click'); if (a !== 'set' && a !== 'ask') set.sure = undefined;
      switch (a) {
        case 'continue': return this.play(Math.min(save.open, 11)); case 'stage': return this.play(+v); case 'next': return this.play(Math.min(11, this.i + 1)); case 'restart': return this.play(this.i);
        case 'map': this.sub = null; return this.map(); case 'title': return this.title(); case 'pause': return this.action('pause'); case 'awards': return this.ui.awards(AWARDS, save.awards);
        case 'resume': this.paused = false; this.input.release(); this.ui.hide(); return; case 'brazier': this.paused = false; this.ui.hide(); this.input.release(); if (!this.s.p.dead) this.s.die(); return;
        case 'help': this.sub = 'help'; return this.ui.help(this.input.touch); case 'settings': this.sub = 'settings'; return this.ui.settings(set); case 'back': this.sub = null; if (this.phase === 'play') return this.ui.pause(this.def); return this.ui.title(save);
        case 'ask': set.sure = true; return this.ui.settings(set, true); case 'wipe': { const b = blank(); for (const k of ['open', 'sparks', 'best', 'up', 'awards', 'flame']) save[k] = b[k]; this.rd.flame = 'ember'; persist(); this.sub = null; if (this.phase === 'play') this.title(); else this.ui.title(save); return; }
        case 'buy': { const u = QS.UPGRADES.find((q) => q[0] === v); if (!u || save.up[v] || save.sparks < u[3]) return; save.sparks -= u[3]; save.up[v] = 1; persist(); this.snd.play('brazier'); if (QS.UPGRADES.every((q) => save.up[q[0]])) this.award('coat'); return this.map(true); }
        case 'flame': save.flame = this.rd.flame = v; persist(); return this.map(true);
        case 'set': { const [k, x] = v.split(':'), range = k === 'sfx' || k === 'music'; set[k] = x === 'true' ? true : x === 'false' ? false : isNaN(+x) ? x : +x; persist(); if (range) { this.snd.volumes(); if (k === 'sfx') this.snd.play('spark', 1); return; } this.snd.play('click'); if (k === 'assist' && this.phase === 'play') { const s = this.s, max = 3 + (x === 'extra' ? 2 : 0) + (save.up.coat ? 1 : 0); s.o.assist = x; s.p.hp = clamp(s.p.hp + max - s.max, 1, max); s.max = max; } return this.ui.settings(set, true); }
      }
    }

    // ----- one simulation step ------------------------------------------------------------------------
    step() {
      const s = this.s, p = s.p, fx = this.fx, quiet = this.phase !== 'play'; if (this.stop > 0) { this.stop--; return; }
      s.tick(this.auto ? this.auto.next(s) : this.phase === 'play' ? this.input.read() : IDLE); for (const e of s.ev) this.event(e, quiet); s.ev.length = 0;
      const C = QS.FLAMES[this.rd.flame]; if (p.dash) { for (let i = 0; i < 3; i++) fx.add(p.x - p.dx * i * 3 + (R() - 0.5) * 9, p.y - 9 + (R() - 0.5) * 10, -p.dx * R() * 1.4, -p.dy * R() * 1.4 - 0.2, 16 + R() * 14, C[1 + (R() * 3 | 0)], 3, { g: -0.02, glow: 0.6, fade: 1 }); } else if (s.t % 5 === 0 && this.rd.plume[6] && !p.dead) { const q = this.rd.plume[6]; fx.add(q.x, q.y, (R() - 0.5) * 0.5, -0.4 - R() * 0.5, 18 + R() * 14, C[1 + (R() * 2 | 0)], 1.4, { g: -0.01, glow: 0.4 }); }
      if (p.on && Math.abs(p.vx) > 1.6 && s.t % 11 === 0) { if (!quiet) this.snd.play('step'); fx.add(p.x - p.face * 6, p.y - 1, -p.vx * 0.15, -0.3 - R() * 0.4, 14, this.sc.L.cap[1], 2, { g: 0.03 }); } if (p.wall && s.t % 4 === 0) fx.add(p.x + p.wall * 8, p.y - 4, -p.wall * 0.4, -0.3, 14, this.sc.L.rock[0], 2, { g: 0.05 });
      if (p.glide && s.t % 4 === 0) fx.add(p.x + (R() - 0.5) * 16, p.y, 0, 0.7, 16, '#ffe7b0', 1, { g: -0.03, glow: 0.3 }); for (const i of s.items) if ((i.k === 'brazier' || i.k === 'forge') && i.t && s.t % 6 === 0 && Math.abs(i.x - p.x) < 420) fx.add(i.x + (R() - 0.5) * (i.k === 'forge' ? 26 : 10), i.y - 30, (R() - 0.5) * 0.4, -0.7 - R(), 34, '#ffb13d', 1.4, { g: -0.01, glow: 0.5 });
      fx.step(this.def.world, this.rd.W); for (let i = this.pop.length - 1; i >= 0; i--) if (++this.pop[i].t > 50) this.pop.splice(i, 1);
      this.rd.follow(s); const shut = p.dead && p.dead < 16 && (p.back || p.dead < 12); this.iris = clamp(this.iris + (shut ? -0.09 : 0.045), 0, 1);
      if (this.phase === 'title' && (s.done > 110 || this.auto.over)) this.demo(); if (this.phase === 'play' && s.done > (this.def.boss ? 150 : 115)) this.finish();
    }
    event(e, quiet) {
      const fx = this.fx, x = e.x, y = e.y, L = this.sc.L, say = (n, v) => { if (!quiet) this.snd.play(n, v); }, C = QS.FLAMES[this.rd.flame], dust = (n, c) => fx.burst(n, x, y - 1, 1.3, [c || L.cap[1], L.rock[0]], 20, 2, { g: 0.04 }), shake = (v) => { fx.shake = Math.max(fx.shake, v); };
      switch (e.type) {
        case 'jump': dust(5); say('jump'); break; case 'walljump': dust(6, L.rock[0]); say('wall'); break; case 'land': dust(3 + e.v | 0); say('land', clamp(e.v / 6, 0.3, 1)); break; case 'dash': fx.ring(x, y, C[1], 24); fx.punch = 0.014; fx.ab = 0.4; say('dash'); break;
        case 'crack': fx.burst(4, x, y + 4, 0.8, [L.cap[1]], 18, 2); say('crack'); break; case 'crumble': fx.burst(12, x, y, 1.6, [L.cap[1], L.cap[0], L.rock[1]], 30, 3); say('crumble'); break; case 'melt': fx.burst(14, x, y, 2, ['#bfe9fb', '#ffffff', '#5fb4e6'], 28, 2.4, { g: 0.08, glow: 0.3 }); say('melt'); break; case 'smash': fx.burst(16, x, y, 2.8, ['#c98a55', '#8a5a34', '#5a3420'], 34, 3); shake(3); this.stop = Math.max(this.stop, 2); say('smash'); break;
        case 'spark': fx.burst(6, x, y, 1.4, ['#fff3c4', '#ffc23d'], 16, 1.6, { g: 0, glow: 0.7, drag: 0.93 }); say('spark', e.n); break; case 'rune': fx.burst(34, x, y, 3, ['#7df0ff', '#ffffff', '#3aa8d8'], 44, 2, { g: 0, glow: 0.9, drag: 0.95 }); fx.ring(x, y, '#7df0ff', 54); this.pop.push({ x, y: y - 16, t: 0, text: 'RUNE ' + this.s.runes.filter(Boolean).length + ' OF 3', col: '#7df0ff' }); this.stop = 4; say('rune'); break;
        case 'heal': fx.burst(12, x, y - 10, 1.4, ['#ff8a2b', '#ffd23f'], 28, 2, { g: -0.04, glow: 0.7 }); this.pop.push({ x, y: y - 30, t: 0, text: 'HEART', col: '#ffd23f' }); say('heal'); break; case 'lamp': fx.burst(14, x, y, 2, ['#fff6d0', '#ffd76a'], 22, 2, { g: 0, glow: 0.8, drag: 0.93 }); fx.ring(x, y, '#ffd76a', 30); say('lamp'); break; case 'relit': fx.ring(x, y, '#ffd76a', 18); break;
        case 'bellows': dust(12, '#fff3d6'); shake(2); say('bellows'); break; case 'brazier': fx.burst(34, x, y - 26, 2.8, C, 44, 2.4, { g: -0.03, glow: 0.9, drag: 0.96 }); fx.ring(x, y - 24, '#ffd23f', 60); this.pop.push({ x, y: y - 48, t: 0, text: 'SAVED', col: '#ffd23f' }); say('brazier'); break;
        case 'forge': fx.burst(90, x, y - 24, 4.2, C, 70, 3, { g: -0.02, glow: 1, drag: 0.97 }); fx.ring(x, y - 24, '#fff3c4', 160); fx.flash = 0.35; shake(6); say('forge'); if (!quiet) this.ui.shout('Forge lit', '', 'good', 1700); break;
        case 'creak': say('creak'); fx.burst(4, x, y + 4, 0.6, ['#e8faff'], 20, 1.4); break; case 'shatter': fx.burst(10, x, y, 1.8, ['#e8faff', '#8fc6e6'], 22, 2); if (Math.abs(x - this.s.p.x) < 300) say('shatter'); break; case 'snort': fx.burst(6, x, y - 14, 1, ['#fff'], 18, 2, { g: -0.02 }); say('snort'); break; case 'spit': fx.burst(6, x, y, 1.2, ['#fff', '#ffe0b0'], 18, 2.4, { g: -0.02 }); say('spit'); break;
        case 'thud': dust(12); shake(4); say('thud'); break; case 'clang': fx.burst(12, x, y, 2.8, ['#fff3c4', '#ffd23f'], 16, 1.6, { glow: 0.9 }); shake(3); say('clang'); break; case 'puff': fx.burst(7, x, y, 1.2, e.k === 'ice' ? ['#e8faff', '#8fc6e6'] : e.k === 'gear' ? ['#e8edf2', '#a7b2bf'] : ['#fff', '#ffd9a0'], 18, 2, { g: 0 }); break;
        case 'kill': fx.burst(22, x, y, 2.8, { soot: ['#38323f', '#5a5266', '#ffd76a'], moth: ['#b6aede', '#f2ecff', '#ffd76a'], kettle: ['#c96f3f', '#ffb47a', '#fff'], ram: ['#cf9c3c', '#ffe08a', '#a7b2bf'] }[e.k] || ['#fff'], 32, 2.6, { glow: 0.2 }); fx.ring(x, y, '#fff3c4', 26); this.stop = 4; shake(4); fx.punch = 0.02; say('kill'); break;
        case 'hurt': fx.burst(18, x, y, 2.6, C, 30, 2.4, { glow: 0.6 }); shake(9); fx.ab = 1.4; fx.flash = 0.22; this.stop = 5; say('hurt'); break; case 'die': fx.burst(50, x, y, 3.4, C, 56, 3, { g: -0.01, glow: 0.9, drag: 0.96 }); say('die'); break; case 'respawn': this.rd.snap(this.s); this.iris = 0; fx.burst(24, x, y - 9, 2, C, 32, 2, { g: -0.02, glow: 0.8, drag: 0.95 }); break;
        case 'slag': shake(10); say('roar'); if (!quiet) this.ui.shout('Climb!', 'The slag is rising', 'bad', 1500); break; case 'roar': shake(9); fx.ab = 0.8; say('roar'); if (!quiet) this.ui.shout(QS.BOSSES[this.s.boss.k], '', 'bad', 1400); break; case 'hoof': dust(5); shake(1.6); say('hoof'); break; case 'flap': fx.burst(5, x, y - 20, 1.4, ['#f4fbff', '#b4d6ea'], 34, 2, { g: 0.02 }); say('flap'); break;
        case 'crash': dust(30); shake(13); fx.punch = 0.03; say('crash'); break; case 'toss': say('spit'); break; case 'belts': say('belts'); break; case 'wind': say('wind'); break; case 'warn': shake(3); say('snort'); break; case 'erupt': shake(12); fx.flash = 0.16; say('erupt'); break;
        case 'bosshit': fx.burst(46, x, y - 30, 4.4, ['#fff3c4', '#ffd23f', '#ff8a2b'], 44, 3, { glow: 0.9, drag: 0.97 }); fx.ring(x, y - 30, '#fff', 80); this.stop = 9; shake(13); fx.flash = 0.28; fx.ab = 1.2; fx.punch = 0.045; say('bosshit'); break; case 'bossdown': for (let i = 0; i < 5; i++) fx.burst(30, x + (R() - 0.5) * 60, y - 10 - R() * 60, 3.6, ['#fff3c4', '#ffd23f', '#ff8a2b', '#e8441a'], 80, 3, { g: -0.01, glow: 0.9, drag: 0.97 }); this.stop = 16; shake(18); say('bossdown'); if (!quiet) this.ui.shout('Defeated', 'Now light the forge', 'good', 2000); break;
      }
    }
    song() { if (this.phase !== 'play') return 'title'; const B = this.s.boss; if (B) return B.hp > 0 && B.st !== 'sleep' ? 'boss' : this.s.done || B.hp > 0 ? null : 'w' + this.def.world; return this.s.done && this.s.done < 140 ? null : 'w' + this.def.world; }
    signText() { const p = this.s.p; let b = null, d = 52; for (const q of this.s.signs) { const k = Math.abs(q.x - p.x); if (k < d && Math.abs(q.y - p.y) < 70) { d = k; b = q; } } return b ? (this.input.touch ? b.touch : b.text) : ''; }
    draw(al) { this.rd.draw(this.s, this.sc, this.fx, this.time, al, { pop: this.pop, had: this.phase === 'play' && save.best[this.i] ? save.best[this.i].r : null, still: calm, iris: this.iris }); if (this.phase === 'play') this.ui.hud(this.s, this.paused ? '' : this.signText()); }
    frame(now) {
      requestAnimationFrame((t) => this.frame(t)); if (this.hold) return; const raw = this.last ? now - this.last : 16.7, ms = Math.min(raw, 100); this.last = now;
      try { this.input.poll(); if (!document.hidden) this.rd.pace(raw > 400 ? 16 : raw); if (!this.paused) { this.time += ms / 1000; this.acc += ms * (this.phase === 'play' ? set.speed : 1) / (1000 / 60); let n = 0; while (this.acc >= 1 && n++ < 6) { this.acc--; this.step(); if (this.paused) break; } if (this.acc > 1) this.acc = 0; } this.draw(this.paused || this.stop ? 1 : this.acc); this.snd.music(this.paused ? null : this.song()); } catch (e) { if (this.errs++ < 5) console.error('[iron-ember] frame failed', e); }
    }
  }
  const go = () => { QS.game = new Game(); }; if (document.fonts && document.fonts.ready) go(); else addEventListener('load', go);
})(globalThis.QS);
