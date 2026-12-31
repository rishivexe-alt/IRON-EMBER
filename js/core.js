// Shared constants and helpers. No DOM access, so stages can be played headless in tests.
globalThis.QS = globalThis.QS || {};
(function (QS) {
  'use strict';
  QS.VIEW = { H: 360 }; QS.TS = 20;
  // Movement, in pixels per 1/60 s step.
  QS.MOVE = { run: 2.6, acc: 0.42, air: 0.3, ice: 0.075, grav: 0.3, fall: 0.44, max: 7.4, jump: 7.05, cut: 0.42, coyote: 7, buffer: 8, dash: 7.8, dashT: 9, wall: 1.5, wjx: 3.7, wjy: 6.5, spring: 9.9 };
  // Tiles.
  QS.T = { AIR: 0, ROCK: 1, LEDGE: 2, THORN: 3, SLAG: 4, ICE: 5, CRUMB: 6, RIGHT: 7, LEFT: 8, MELT: 9, CRATE: 10, VEIL: 11 };
  QS.clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v); QS.lerp = (a, b, t) => a + (b - a) * t;
  QS.makeRng = function (seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.range = (lo, hi) => lo + f() * (hi - lo); f.int = (lo, hi) => Math.floor(lo + f() * (hi - lo + 1)); f.pick = (l) => l[Math.floor(f() * l.length)]; return f; };
  QS.WORLDS = [{ name: 'Ashwood', note: 'Autumn woods at dusk' }, { name: 'Frostmere', note: 'Lakes that never thaw' }, { name: 'Clockspire', note: 'A tower that keeps its own time' }, { name: 'Deep Foundry', note: 'Where the first fire was made' }];
  QS.UPGRADES = [['coat', 'Warm coat', 'One more heart', 60], ['lode', 'Lodestone', 'Sparks fly to you', 90], ['glide', 'Updraft', 'Hold jump to float down', 140], ['long', 'Long burn', 'Dash a third further', 200]];
})(globalThis.QS);
