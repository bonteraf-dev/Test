// Muziek en geluid, volledig opgewekt met Web Audio. De maat volgt de lijn: tel 1 valt altijd
// op het moment dat de lijn onder Katty door gaat.
import { DAKEN } from './daken.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export class Sound {
  constructor() { this.on = false; this.sfx = 1; this.music = 1; this.theme = DAKEN[0]; this.idle = null; this.beat = 0; }

  /** Moet vanuit een aanraking komen; browsers houden geluid tot dan tegen. */
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
    const c = this.ctx;
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.connect(c.destination);
    this.sg = c.createGain(); this.sg.connect(this.out); this.mg = c.createGain(); this.mg.connect(this.out);
    this.echo = c.createDelay(0.6); this.echo.delayTime.value = 0.27; const fb = c.createGain(); fb.gain.value = 0.28; const ew = c.createGain(); ew.gain.value = 0.35;
    this.echo.connect(fb); fb.connect(this.echo); this.echo.connect(ew); ew.connect(this.mg);
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = n; this.on = true; this.volumes(this.sfx, this.music);
    c.resume?.().catch(() => {});
  }
  volumes(sfx, music) { this.sfx = sfx; this.music = music; if (this.on) { this.sg.gain.value = sfx * 0.9; this.mg.gain.value = music * 0.5; } }
  sleep(yes) { if (this.ctx) (yes ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }

  tone(f, t, len, vol, type = 'triangle', to = this.sg, slide = 0, echo = false) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(to); if (echo) g.connect(this.echo); o.start(t); o.stop(t + len + 0.02);
  }
  hiss(t, len, vol, freq, q = 1, type = 'bandpass', to = this.sg, slide = 0) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + len); f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random() * 0.6, len + 0.05);
  }
  get now() { return this.ctx.currentTime + 0.004; }

  /** Eén achtste van een maat. i = 0 is de lijn onder de voeten. */
  step(i, bar, when, { combo = 0, spin = false, soft = false } = {}) {
    if (!this.on || !this.music) return;
    const s = this.theme.song, t = when, m = this.mg;
    const chord = s.chords[bar % 4], note = (d, oct = 0) => hz(s.root + chord + s.scale[((d % 5) + 5) % 5] + 12 * (oct + Math.floor(d / 5)));
    if (i % 4 === 0) this.tone(118, t, 0.16, soft ? 0.3 : 0.7, 'sine', m, 42);
    if (i === 4) this.hiss(t, 0.1, soft ? 0.09 : 0.26, 1900, 0.8, 'bandpass', m);
    if (i % 2 === 1 || spin) this.hiss(t, 0.035, spin ? 0.13 : 0.08, 8200, 0.7, 'highpass', m);
    if (i === 0 || i === 3 || i === 6) this.tone(note(i === 6 ? 2 : 0, -2), t, 0.2, 0.42, 'triangle', m);
    const lead = (Math.floor(bar / 2) % 2 ? s.lead2 : s.lead)[(i + (bar % 2) * 3) % 8];
    if (lead >= 0 && (combo >= 4 || soft)) this.tone(note(lead, 1), t, 0.17, s.wave === 'sine' || s.wave === 'triangle' ? 0.2 : 0.075, s.wave, m, 0, true);
    if (combo >= 16) this.tone(note([0, 2, 4, 2, 0, 3, 4, 3][i], 2), t, 0.08, 0.07, 'triangle', m);
    if (i === 0 && !soft) for (const d of [0, 2, 4]) this.tone(note(d, 0), t, 0.42, 0.055, 'sawtooth', m);
  }
  /** Rustig achtergrondwijsje voor de menu's. */
  menu(play) {
    clearInterval(this.idle); this.idle = null;
    if (!play || !this.on) return;
    let next = this.ctx.currentTime + 0.1;
    this.idle = setInterval(() => { if (this.ctx.state !== 'running') return; if (next < this.ctx.currentTime) next = this.ctx.currentTime + 0.05; while (next < this.ctx.currentTime + 0.3) { this.step(this.beat % 8, Math.floor(this.beat / 8), next, { soft: true }); this.beat++; next += 0.2; } }, 90);
  }

  play(name, d = {}) {
    if (!this.on || !this.sfx) return;
    const t = this.now, T = (...a) => this.tone(...a), penta = [0, 2, 4, 7, 9];
    const up = (n) => hz(72 + penta[n % 5] + 12 * Math.floor(n / 5));
    if (name === 'jump') { T(d.again ? 420 : 300, t, 0.13, 0.2, 'triangle', this.sg, d.again ? 980 : 640); }
    if (name === 'land') this.hiss(t, 0.06, 0.18, 420, 0.8, 'lowpass');
    if (name === 'dive') this.hiss(t, 0.16, 0.2, 2600, 1.4, 'bandpass', this.sg, 500);
    if (name === 'pass') {
      this.hiss(t, 0.07, 0.5, 1350, 1.1); this.hiss(t, 0.18, 0.14, 700, 1, 'bandpass', this.sg, 2600);
      const n = Math.min(14, Math.floor((d.combo || 0) / 3));
      if (d.grade === 'strak') { T(up(n), t, 0.2, 0.24, 'triangle'); T(up(n + 2), t + 0.055, 0.26, 0.2, 'triangle'); } else if (d.grade === 'goed') T(up(n), t, 0.13, 0.13, 'triangle');
      if (d.air > 1) [0, 2, 4, 6].forEach((q, i) => T(up(n + q), t + i * 0.045, 0.2, 0.16, 'square'));
      (d.fired || []).slice(0, 5).forEach((q, i) => T(hz(84 + penta[q]), t + 0.07 + i * 0.05, 0.07, 0.07, 'square'));
    }
    if (name === 'fish') { T(760, t, 0.08, 0.16, 'sine', this.sg, 1150); T(1150, t + 0.07, 0.12, 0.16, 'sine', this.sg, 1520); }
    if (name === 'trip') { this.hiss(t, 0.25, 0.5, 240, 0.7, 'lowpass'); T(180, t, 0.3, 0.4, 'triangle', this.sg, 60); if (!d.dead) this.meow(t + 0.14, 1); }
    if (name === 'potwarn') { T(1300, t, 0.5, 0.13, 'sine', this.sg, 620); }
    if (name === 'potland') { this.hiss(t, 0.2, 0.45, 2300, 0.8); T(260, t, 0.12, 0.25, 'square', this.sg, 90); }
    if (name === 'gull') for (const q of [0, 0.17, 0.32]) T(1250, t + q, 0.13, 0.08, 'sawtooth', this.sg, 820);
    if (name === 'gullhit') this.hiss(t, 0.18, 0.35, 900, 0.7);
    if (name === 'bonus') { T(520, t, 0.1, 0.2, 'square', this.sg, 1040); }
    if (name === 'life') [0, 4, 7, 12].forEach((q, i) => T(hz(72 + q), t + i * 0.08, 0.24, 0.2, 'triangle'));
    if (name === 'spin') this.hiss(t, 0.7, 0.2, 400, 2, 'bandpass', this.sg, 3800);
    if (name === 'done') [0, 7, 4, 12].forEach((q, i) => T(hz(67 + q), t + i * 0.09, 0.3, 0.18, 'triangle'));
    if (name === 'won') [0, 4, 7, 12, 16, 19, 24].forEach((q, i) => T(hz(60 + q), t + i * 0.11, 0.6, 0.18, 'triangle'));
    if (name === 'dead') { [7, 5, 3, 0].forEach((q, i) => T(hz(60 + q), t + 0.25 + i * 0.2, 0.34, 0.2, 'triangle')); this.meow(t + 0.1, 0.72); }
    if (name === 'tik') T(620, t, 0.05, 0.11, 'triangle', this.sg, 880);
    if (name === 'hang') { T(900, t, 0.04, 0.2, 'square', this.sg, 500); T(up(4), t + 0.06, 0.2, 0.18, 'triangle'); }
    if (name === 'tel') T(d.go ? 880 : 520, t, 0.12, 0.2, 'triangle');
  }
  meow(t, p) {
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(520 * p, t); o.frequency.linearRampToValueAtTime(830 * p, t + 0.09); o.frequency.exponentialRampToValueAtTime(390 * p, t + 0.36);
    f.type = 'bandpass'; f.Q.value = 3.2; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1900, t + 0.12); f.frequency.linearRampToValueAtTime(750, t + 0.36);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(f); f.connect(g); g.connect(this.sg); o.start(t); o.stop(t + 0.42);
  }
}
