// The four forge keepers. Each one leaves itself open after its big attack.
(function (QS) {
  'use strict';
  const { TS, T, clamp } = QS, sgn = Math.sign;
  class Boss {
    constructor(s, d) { this.s = s; this.k = d.k; this.x = this.px = this.x0 = d.x; this.y = this.py = this.y0 = d.y; this.floor = d.y; this.st = 'sleep'; this.t = 0; this.face = -1; this.open = false; this.vx = this.vy = 0; this.n = 0; this.fl = 0; this.hw = 24; this.ht = 40; this.max = this.hp = { stag: 4, owl: 4, clock: 5, king: 6 }[d.k]; this.init(); }
    init() {} go(st) { this.st = st; this.t = 0; } get rage() { return 1 - this.hp / this.max; }
    ev(type, o) { this.s.emit(type, Object.assign({ x: this.x, y: this.y }, o)); }
    shot(o) { this.s.shots.push(Object.assign({ t: 0, r: 7 }, o)); }
    wave(x) { for (const d of [-1, 1]) this.shot({ k: 'wave', x: x + d * 16, y: this.floor, vx: d * (2.5 + this.rage), vy: 0, roll: 1, r: 8, hard: 1, life: 150 }); }
    tick() {
      const s = this.s, p = s.p; this.t++; if (this.fl > 0) this.fl--; this.px = this.x; this.py = this.y; if (this.st === 'dead') return;
      if (this.st === 'sleep') { if (Math.abs(p.x - this.x) < 300 && s.started) { this.go('wake'); this.ev('roar'); } return; } if (this.st === 'wake') { if (this.t > 60) this.next(); return; }
      if (this.st === 'recoil') { if (this.t > 46) this.next(); } else this.act();
      if (p.dead || s.done || this.gone) return; if (Math.abs(p.x - this.x) > this.hw + 6 || p.y < this.y - this.ht || p.y - 16 > this.y) return;
      const stomp = p.vy > 0.5 && p.py <= this.y - this.ht * 0.5; if (this.open && (p.dash || stomp)) this.hit(); else if (!this.open && this.st !== 'recoil') s.hurt(this.x);
    }
    hit() {
      const s = this.s, p = s.p; this.hp--; this.fl = 24; this.open = false; p.dash = 0; p.can = 1; p.cd = 0; p.vy = -5.4; p.vx = (p.x < this.x ? -1 : 1) * 3; p.on = 0; p.plat = null; p.cut = true; p.lock = 8; p.inv = Math.max(p.inv, 50); this.ev('bosshit', { hp: this.hp });
      if (this.hp <= 0) { this.go('dead'); s.shots.length = 0; this.ev('bossdown'); } else { this.go('recoil'); this.hitEnd(); }
    }
    hitEnd() {}
  }
  // Bramblehorn: charges until it hits a wall, or leaps and sends out shockwaves.
  class Stag extends Boss {
    init() { this.hw = 27; this.ht = 44; }
    next() { this.y = this.floor; this.open = false; this.face = this.s.p.x < this.x ? -1 : 1; this.go(this.n++ % 3 === 2 || this.rage > 0.6 && this.n % 2 ? 'crouch' : 'paw'); }
    act() {
      const s = this.s, w = s.pw; if (this.st === 'paw') { if (this.t === 1) this.ev('snort'); if (this.t > 44 - this.rage * 16) this.go('charge'); }
      else if (this.st === 'charge') { this.x += this.face * (4.4 + this.rage * 1.5); if (this.t % 5 === 0) this.ev('hoof'); if (this.x < TS * 2 + 30 || this.x > w - TS * 2 - 30) { this.x = clamp(this.x, TS * 2 + 30, w - TS * 2 - 30); this.open = true; this.go('dazed'); this.ev('crash', { x: this.x + this.face * 26 }); } }
      else if (this.st === 'dazed') { if (this.t > 115 - this.rage * 30) this.next(); }
      else if (this.st === 'crouch') { if (this.t > 30) { this.vx = clamp((s.p.x - this.x) / 46, -4, 4); this.vy = -6.9; this.go('leap'); this.ev('hoof'); } }
      else if (this.st === 'leap') { this.x = clamp(this.x + this.vx, TS * 2 + 30, w - TS * 2 - 30); this.vy += 0.3; this.y += this.vy; if (this.y >= this.floor) { this.y = this.floor; this.wave(this.x); this.ev('crash'); this.go('rest'); } } else if (this.st === 'rest' && this.t > 44) this.next();
    }
  }
  // The Rime Owl: drops ice from above, then dives and gets its talons stuck.
  class Owl extends Boss {
    init() { this.hw = 24; this.ht = 40; this.y = this.py = this.top = this.floor - 170; }
    next() { this.open = false; this.go('rise'); }
    act() {
      const s = this.s, p = s.p, L = TS * 3 + 20, R = s.pw - L;
      if (this.st === 'rise') { this.y += (this.top - this.y) * 0.07; this.x += (s.pw / 2 - this.x) * 0.02; if (this.t > 50) this.go(this.n++ % 2 ? 'aim' : 'flock'); }
      else if (this.st === 'flock') { this.x = clamp(this.x + Math.sin(this.t * 0.035) * 3.4, L, R); this.y = this.top + Math.sin(this.t * 0.08) * 12; this.face = p.x < this.x ? -1 : 1; const g = 26 - Math.round(this.rage * 9); if (this.t % g === 0) { this.shot({ k: 'ice', x: this.x, y: this.y, vx: 0, vy: 1, g: 0.1, r: 6 }); this.ev('flap'); } if (this.t > 180) this.go('aim'); }
      else if (this.st === 'aim') { this.x += clamp(p.x - this.x, -3.6, 3.6); this.x = clamp(this.x, L, R); this.y = this.top - Math.min(18, this.t * 0.5); if (this.t === 1) this.ev('snort'); if (this.t > 62 - this.rage * 14) { this.vy = 0; this.go('hang'); } }
      else if (this.st === 'hang') { if (this.t > 16) this.go('dive'); } else if (this.st === 'dive') { this.vy = Math.min(9, this.vy + 0.8); this.y += this.vy; if (this.y >= this.floor) { this.y = this.floor; this.open = true; if (this.hp <= 2) this.wave(this.x); this.ev('crash'); this.go('dazed'); } } else if (this.st === 'dazed' && this.t > 110 - this.rage * 25) this.next();
    }
  }
  // Grandfather: rolls gears along belts that keep changing direction, then opens to wind itself up.
  class Clock extends Boss {
    init() { this.hw = 26; this.ht = 62; this.side = 1; }
    next() { this.open = false; if (this.n++) { this.side = -this.side; this.belts(); this.go('hop'); this.vy = -8.2; this.ev('hoof'); } else this.go('toss'); }
    belts() { const s = this.s; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const t = s.at(x, y); if (t === T.RIGHT) s.put(x, y, T.LEFT); else if (t === T.LEFT) s.put(x, y, T.RIGHT); } this.ev('belts'); }
    act() {
      const s = this.s, goal = this.side > 0 ? s.pw - TS * 4 - 10 : TS * 4 + 10; if (this.st === 'hop') { this.x += clamp(goal - this.x, -7.6, 7.6); this.vy += 0.3; this.y += this.vy; if (this.y >= this.floor && this.vy > 0) { this.y = this.floor; if (Math.abs(this.x - goal) < 8) { this.ev('crash'); this.go('toss'); } else this.vy = -5; } }
      else if (this.st === 'toss') { this.face = -this.side; const g = 50 - Math.round(this.rage * 14), n = 3 + (this.hp < 4 ? 1 : 0); if (this.t % g === g - 1) { const k = Math.floor(this.t / g); if (k < n) { const hi = (k + this.n) % 2; this.shot({ k: 'gear', x: this.x + this.face * 30, y: hi ? this.floor - 46 : this.floor, vx: this.face * (2.7 + this.rage), vy: 0, roll: 1, r: 11, hard: 1, life: 260 }); this.ev('toss'); } else { this.open = true; this.go('wind'); this.ev('wind'); } } }
      else if (this.st === 'wind' && this.t > 125 - this.rage * 30) this.next();
    }
  }
  // The Slag King: his fists hang over you, fall, and cool for a moment.
  class King extends Boss {
    init() { this.hw = 27; this.ht = 38; this.side = 1; this.y = this.py = this.top = this.floor - 190; }
    next() { this.open = false; this.side = -this.side; this.go(this.n++ % 3 === 2 ? 'pillars' : 'hover'); this.first = 1; }
    act() {
      const s = this.s, p = s.p, L = TS * 2 + 30, R = s.pw - L; this.gone = this.st === 'pillars';
      if (this.st === 'hover') { if (this.first) { this.first = 0; this.x = this.px = clamp(p.x + this.side * 200, L, R); this.y = this.py = this.top - 90; } this.y += (this.top - this.y) * 0.09; this.x = clamp(this.x + clamp(p.x - this.x, -4.1, 4.1), L, R); if (this.t > 78 - this.rage * 26) this.go('hang'); }
      else if (this.st === 'hang') { if (this.t === 1) this.ev('snort'); if (this.t > 20) { this.vy = 0; this.go('drop'); } } else if (this.st === 'drop') { this.vy = Math.min(10, this.vy + 0.9); this.y += this.vy; if (this.y >= this.floor) { this.y = this.floor; this.open = true; this.wave(this.x); this.ev('crash', { big: 1 }); this.go('cool'); } } else if (this.st === 'cool') { if (this.t > 92 - this.rage * 26) this.next(); }
      else if (this.st === 'pillars') { this.y = this.top - 120; if (this.t === 1) { this.cols = []; const n = 5, o = (this.n % 2) * 0.5; for (let i = 0; i < n; i++) this.cols.push(L - 10 + (R - L + 20) * ((i + o) / (n - 0.5))); this.ev('warn'); } if (this.t === 50) this.ev('erupt'); if (this.t > 50 && this.t < 92) for (const c of this.cols) if (Math.abs(p.x - c) < 19) s.hurt(c); if (this.t > 112) { this.gone = false; this.next(); } }
    }
    hitEnd() { this.y = this.floor; }
  }
  QS.makeBoss = (s, d) => new { stag: Stag, owl: Owl, clock: Clock, king: King }[d.k](s, d);
  QS.BOSSES = { stag: 'Bramblehorn', owl: 'The Rime Owl', clock: 'Grandfather', king: 'The Slag King' };
})(globalThis.QS);
