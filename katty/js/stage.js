// Het toneel: achtergrondlagen (één keer getekend, daarna alleen gekopieerd), de lijn, Katty en effecten.
import { shape, line, star, mix, katty, bird, wing, garment, peg, fish, pot, gull, newTail, moveTail } from './art.js';
import { HAND, HAND_R, SPAN, SAG, sag, ropeY, SPOT } from './sim.js';
import { DAKEN } from './daken.js';
import { rng } from './rng.js';

const TAU = Math.PI * 2;
const BIRD_X = 176;

export class Stage {
  constructor(canvas) {
    this.cv = canvas;
    this.c = canvas.getContext('2d', { alpha: false, desynchronized: true });
    this.quality = 2;
    this.tail = newTail();
    this.parts = []; this.texts = []; this.pops = [0, 0, 0, 0, 0]; this.lives = 0;
    this.k = { squash: 0, vs: 0, mood: 'kalm', moodT: 0, blink: 2, lean: 0, ear: 0 };
    this.shake = 0; this.flash = 0; this.rays = 0; this.t = 0; this.calm = false; this.trail = [];
    this.theme = null;
    this.resize();
  }

  resize() {
    const r = this.cv.getBoundingClientRect();
    this.W = Math.max(240, r.width); this.H = Math.max(320, r.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.quality);
    this.cv.width = Math.round(this.W * this.dpr); this.cv.height = Math.round(this.H * this.dpr);
    this.s = Math.min(this.W / 400, this.H / 720);
    this.gx = this.W / 2; this.gy = Math.round(this.floor || this.H * 0.7);
    this.safe = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--veilig')) || 0;
    this.layers = null;
  }
  /** Zet het dak hoger als er knoppen onder moeten passen (titelscherm). */
  setFloor(y) { y = y && y < this.H * 0.7 && y > this.H * 0.42 ? y : 0; if (y !== (this.floor || 0)) { this.floor = y; this.resize(); } }
  /** Minder pixels als het toestel het niet bijhoudt. */
  lower() { if (this.quality > 1) { this.quality -= 0.5; this.resize(); return true; } return false; }

  setTheme(i) { if (this.themeIndex !== i) { this.themeIndex = i; this.theme = DAKEN[i]; this.layers = null; } }

  layer(draw) {
    const cv = document.createElement('canvas');
    const m = this.margin = Math.round(18 * this.dpr);   // speling, zodat schudden geen rand laat zien
    cv.width = this.cv.width + m * 2; cv.height = this.cv.height + m * 2;
    const c = cv.getContext('2d');
    c.setTransform(this.dpr * this.s, 0, 0, this.dpr * this.s, this.gx * this.dpr + m, this.gy * this.dpr + m);
    draw(c, (this.W / 2 + 18) / this.s + 4, -(this.gy + 18) / this.s - 4, (this.H - this.gy + 18) / this.s + 4);
    return cv;
  }

  build() {
    const th = this.theme, r = rng(this.themeIndex * 77 + 5);
    const shadow = (c, on) => { c.shadowColor = on ? th.ink + '55' : 'transparent'; c.shadowBlur = 12 * this.dpr; c.shadowOffsetY = 4 * this.dpr; };
    this.layers = {
      sky: this.layer((c, w, top, bottom) => {
        c.fillStyle = th.sky[0]; c.fillRect(-w, top, w * 2, bottom - top);
        shadow(c, true);
        const dx = th.id === 'markt' ? -70 : 78, dy = th.id === 'pannen' ? -250 : -330;
        shape(c, th.disc, () => c.arc(dx, dy, 62, 0, TAU));
        if (th.id === 'kermis') shape(c, th.sky[0], () => c.arc(dx + 24, dy - 14, 54, 0, TAU));
        th.sky.slice(1).forEach((col, i) => shape(c, col, () => {
          const y = [-235, -120][i];
          c.moveTo(-w, bottom);
          for (let px = -w; px <= w + 30; px += 30) c.lineTo(px, y + Math.sin(px * 0.021 + i * 2.2) * 13 + Math.sin(px * 0.047 + i) * 6);
          c.lineTo(w, bottom);
        }));
        shadow(c, false);
        if (th.id === 'kermis') for (let i = 0; i < 46; i++) shape(c, i % 4 ? '#ffffffaa' : th.disc, () => star(c, (r() * 2 - 1) * w, top + r() * (-150 - top), 1.6 + r() * 3));
        shadow(c, true);
        this.houses(c, w, bottom, th.far, mix(th.far, th.sky[1], 0.45), r, 0.62, -92, 0.35);
      }),
      mid: this.layer((c, w, top, bottom) => { shadow(c, true); this.props(c, w, bottom, th, r); shadow(c, false); }),
      roof: this.layer((c, w, top, bottom) => this.roof(c, w, bottom, th, shadow)),
    };
    this.clouds = Array.from({ length: 4 }, (_, i) => ({ x: (r() * 2 - 1) * 260, y: -430 + i * 62 + r() * 25, s: 0.7 + r() * 0.7, v: 3 + r() * 5 }));
    this.rain = th.snow ? Array.from({ length: 34 }, () => ({ x: r() * 2 - 1, y: r(), s: 1.5 + r() * 2.6, v: 0.05 + r() * 0.07 })) : null;
  }

