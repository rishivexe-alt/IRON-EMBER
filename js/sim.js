// One stage: the hero, the terrain, hazards and creatures. Fixed 60 steps a second, no DOM, no randomness.
(function (QS) {
  'use strict';
  const { TS, MOVE: M, T, clamp } = QS, PI2 = Math.PI * 2, W2 = 7, HT = 18;
  const SOLID = [0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0], sgn = Math.sign;
  const EN = { soot: [9, 15], moth: [9, 14], urchin: [9, 14], kettle: [10, 19], ram: [13, 18] };   // half width, height

  class Stage {
    // o: { hearts, up: { coat, lode, glide, long }, assist }
    constructor(def, o) {
      this.def = def; this.o = o = o || {}; this.up = o.up || {}; this.w = def.w; this.h = def.h; this.map = Uint8Array.from(def.map); this.pw = def.w * TS; this.ph = def.h * TS; this.t = 0; this.time = 0; this.max = (o.hearts || 3) + (this.up.coat ? 1 : 0); this.sparks = 0; this.runes = [0, 0, 0]; this.deaths = 0; this.hits = 0; this.done = 0; this.crumb = new Map(); this.shots = []; this.ev = []; this.boss = null; this.slag = null; this.started = false;
      this.items = []; this.foes = []; this.plats = []; this.traps = []; this.signs = []; let ri = 0;
      for (const e of def.ents) { const x = (e.x + 0.5) * TS, y = (this.h - e.y) * TS, k = e.k; if (k === 'start') this.cp = { x, y }; else if (k === 'spark' || k === 'rune' || k === 'lamp' || k === 'heart' || k === 'bellows' || k === 'brazier' || k === 'forge') this.items.push({ k, x, y: k === 'spark' || k === 'lamp' || k === 'rune' || k === 'heart' ? y - 10 : y, on: 1, t: 0, i: k === 'rune' ? ri++ : 0 }); else if (k === 'plat') this.plats.push({ x, y: y - TS, w: e.w * TS, dx: (e.dx || 0) * TS, dy: -(e.dy || 0) * TS, T: e.T || 240, f: e.f || 0, px: x, py: y - TS, ox: 0, oy: 0 }); else if (k === 'saw' || k === 'jet' || k === 'icicle') this.traps.push({ k, x, y: k === 'saw' ? y - 10 : y, bx: x, by: k === 'saw' ? y - 10 : y, dx: (e.dx || 0) * TS, dy: -(e.dy || 0) * TS, T: e.T || 200, f: e.f || 0, r: e.r || 17, len: (e.len || 3) * TS, on: 0, t: 0, st: 0 }); else if (k === 'sign') this.signs.push({ x, y, text: e.text, touch: e.touch || e.text }); else if (k === 'boss') this.bossDef = { k: e.b, x, y }; else this.foes.push(this.foe(k, x, y)); }
      this.p = { x: this.cp.x, y: this.cp.y, vx: 0, vy: 0, face: 1, on: 0, plat: null, coy: 0, buf: 0, dash: 0, dx: 0, dy: 0, can: 1, cd: 0, inv: 0, hp: this.max, wall: 0, wl: 0, lock: 0, held: false, dheld: false, cut: false, drop: 0, air: 0, dead: 0, sx: this.cp.x, sy: this.cp.y, px: this.cp.x, py: this.cp.y, glide: 0, squash: 0 };
      if (this.bossDef) this.boss = QS.makeBoss(this, this.bossDef);
      if (def.rise) this.slag = { y: this.ph + 40, base: this.ph + 40, go: false };
    }
    foe(k, x, y) { return { k, x, y, x0: x, y0: y, px: x, py: y, vx: k === 'soot' ? -0.7 : k === 'urchin' ? -0.55 : k === 'ram' ? -0.5 : 0, face: -1, t: 0, st: 0, alive: 1 }; }
    // Fast copy for the stage solver.
    clone() { const s = Object.create(Stage.prototype); Object.assign(s, this); s.ev = []; s.p = Object.assign({}, this.p); s.runes = this.runes.slice(); s.crumb = this.crumb.size ? new Map([...this.crumb].map(([k, v]) => [k, v])) : new Map(); s.map = this.map; s.own = false; s.shots = this.shots.map((q) => Object.assign({}, q)); const near = (a) => { const o = a.slice(); for (let i = 0; i < o.length; i++) if (Math.abs(o[i].x - this.p.x) < 700) o[i] = Object.assign({}, o[i]); return o; }; s.items = near(this.items); s.foes = near(this.foes); s.traps = near(this.traps); s.plats = this.plats.map((q) => Object.assign({}, q)); if (s.p.plat) s.p.plat = s.plats[this.plats.indexOf(this.p.plat)]; if (this.boss) s.boss = Object.assign(Object.create(Object.getPrototypeOf(this.boss)), this.boss, { s }); if (this.slag) s.slag = Object.assign({}, this.slag); return s; }
    put(tx, ty, v) { if (this.own === false) { this.map = this.map.slice(); this.own = true; } this.map[ty * this.w + tx] = v; }
    at(tx, ty) { if (tx < 0 || tx >= this.w) return T.ROCK; if (ty < 0 || ty >= this.h) return T.AIR; return this.map[ty * this.w + tx]; }
    solid(tx, ty) { return SOLID[this.at(tx, ty)]; }
    solidPx(x, y) { return this.solid(Math.floor(x / TS), Math.floor(y / TS)); }
    emit(type, o) { this.ev.push(Object.assign({ type }, o)); }

    // inp: { x, y, jump, dash } with jump and dash held states.
    tick(inp) {
      this.t++; const p = this.p; p.px = p.x; p.py = p.y; if (!this.done && this.started) this.time++; if (inp.x || inp.jump || inp.dash) this.started = true;
      for (const q of this.plats) { q.px = q.x; q.py = q.y; if (q.bx == null) { q.bx = q.x; q.by = q.y; } const k = 0.5 - 0.5 * Math.cos((this.t / q.T + q.f) * PI2); q.x = q.bx + q.dx * k; q.y = q.by + q.dy * k; q.ox = q.x - q.px; q.oy = q.y - q.py; }
      for (const [k, v] of this.crumb) { this.crumb.set(k, v + 1); if (v === 26) { this.put(k % this.w, Math.floor(k / this.w), 0); this.emit('crumble', { x: (k % this.w + 0.5) * TS, y: (Math.floor(k / this.w) + 0.5) * TS }); } if (v > 190 && !(Math.abs((k % this.w + 0.5) * TS - p.x) < 22 && Math.abs((Math.floor(k / this.w) + 0.5) * TS - p.y + 9) < 24)) { this.put(k % this.w, Math.floor(k / this.w), T.CRUMB); this.crumb.delete(k); } }
      if (p.dead) { if (--p.dead === 0) this.respawn(); this.creatures(); return; }
      if (this.done) { this.done++; const b = this.boss; if (b) { b.t++; b.px = b.x; b.py = b.y; if (b.fl > 0) b.fl--; } p.vx *= 0.8; p.vy = Math.min(p.vy + M.grav, 5); this.moveY(p); this.creatures(); return; }
      this.steer(inp); this.touch(); this.trapsTick(); this.creatures(); if (this.boss) this.boss.tick();
      const s = this.slag; if (s) { if (!s.go && p.y < this.ph - TS * 6) { s.go = true; this.emit('slag', {}); } if (s.go) s.y -= Math.max(this.def.rise, (s.y - p.y - 330) * 0.02); if (p.y > s.y + 6) this.fatal(); }
      if (p.y > this.ph + 30) this.fatal();
    }
    steer(inp) {
      const p = this.p; if (p.inv > 0) p.inv--; if (p.cd > 0) p.cd--; if (p.drop > 0) p.drop--; if (p.lock > 0) p.lock--; p.squash *= 0.82;
      if (inp.jump && !p.held) p.buf = M.buffer; else if (p.buf > 0) p.buf--; if (inp.dash && !p.dheld) p.dbuf = 6; else if (p.dbuf > 0) p.dbuf--;
      const ix = p.lock ? 0 : inp.x;
      if (p.on) p.can = 1;
      if (p.dbuf > 0 && p.can && !p.dash && !p.cd) {
        let dx = Math.abs(inp.x) > 0.3 ? sgn(inp.x) : 0, dy = Math.abs(inp.y) > 0.4 ? sgn(inp.y) : 0; if (!dx && !dy) dx = p.face; if (p.on && dy > 0) { dy = 0; dx = dx || p.face; } const n = Math.hypot(dx, dy);
        p.dash = M.dashT + (this.up.long ? 3 : 0); p.dx = dx / n; p.dy = dy / n; p.can = 0; p.cd = 16; p.dbuf = 0; if (dx) p.face = dx; p.on = 0; p.plat = null; p.cut = false; this.emit('dash', { x: p.x, y: p.y - 9, dx: p.dx, dy: p.dy });
      }
      if (p.dash > 0) { p.dash--; p.vx = p.dx * M.dash; p.vy = p.dy * M.dash; if (p.buf > 0 && (p.coy > 0 || p.wl > 0)) this.leap(ix); else if (!p.dash) { p.vx *= 0.42; p.vy *= p.dy < 0 ? 0.42 : 0.5; } }
      else {
        const ice = p.on === T.ICE || p.on === T.MELT, want = ix * M.run, a = p.on ? (ice ? M.ice : M.acc) : M.air; let v = p.vx;
        if (Math.abs(v) > M.run && sgn(v) === sgn(want) && want) v += (want - v) * (p.on ? 0.12 : 0.03); else v += clamp(want - v, -a, a); p.vx = v; if (ix && !p.lock) p.face = sgn(ix);
        const up = p.vy < 0; p.glide = 0; p.vy += up && Math.abs(p.vy) < 1.2 && inp.jump ? M.grav * 0.7 : up ? M.grav : M.fall; if (p.vy > M.max) p.vy = M.max; if (this.up.glide && inp.jump && p.vy > 1.3 && !p.buf && p.air > 12) { p.vy = 1.3; p.glide = 1; }
        if (up && !inp.jump && !p.cut && p.vy < -2.4) { p.vy *= M.cut; p.cut = true; }
        // Clinging to walls slows the fall.
        p.wall = 0; if (!p.on && ix) { const X = p.x + sgn(ix) * (W2 + 1.5); if (this.solidPx(X, p.y - 4) || this.solidPx(X, p.y - 14)) { p.wall = sgn(ix); if (p.vy > M.wall) p.vy = M.wall; p.wl = 7; p.wd = p.wall; } } if (!p.wall && p.wl > 0) p.wl--;
        if (p.buf > 0) this.leap(ix, inp);
      }
      p.held = inp.jump; p.dheld = inp.dash;
      let cx = p.vx; if (p.on === T.RIGHT) cx += 1.25; else if (p.on === T.LEFT) cx -= 1.25; if (p.plat) { cx += p.plat.ox; if (p.plat.oy) p.y += p.plat.oy; } this.moveX(p, cx); this.moveY(p);
      if (p.on) { p.air = 0; p.coy = M.coyote; } else { p.air++; if (p.coy > 0) p.coy--; }
      // Remember firm ground, in case of a fall.
      if (p.on && !p.plat && p.on !== T.CRUMB && p.on !== T.LEDGE && this.t % 6 === 0) { const tx = Math.floor(p.x / TS), ty = Math.floor((p.y + 2) / TS); let ok = 1; for (let i = -2; i <= 2; i++) { if (!this.solid(tx + i, ty)) ok = 0; for (let j = 1; j < 3; j++) { const q = this.at(tx + i, ty - j); if (q === T.THORN || q === T.SLAG) ok = 0; } } if (ok) for (const f of this.foes) if (f.alive && Math.abs(f.x - p.x) < 60 && Math.abs(f.y - p.y) < 40) ok = 0; if (ok) { p.sx = p.x; p.sy = p.y; } }
    }
    leap(ix, inp) {
      const p = this.p;
      if (p.coy > 0) { const under = this.at(Math.floor(p.x / TS), Math.floor((p.y + 2) / TS)); if (inp && inp.y > 0.5 && p.on && (under === T.LEDGE || under === T.CRUMB || p.plat)) { p.drop = 9; p.buf = 0; p.on = 0; p.plat = null; p.coy = 0; p.y += 2; return; } if (p.dash) { p.dash = 0; p.vx = p.dx * M.dash * 0.62; } if (p.plat) { p.vx += p.plat.ox * 0.7; } p.vy = -M.jump; }
      else if (p.wl > 0) { p.dash = 0; p.vy = -M.wjy; p.vx = -p.wd * M.wjx; p.face = -p.wd; p.lock = 7; p.wl = 0; p.wall = 0; this.emit('walljump', { x: p.x + p.wd * 8, y: p.y - 8, d: -p.wd }); p.buf = 0; p.cut = false; return; } else return;
      p.on = 0; p.plat = null; p.coy = 0; p.buf = 0; p.cut = false; p.squash = -1; this.emit('jump', { x: p.x, y: p.y });
    }
    moveX(p, d) {
      if (!d) return; p.x += d; const s = sgn(d), X = p.x + s * W2, tx = Math.floor((X - (s > 0 ? 0.001 : 0)) / TS); for (const yy of [p.y - 1, p.y - HT / 2, p.y - HT + 1]) { const ty = Math.floor(yy / TS); if (this.solid(tx, ty)) { if (p.dash && this.smash(tx, ty)) { if (this.at(tx, ty) === 0) continue; } p.x = s > 0 ? tx * TS - W2 : (tx + 1) * TS + W2; if (!p.dash) p.vx = 0; return; } }
    }
    moveY(p) {
      const was = p.y, d = p.vy; p.y += d; const l = Math.floor((p.x - W2 + 0.01) / TS), r = Math.floor((p.x + W2 - 0.01) / TS), prev = p.on, pp = p.plat; p.on = 0; p.plat = null;
      if (d >= 0) {
        const ty = Math.floor(p.y / TS); let hit = 0; for (let tx = l; tx <= r; tx++) { const t = this.at(tx, ty); if (SOLID[t]) { if (p.dash && p.dy > 0 && this.smash(tx, ty)) continue; if (!hit || Math.abs((tx + 0.5) * TS - p.x) < TS / 2) hit = t; } else if ((t === T.LEDGE || t === T.CRUMB) && !p.drop && was <= ty * TS + 0.6) { if (!hit) hit = t; if (t === T.CRUMB) { const k = ty * this.w + tx; if (!this.crumb.has(k)) { this.crumb.set(k, 0); this.emit('crack', { x: (tx + 0.5) * TS, y: ty * TS }); } } } }
        if (hit) { p.y = ty * TS; this.land(p, d, prev || pp); p.on = hit; return; }
        if (!p.drop) for (const q of this.plats) if (p.x > q.x - 10 - 4 && p.x < q.x - 10 + q.w + 4 && p.y >= q.y && was <= q.py + 3 + Math.max(0, q.oy)) { p.y = q.y; this.land(p, d, prev || pp); p.on = T.LEDGE; p.plat = q; return; }
      } else {
        const ty = Math.floor((p.y - HT) / TS); let a = this.solid(l, ty), b = this.solid(r, ty);
        if (a || b) {
          if (p.dash) { if (a) this.smash(l, ty); if (b) this.smash(r, ty); a = this.solid(l, ty); b = this.solid(r, ty); if (!a && !b) return; }
          // Slip round a corner instead of bumping it.
          if (!(a && b)) { const nx = a ? (l + 1) * TS + W2 : r * TS - W2; if (Math.abs(nx - p.x) < 7 && !this.solidPx(nx, p.y - HT + 1)) { p.x = nx; return; } }
          p.y = (ty + 1) * TS + HT; p.vy = 0; if (p.dash && p.dy < 0) p.dash = 0;
        }
      }
    }
    land(p, d, was) { if (!was && d > 2.4) { p.squash = Math.min(1, d / 7); this.emit('land', { x: p.x, y: p.y, v: d }); } p.vy = 0; if (p.dash && p.dy > 0) p.dash = 0; }
    smash(tx, ty) { const t = this.at(tx, ty); if (t !== T.MELT && t !== T.CRATE) return false; this.put(tx, ty, 0); this.emit(t === T.MELT ? 'melt' : 'smash', { x: (tx + 0.5) * TS, y: (ty + 0.5) * TS }); for (const [a, b] of [[0, 1], [0, -1]]) if (this.at(tx + a, ty + b) === t) { this.put(tx + a, ty + b, 0); this.emit(t === T.MELT ? 'melt' : 'smash', { x: (tx + a + 0.5) * TS, y: (ty + b + 0.5) * TS }); } return true; }

    touch() {
      const p = this.p, l = Math.floor((p.x - 4) / TS), r = Math.floor((p.x + 4) / TS), t = Math.floor((p.y - 14) / TS), b = Math.floor((p.y - 2) / TS);
      for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) { const q = this.at(x, y); if (q === T.THORN && p.y - 1 > y * TS + 8) return this.fatal(); if (q === T.SLAG && p.y > y * TS + 6) return this.fatal(); }
      for (const i of this.items) {
        if (!i.on) { if (i.k === 'lamp' && ++i.t > 110) { i.on = 1; i.t = 0; this.emit('relit', { x: i.x, y: i.y }); } continue; } const dx = i.x - p.x, dy = i.y - (p.y - 9); if (Math.abs(dx) > 110) continue;
        if (i.k === 'spark') { if (this.up.lode) { const d = Math.hypot(dx, dy); if (d < 74) { i.x -= dx / d * 4.6; i.y -= dy / d * 4.6; } } if (Math.abs(dx) < 15 && Math.abs(dy) < 17) { i.on = 0; this.sparks++; if (this.sparks % 40 === 0 && p.hp < this.max) { p.hp++; this.emit('heal', { x: p.x, y: p.y }); } this.emit('spark', { x: i.x, y: i.y, n: this.sparks }); } }
        else if (i.k === 'rune') { if (Math.abs(dx) < 18 && Math.abs(dy) < 20) { i.on = 0; this.runes[i.i] = 1; this.emit('rune', { x: i.x, y: i.y, i: i.i }); } }
        else if (i.k === 'heart') { if (Math.abs(dx) < 16 && Math.abs(dy) < 18 && p.hp < this.max) { i.on = 0; p.hp++; this.emit('heal', { x: i.x, y: i.y }); } }
        else if (i.k === 'lamp') { if (Math.abs(dx) < 17 && Math.abs(dy) < 19 && !p.can) { i.on = 0; i.t = 0; p.can = 1; p.cd = 0; if (p.vy > 0) p.vy = 0; this.emit('lamp', { x: i.x, y: i.y }); } }
        else if (i.k === 'bellows') { i.t = Math.max(0, i.t - 1); if (Math.abs(dx) < 17 && p.vy >= 0 && p.y > i.y - 12 && p.y <= i.y + 2) { p.vy = -M.spring; p.y = i.y - 12; p.on = 0; p.plat = null; p.can = 1; p.dash = 0; p.cut = true; p.coy = 0; p.air = 1; p.squash = -1; i.t = 16; this.emit('bellows', { x: i.x, y: i.y }); } }
        else if (i.k === 'brazier') { if (i.t === 0 && Math.abs(dx) < 20 && Math.abs(i.y - p.y) < 34) { i.t = 1; this.cp = { x: i.x, y: i.y }; p.hp = this.max; this.emit('brazier', { x: i.x, y: i.y }); } }
        else if (i.k === 'forge') { if (Math.abs(dx) < 22 && Math.abs(i.y - p.y) < 34 && !(this.boss && this.boss.hp > 0)) { i.t = 1; this.done = 1; p.dash = 0; this.emit('forge', { x: i.x, y: i.y }); return; } }
      }
    }
    trapsTick() {
      const p = this.p; for (const q of this.traps) {
        if (Math.abs(q.bx - p.x) > 560) continue; q.px = q.x; q.py = q.y; const f = (this.t / q.T + q.f) % 1;
        if (q.k === 'saw') { const k = 0.5 - 0.5 * Math.cos(f * PI2); q.x = q.bx + q.dx * k; q.y = q.by + q.dy * k; if (Math.hypot(q.x - p.x, q.y - p.y + 9) < q.r + 5) this.hurt(q.x); }
        else if (q.k === 'jet') { q.on = f < 0.42 ? 1 : f > 0.8 ? 2 : 0; if (q.on === 1 && Math.abs(p.x - q.x) < 12 && p.y > q.y - q.len + 6 && p.y - HT < q.y - 2) this.hurt(q.x); }
        else if (q.k === 'icicle') { const top = q.by - TS; if (q.st === 0) { q.y = q.by; if (Math.abs(p.x - q.x) < 26 && p.y > q.by && p.y < q.by + 210) { q.st = 1; q.t = 0; this.emit('creak', { x: q.x, y: top }); } } else if (q.st === 1) { if (++q.t > 17) { q.st = 2; q.t = 0; } } else if (q.st === 2) { q.t++; q.y += Math.min(6.4, q.t * 0.34); if (Math.abs(p.x - q.x) < 11 && p.y > q.y - 18 && p.y - HT < q.y + 2) this.hurt(q.x); if (this.solidPx(q.x, q.y + 2) || q.y > this.ph) { q.st = 3; q.t = 0; this.emit('shatter', { x: q.x, y: q.y }); } } else if (++q.t > 170) q.st = 0; }
      }
    }
    creatures() {
      const p = this.p;
      for (const f of this.foes) {
        if (!f.alive || Math.abs(f.x - p.x) > 480 || Math.abs(f.y - p.y) > 330) continue; f.t++; f.px = f.x; f.py = f.y; const edge = (d, v) => this.solidPx(f.x + d * (EN[f.k][0] + v), f.y - 8) || this.traction(f.x + d * (EN[f.k][0] - 2 + v), f.y + 3) === 0;
        if (f.k === 'soot' || f.k === 'urchin') { if (edge(sgn(f.vx), 1)) f.vx = -f.vx; f.x += f.vx; f.face = sgn(f.vx); }
        else if (f.k === 'moth') { f.x = f.x0 + Math.sin(f.t * 0.021) * 44; f.y = f.y0 + Math.sin(f.t * 0.047) * 20; f.face = p.x > f.x ? 1 : -1; }
        else if (f.k === 'kettle') { f.face = p.x > f.x ? 1 : -1; const d = Math.abs(p.x - f.x); if (f.st > 0) { if (--f.st === 18) { const T0 = clamp(d / 3, 26, 62), vx = clamp((p.x - f.x) / T0, -3.4, 3.4); this.shots.push({ k: 'steam', x: f.x + f.face * 10, y: f.y - 18, vx, vy: -(0.13 * T0) / 2 - (f.y - p.y) / T0 * 0.6, g: 0.13, r: 6, t: 0 }); this.emit('spit', { x: f.x + f.face * 10, y: f.y - 18 }); } } else if (d < 270 && f.t % 120 === 60) f.st = 44; }
        else if (f.k === 'ram') {
          if (f.st === 0) { if (edge(sgn(f.vx), 1)) f.vx = -f.vx; f.x += f.vx; f.face = sgn(f.vx); if (Math.abs(p.y - f.y) < 26 && sgn(p.x - f.x) === f.face && Math.abs(p.x - f.x) < 170) { f.st = 1; f.c = 0; this.emit('snort', { x: f.x, y: f.y }); } }
          else if (f.st === 1) { if (++f.c > 28) { f.st = 2; f.c = 0; } } else if (f.st === 2) { f.x += f.face * 3.9; if (edge(f.face, 4) || ++f.c > 90) { f.st = 3; f.c = 0; this.emit('thud', { x: f.x + f.face * 13, y: f.y }); } } else if (++f.c > 70) { f.st = 0; f.vx = -f.face * 0.5; }
        }
        if (p.dead || this.done) continue; const [hw, hh] = EN[f.k]; if (Math.abs(f.x - p.x) > hw + 6 || p.y < f.y - hh || p.y - HT > f.y - 2) continue;
        const stomp = p.vy > 0.5 && p.py <= f.y - hh * 0.45, armor = f.k === 'urchin' || f.k === 'ram' && f.st !== 3 && p.dash && !stomp && sgn(p.x - f.x) === f.face;
        if (f.k === 'ram' && armor) { p.dash = 0; p.vx = sgn(p.x - f.x) * 4; p.vy = -3; p.lock = 10; p.inv = Math.max(p.inv, 14); this.emit('clang', { x: f.x + f.face * 10, y: f.y - 10 }); } else if (!armor && (p.dash || stomp)) this.kill(f, stomp && !p.dash); else this.hurt(f.x);
      }
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const q = this.shots[i]; q.t++; q.px = q.x; q.py = q.y; q.vy += q.g || 0; q.x += q.vx; q.y += q.vy; let gone = q.t > (q.life || 300) || q.y > this.ph + 40; if (q.roll) { if (this.solidPx(q.x + sgn(q.vx) * q.r, q.y - 4)) gone = true; } else if (!q.ghost && this.solidPx(q.x, q.y)) gone = true;
        const cy = q.roll ? q.y - q.r : q.y; if (!p.dead && !this.done && Math.hypot(q.x - p.x, cy - p.y + 9) < q.r + 6) { if (p.dash && !q.hard) { gone = true; p.can = 1; } else this.hurt(q.x); }
        if (gone) { this.shots.splice(i, 1); this.emit('puff', { x: q.x, y: cy, k: q.k }); }
      }
    }
    traction(x, y) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS), t = this.at(tx, ty); if (this.at(tx, ty - 1) === T.THORN) return 0; return SOLID[t] || t === T.LEDGE ? 1 : 0; }
    kill(f, stomp) { const p = this.p; f.alive = 0; p.can = 1; p.cd = 0; if (stomp || p.dy >= 0) { p.vy = p.held ? -6.6 : -4.6; p.dash = 0; p.vx *= stomp ? 1 : 0.5; p.cut = false; p.on = 0; p.plat = null; } this.kills = (this.kills || 0) + 1; this.emit('kill', { x: f.x, y: f.y - 8, k: f.k, stomp }); }
    hurt(fx) { const p = this.p; if (p.inv || p.dead || this.done) return; this.hits++; if (this.o.assist !== 'safe') p.hp--; p.dash = 0; p.inv = 90; p.plat = null; this.emit('hurt', { x: p.x, y: p.y - 9 }); if (p.hp <= 0) return this.die(); p.vx = (p.x < fx ? -1 : 1) * 3.2; p.vy = -4; p.lock = 14; p.on = 0; p.cut = true; }
    // Falls and slag cost a heart and put you back on firm ground.
    fatal() { const p = this.p; if (p.dead || this.done) return; this.hits++; if (this.o.assist !== 'safe') p.hp--; this.emit('hurt', { x: p.x, y: Math.min(p.y, this.ph) - 9, fall: 1 }); if (p.hp <= 0 || this.slag && this.slag.go) return this.die(); p.dead = 34; p.back = 0; }
    die() { this.deaths++; this.p.dead = 52; this.p.back = 1; this.p.dash = 0; this.emit('die', { x: this.p.x, y: this.p.y - 9 }); }
    respawn() {
      const p = this.p; if (p.back) { p.x = this.cp.x; p.y = this.cp.y; p.hp = this.max; for (const f of this.foes) Object.assign(f, this.foe(f.k, f.x0, f.y0)); this.shots.length = 0; if (this.boss && this.boss.hp > 0) this.boss = QS.makeBoss(this, this.bossDef); if (this.slag) { this.slag.go = false; this.slag.y = Math.min(this.slag.base, p.y + 230); } } else { p.x = p.sx; p.y = p.sy; }
      Object.assign(p, { px: p.x, py: p.y, vx: 0, vy: 0, dash: 0, can: 1, inv: 80, on: 0, plat: null, lock: 0, buf: 0, dbuf: 0, wall: 0, wl: 0 }); p.sx = p.x; p.sy = p.y; this.emit('respawn', { x: p.x, y: p.y, back: p.back });
    }
  }
  QS.Stage = Stage; QS.FOE = EN;
})(globalThis.QS);
