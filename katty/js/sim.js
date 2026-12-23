// De spelregels, zonder beeld of geluid. Vaste stap van 1/120 s, dus op elke telefoon even snel.
import { G } from './garments.js';
import { DAKEN } from './daken.js';
import { rng } from './rng.js';

export const DT = 1 / 120;
export const SPAN = 150;          // halve breedte van de lijn
export const HAND = 112;          // hoogte van de vleugels die de lijn draaien
export const HAND_R = 26;
export const SAG = HAND - HAND_R; // de lijn raakt precies in het midden het dak
export const SPOT = 74;           // afstand tussen de drie plekken
export const HEIGHT = 112;        // lengte van Katty
export const MAX_LIVES = 9;
export const START_LIVES = 4;
export const LIFE_AT = [700, 2500, 8000, 16000, 35000, 80000, 180000, 400000, 900000, 2e6, 5e6];
const TAU = Math.PI * 2;
const V0 = 600, G_UP = 2000, G_CUT = 5200, G_FLOAT = 1800, G_FALL = 2600, G_DIVE = 7000;

export const sag = (px) => 1 - Math.pow(Math.min(1, Math.abs(px) / SPAN), 2);
/** Hoogte van de lijn op plek px bij hoek phi (0 = boven, π = onder de voeten). */
export const ropeY = (px, phi) => HAND + Math.cos(phi) * (HAND_R + SAG * sag(px));
export const comboMult = (combo, cap = 40) => 1 + Math.min(combo, cap) / 10;

export function newRun(seed, opts = {}) {
  return {
    seed, daily: !!opts.daily, round: 0, lives: START_LIVES, score: 0, fish: 0, combo: 0, best: 0, count: 0,
    line: [], shieldUsed: 0, lifeStep: 0, perfects: 0, doubles: 0, trips: 0, maxPass: 0, won: false, rerolls: 0,
  };
}

/** Eigenschappen van een ronde: dak, tempo, aantal sprongen. */
export function roundInfo(r) {
  const endless = r >= DAKEN.length * 3;
  const dak = endless ? Math.floor((r - 15) / 2) % DAKEN.length : Math.floor(r / 3);
  const part = endless ? 2 : r % 3;
  const period = endless ? Math.max(0.56, 0.755 - (r - 14) * 0.012) : 1.36 - r * 0.043;
  return { r, endless, dak, part, period, passes: Math.round(14 + Math.min(r, 20) * 0.55), theme: DAKEN[dak] };
}

export function mods(line) {
  const m = { perfect: 1, speed: 1, late: 0, fishRate: 1, fishValue: 1, magnet: false, deflect: 0, keep: 0,
    float: 1, shield: 0, comboCap: 40, airJumps: 0, cleanLife: false, cleanFish: 0 };
  for (const g of line) G[g.id].mod?.(m, G[g.id].v[g.lv]);
  return m;
}

export class Round {
  constructor(run, opts = {}) {
    this.run = run;
    this.tutorial = !!opts.tutorial;
    this.info = roundInfo(run.round);
    if (this.tutorial) Object.assign(this.info, { period: 1.45, passes: 999 });
    this.m = mods(run.line);
    this.rand = rng((run.seed ^ Math.imul(run.round + 1, 2654435761)) >>> 0);
    this.t = 0; this.phi = 0; this.rev = 0; this.passed = 0; this.clean = true;
    this.kind = 'start';
    this.twin = !this.tutorial && !!this.info.theme.twin && this.info.part > 0;
    this.phase = 'ready';            // ready | play | trip | done | dead
    this.wait = this.info.part === 0 ? 1.5 : 0.95; this.late = 0;
    this.k = { x: 0, spot: 0, from: 0, moveT: 1, y: 0, vy: 0, air: false, held: false, dive: false,
      apex: -9, landed: -9, jumpT: -9, airPass: 0, jumps: 0, high: false };
    this.buffer = 0;
    this.items = []; this.pot = null; this.gull = null; this.sincePot = 0;
    this.ev = [];
  }

