// In the page: await (await import('/tests/replay.js')).default(from, to)
// Plays the recorded winning runs through the real game loop, drawing as it goes.
export default async function (from = 0, to = 11, each = 4) {
  const G = QS.game, out = []; G.hold = true; const keep = JSON.stringify(G.save);
  for (let n = from; n <= to; n++) {
    const run = await (await fetch(new URL(`./runs/${n}.json`, import.meta.url))).json(); G.play(n); G.auto = new QS.Run(run); let i = 0, worst = 0, at = 0, sum = 0, c = 0;
    while (G.phase === 'play' && i < 9000) { G.step(); if (i++ % each === 0 && G.phase === 'play') { const t = performance.now(); G.draw(0.5); const d = performance.now() - t; sum += d; c++; if (d > worst) { worst = d; at = i; } } if (i % 400 === 0) await new Promise((r) => setTimeout(r)); }
    out.push({ n, won: G.phase === 'over', hits: G.s.hits, runes: G.s.runes.join(''), secs: +(G.s.time / 60).toFixed(1), draw: +(sum / c).toFixed(1), worst: +worst.toFixed(0), at, errs: G.errs });
  }
  return { out, save: G.save.open, awards: Object.keys(G.save.awards), kept: keep.length };
}
