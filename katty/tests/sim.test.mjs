import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { newRun, Round, roundInfo, mods, ropeY, SPOT, DT, MAX_LIVES } from '../js/sim.js';
import { G, START, offer, describe, PEGS } from '../js/garments.js';
import { DAKEN } from '../js/daken.js';
import { STAMPS } from '../js/save.js';
import { rng } from '../js/rng.js';
import { playRun } from './bot.mjs';

const line = (...ids) => ids.map((id) => Array.isArray(id) ? { id: id[0], lv: id[1] } : { id, lv: 0 });
/** Laat één lijn langskomen; druk `lead` seconden vooraf en houd `hold` seconden vast. */
function oneJump({ lead = 0.17, hold = 0.07, spot = 0, garments = [], round = 0 } = {}) {
  const run = newRun(3); run.line = garments; run.round = round;
  const s = new Round(run); s.k.spot = spot; s.k.x = spot * SPOT; s.kind = 'normaal'; s.phase = 'play';
  let up = null; const ev = [], at = s.timeToPass() - lead; // vast moment, ook als dat na de lijn valt
  for (let i = 0; i < 600; i++) {
    if (up === null && lead !== null && s.t >= at) { s.press(); up = s.t + hold; }
    if (up && s.t >= up) s.release();
    s.step(); ev.push(...s.take());
    if (ev.some((e) => e.type === 'pass' || e.type === 'trip')) break;
  }
  return { run, s, ev, pass: ev.find((e) => e.type === 'pass'), trip: ev.find((e) => e.type === 'trip') };
}

test('de lijn raakt het dak in het midden en hangt aan de zijkant hoger', () => {
  assert.ok(Math.abs(ropeY(0, Math.PI)) < 1e-9);
  assert.ok(ropeY(SPOT, Math.PI) > 15);
});
test('op tijd springen is strak, stilstaan is struikelen', () => {
  assert.equal(oneJump().pass.grade, 'strak');
  const miss = oneJump({ lead: null });
  assert.ok(miss.trip); assert.equal(miss.run.lives, 3);
});
test('iets te laat drukken wordt vergeven, veel te laat niet; slaapmuts rekt dat op', () => {
  assert.equal(oneJump({ lead: -0.03 }).pass?.grade, 'nipt');
  assert.ok(oneJump({ lead: -0.085 }).trip);
  assert.ok(oneJump({ lead: -0.085, garments: line('slaapmuts') }).pass);
});
test('vasthouden springt hoger dan tikken', () => {
  const top = (hold) => { const s = new Round(newRun(1)); s.press(); let m = 0; for (let i = 0; i < 80; i++) { if (s.t >= hold) s.release(); s.step(); m = Math.max(m, s.k.y); } return m; };
  assert.ok(top(0.05) > 40 && top(0.05) < 70); assert.ok(top(0.4) > 85);
});
test('volgorde telt: eerst plus, dan keer', () => {
  const a = oneJump({ garments: line('sok', 'spijkerbroek') }).pass.pts, b = oneJump({ garments: line('spijkerbroek', 'sok') }).pass.pts;
  assert.ok(a > b, `${a} > ${b}`);
});
test('sokken naast elkaar tellen dubbel', () => {
  const apart = oneJump({ garments: line('sok', 'laken', 'kniekous') }).pass.pts, samen = oneJump({ garments: line('sok', 'kniekous', 'laken') }).pass.pts;
  assert.ok(samen > apart);
});
test('stropdas herhaalt het stuk links ervan', () => {
  assert.ok(oneJump({ garments: line('sok', 'stropdas') }).pass.pts > oneJump({ garments: line('sok') }).pass.pts);
});
test('wollen trui vangt één misser op', () => {
  const r = oneJump({ lead: null, garments: line('trui') });
  assert.equal(r.run.lives, 4); assert.equal(r.trip.saved, true);
});
test('elk stuk heeft drie oplopende niveaus en een leesbare tekst', () => {
  for (const [id, g] of Object.entries(G)) {
    assert.equal(g.v.length, 3, id); assert.ok(g.pass || g.mod, id);
    assert.ok(g.v[0] < g.v[1] && g.v[1] < g.v[2], id);
    for (const l of [0, 1, 2]) assert.doesNotMatch(describe(id, l), /undefined|NaN/);
    mods(line([id, 2]));
  }
});
test('elk stuk is te krijgen: vanaf het begin of met een stempel', () => {
  assert.deepEqual([...START, ...STAMPS.filter((s) => s.g).map((s) => s.g)].sort(), Object.keys(G).sort());
});
test('het rek biedt drie verschillende stukken en nooit iets op drie sterren', () => {
  const r = rng(9), l = line(['sok', 2], 'sjaal');
  for (let i = 0; i < 400; i++) { const o = offer(r, l, Object.keys(G), 2); assert.equal(new Set(o).size, 3); assert.ok(!o.includes('sok')); }
  assert.deepEqual(offer(r, line(['sok', 2]), ['sok'], 0), []);
});
test('rondes worden sneller en langer, ook na het laatste dak', () => {
  for (let i = 1; i < 30; i++) assert.ok(roundInfo(i).period <= roundInfo(i - 1).period + 1e-9, 'ronde ' + i);
  assert.equal(roundInfo(14).dak, DAKEN.length - 1); assert.ok(roundInfo(15).endless);
});
test('dezelfde dagcode geeft precies dezelfde run', () => {
  const a = playRun(12345, { sigma: 0.04 }), b = playRun(12345, { sigma: 0.04 });
  assert.equal(a.score, b.score); assert.equal(a.round, b.round);
});
test('hele runs blijven binnen de regels', () => {
  for (let i = 0; i < 40; i++) { const r = playRun(i, { sigma: 0.04, lapse: 0.01, react: 0.9 }, { max: 18 }); assert.ok(Number.isFinite(r.score) && r.lives <= MAX_LIVES && r.lives >= 0 && r.line.length <= PEGS && r.fish >= 0); }
});
test('balans: oefening loont en het einde is haalbaar', () => {
  const med = (skill) => Array.from({ length: 60 }, (_, i) => playRun(i * 97 + 3, skill, { max: 20 }).round).sort((a, b) => a - b)[30];
  const zwak = med({ sigma: 0.075, lapse: 0.05, react: 0.6 }), midden = med({ sigma: 0.05, lapse: 0.02, react: 0.85 }), sterk = med({ sigma: 0.032, lapse: 0.008, react: 0.95 });
  assert.ok(zwak >= 1 && zwak < midden && midden < sterk && sterk >= 13, `${zwak} ${midden} ${sterk}`);
});
test('alles wat offline bewaard wordt, bestaat ook', () => {
  const root = new URL('..', import.meta.url), sw = readFileSync(new URL('sw.js', root), 'utf8');
  const files = [...sw.matchAll(/'((?:css|fonts|icons)\/[^']+|index\.html|manifest\.webmanifest)'/g)].map((m) => m[1]);
  const js = sw.match(/\[('main'[^\]]+)\]/)[1].match(/\w+/g).map((n) => `js/${n}.js`);
  for (const f of [...files, ...js]) assert.ok(existsSync(new URL(f, root)), f);
});