  emit(type, data) { this.ev.push({ type, t: this.t, ...data }); }
  take() { const e = this.ev; this.ev = []; return e; }
  get live() { return this.phase === 'play' || this.phase === 'ready'; }
  get spin() { return !this.tutorial && this.info.passes - this.passed <= 6; } // centrifuge

  /** Hoeksnelheid van de lijn op dit moment. */
  omega() {
    let w = TAU / (this.info.period * (this.twin ? 1.72 : 1)) * this.m.speed;
    if (this.spin) w *= 1.14;
    const p = this.phi % TAU;
    if (this.kind === 'start') w *= 0.78;
    else if (this.kind === 'snel') w *= 1.28;
    else if (this.kind === 'traag') w *= 0.74;
    else if (this.kind === 'hapering') w *= p < 0.55 * Math.PI ? 0.55 : 1.3;
    return w;
  }

  /** Tijd tot de lijn onder de voeten door gaat; voor de hulpring, de bots en de muziek. */
  timeToPass() {
    const p = this.phi % TAU, step = this.twin ? Math.PI : TAU;
    let left = (Math.PI - p) % step;
    if (left < 0) left += step;
    if (this.kind === 'hapering' && p < 0.55 * Math.PI) {
      const w = this.omega();
      return (0.55 * Math.PI - p) / w + 0.45 * Math.PI / (w / 0.55 * 1.3);
    }
    return left / this.omega();
  }

  press() {
    const k = this.k;
    k.held = true;
    if (!this.live) return;
    if (!k.air) this.jump();
    else if (k.jumps <= this.m.airJumps) { this.jump(true); } else this.buffer = 0.11;
  }
  release() { this.k.held = false; }
  dive() { if (this.live && this.k.air) { this.k.dive = true; this.emit('dive'); } }
  move(dir) {
    const k = this.k, to = Math.max(-1, Math.min(1, k.spot + dir));
    if (!this.live || to === k.spot) return;
    k.spot = to; k.from = k.x; k.moveT = 0;
    this.emit('move', { dir });
  }

  jump(again = false) {
    const k = this.k;
    k.vy = again ? V0 * 0.82 : V0;
    k.air = true; k.dive = false; k.jumpT = this.t; k.apex = -9; k.high = false;
    if (!again) { k.jumps = 1; k.airPass = 0; } else k.jumps++;
    this.buffer = 0;
    this.emit('jump', { again });
    if (this.late > 0) { this.late = 0; this.score('nipt'); }
  }

  step() {
    this.t += DT;
    const k = this.k;
    if (k.moveT < 1) {
      k.moveT = Math.min(1, k.moveT + DT / 0.15);
      k.x = k.from + (k.spot * SPOT - k.from) * (1 - (1 - k.moveT) ** 3);
    }
    if (k.air) {
      let g;
      if (k.dive) g = G_DIVE;
      else if (k.vy > 0) g = k.held ? G_UP : G_CUT;
      else g = k.held ? G_FLOAT * this.m.float : G_FALL;
      const was = k.vy;
      k.vy -= g * DT;
      k.y += k.vy * DT;
      if (was > 0 && k.vy <= 0) k.apex = this.t;
      if (k.y > 74) k.high = true;
      if (k.y <= 0) {
        k.y = 0; k.vy = 0; k.air = false; k.dive = false; k.landed = this.t;
        this.emit('land');
        if (this.buffer > 0 && this.live) { this.jump(); if (!k.held) k.vy *= 0.97; }
      }
    }
    this.buffer = Math.max(0, this.buffer - DT);

    if (this.phase === 'ready') {
      if ((this.wait -= DT) <= 0) { this.phase = 'play'; this.emit('go'); }
      return;
    }
    if (this.phase === 'trip') {
      if ((this.wait -= DT) <= 0) {
        this.phase = 'play'; this.phi = 0; this.kind = 'start';
        this.emit('again');
      }
      return;
    }
    if (this.phase !== 'play') return;

    if (this.late > 0 && (this.late -= DT) <= 0) { this.trip('lijn'); return; }

    const before = this.phi;
    this.phi += this.omega() * DT;
    const lap = (v, off) => Math.floor((v - off) / TAU);
    if (lap(this.phi, 0) > lap(before, 0)) this.newRev();
    if (lap(this.phi, Math.PI) > lap(before, Math.PI)) this.cross();
    if (this.twin && this.phase === 'play' && lap(this.phi, 0) > lap(before, 0) && this.rev > 1) this.cross();
    if (this.phase === 'play') this.things();
  }

