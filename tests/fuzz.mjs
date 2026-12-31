// Clumsy play: recorded runs with random mistakes, plus pure button mashing. Looks for broken states.
import QS from './load.mjs'; import fs from 'node:fs';
const MV = []; for (const x of [1, 0, -1]) for (const [j, d, y] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 1, -1], [1, 0, -1]]) if (!(j && y)) MV.push({ x, y, jump: !!j, dash: !!d }); MV.push({ x: 0, y: -1, jump: false, dash: true });
let bad = 0; for (let n = 0; n < 12; n++) {
  const def = QS.STAGES[n], run = JSON.parse(fs.readFileSync(new URL(`./runs/${n}.json`, import.meta.url))), c = { hits: 0, deaths: 0, steps: 0, wins: 0 }; const errs = new Set();
  for (let g = 0; g < 24; g++) {
    const rng = QS.makeRng(n * 1000 + g), s = new QS.Stage(def, { up: g % 3 === 0 ? { coat: 1, lode: 1, glide: 1, long: 1 } : {}, assist: g % 8 === 7 ? 'safe' : 'off' }), slip = [0.04, 0.12, 0.3, 1][g % 4]; let dead = 0;
    try { for (let k = 0; k < 700 && !(s.done > 60); k++) { const mv = MV[rng() < slip || run[k] == null ? rng.int(0, MV.length - 1) : run[k]]; for (let i = 0; i < 7; i++) {
      s.tick(i === 0 ? { ...mv, jump: false, dash: false } : mv); s.ev.length = 0; c.steps++; const p = s.p; dead = p.dead ? dead + 1 : 0;
      if (![p.x, p.y, p.vx, p.vy].every(Number.isFinite)) errs.add('position lost'); if (p.x < -5 || p.x > s.pw + 5) errs.add('left the stage sideways'); if (p.y > s.ph + 80) errs.add('fell forever'); if (dead > 60) errs.add('stuck while dead'); if (p.hp > s.max || p.hp < 0) errs.add('hearts out of range ' + p.hp); if (!p.dead && !s.done && s.solidPx(p.x, p.y - 9)) errs.add('inside rock'); if (s.shots.length > 60) errs.add('too many shots'); } } } catch (e) { errs.add('crash: ' + e.message); }
    c.hits += s.hits; c.deaths += s.deaths; c.wins += s.done ? 1 : 0; if (s.o.assist === 'safe' && s.deaths && !def.rise) errs.add('died with no damage on');
  } if (errs.size) bad++; console.log(errs.size ? 'FAIL' : 'PASS', n, def.name, `${(c.steps / 3600).toFixed(0)} min, ${c.hits} hits, ${c.deaths} deaths, ${c.wins} finished`, [...errs].join('; '));
} process.exit(bad ? 1 : 0);