  houses(c, w, bottom, col, win, r, size, base, lit) {
    for (let x = -w - 20; x < w + 40;) {
      const bw = (50 + r() * 34) * size * 1.35, h = (50 + r() * 70) * size, y = base - h, kind = Math.floor(r() * 3);
      shape(c, col, () => {
        c.moveTo(x, bottom); c.lineTo(x, y);
        if (kind === 0) { const n = 4, sx = bw / (n * 2), sy = 9 * size * 1.4; for (let i = 0; i < n; i++) { c.lineTo(x + sx * i, y - sy * (i + 1)); c.lineTo(x + sx * (i + 1), y - sy * (i + 1)); } for (let i = n; i > 0; i--) { c.lineTo(x + bw - sx * i, y - sy * i); c.lineTo(x + bw - sx * (i - 1), y - sy * i); } }
        else if (kind === 1) c.lineTo(x + bw / 2, y - 34 * size);
        else c.quadraticCurveTo(x + bw * 0.1, y - 30 * size, x + bw / 2, y - 36 * size), c.quadraticCurveTo(x + bw * 0.9, y - 30 * size, x + bw, y);
        c.lineTo(x + bw, y); c.lineTo(x + bw + 1, bottom);
      });
      const sc = c.shadowColor; c.shadowColor = 'transparent';
      for (let wy = y + 12 * size; wy < base + 60; wy += 24 * size) for (let i = 0; i < 2; i++) if (r() < lit + 0.3) shape(c, win, () => c.roundRect(x + bw * (0.22 + i * 0.36), wy, bw * 0.2, 13 * size, [4 * size, 4 * size, 0, 0]));
      c.shadowColor = sc;
      x += bw;
    }
  }