  newRev() {
    this.rev++;
    const th = this.info.theme, r = this.rand, part = this.info.part;
    this.kind = 'normaal';
    if (!this.tutorial && this.rev > 2) {
      const roll = r();
      let sum = 0;
      for (const [kind, p] of Object.entries(th.moves)) {
        sum += p * (0.6 + part * 0.35);
        if (roll < sum) { this.kind = kind; break; }
      }
    }
    this.emit('rev', { kind: this.kind });
    if (this.tutorial) return;
    if (r() < 0.42 * this.m.fishRate && this.items.length < 3) {
      const spot = r() < 0.4 ? this.k.spot : r.int(3) - 1;
      const high = r() < 0.4;
      this.items.push({ spot, x: spot * SPOT, y: high ? 172 : 60, high, life: 2.6 * this.info.period * (this.twin ? 1.5 : 1), t: 0 });
    }
    this.sincePot++;
    if (th.pot && !this.pot && this.sincePot > 3 && r() < th.pot) {
      this.sincePot = 0;
      this.pot = { spot: this.k.spot, x: this.k.spot * SPOT, revs: this.twin ? 1 : 2, t: 0, y: 420 };
      this.emit('potwarn', { x: this.pot.x });
    } else if (th.gull && !this.gull && !this.pot && r() < th.gull) {
      const dir = r() < 0.5 ? 1 : -1;
      this.gull = { dir, x: -dir * 260, y: 196, hit: false };
      this.emit('gull', { dir });
    } else if (this.pot && --this.pot.revs <= 0) this.potLand();
  }

  potLand() {
    const p = this.pot;
    this.pot = null;
    const hit = Math.abs(this.k.x - p.x) < 40;
    this.emit('potland', { x: p.x, hit });
    if (!hit) return;
    if (this.m.deflect) { this.bonus(this.m.deflect, 'regenjas'); return; }
    this.trip('pot');
  }

  things() {
    const k = this.k;
    if (this.pot) {
      const p = this.pot;
      p.t += DT;
      // De pot valt in de laatste 0,55 s, precies op het moment dat de lijn boven is.
      const left = ((p.revs - 1) * TAU + TAU - (this.phi % TAU)) / this.omega();
      p.y = left > 0.55 ? 420 : Math.max(0, 420 * (1 - (1 - left / 0.55) ** 2));
      p.left = left;
    }
    if (this.gull) {
      const g = this.gull;
      g.x += g.dir * 250 * DT;
      if (!g.hit && Math.abs(g.x - k.x) < 36 && k.y + HEIGHT > g.y - 10) {
        g.hit = true;
        if (this.m.deflect) this.bonus(this.m.deflect, 'regenjas');
        else {
          const lost = Math.min(2, this.run.fish);
          this.run.fish -= lost;
          this.run.combo = Math.floor(this.run.combo / 2);
          this.emit('gullhit', { lost });
        }
      }
      if (Math.abs(g.x) > 280) this.gull = null;
    }
    for (const f of this.items) {
      f.t += DT;
      f.life -= DT;
      if (this.m.magnet && f.t > 0.35) {
        f.x += (k.x - f.x) * 5 * DT;
        f.y += (k.y + 60 - f.y) * 3 * DT;
      }
      if (Math.abs(f.x - k.x) < 36 && f.y > k.y - 6 && f.y < k.y + HEIGHT + 4) {
        f.life = -1;
        const n = this.m.fishValue;
        this.run.fish += n;
        this.run.score += 15 * n;
        this.emit('fish', { n, x: f.x, y: f.y });
        this.checkLife();
      }
    }
    if (this.items.some((f) => f.life <= 0)) this.items = this.items.filter((f) => f.life > 0);
  }

  bonus(pts, id) {
    this.run.score += pts;
    this.emit('bonus', { pts, id });
    this.checkLife();
  }

