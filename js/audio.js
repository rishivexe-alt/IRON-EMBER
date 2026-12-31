// Every sound and tune is synthesized. The audio context starts on the first click or key press.
(function (QS) {
  'use strict';
  class Sound {
    constructor(set) { this.set = set; this.ac = null; this.track = null; }
    start() {
      if (this.ac) { if (this.ac.state === 'suspended' && !this.held) this.ac.resume().catch(() => {}); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { const a = this.ac = new AC(); this.out = a.createDynamicsCompressor(); this.out.connect(a.destination); this.fx = a.createGain(); this.fx.connect(this.out); this.mus = a.createGain(); this.mus.connect(this.out); const n = a.sampleRate * 2, b = this.noise = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        // A short echo gives the tunes some room.
        const e = this.echo = a.createDelay(0.6), f = a.createGain(), w = a.createGain(); e.delayTime.value = 0.27; f.gain.value = 0.34; w.gain.value = 0.3; this.mus.connect(e); e.connect(f); f.connect(e); e.connect(w); w.connect(this.out); this.volumes(); } catch (e) { this.ac = null; }
    }
    volumes() { if (!this.ac) return; this.fx.gain.value = this.set.sfx; this.mus.gain.value = this.set.music * 0.55; }
    quiet(q) { if (this.ac) { if (q) this.ac.suspend().catch(() => {}); else this.ac.resume().catch(() => {}); } }
    tone(f, f2, len, type, vol, when, bus) {
      const a = this.ac; if (!a) return; const t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g); g.connect(bus || this.fx); o.start(t); o.stop(t + len + 0.02);
    }
    hiss(f, f2, len, vol, q, when, bus) {
      const a = this.ac; if (!a) return; const t = a.currentTime + (when || 0), s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      s.buffer = this.noise; fl.type = 'bandpass'; fl.Q.value = q || 1; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f2, t + len);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(fl); fl.connect(g); g.connect(bus || this.fx); s.start(t, Math.random()); s.stop(t + len + 0.02);
    }
    play(n, v) {
      if (!this.ac) return; v = v == null ? 1 : v; const T = (...a) => this.tone(...a), N = (...a) => this.hiss(...a), seq = (L, len, type, vol, gap) => L.forEach((f, i) => T(f, f, len, type, vol, i * gap));
      switch (n) {
        case 'click': T(420, 300, 0.05, 'triangle', 0.12); break; case 'step': N(420, 200, 0.03, 0.035, 1); break;
        case 'jump': T(240, 430, 0.13, 'triangle', 0.2); N(500, 1500, 0.09, 0.05, 1); break; case 'land': N(320, 120, 0.09, 0.2 * v, 0.8); T(110, 60, 0.07, 'sine', 0.2 * v); break; case 'wall': T(300, 480, 0.1, 'triangle', 0.17); N(900, 400, 0.08, 0.1, 1); break;
        case 'dash': N(500, 3200, 0.2, 0.34, 0.8); T(150, 420, 0.14, 'sawtooth', 0.07); break; case 'spark': { const q = [784, 880, 1047, 1175, 1319][v % 5]; T(q, q, 0.09, 'triangle', 0.13); T(q * 1.5, q * 1.5, 0.14, 'sine', 0.08, 0.05); break; }
        case 'lamp': T(700, 1050, 0.2, 'sine', 0.2); T(1050, 1400, 0.2, 'triangle', 0.08, 0.05); break; case 'rune': seq([440, 554, 740, 1109], 0.4, 'sine', 0.2, 0.09); seq([880, 1109, 1480], 0.5, 'triangle', 0.06, 0.13); break; case 'heal': seq([523, 698, 880], 0.18, 'triangle', 0.14, 0.07); break;
        case 'bellows': N(260, 900, 0.24, 0.5, 0.6); T(130, 390, 0.24, 'triangle', 0.26); break; case 'brazier': N(400, 2600, 0.5, 0.4, 0.5); seq([330, 415, 494], 0.34, 'triangle', 0.12, 0.1); break;
        case 'kill': T(330, 90, 0.16, 'square', 0.07); N(1500, 300, 0.15, 0.35, 0.7); break; case 'hurt': T(340, 110, 0.26, 'sawtooth', 0.13); N(900, 200, 0.2, 0.25, 0.8); break; case 'die': [392, 330, 262, 196].forEach((f, i) => T(f, f * 0.94, 0.22, 'triangle', 0.18, i * 0.13)); break;
        case 'clang': T(980, 960, 0.4, 'triangle', 0.2); T(1540, 1500, 0.3, 'sine', 0.1); break; case 'crack': N(1600, 600, 0.08, 0.2, 1.2); break; case 'crumble': N(500, 120, 0.3, 0.4, 0.6); break; case 'smash': N(1300, 250, 0.2, 0.5, 0.6); T(170, 60, 0.12, 'square', 0.08); break;
        case 'melt': N(3400, 1200, 0.3, 0.3, 0.9); T(900, 500, 0.2, 'sine', 0.1); break; case 'creak': T(1900, 2300, 0.12, 'triangle', 0.08); break; case 'shatter': N(4200, 1800, 0.2, 0.3, 0.8); T(2400, 1500, 0.12, 'triangle', 0.07); break; case 'spit': N(1200, 3000, 0.16, 0.25, 1.2); break; case 'snort': N(260, 160, 0.3, 0.5, 1.4); T(95, 70, 0.3, 'sawtooth', 0.1); break;
        case 'thud': T(105, 40, 0.18, 'sine', 0.5); N(500, 150, 0.12, 0.3, 0.7); break; case 'hoof': T(120, 60, 0.06, 'sine', 0.3); N(400, 200, 0.05, 0.14, 0.8); break; case 'flap': N(300, 700, 0.12, 0.25, 0.8); break; case 'crash': T(90, 28, 0.5, 'sine', 0.8); N(800, 110, 0.4, 0.6, 0.5); break; case 'roar': T(130, 58, 0.9, 'sawtooth', 0.24); T(97, 44, 0.9, 'sawtooth', 0.2); N(500, 180, 0.9, 0.4, 0.6); break;
        case 'bosshit': T(520, 120, 0.24, 'square', 0.12); N(2400, 300, 0.25, 0.5, 0.6); T(90, 40, 0.3, 'sine', 0.5); break; case 'bossdown': for (let i = 0; i < 6; i++) { N(1800, 200, 0.3, 0.45, 0.5, i * 0.16); T(110 - i * 8, 40, 0.3, 'sine', 0.5, i * 0.16); } break; case 'wind': [0, 1, 2, 3, 4, 5].forEach((i) => N(2600, 2200, 0.03, 0.3, 3, i * 0.11)); T(500, 740, 0.7, 'triangle', 0.08); break; case 'belts': T(220, 330, 0.24, 'square', 0.05); N(900, 1300, 0.25, 0.2, 2); break; case 'erupt': N(300, 1800, 0.6, 0.7, 0.4); T(70, 40, 0.6, 'sine', 0.6); break;
        case 'forge': N(300, 3200, 1.2, 0.45, 0.4); [[392, 0], [494, 0.14], [587, 0.28], [784, 0.46], [740, 0.72], [784, 0.9], [988, 1.06]].forEach(([f, t]) => { T(f, f, 0.34, 'triangle', 0.18, t); T(f / 2, f / 2, 0.34, 'square', 0.04, t); }); break; case 'award': seq([659, 831, 988, 1319], 0.2, 'triangle', 0.14, 0.08); break;
      }
    }
    // Four voices from short number patterns, scheduled a little ahead. Notes are scale steps; '.' rests.
    music(name) {
      const q = TUNES[name]; if (!q || !this.ac || this.set.music <= 0) { this.track = null; return; } const a = this.ac, len = 60 / q.bpm / 4; if (this.track !== name) { this.track = name; this.beat = 0; this.next = a.currentTime + 0.08; } if (this.next < a.currentTime - 0.4) this.next = a.currentTime + 0.05;
      const hz = (d, o) => { const n = q.scale.length, k = ((d % n) + n) % n; return q.root * Math.pow(2, (q.scale[k] + 12 * (Math.floor(d / n) + o)) / 12); };
      while (this.next < a.currentTime + 0.22) {
        const i = this.beat, w = this.next - a.currentTime, bar = Math.floor(i / 16), ch = q.chords[bar % q.chords.length], s = i % 16, line = q.lead[Math.floor(bar / 2) % q.lead.length], c = line[(i % 32)], M = this.mus;
        if (q.bass[s % q.bass.length] !== '.') this.tone(hz(ch + +q.bass[s % q.bass.length], -1), hz(ch + +q.bass[s % q.bass.length], -1), len * 1.9, 'triangle', 0.3, w, M); if (c && c !== '.') { const f = hz(parseInt(c, 16) , 1); this.tone(f, f, len * q.hold, q.voice, q.vol, w, M); if (q.voice === 'sine') this.tone(f * 2, f * 2, len * 1.4, 'sine', q.vol * 0.3, w, M); }
        const ar = q.arp[s % q.arp.length]; if (ar !== '.') { const f = hz(ch + +ar, 0); this.tone(f, f, len * 1.3, q.pad || 'triangle', 0.075, w, M); } const d = q.drum[s % q.drum.length]; if (d === 'k') this.tone(115, 42, 0.13, 'sine', 0.42, w, M); else if (d === 's') this.hiss(1700, 900, 0.1, 0.22, 0.7, w, M); else if (d === 'h') this.hiss(6000, 5000, 0.03, 0.09, 1, w, M); else if (d === 'c') this.tone(1400, 1380, 0.05, 'triangle', 0.07, w, M);
        this.beat++; this.next += len;
      }
    }
  }
  const DOR = [0, 2, 3, 5, 7, 9, 10], AEO = [0, 2, 3, 5, 7, 8, 10], LYD = [0, 2, 4, 6, 7, 9, 11], PHR = [0, 1, 3, 5, 7, 8, 10], MIX = [0, 2, 4, 5, 7, 9, 10];
  const TUNES = {
    title: { bpm: 84, root: 146.8, scale: DOR, chords: [0, 3, 6, 4], bass: '0.......4.......', arp: '0.2.4.2.', drum: 'k.......s.......', voice: 'triangle', vol: 0.13, hold: 3.4, lead: ['4...6...7.....6.4.......2.3.4...', '2...4...6.....8.7.......4.......', '9...8...7.....4.6...4...3.......', '2...3...4.....0.................'] },
    w0: { bpm: 118, root: 164.8, scale: DOR, chords: [0, 0, 3, 4, 0, 5, 3, 4], bass: '0..0..4.0..0.4..', arp: '..2...4...2...4.', drum: 'k..hs.hhk.khs..h', voice: 'square', vol: 0.05, hold: 1.7, lead: ['4.67..4...2.4...3.2.0...2...4...', '7..6.4..6.4.2...3..4.6..4.......', '9.7.6...7.6.4...6.4.3...2.3.4...', '4..2.0..2..3.4..6.7.9...7.......'] },
    w1: { bpm: 96, root: 196, scale: LYD, chords: [0, 1, 5, 4], bass: '0.......4..0....', arp: '0.4.7.4.2.4.7.4.', drum: 'k...h...c...h.h.', voice: 'sine', vol: 0.17, hold: 3, lead: ['7.....6.4.......8.....7.4.......', 'b...9...8.7.....6.....4.........', '4...7...b.....a.9...7...8.......', '6.....4.3.....4.2...............'], pad: 'sine' },
    w2: { bpm: 126, root: 174.6, scale: MIX, chords: [0, 6, 3, 0, 5, 6, 0, 4], bass: '0.4.0.4.0.4.0.4.', arp: '.2.4.2.4', drum: 'k.c.s.c.k.c.s.cc', voice: 'triangle', vol: 0.14, hold: 1.5, lead: ['7.7.9.7.6...4...6.6.7.6.4...2...', '4.5.6.7.9...b...9.7.6.4.5...4...', 'b..9.7..9..7.6..7..6.4..2...4...', '0.2.4.6.7.6.4.2.0...4...0.......'] },
    w3: { bpm: 108, root: 146.8, scale: PHR, chords: [0, 0, 1, 0, 5, 4, 1, 0], bass: '0.0..0.00.0..04.', arp: '0...4...1...4...', drum: 'k..ks..kk..ks.h.', voice: 'sawtooth', vol: 0.045, hold: 2.2, lead: ['7.....8.7...4...5.....4.1.......', '4...5.7.....8...9.....8.7.......', 'b.....9.8...7...5.4...1...0.....', '0.1.4.5.4.1.0...7...4...0.......'] },
    boss: { bpm: 148, root: 130.8, scale: AEO, chords: [0, 0, 5, 6, 0, 3, 5, 4], bass: '00.00.0.00.04.4.', arp: '0.2.4.2.', drum: 'k.hks.hkk.hks.ss', voice: 'square', vol: 0.055, hold: 1.4, lead: ['7.7.6.7...9.7...6.6.4.6...7.6...', '4..4..6.7...9...b..9..7.6...4...', 'b.b.a.9...7.9...a.a.9.7...6.7...', '7.6.4.2.4.6.7.9.b...9...7.......'] },
  };
  QS.Sound = Sound; QS.TUNES = TUNES;
})(globalThis.QS);
