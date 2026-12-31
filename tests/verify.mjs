// Replays every recorded run against the rules alone. node tests/verify.mjs
import QS from './load.mjs'; import fs from 'node:fs';
const MOVES = []; for (const x of [1, 0, -1]) for (const [j, d, y] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 1, -1], [1, 0, -1]]) if (!(j && y)) MOVES.push({ x, y, jump: !!j, dash: !!d }); MOVES.push({ x: 0, y: -1, jump: false, dash: true });
let bad = 0; for (let n = 0; n < 12; n++) {
  const run = JSON.parse(fs.readFileSync(new URL(`./runs/${n}.json`, import.meta.url))), s = new QS.Stage(QS.STAGES[n], {}); let got = s.runes.join();
  // The solver ends a move early when it finds a rune.
  for (const m of run) { const mv = MOVES[m]; for (let i = 0; i < 7 && !s.done; i++) { s.tick(i === 0 && mv.jump && !(s.p.vy < 0 && s.p.held) ? { ...mv, jump: false } : i === 0 && mv.dash ? { ...mv, dash: false } : mv); s.ev.length = 0; if (s.runes.join() !== got) { got = s.runes.join(); break; } } }
  const ok = s.done && !s.hits && s.runes.filter(Boolean).length === QS.STAGES[n].ents.filter((e) => e.k === 'rune').length; if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, QS.STAGES[n].name, (s.time / 60).toFixed(1) + ' s');
} process.exit(bad ? 1 : 0);