  cross() {
    const k = this.k;
    const edge = Math.abs(k.x) > SPOT * 0.6;   // aan de zijkant hangt de lijn hoger: minder speling
    const clear = k.y > ropeY(k.x, Math.PI) + 3;
    if (clear) {
      const off = Math.abs(k.vy > 0 ? k.vy / G_UP : this.t - (k.apex > 0 ? k.apex : this.t));
      const w = this.m.perfect;
      this.score(off < 0.048 * w ? 'strak' : off < 0.125 ? 'goed' : 'nipt');
    } else if (!k.air && this.t - k.landed < (edge ? 0 : 0.05)) this.score('nipt');
    else this.late = (edge ? 0.035 : 0.06) + this.m.late;   // aanraakvertraging: even later drukken mag nog
  }

  score(grade) {
    const run = this.run, k = this.k;
    this.passed++; run.count++; run.combo++; k.airPass++;
    if (this.tutorial) { this.emit('pass', { grade, pts: 0, fired: [], combo: run.combo, air: k.airPass, high: k.high }); return; }
    run.best = Math.max(run.best, run.combo);
    if (grade === 'strak') run.perfects++;
    const edge = Math.abs(k.x) > SPOT * 0.6;
    const c = { pts: 10, grade, combo: run.combo, edge, high: k.high || k.y > 74, count: run.count, air: k.airPass,
      airJumped: k.jumps > 1, lives: run.lives, rand: this.rand };
    const fired = [];
    run.line.forEach((g, i) => { if (G[g.id].pass?.(c, G[g.id].v[g.lv], i, run.line)) fired.push(i); });
    c.pts *= { strak: 2, goed: 1.3, nipt: 1 }[grade] * comboMult(run.combo, this.m.comboCap);
    if (edge) c.pts *= 1.5;
    if (k.airPass > 1) { c.pts *= k.airPass; run.doubles++; }
    if (this.spin) c.pts *= 2;
    const pts = Math.round(c.pts);
    run.score += pts;
    run.maxPass = Math.max(run.maxPass, pts);
    this.emit('pass', { grade, pts, fired, combo: run.combo, air: k.airPass, edge, high: c.high });
    this.checkLife();
    if (this.info.passes - this.passed === 6) this.emit('spin');
    if (this.passed >= this.info.passes) this.finish();
  }

  checkLife() {
    const run = this.run;
    while (run.lifeStep < LIFE_AT.length && run.score >= LIFE_AT[run.lifeStep]) {
      run.lifeStep++;
      if (run.lives < MAX_LIVES) { run.lives++; this.emit('life', { why: 'punten' }); }
    }
  }

  trip(why) {
    const run = this.run;
    this.late = 0;
    if (this.tutorial) { run.combo = 0; this.phase = 'trip'; this.wait = 0.9; this.emit('trip', { why, saved: true }); return; }
    const saved = run.shieldUsed < this.m.shield;
    if (saved) run.shieldUsed++;
    else {
      run.lives--; run.trips++; this.clean = false;
      run.combo = Math.floor(run.combo * this.m.keep);
    }
    this.pot = null; this.gull = null;
    this.phase = run.lives > 0 ? 'trip' : 'dead';
    this.wait = 1.05;
    this.emit('trip', { why, saved, dead: run.lives <= 0 });
  }

  finish() {
    const run = this.run;
    this.phase = 'done';
    this.pot = null; this.gull = null;
    if (this.clean && this.m.cleanLife && run.lives < MAX_LIVES) { run.lives++; this.emit('life', { why: 'deken' }); }
    if (this.clean) run.fish += this.m.cleanFish;
    for (const g of run.line) G[g.id].round?.(g, G[g.id].v[g.lv]);
    const lastOfDak = this.info.part === 2 && !this.info.endless;
    run.round++;
    if (lastOfDak) {
      run.shieldUsed = 0;
      if (run.lives < MAX_LIVES) { run.lives++; this.emit('life', { why: 'dak' }); }
      if (run.round === DAKEN.length * 3) { run.won = true; this.emit('won'); }
    } else if (this.info.endless && run.round % 3 === 0) run.shieldUsed = 0;
    this.emit('done', { clean: this.clean });
  }
}