  props(c, w, bottom, th, r) {
    const flat = (fn) => { const s = c.shadowColor; c.shadowColor = 'transparent'; fn(); c.shadowColor = s; };
    const col = th.mid, dark = mix(col, th.ink, 0.22), hi = mix(col, '#ffffff', 0.4);
    if (th.props === 'gevels') this.houses(c, w, bottom, col, '#ffe7a6', r, 1, -14, 0.3);
    if (th.props === 'markt') {
      this.houses(c, w, bottom, col, '#ffc3a0', r, 0.95, -30, 0.35);
      for (let x = -w; x < w; x += 92) { // luifels
        shape(c, dark, () => c.rect(x + 8, -26, 70, 80));
        for (let i = 0; i < 6; i++) shape(c, i % 2 ? '#fff3ea' : '#ff5f7c', () => { c.moveTo(x + 6 + i * 13, -40); c.lineTo(x + 19 + i * 13, -40); c.lineTo(x + 19 + i * 13, -14); c.arc(x + 12.5 + i * 13, -14, 6.5, 0, Math.PI); });
      }
    }
    if (th.props === 'haven') {
      flat(() => { shape(c, mix(th.far, '#ffffff', 0.35), () => c.rect(-w, -42, w * 2, bottom + 42)); for (let i = 0; i < 26; i++) line(c, '#ffffff66', 2, () => { const x = (r() * 2 - 1) * w, y = -36 + r() * 30; c.moveTo(x, y); c.lineTo(x + 18, y); }); });
      for (const [x, s] of [[-w * 0.62, 1.15], [w * 0.5, 1.4], [w * 1.02, 1]]) {
        c.save(); c.translate(x, 6); c.scale(s, s);
        for (const lx of [-30, 26]) line(c, col, 9, () => { c.moveTo(lx, 0); c.lineTo(lx * 0.6, -128); });
        line(c, col, 6, () => { c.moveTo(-28, -30); c.lineTo(22, -70); c.moveTo(24, -30); c.lineTo(-20, -70); });
        line(c, col, 10, () => { c.moveTo(-88, -146); c.lineTo(60, -132); }); line(c, col, 5, () => { c.moveTo(-86, -146); c.lineTo(0, -186); c.lineTo(58, -132); c.moveTo(0, -186); c.lineTo(0, -132); });
        shape(c, '#ff7a45', () => c.roundRect(-22, -140, 44, 30, 4));
        line(c, th.ink, 2, () => { c.moveTo(-74, -143); c.lineTo(-74, -96); }); shape(c, '#ffd05a', () => c.rect(-92, -96, 36, 18)); c.restore();
      }
      for (let i = 0, x = -w; x < w; i++, x += 47) for (let j = 0; j < 1 + r() * 2; j++) { const q = ['#ff7a45', '#3fb0a6', '#ffd05a', col][Math.floor(r() * 4)]; shape(c, q, () => c.rect(x, -4 - j * 22, 45, 21)); flat(() => { for (let k = 6; k < 42; k += 8) line(c, '#00000022', 2, () => { c.moveTo(x + k, -1 - j * 22); c.lineTo(x + k, 13 - j * 22); }); }); }
    }
    if (th.props === 'kermis') {
      const wx = -w * 0.42, wy = -190, R = 96;
      line(c, col, 8, () => { c.moveTo(wx, wy); c.lineTo(wx - 52, 10); c.moveTo(wx, wy); c.lineTo(wx + 52, 10); });
      line(c, col, 6, () => { c.moveTo(wx + R, wy); c.arc(wx, wy, R, 0, TAU); });
      flat(() => { for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = wx + Math.cos(a) * R, y = wy + Math.sin(a) * R; line(c, col, 2, () => { c.moveTo(wx, wy); c.lineTo(x, y); }); shape(c, ['#57f0cd', '#ffd84d', '#ff8fc0'][i % 3], () => { c.arc(x, y + 8, 11, 0, Math.PI); c.lineTo(x - 11, y + 4); c.lineTo(x + 11, y + 4); }); } shape(c, '#ffd84d', () => star(c, wx, wy, 18)); });
      for (const [x, q] of [[w * 0.42, '#ffd84d'], [w * 0.86, '#57f0cd'], [-w * 0.95, '#ffd84d']]) {
        for (let i = 0; i < 6; i++) shape(c, i % 2 ? '#fff0fa' : col, () => { c.moveTo(x, -138); c.lineTo(x - 66 + i * 22, -62); c.lineTo(x - 44 + i * 22, -62); });
        shape(c, dark, () => c.rect(x - 58, -62, 116, 120)); flat(() => { for (let i = 0; i < 7; i++) shape(c, q, () => c.arc(x - 60 + i * 20, -60, 4.5, 0, TAU)); }); shape(c, q, () => { c.moveTo(x, -160); c.lineTo(x + 24, -151); c.lineTo(x, -142); }); line(c, q, 2.5, () => { c.moveTo(x, -160); c.lineTo(x, -136); });
      }
    }
    if (th.props === 'sneeuw') {
      this.houses(c, w, bottom, col, '#ffe39a', r, 0.9, -8, 0.4);
      const x = w * 0.5;
      shape(c, dark, () => { c.rect(x - 36, -236, 72, 300); }); shape(c, mix(dark, '#000000', 0.12), () => { c.moveTo(x - 44, -234); c.lineTo(x, -330); c.lineTo(x + 44, -234); });
      flat(() => { shape(c, '#ffffff', () => { c.moveTo(x - 30, -264); c.lineTo(x, -330); c.lineTo(x + 30, -264); c.quadraticCurveTo(x + 15, -254, x + 6, -266); c.quadraticCurveTo(x - 10, -252, x - 30, -264); }); shape(c, '#fff8e2', () => c.arc(x, -200, 24, 0, TAU)); line(c, th.ink, 4, () => { c.moveTo(x, -200); c.lineTo(x, -216); c.moveTo(x, -200); c.lineTo(x + 11, -194); }); for (const q of [-150, -120]) shape(c, '#ffe39a', () => c.roundRect(x - 8, q, 16, 21, [8, 8, 0, 0])); });
      shape(c, '#ffffff', () => { c.moveTo(-w, -4); for (let px = -w; px <= w + 40; px += 40) c.quadraticCurveTo(px + 20, -26 - (px * 7 % 9), px + 40, -4); c.lineTo(w, bottom); c.lineTo(-w, bottom); });
    }
  }

  roof(c, w, bottom, th, shadow) {
    // Schoorstenen waar de vogels op staan
    shadow(c, true);
    for (const s of [-1, 1]) {
      const x = s * BIRD_X, col = th.snow ? th.mid : mix(th.roof, th.ink, 0.28);
      shape(c, col, () => c.rect(x - 25, -46, 50, 90)); shape(c, mix(col, '#ffffff', 0.16), () => c.roundRect(x - 31, -52, 62, 13, 3));
      if (th.snow) shape(c, '#ffffff', () => c.roundRect(x - 32, -57, 64, 9, 5));
    }
    shape(c, th.roof, () => { c.moveTo(-w, -10); c.lineTo(w, -10); c.lineTo(w, bottom); c.lineTo(-w, bottom); });
    shadow(c, false);
    for (let y = 22, i = 0; y < bottom + 40; y += 30 + i * 2.5, i++) {
      const tw = 34 + i * 3.4;
      for (let x = -w - (i % 2) * tw / 2; x < w + tw; x += tw) {
        shape(c, (Math.round(x / tw) * 7 + i * 3) % 5 ? th.tile : mix(th.tile, th.roof, 0.5), () => { c.moveTo(x + 2, y); c.lineTo(x + tw - 2, y); c.lineTo(x + tw - 2, y + 13 + i); c.quadraticCurveTo(x + tw / 2, y + 27 + i * 1.4, x + 2, y + 13 + i); });
      }
    }
    const top = mix(th.roof, th.snow ? '#dbe8f7' : '#ffffff', th.snow ? 0.4 : 0.14);
    shape(c, top, () => c.rect(-w, -12, w * 2, 30)); shape(c, mix(top, th.ink, 0.16), () => c.rect(-w, 18, w * 2, 5));
    for (const p of [-1, 0, 1]) shape(c, mix(top, p ? th.accent : th.ink, p ? 0.42 : 0.12), () => c.ellipse(p * SPOT, 3, 33, 9.5, 0, 0, TAU));
  }

  // ───────────── Effecten ─────────────
  text(str, x, y, color, size = 20, life = 0.8) { if (this.texts.length > 9) this.texts.shift(); this.texts.push({ str, x, y, color, size, life, max: life }); }
  burst(n, x, y, colors, power = 160) {
    if (this.calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n && this.parts.length < 90; i++) {
      const a = Math.random() * TAU, v = power * (0.4 + Math.random() * 0.8);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + power * 0.5, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 12, s: 3 + Math.random() * 4, color: colors[i % colors.length], life: 0.5 + Math.random() * 0.4 });
    }
  }
  mood(m, secs) { this.k.mood = m; this.k.moodT = secs; }
  hit(v) { this.k.vs += v; }

  event(e, sim) {
    const th = this.theme, k = sim.k, gold = th.accent;
    if (e.type === 'jump') { this.hit(-3.4); this.k.ear = -0.5; this.burst(e.again ? 9 : 4, k.x, k.y + 4, e.again ? ['#ffd447', '#ffffff'] : [mix(th.roof, '#ffffff', 0.5)], 60); }
    if (e.type === 'land') { this.hit(3.2); this.burst(4, k.x, 3, [mix(th.roof, '#ffffff', 0.5)], 55); }
    if (e.type === 'dive') this.hit(-4);
    if (e.type === 'pass') {
      const word = e.air > 1 ? ['Dubbelslag!', 'Drieslag!', 'Megaslag!'][Math.min(2, e.air - 2)] : { strak: 'Strak!', goed: 'Goed', nipt: 'Nipt' }[e.grade];
      this.text(word, k.x, k.y + 146, e.grade === 'nipt' ? '#ffffff' : gold, e.grade === 'strak' || e.air > 1 ? 27 : 19, 0.6);
      if (e.pts) this.text('+' + e.pts.toLocaleString('nl'), k.x + (k.x > 30 ? -72 : 72), k.y + 92, '#ffffff', Math.min(30, 17 + Math.log10(e.pts + 1) * 3), 0.75);
      if (e.grade === 'strak') { this.burst(9, k.x, 6, [gold, '#ffffff', th.disc]); this.mood('blij', 0.35); this.flash = 0.6; }
      for (const i of e.fired) this.pops[i] = 1;
    }
    if (e.type === 'fish') { this.burst(6, e.x, e.y, ['#8fd6f2', '#ffffff'], 90); this.text('+' + e.n + ' vis', e.x, e.y + 26, '#ffffff', 17, 0.6); }
    if (e.type === 'trip') { this.shake = 1; this.mood('au', 1); this.k.ear = 1; this.burst(14, k.x, 30, ['#ffffff', th.rope, gold], 200); this.text(e.saved && !sim.tutorial ? 'De trui vangt je op!' : e.why === 'pot' ? 'Boink!' : 'Oeps!', k.x, 150, '#ffffff', 26, 0.95); }
    if (e.type === 'potland') { this.shake = Math.max(this.shake, 0.5); this.burst(12, e.x, 10, th.snow ? ['#eefaff', '#bfe3f7'] : ['#d9693f', '#ee8457', '#3f9b57', '#ff5f7c'], 170); if (!e.hit) this.text('Ontweken', e.x, 74, '#ffffff', 18, 0.6); }
    if (e.type === 'gullhit') { this.mood('schrik', 0.6); this.burst(10, k.x, k.y + 110, ['#ffffff', '#c7d2e2'], 130); this.text(e.lost ? `−${e.lost} vis` : 'Krijs!', k.x, k.y + 160, '#ffffff', 20); }
    if (e.type === 'bonus') { this.text('Ketst af! +' + e.pts, k.x, k.y + 160, gold, 20); const i = sim.run.line.findIndex((g) => g.id === e.id); if (i >= 0) this.pops[i] = 1; }
    if (e.type === 'life') { this.lives = 1; this.text('+1 leven', 0, 236, gold, 28, 1.2); this.burst(16, k.x, k.y + 80, ['#ff8fa8', '#ffffff', gold], 190); }
    if (e.type === 'spin') { this.text('Centrifuge! Punten ×2', 0, 262, gold, 27, 1.4); this.rays = 1; }
    if (e.type === 'potwarn') this.mood('schrik', 0.5);
  }

  // ───────────── Eén beeld ─────────────
  draw(sim, dt, o = {}) {
    if (!this.layers) this.build();
    const c = this.c, th = this.theme, { W, H, s, dpr } = this, k = sim.k, a = this.k;
    this.t += dt;
    const t = this.t;
    // Veer voor indrukken en uitrekken
    a.vs += (-a.squash * 260 - a.vs * 15) * dt; a.squash = Math.max(-0.22, Math.min(0.3, a.squash + a.vs * dt));
    a.lean += ((k.moveT < 1 ? Math.sign(k.spot * SPOT - k.from) * 0.3 : 0) - a.lean) * Math.min(1, dt * 14);
    a.ear += ((k.air ? (k.vy > 0 ? 0.5 : -0.6) : 0) - a.ear) * Math.min(1, dt * 12);
    if ((a.moodT -= dt) <= 0) a.mood = sim.phase === 'dead' ? 'au' : sim.spin && sim.phase === 'play' ? 'fel' : 'kalm';
    a.blink -= dt; if (a.blink < -0.12) a.blink = 1.5 + Math.random() * 3;
    moveTail(this.tail, k.moveT < 1 ? (k.spot * SPOT - k.from) * 5 : 0, k.vy, t, dt);
    this.shake = Math.max(0, this.shake - dt * 2.6); this.flash = Math.max(0, this.flash - dt * 4); this.lives = Math.max(0, this.lives - dt);
    this.rays += ((sim.spin && sim.phase === 'play' ? 1 : 0) - this.rays) * Math.min(1, dt * 5);

    const sh = this.calm ? 0 : this.shake * this.shake * 9;
    const ox = Math.sin(t * 71) * sh, oy = Math.cos(t * 83) * sh;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.layers.sky, -this.margin, -this.margin);
    const world = () => c.setTransform(dpr * s, 0, 0, dpr * s, (this.gx + ox) * dpr, (this.gy + oy) * dpr);
    world();
    const hw = W / 2 / s;
    for (const q of this.clouds) {
      q.x += q.v * dt; if (q.x > hw + 90) q.x = -hw - 90;
      c.globalAlpha = th.id === 'kermis' ? 0.16 : 0.75;
      shape(c, th.light, () => { c.roundRect(q.x - 44 * q.s, q.y, 88 * q.s, 17 * q.s, 9 * q.s); c.roundRect(q.x - 24 * q.s, q.y - 13 * q.s, 48 * q.s, 24 * q.s, 12 * q.s); });
    }
    c.globalAlpha = 1;
    if (this.rays > 0.02 && !this.calm) {
      c.globalAlpha = this.rays * 0.2; c.fillStyle = th.accent; c.beginPath();
      for (let i = 0; i < 12; i++) { const q = i * TAU / 12 + t * 0.7; c.moveTo(0, -110); c.lineTo(Math.cos(q) * 1200, -110 + Math.sin(q) * 1200); c.lineTo(Math.cos(q + 0.22) * 1200, -110 + Math.sin(q + 0.22) * 1200); }
      c.fill(); c.globalAlpha = 1;
    }
    c.setTransform(1, 0, 0, 1, (-k.x * 0.05 * s + ox * 0.5) * dpr, 0); c.drawImage(this.layers.mid, -this.margin, -this.margin);
    c.setTransform(1, 0, 0, 1, ox * dpr, oy * dpr); c.drawImage(this.layers.roof, -this.margin, -this.margin);
    world();

    const trip = sim.phase === 'trip' || sim.phase === 'dead', off = sim.phase === 'done';
    const phi = trip ? Math.PI : sim.phi, ropes = sim.twin && !trip ? [phi, phi + Math.PI] : [phi];
    const birdMood = sim.kind === 'snel' ? 'fel' : sim.kind === 'hapering' ? 'dicht' : 'open';
    for (const [who, side] of [['gerrit', -1], ['bep', 1]]) {
      c.save(); c.translate(side * BIRD_X, -HAND + 4); c.scale(0.98, 0.98); bird(c, who, phi, t, birdMood); c.restore();
    }
    // Schaduwen: Katty, de lijn, en waar een pot zal vallen
    c.fillStyle = th.ink; c.globalAlpha = 0.28; c.beginPath(); c.ellipse(k.x, 4, 30 - k.y * 0.1, 7.5 - k.y * 0.02, 0, 0, TAU); c.fill();
    if (sim.pot) {
      const p = sim.pot, near = Math.max(0, 1 - (p.left ?? 2) / 2);
      c.globalAlpha = 0.35 + 0.3 * near; c.beginPath(); c.ellipse(p.x, 4, 14 + 20 * near, 4 + 5 * near, 0, 0, TAU); c.fill();
      c.globalAlpha = 1;
      if (Math.sin(t * 16) > -0.3) { shape(c, '#ffffff', () => c.roundRect(p.x - 14, -178, 28, 34, 9)); shape(c, '#e23d4d', () => { c.roundRect(p.x - 3, -172, 6, 15, 3); c.arc(p.x, -151, 3.4, 0, TAU); }); }
    }
    c.globalAlpha = 1;
    if (o.ring && sim.phase === 'play' && !k.air) this.ring(sim);
    const paint = (front) => { for (const q of ropes) if ((Math.sin(q) >= 0) === front && !off) this.rope(q, sim, trip); };
    paint(false);
    for (const f of sim.items) {
      c.save(); c.translate(f.x, -f.y + Math.sin(t * 4 + f.y) * 4); if (f.life < 0.6) c.globalAlpha = Math.max(0, f.life / 0.6); const z = Math.min(1, f.t * 6) * 1.12;
      c.globalAlpha *= 0.9; shape(c, th.snow || th.id === 'haven' ? '#23407f55' : '#ffffff55', () => c.arc(0, 0, 25 * z, 0, TAU)); c.globalAlpha = f.life < 0.6 ? Math.max(0, f.life / 0.6) : 1; c.scale(z, z); c.rotate(Math.sin(t * 5) * 0.14); fish(c); c.restore();
    }
    c.save(); c.translate(k.x, -k.y + (trip ? 3 : 0));
    katty(c, o.coat, o.hat, {
      squash: a.squash + (k.air ? 0 : Math.sin(t * 5) * 0.012), lean: a.lean + (trip ? Math.sin(t * 9) * 0.09 : 0), tuck: k.air ? Math.min(1, k.y / 45) : 0,
      arms: k.air ? 1 : trip ? 0.7 : 0.1, ear: a.ear, blink: a.blink < 0, mood: a.mood, look: Math.sin(sim.phi) * 0.25 + (sim.gull ? Math.sign(sim.gull.x - k.x) * 0.6 : 0), lookY: sim.pot ? -1 : 0, tail: this.tail, t,
    });
    c.restore();
    if (sim.pot && sim.pot.y < 400) { c.save(); c.translate(sim.pot.x, -sim.pot.y); if (!th.snow) c.rotate(Math.sin(t * 9) * 0.1); pot(c, th.snow); c.restore(); }
    if (sim.gull) { c.save(); c.translate(sim.gull.x, -sim.gull.y); c.scale(-sim.gull.dir * 1.15, 1.15); gull(c, t); c.restore(); }
    paint(true);
    if (trip) this.rope(Math.PI, sim, true);
    for (const [who, side] of [['gerrit', -1], ['bep', 1]]) {
      const q = off ? 0 : phi;
      wing(c, who, side * (BIRD_X - 9), -HAND + 8, side * SPAN, -HAND - (off ? -14 : Math.cos(q) * HAND_R) + (off ? 0 : Math.sin(q) * HAND_R * 0.32));
    }

    // Snippers en woorden
    c.save();
    for (const p of this.parts) {
      p.life -= dt; p.vy -= 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      c.save(); c.translate(p.x, -p.y); c.rotate(p.r); c.globalAlpha = Math.min(1, p.life * 4); c.fillStyle = p.color; c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.75); c.restore();
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    if (this.rain) for (const q of this.rain) { q.y += q.v * dt * 2; if (q.y > 1) q.y = 0; shape(c, '#ffffff', () => c.arc((q.x + Math.sin(t + q.s * 9) * 0.03) * hw, -this.gy / s + q.y * H / s, q.s, 0, TAU)); }
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const q of this.texts) {
      q.life -= dt; const f = 1 - q.life / q.max, z = f < 0.15 ? 0.6 + f / 0.15 * 0.5 : 1.1 - Math.min(0.1, (f - 0.15) * 0.6);
      c.globalAlpha = Math.max(0, Math.min(1, q.life * 5)); c.font = `${q.size * z}px "Bagel Fat One", sans-serif`;
      c.strokeStyle = th.ink; c.lineWidth = q.size * 0.3; c.strokeText(q.str, q.x, -q.y - f * 26); c.fillStyle = q.color; c.fillText(q.str, q.x, -q.y - f * 26);
    }
    this.texts = this.texts.filter((q) => q.life > 0);
    c.restore();
    if (o.hud) this.hud(sim, o);
    if (this.flash > 0 && !this.calm) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = this.flash * 0.1; c.fillStyle = '#ffffff'; c.fillRect(0, 0, this.cv.width, this.cv.height); c.globalAlpha = 1; }
  }

  ring(sim) {
    const c = this.c, left = sim.timeToPass() - 0.17, k = sim.k;
    if (left > 0.9 || left < -0.2) return;
    const near = Math.abs(left) < 0.07, r = 34 + Math.max(0, left) * 95;
    c.globalAlpha = Math.min(1, 1.2 - left); c.strokeStyle = near ? this.theme.accent : '#ffffff'; c.lineWidth = near ? 7 : 4;
    c.beginPath(); c.ellipse(k.x, 3, r, r * 0.3, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
  }

  rope(phi, sim, trip) {
    const c = this.c, th = this.theme, N = 30, k = sim.k;
    const pt = (i, ph) => {
      const px = -SPAN + 2 * SPAN * i / N, z = Math.sin(ph) * (HAND_R + SAG * sag(px));
      let y = ropeY(px, ph);
      if (trip) y = Math.max(y, y + 12 * Math.exp(-(((px - k.x) / 26) ** 2)) * (1 + Math.sin(this.t * 20 + i) * 0.4));
      return [px * (1 + z * 0.0009), -y + z * 0.32, z];
    };
    const path = (ph) => { for (let i = 0; i <= N; i++) { const [x, y] = pt(i, ph); i ? c.lineTo(x, y) : c.moveTo(x, y); } };
    const z = Math.sin(phi) * 112;
    if (!trip) {
      // Schaduw op het dak helpt de timing te zien
      const low = Math.max(0, -Math.cos(phi));
      if (low > 0) { c.globalAlpha = low * 0.35; line(c, th.ink, 4, () => { c.moveTo(-SPAN * 0.8, 4 + z * 0.12); c.quadraticCurveTo(0, 6 + z * 0.2, SPAN * 0.8, 4 + z * 0.12); }); c.globalAlpha = 1; }
      // Veeg achter de lijn
      const w = Math.min(0.75, sim.omega() * 0.062);
      for (let j = 1; j <= 3; j++) { c.globalAlpha = 0.2 / j; line(c, sim.kind === 'snel' ? th.accent : th.rope, 7, () => path(phi - w * j / 3)); }
      c.globalAlpha = 1;
    }
    const wdt = 5.4 * (1 + z * 0.0028);
    line(c, th.ink, wdt + 3.4, () => path(phi));
    line(c, sim.kind === 'snel' ? th.accent : th.rope, wdt, () => path(phi));
    for (const [n, i] of [5, 9, 21, 25].entries()) { const [x, y] = pt(i, phi); c.save(); c.translate(x, y); c.rotate(phi * (i % 2 ? 1 : -1)); c.scale(0.95, 0.95); peg(c, ['#e8485c', '#3fa7d6', '#ffcf3f', '#4fb477'][n]); c.restore(); }
  }

  /** Jouw waslijn bovenaan en het wasprogramma onderaan. */
  hud(sim, o) {
    const c = this.c, th = this.theme, run = sim.run, { W, H, dpr } = this, u = Math.min(1.15, W / 390);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = Math.min(W, 460), x0 = (W - w) / 2, y0 = this.safe + 74 * u;
    const at = (f) => [x0 + w * f, y0 + Math.sin(f * Math.PI) * 13];
    line(c, th.ink, 5, () => { c.moveTo(-5, y0); c.quadraticCurveTo(W / 2, y0 + 26, W + 5, y0); });
    line(c, th.rope, 2.6, () => { c.moveTo(-5, y0); c.quadraticCurveTo(W / 2, y0 + 26, W + 5, y0); });
    for (let i = 0; i < 5; i++) {
      const [x, y] = at(0.12 + i * 0.19), g = run.line[i];
      this.pops[i] = Math.max(0, this.pops[i] - 0.045);
      const p = this.pops[i], z = u * (0.94 + p * 0.3);
      c.save(); c.translate(x, y + 1); c.rotate(Math.sin(this.t * 1.7 + i * 1.3) * 0.055 + Math.sin(p * 9) * 0.2 * p); c.scale(z, z);
      if (g) { garment(c, g.id); if (g.lv) for (let q = 0; q < g.lv + 1; q++) { shape(c, th.ink, () => star(c, (q - g.lv / 2) * 12, 56, 7.5)); shape(c, '#ffd447', () => star(c, (q - g.lv / 2) * 12, 56, 5.4)); } }
      peg(c, g ? undefined : mix(th.sky[0], '#ffffff', 0.35)); c.restore();
    }
    // Wasprogramma: streepjes tot het einde van de ronde
    const n = sim.info.passes, bw = Math.min(W - 40, 380), bx = (W - bw) / 2, by = H - 42 - this.safe * 0.5 - (o.bottom || 0), step = bw / n;
    shape(c, th.ink + 'cc', () => c.roundRect(bx - 7, by - 7, bw + 14, 26, 13));
    for (let i = 0; i < n; i++) shape(c, i < sim.passed ? (i >= n - 6 ? '#ff7a59' : th.accent) : i >= n - 6 ? '#ff7a5966' : '#ffffff44', () => c.roundRect(bx + i * step + 1, by, step - 2, 12, Math.min(5, step / 3)));
    if (run.combo > 1) {
      const z = 1 + this.flash * 0.12; c.textAlign = 'center'; c.lineJoin = 'round';
      c.save(); c.translate(W / 2, by - 56); c.scale(z, z); c.font = '38px "Bagel Fat One", sans-serif'; c.strokeStyle = th.ink; c.lineWidth = 9;
      c.strokeText(run.combo + ' op rij', 0, 0); c.fillStyle = '#ffffff'; c.fillText(run.combo + ' op rij', 0, 0);
      const m = 'reeks ×' + (1 + Math.min(run.combo, sim.m.comboCap) / 10).toFixed(1).replace('.', ',');
      c.font = '18px "Bagel Fat One", sans-serif'; c.lineWidth = 6; c.strokeText(m, 0, 25); c.fillStyle = th.id === 'sneeuw' ? '#ffd447' : th.accent; c.fillText(m, 0, 25); c.restore();
    }
  }
}
