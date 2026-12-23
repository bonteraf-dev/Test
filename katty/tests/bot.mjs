// Speelt hele runs met een bot die net zo onnauwkeurig drukt als een mens.
import { newRun, Round, DT, ropeY, SPOT } from '../js/sim.js';
import { offer, G, PEGS } from '../js/garments.js';
import { rng } from '../js/rng.js';

const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

export function playRound(run, r, { sigma = 0.04, lapse = 0.01, react = 0.9, edge = false } = {}) {
  const s = new Round(run);
  let aim = null, hold = 0, steps = 0, prev = 0;
  while (s.live || s.phase === 'trip') {
    if (++steps > 120 * 240) throw new Error('ronde stopt niet');
    if (s.phase === 'play') {
      const k = s.k, left = s.timeToPass();
      if (left > prev + 0.2) aim = null;   // de lijn is voorbij: opnieuw mikken
      prev = left;
      if (!k.air && aim === null && left > 0.2) {
        // Een ander ritme of iets extra's op het dak leidt af, net als bij mensen.
        const busy = (s.kind === 'normaal' ? 1 : 1.6) * (s.pot || s.gull ? 1.25 : 1) * (1.25 / s.info.period) ** 0.8;
        aim = r() < lapse * busy ** 2 ? -9 : 0.165 + gauss(r) * sigma * busy;
      }
      if (!k.air && aim !== null && left <= aim) {
        s.press(); hold = 0.075; aim = null;
        const want = s.pot && s.pot.spot === k.spot ? (r() < react ? (k.spot === 0 ? 1 : -k.spot) : 0) : edge && !s.pot && k.spot === 0 ? 1 : 0;
        if (want) s.move(want);
      }
    }
    if (hold > 0 && (hold -= DT) <= 0) s.release();
    s.step(); s.take();
  }
  return s;
}

export function playRun(seed, skill, opts = {}) {
  const run = newRun(seed), r = rng(seed ^ 0xbeef), all = opts.pool || Object.keys(G);
  let time = 0;
  while (run.lives > 0 && run.round < (opts.max || 40)) {
    const s = playRound(run, r, skill);
    time += s.t;
    if (run.lives <= 0) break;
    const three = offer(r, run.line, all, Math.min(4, Math.floor(run.round / 3)));
    const id = three.find((o) => run.line.some((g) => g.id === o)) || three[0];
    const have = run.line.find((g) => g.id === id);
    if (have) have.lv++;
    else if (run.line.length < PEGS) run.line.push({ id, lv: 0 });
  }
  return { ...run, time };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const med = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];
  for (const [name, skill] of Object.entries({
    beginner: { sigma: 0.075, lapse: 0.05, react: 0.6 },
    gemiddeld: { sigma: 0.05, lapse: 0.02, react: 0.85 },
    goed: { sigma: 0.032, lapse: 0.008, react: 0.95 },
    expert: { sigma: 0.018, lapse: 0.002, react: 0.995, edge: true },
  })) {
    const runs = Array.from({ length: 300 }, (_, i) => playRun(i * 7919 + 1, skill));
    console.log(name.padEnd(10), 'ronde', med(runs.map((x) => x.round)), 'gewonnen', Math.round(runs.filter((x) => x.won).length / 3) + '%',
      'score', med(runs.map((x) => x.score)), 'vis', med(runs.map((x) => x.fish)), 'minuten', (med(runs.map((x) => x.time)) / 60).toFixed(1));
  }
}
