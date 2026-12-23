// Alle figuren, geknipt uit "papier": vlakke vormen zonder omlijning, met een schaduwvlak per vorm.
const TAU = Math.PI * 2;

export function shape(c, color, draw) { c.fillStyle = color; c.beginPath(); draw(c); c.fill(); }
const oval = (c, x, y, rx, ry, rot = 0) => c.ellipse(x, y, rx, ry, rot, 0, TAU);
function line(c, color, width, draw) {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); draw(c); c.stroke();
}
/** Meng twee hexkleuren. */
export function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [q, r] = [p(a), p(b)];
  return '#' + q.map((v, i) => Math.round(v + (r[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// ───────────── Katty ─────────────
export const COATS = {
  lapjes: { name: 'Lapjeskat', price: 0, fur: '#fff1dc', shade: '#ecd3b4', a: '#f0913f', b: '#4a3347', nose: '#ef7d86', eye: '#2f8f6b' },
  smoking: { name: 'Smoking', price: 40, fur: '#3a3550', shade: '#2a2640', a: '#fdf7ee', b: '#3a3550', nose: '#f29bab', eye: '#ffd44a', bib: true },
  gember: { name: 'Gember', price: 60, fur: '#f59a45', shade: '#d97a2b', a: '#ffd9a3', b: '#c9621b', nose: '#d9566a', eye: '#3c7a46', tabby: true },
  mist: { name: 'Mistgrijs', price: 60, fur: '#a9b7cc', shade: '#8796b0', a: '#dbe4f0', b: '#74839f', nose: '#e58ca0', eye: '#e8932c', tabby: true },
  munt: { name: 'Pepermunt', price: 120, fur: '#d6f7ea', shade: '#a5dfca', a: '#57c9a8', b: '#2d8f7a', nose: '#ff8f9c', eye: '#d14a72' },
  nacht: { name: 'Sterrennacht', price: 200, fur: '#352a72', shade: '#241c55', a: '#ffe58a', b: '#5a49a8', nose: '#ff9ccf', eye: '#8ff5dc', stars: true },
};
export const HATS = {
  geen: { name: 'Zonder', price: 0 },
  sjaaltje: { name: 'Halsdoekje', price: 0 },
  knijper: { name: 'Wasknijper', price: 30 },
  pet: { name: 'Schipperspet', price: 60 },
  bloem: { name: 'Madeliefje', price: 60 },
  strik: { name: 'Grote strik', price: 90 },
  emmer: { name: 'Emmertje', price: 120 },
  kroon: { name: 'Sardinekroon', price: 250 },
};

function tail(c, coat, pts) {
  for (const [color, w] of [[coat.fur, 13]]) line(c, color, w, () => {
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
    const e = pts[pts.length - 1]; c.lineTo(e.x, e.y);
  });
  for (let i = 2; i < pts.length; i += 2) {
    const p = pts[i - 1], q = pts[i], a = Math.atan2(q.y - p.y, q.x - p.x);
    shape(c, i % 4 ? coat.a : coat.b, () => oval(c, q.x, q.y, 4.5, 6.6, a));
  }
}

/** Startstand van de staart; wordt per beeld als kettinkje bijgewerkt. */
export const newTail = () => Array.from({ length: 9 }, (_, i) => ({ x: 16 + i * 3, y: -26 - i * 5, vx: 0, vy: 0 }));
export function moveTail(pts, vx, vy, t, dt) {
  const k = Math.min(1, dt * 60);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], f = i / pts.length;
    const a = -0.15 - f * 1.75 + Math.sin(t * 3.2 - i * 0.55) * 0.3 * f;
    const tx = p.x + Math.cos(a) * 7.4 - vx * 0.012 * f, ty = p.y + Math.sin(a) * 7.4 + vy * 0.012 * f;
    q.vx = (q.vx + (tx - q.x) * 0.3 * k) * 0.7; q.vy = (q.vy + (ty - q.y) * 0.3 * k) * 0.7;
    q.x += q.vx * k; q.y += q.vy * k;
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
    q.x = p.x + dx / d * 7.4; q.y = p.y + dy / d * 7.4;
  }
}

/**
 * Tekent Katty met haar voeten op (0,0).
 * p: squash, lean, tuck (benen ingetrokken 0..1), arms (0..1), ear, blink, mood, look, tail, t
 */
export function katty(c, coatId, hatId, p) {
  const k = COATS[coatId] || COATS.lapjes, t = p.t || 0;
  const sq = p.squash || 0, lean = p.lean || 0, tuck = p.tuck || 0, arms = p.arms || 0, ear = p.ear || 0;
  const mood = p.mood || 'kalm', look = p.look || 0;
  c.save();
  c.rotate(lean);
  c.scale(1 + sq * 0.5, 1 - sq);
  tail(c, k, p.tail || newTail());

  // Laarsjes en benen
  for (const s of [-1, 1]) {
    const lift = tuck * (s < 0 ? 13 : 8), x = s * (11.5 + tuck * 3);
    line(c, k.shade, 11, () => { c.moveTo(s * 10, -24); c.lineTo(x, -13 - lift); });
    c.save(); c.translate(x, -lift); c.rotate(s * tuck * 0.28);
    shape(c, '#f7b924', () => c.roundRect(-8.5, -18, 17, 18, [4, 4, 5, 5]));
    shape(c, '#f7b924', () => c.roundRect(s < 0 ? -13 : -8.5, -9, 21.5, 9, [6, 6, 4, 4]));
    shape(c, '#d8931a', () => c.rect(s < 0 ? -13 : -8.5, -3, 21.5, 3));
    shape(c, '#ffdc74', () => c.roundRect(-9.5, -20, 19, 5, 2.5));
    c.restore();
  }

  // Lijf: een peer met een schaduwkant
  const body = () => { c.moveTo(-17, -62); c.bezierCurveTo(-24, -48, -29, -34, -25, -22); c.bezierCurveTo(-20, -13, 20, -13, 25, -22); c.bezierCurveTo(29, -34, 24, -48, 17, -62); c.closePath(); };
  shape(c, k.fur, body);
  c.save(); c.beginPath(); body(); c.clip();
  shape(c, k.shade, () => { c.moveTo(12, -70); c.bezierCurveTo(26, -48, 18, -28, -8, -13); c.lineTo(40, -10); c.lineTo(40, -70); });
  if (k.bib) shape(c, k.a, () => oval(c, 0, -36, 13, 22));
  else if (!k.stars) shape(c, k.a, () => oval(c, -22, -30, 13, 11, 0.5));
  if (k.tabby) for (const y of [-46, -36, -26]) line(c, k.b, 3.4, () => { c.moveTo(28, y - 3); c.quadraticCurveTo(20, y, 13, y - 1); });
  if (k.stars) for (const [x, y, r] of [[-12, -44, 1.8], [6, -30, 2.4], [-4, -22, 1.5], [14, -48, 1.6], [-17, -28, 1.6]]) shape(c, k.a, () => star(c, x, y, r * 1.6));
  c.restore();

  // Armen
  for (const s of [-1, 1]) {
    const a = arms, x = s * (22 + a * 23), y = -44 - a * 20 + (1 - a) * 6;
    line(c, s > 0 ? k.shade : k.fur, 10, () => { c.moveTo(s * 17, -51); c.quadraticCurveTo(s * (26 + a * 2), -46 - a * 3, x, y); });
    shape(c, k.bib ? k.a : s > 0 ? k.shade : k.fur, () => oval(c, x, y, 6.4, 6));
  }

  if (hatId === 'sjaaltje') {
    shape(c, '#23a6a0', () => { c.moveTo(-19, -63); c.quadraticCurveTo(0, -52, 19, -63); c.lineTo(17, -56); c.quadraticCurveTo(0, -46, -17, -56); });
    shape(c, '#1a817d', () => { c.moveTo(-3, -54); c.lineTo(-13, -40); c.lineTo(2, -44); c.lineTo(5, -53); });
  }

  // Hoofd
  c.save();
  c.translate(0, -82 + sq * 8);
  c.rotate(-lean * 0.5 + (p.tilt || 0));
  const flop = ear * 9;
  for (const s of [-1, 1]) {
    const col = s < 0 ? k.b : k.a;
    shape(c, k.bib ? k.fur : col, () => { c.moveTo(s * 33, -9); c.quadraticCurveTo(s * (35 + flop * 0.6), -33 + flop, s * (29 + flop * 0.5), -44 + flop); c.quadraticCurveTo(s * 15, -36, s * 6, -24); });
    shape(c, k.nose, () => { c.moveTo(s * 28, -17); c.quadraticCurveTo(s * (30 + flop * 0.5), -30 + flop, s * (27 + flop * 0.45), -36 + flop); c.quadraticCurveTo(s * 19, -31, s * 14, -24); });
  }
  // Knipje uit het rechteroor
  const head = () => { c.moveTo(0, -30); c.bezierCurveTo(24, -31, 39, -19, 38, 0); c.bezierCurveTo(37, 18, 21, 26, 0, 26); c.bezierCurveTo(-21, 26, -37, 18, -38, 0); c.bezierCurveTo(-39, -19, -24, -31, 0, -30); };
  shape(c, k.fur, head);
  c.save(); c.beginPath(); head(); c.clip();
  shape(c, k.shade, () => { c.moveTo(30, -34); c.bezierCurveTo(34, 0, 24, 20, -10, 27); c.lineTo(46, 32); c.lineTo(46, -34); });
  if (k.bib) shape(c, k.a, () => { c.moveTo(0, -12); c.bezierCurveTo(10, 2, 27, 8, 22, 30); c.lineTo(-22, 30); c.bezierCurveTo(-27, 8, -10, 2, 0, -12); });
  else if (k.stars) for (const [x, y, r] of [[-26, -12, 3], [22, -20, 2.4], [28, 10, 2.4], [-6, -24, 2.6]]) shape(c, k.a, () => star(c, x, y, r));
  else {
    shape(c, k.b, () => { c.moveTo(-44, -34); c.lineTo(-5, -34); c.bezierCurveTo(0, -12, -8, 8, -25, 10); c.bezierCurveTo(-34, 11, -42, 6, -44, 0); });
    shape(c, k.a, () => { c.moveTo(46, -34); c.lineTo(8, -34); c.bezierCurveTo(9, -22, 24, -12, 46, -14); });
  }
  if (k.tabby) for (const x of [-8, 0, 8]) line(c, k.b, 3.4, () => { c.moveTo(x, -33); c.lineTo(x * 0.7, -21); });
  c.restore();

  // Gezicht
  const dark = '#2b1b2f', onDark = k.bib || k.stars;
  const eyeY = -1;
  for (const s of [-1, 1]) {
    const x = s * 16 + look * 2;
    if (mood === 'au') {
      line(c, onDark || (s < 0 && !k.tabby) ? '#fff' : dark, 3.4, () => { c.moveTo(x + s * 6, eyeY - 6); c.lineTo(x - s * 5, eyeY); c.lineTo(x + s * 6, eyeY + 6); });
      continue;
    }
    if (mood === 'blij') { line(c, onDark || (s < 0 && !k.tabby) ? '#fff' : dark, 3.6, () => { c.moveTo(x - 7, eyeY + 3); c.quadraticCurveTo(x, eyeY - 9, x + 7, eyeY + 3); }); continue; }
    const open = p.blink ? 0.12 : mood === 'schrik' ? 1.18 : 1;
    shape(c, '#fffdf6', () => oval(c, x, eyeY, 9.4, 10.6 * open));
    if (!p.blink) {
      const pr = mood === 'schrik' ? 0.62 : 1, px = x + look * 2.6, py = eyeY + (p.lookY || 0) * 3;
      shape(c, k.eye, () => oval(c, px, py, 6.8 * pr, 8.2 * pr));
      shape(c, dark, () => oval(c, px, py, 4 * pr, 6.4 * pr));
      shape(c, '#fff', () => oval(c, px - 2, py - 3, 2.1, 2.4));
    }
    if (mood === 'fel') shape(c, s < 0 && !k.tabby && !onDark ? k.b : k.fur, () => { c.moveTo(x - 12, eyeY - (s < 0 ? 13 : 5)); c.lineTo(x + 12, eyeY - (s < 0 ? 5 : 13)); c.lineTo(x + 12, eyeY - 16); c.lineTo(x - 12, eyeY - 16); });
  }
  shape(c, k.bib ? k.a : mix(k.fur, '#ffffff', 0.55), () => { oval(c, -5, 12.5, 7.6, 6); oval(c, 5, 12.5, 7.6, 6); });
  shape(c, k.nose, () => { c.moveTo(-4, 6.5); c.quadraticCurveTo(0, 4.5, 4, 6.5); c.quadraticCurveTo(2.5, 11, 0, 11); c.quadraticCurveTo(-2.5, 11, -4, 6.5); });
  if (mood === 'schrik' || mood === 'au') shape(c, '#7c2b3e', () => oval(c, 0, 18, 4.2, mood === 'au' ? 3 : 5));
  else line(c, dark, 2, () => { c.moveTo(-6, 13.5); c.quadraticCurveTo(-3, 17, 0, 13.5); c.quadraticCurveTo(3, 17, 6, 13.5); });
  for (const s of [-1, 1]) line(c, onDark ? '#ffffffaa' : '#2b1b2f66', 1.4, () => { c.moveTo(s * 17, 11); c.lineTo(s * 33, 8 + ear * 3); c.moveTo(s * 17, 14.5); c.lineTo(s * 32, 16 + ear * 3); });
  shape(c, '#ff7f7f55', () => { oval(c, -25, 12, 5, 3.4); });
  shape(c, '#ff7f7f55', () => { oval(c, 25, 12, 5, 3.4); });
  hat(c, hatId, t);
  c.restore();
  c.restore();
}

function star(c, x, y, r) {
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * 0.42 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath();
}

function hat(c, id, t) {
  if (id === 'knijper') {
    c.save(); c.translate(29, -36); c.rotate(0.45);
    shape(c, '#e4b06b', () => c.roundRect(-6, -13, 5, 26, 2)); shape(c, '#c98f47', () => c.roundRect(1, -13, 5, 26, 2));
    shape(c, '#8c95a8', () => c.rect(-7, -3, 14, 4)); c.restore();
  } else if (id === 'pet') {
    shape(c, '#fdfaf0', () => { c.moveTo(-25, -27); c.bezierCurveTo(-34, -52, 34, -52, 25, -27); });
    shape(c, '#26407f', () => c.roundRect(-25, -33, 50, 9, 3)); shape(c, '#172a5c', () => { c.moveTo(-24, -25); c.quadraticCurveTo(0, -12, 24, -25); });
    shape(c, '#f6c343', () => star(c, 0, -34, 7));
  } else if (id === 'bloem') {
    c.save(); c.translate(-23, -26); c.rotate(Math.sin(t * 2) * 0.12);
    for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); shape(c, '#ffffff', () => oval(c, 0, -8.5, 4, 7)); }
    shape(c, '#ffc531', () => oval(c, 0, 0, 5.4, 5.4)); c.restore();
  } else if (id === 'strik') {
    for (const s of [-1, 1]) { shape(c, '#e34d86', () => { c.moveTo(0, -32); c.quadraticCurveTo(s * 14, -52, s * 27, -44); c.quadraticCurveTo(s * 32, -30, s * 25, -22); c.quadraticCurveTo(s * 12, -22, 0, -32); }); shape(c, '#b62f66', () => { c.moveTo(s * 3, -32); c.lineTo(s * 19, -38); c.lineTo(s * 18, -29); }); }
    shape(c, '#ff83ae', () => c.roundRect(-6, -38, 12, 13, 5));
  } else if (id === 'emmer') {
    line(c, '#8b99ad', 2.6, () => { c.arc(0, -30, 23, 0.1, Math.PI - 0.1); });
    shape(c, '#3f9fd8', () => { c.moveTo(-23, -28); c.lineTo(-16, -55); c.lineTo(16, -55); c.lineTo(23, -28); }); shape(c, '#2b7db2', () => { c.moveTo(7, -28); c.lineTo(5, -55); c.lineTo(16, -55); c.lineTo(23, -28); });
    shape(c, '#74c4ee', () => c.roundRect(-26, -32, 52, 7, 3.5));
  } else if (id === 'kroon') {
    shape(c, '#ffcb3d', () => { c.moveTo(-20, -25); c.lineTo(-24, -47); c.lineTo(-11, -37); c.lineTo(0, -53); c.lineTo(11, -37); c.lineTo(24, -47); c.lineTo(20, -25); });
    shape(c, '#e09f1c', () => c.rect(-20, -30, 40, 5)); c.save(); c.translate(0, -38); c.scale(0.55, 0.55); fish(c, '#4a90c2'); c.restore();
  }
}

// ───────────── Dingen op het dak ─────────────
export function fish(c, color = '#4fa8d8') {
  shape(c, mix(color, '#1b2a55', 0.25), () => { c.moveTo(12, 0); c.lineTo(23, -9); c.quadraticCurveTo(19, 0, 23, 9); });
  shape(c, color, () => { c.moveTo(-18, 0); c.quadraticCurveTo(-4, -13, 14, 0); c.quadraticCurveTo(-4, 13, -18, 0); });
  shape(c, mix(color, '#ffffff', 0.6), () => { c.moveTo(-17, 1); c.quadraticCurveTo(-4, 4, 12, 1); c.quadraticCurveTo(-4, 12, -17, 1); });
  shape(c, '#fff', () => oval(c, -10, -2, 3, 3)); shape(c, '#1b2036', () => oval(c, -10.5, -2, 1.6, 1.6));
}
export function pot(c, icicle) {
  if (icicle) {
    shape(c, '#bfe3f7', () => { c.moveTo(-15, -56); c.lineTo(15, -56); c.lineTo(5, -20); c.lineTo(0, 0); c.lineTo(-6, -24); });
    shape(c, '#eefaff', () => { c.moveTo(-11, -56); c.lineTo(-2, -56); c.lineTo(-2, -14); }); return;
  }
  shape(c, '#3f9b57', () => { oval(c, -9, -42, 8, 13, -0.5); }); shape(c, '#2f7d45', () => { oval(c, 9, -42, 8, 13, 0.5); });
  shape(c, '#ff5f7c', () => oval(c, 0, -56, 9, 9)); shape(c, '#ffd55c', () => oval(c, 0, -56, 3.6, 3.6));
  shape(c, '#d9693f', () => { c.moveTo(-15, -30); c.lineTo(15, -30); c.lineTo(10, 0); c.lineTo(-10, 0); });
  shape(c, '#b24f2b', () => { c.moveTo(4, -30); c.lineTo(15, -30); c.lineTo(10, 0); c.lineTo(3, 0); });
  shape(c, '#ee8457', () => c.roundRect(-18, -35, 36, 9, 3));
}
export function gull(c, t) {
  const f = Math.sin(t * 15);
  shape(c, '#c7d2e2', () => { c.moveTo(4, -2); c.quadraticCurveTo(14, -20 * f - 8, 36, -24 * f - 2); c.quadraticCurveTo(20, 2, -6, 6); });
  shape(c, '#ffffff', () => { c.moveTo(26, 0); c.quadraticCurveTo(10, -13, -10, -9); c.quadraticCurveTo(-24, -7, -22, 3); c.quadraticCurveTo(-4, 14, 26, 0); });
  shape(c, '#93a3bd', () => { c.moveTo(0, -4); c.quadraticCurveTo(8, -28 * f - 8, 32, -34 * f - 2); c.quadraticCurveTo(16, 2, -8, 3); });
  shape(c, '#f6a12c', () => { c.moveTo(-21, -3); c.lineTo(-34, 2); c.lineTo(-20, 4); }); shape(c, '#17213f', () => oval(c, -15, -3, 2, 2));
}

/** Gerrit (duif) en Bep (reiger). wing: hoek van de draaiende vleugel; (0,0) is de schouder. */
export function bird(c, who, wing, t, mood) {
  const bob = Math.sin(wing) * 2.5;
  c.save(); c.translate(0, bob);
  if (who === 'gerrit') {
    for (const x of [-9, 6]) line(c, '#ef7b62', 4, () => { c.moveTo(x, 44); c.lineTo(x, 62 - bob); c.lineTo(x + 6, 62 - bob); });
    shape(c, '#5d5f86', () => { c.moveTo(-18, 20); c.lineTo(-46, 44); c.lineTo(-20, 46); });
    shape(c, '#8587b3', () => { c.moveTo(-2, -34); c.bezierCurveTo(22, -30, 28, 6, 20, 30); c.bezierCurveTo(12, 54, -22, 52, -29, 28); c.bezierCurveTo(-34, 4, -24, -32, -2, -34); });
    shape(c, '#6c6e9b', () => { c.moveTo(-24, 0); c.quadraticCurveTo(-8, 22, -2, 47); c.bezierCurveTo(-24, 46, -34, 24, -24, 0); });
    shape(c, '#47a48d', () => { c.moveTo(-17, -14); c.quadraticCurveTo(2, -2, 20, -12); c.lineTo(17, -24); c.lineTo(-13, -27); });
    shape(c, '#8587b3', () => oval(c, 2, -33, 17, 16));
    shape(c, '#f3b63e', () => { c.moveTo(16, -36); c.lineTo(30, -30); c.lineTo(15, -25); });
    eye(c, 8, -37, mood, 5.4);
    shape(c, '#2f3658', () => { c.moveTo(-15, -40); c.bezierCurveTo(-12, -58, 14, -58, 18, -42); c.lineTo(28, -40); c.lineTo(-15, -38); });
  } else {
    for (const x of [-4, 7]) line(c, '#d98b3f', 3.4, () => { c.moveTo(x, 36); c.lineTo(x, 62 - bob); c.lineTo(x - 7, 62 - bob); });
    shape(c, '#6f93b8', () => { c.moveTo(-14, -8); c.bezierCurveTo(-24, 14, -14, 40, 6, 40); c.bezierCurveTo(28, 38, 36, 30, 44, 42); c.bezierCurveTo(38, 8, 14, -14, -14, -8); });
    line(c, '#dfe9f2', 12, () => { c.moveTo(-6, 4); c.bezierCurveTo(-20, -14, 10, -26, -4, -48); });
    shape(c, '#e9f1f7', () => oval(c, -5, -53, 12, 10));
    shape(c, '#f1a53a', () => { c.moveTo(-14, -57); c.lineTo(-42, -49); c.lineTo(-13, -48); });
    eye(c, -9, -55, mood, 4.4);
    shape(c, '#e2476b', () => { c.moveTo(-14, -62); c.bezierCurveTo(-4, -76, 14, -66, 10, -46); c.lineTo(4, -42); c.quadraticCurveTo(4, -58, -14, -60); });
    shape(c, '#b52f51', () => { c.moveTo(5, -43); c.lineTo(17, -36); c.lineTo(9, -50); });
    for (const [x, y] of [[0, -65], [6, -57]]) shape(c, '#ffd9e2', () => oval(c, x, y, 1.8, 1.8));
  }
  c.restore();
}
function eye(c, x, y, mood, r) {
  if (mood === 'dicht') { line(c, '#20233f', 2.4, () => { c.moveTo(x - r, y); c.quadraticCurveTo(x, y + 4, x + r, y); }); return; }
  shape(c, '#fff', () => oval(c, x, y, r, r)); shape(c, '#20233f', () => oval(c, x, y + 0.5, r * 0.5, r * 0.5));
  if (mood === 'fel') line(c, '#20233f', 3, () => { c.moveTo(x - r - 1, y - r); c.lineTo(x + r + 1, y - r + 1); });
}
/** De vleugel die de lijn vasthoudt, van de schouder naar de hand. */
export function wing(c, who, sx, sy, hx, hy) {
  const col = who === 'gerrit' ? ['#6c6e9b', '#a3a5cc'] : ['#4d7299', '#94b5d3'];
  const mx = (sx + hx) / 2, my = (sy + hy) / 2 + 9;
  line(c, col[0], 13, () => { c.moveTo(sx, sy); c.quadraticCurveTo(mx, my, hx, hy); });
  line(c, col[1], 6, () => { c.moveTo(sx, sy - 1); c.quadraticCurveTo(mx, my - 2, hx, hy); });
  shape(c, col[1], () => oval(c, hx, hy, 6.5, 6.5));
}

// ───────────── De was ─────────────
const W = {
  sok(c) { sock(c, '#ffffff', '#e8485c', 0); }, kniekous(c) { sock(c, '#3aa58e', '#ffe08a', 9); },
  schort(c) {
    line(c, '#e9707f', 3, () => { c.moveTo(-11, 2); c.quadraticCurveTo(0, -9, 11, 2); });
    shape(c, '#f58c99', () => { c.moveTo(-11, 0); c.lineTo(11, 0); c.lineTo(13, 18); c.lineTo(21, 22); c.lineTo(18, 48); c.lineTo(-18, 48); c.lineTo(-21, 22); c.lineTo(-13, 18); });
    shape(c, '#fff3ee', () => c.roundRect(-10, 27, 20, 12, [2, 2, 6, 6])); for (const x of [-12, -4, 4, 12]) shape(c, '#fff3ee', () => oval(c, x, 48, 4, 3.4));
  },
  sjaal(c) {
    shape(c, '#c56fd0', () => { c.moveTo(-15, 0); c.lineTo(3, 0); c.bezierCurveTo(8, 16, -10, 26, -3, 47); c.lineTo(-19, 45); c.bezierCurveTo(-24, 26, -8, 18, -15, 0); });
    shape(c, '#9c49ab', () => { c.moveTo(1, 0); c.lineTo(17, 0); c.bezierCurveTo(12, 14, 26, 22, 19, 40); c.lineTo(5, 41); c.bezierCurveTo(12, 24, -3, 14, 1, 0); });
    for (const [x, y] of [[-6, 10], [-12, 26], [-11, 39], [10, 12], [15, 28]]) shape(c, '#ffe3ff', () => oval(c, x, y, 2, 2));
  },
  laken(c) {
    shape(c, '#eef4ff', () => { c.moveTo(-25, 0); c.lineTo(25, 0); c.lineTo(23, 46); c.quadraticCurveTo(12, 41, 4, 47); c.quadraticCurveTo(-8, 41, -23, 47); });
    shape(c, '#c9d8f3', () => { c.moveTo(6, 0); c.lineTo(14, 0); c.quadraticCurveTo(17, 24, 12, 43); c.quadraticCurveTo(6, 43, 4, 47); }); shape(c, '#c9d8f3', () => { c.moveTo(-17, 0); c.lineTo(-12, 0); c.quadraticCurveTo(-11, 22, -15, 45); });
  },
  hoedje(c) { shape(c, '#6f9c4c', () => { c.moveTo(-13, 26); c.quadraticCurveTo(-13, 4, 0, 3); c.quadraticCurveTo(13, 4, 13, 26); }); shape(c, '#4f7a33', () => { c.moveTo(-13, 24); c.lineTo(13, 24); c.lineTo(25, 38); c.quadraticCurveTo(0, 45, -25, 38); }); shape(c, '#ffe08a', () => c.rect(-13, 20, 26, 5)); c.save(); c.translate(6, 14); c.scale(0.5, 0.5); fish(c, '#ff8250'); c.restore(); },
  zwembroek(c) { shape(c, '#22a3c9', () => { c.moveTo(-18, 2); c.lineTo(18, 2); c.lineTo(23, 38); c.lineTo(3, 38); c.lineTo(0, 22); c.lineTo(-3, 38); c.lineTo(-23, 38); }); shape(c, '#fff', () => c.roundRect(-19, 0, 38, 7, 2)); for (const [x, y] of [[-11, 17], [11, 15], [-13, 30], [14, 29]]) { c.save(); c.translate(x, y); c.scale(0.33, 0.33); fish(c, '#ffd14d'); c.restore(); } },
  strandlaken(c) { ['#ffb02e', '#ffffff', '#ff6b57', '#ffffff', '#2bb3a3'].forEach((k, i) => shape(c, k, () => c.rect(-18, i * 9.4, 36, 9.6))); for (let x = -16; x < 18; x += 5) line(c, '#2bb3a3', 2, () => { c.moveTo(x, 47); c.lineTo(x, 51); }); },
  slaapmuts(c) { shape(c, '#5a67c9', () => { c.moveTo(-18, 6); c.bezierCurveTo(-12, -4, 14, -4, 18, 6); c.bezierCurveTo(20, 24, 22, 32, 12, 44); c.bezierCurveTo(4, 32, -12, 28, -18, 6); }); shape(c, '#fff', () => c.roundRect(-20, 0, 40, 9, 4.5)); shape(c, '#fff', () => oval(c, 12, 45, 6, 6)); shape(c, '#ffe07a', () => star(c, 4, 18, 5)); shape(c, '#ffe07a', () => star(c, 12, 30, 3.6)); },
  regenjas(c) { torso(c, '#ffd02e', '#e5a90f', 22); line(c, '#b87d08', 2, () => { c.moveTo(0, 4); c.lineTo(0, 46); }); for (const y of [14, 25, 36]) shape(c, '#7a4f07', () => oval(c, 4.5, y, 2, 2)); shape(c, '#e5a90f', () => { c.moveTo(-10, 0); c.quadraticCurveTo(0, 13, 10, 0); }); },
  ovenwant(c) { shape(c, '#ef5b3e', () => { c.moveTo(-13, 0); c.lineTo(13, 0); c.lineTo(14, 26); c.bezierCurveTo(16, 50, -15, 50, -14, 30); c.bezierCurveTo(-24, 34, -29, 18, -20, 15); c.quadraticCurveTo(-14, 15, -13, 19); }); shape(c, '#ffe9d6', () => c.roundRect(-15, 0, 30, 8, 2)); shape(c, '#ffc531', () => { c.moveTo(1, 18); c.quadraticCurveTo(10, 28, 6, 36); c.quadraticCurveTo(0, 41, -5, 35); c.quadraticCurveTo(-6, 28, 1, 18); }); },
  spijkerbroek(c) { shape(c, '#3e67ae', () => { c.moveTo(-16, 0); c.lineTo(16, 0); c.lineTo(20, 50); c.lineTo(5, 50); c.lineTo(0, 20); c.lineTo(-5, 50); c.lineTo(-20, 50); }); shape(c, '#2c4d89', () => c.rect(-16, 0, 32, 5)); shape(c, '#86a9e0', () => { c.rect(-20, 45, 15, 5); c.rect(5, 45, 15, 5); }); line(c, '#f3b74f', 1.6, () => { c.moveTo(-13, 8); c.quadraticCurveTo(-10, 15, -4, 14); c.moveTo(13, 8); c.quadraticCurveTo(10, 15, 4, 14); }); },
  voetbalshirt(c) { torso(c, '#fafafa', '#1f9a5b', 18); for (const x of [-10, 0, 10]) shape(c, '#1f9a5b', () => c.rect(x - 2.5, 2, 5, 42)); c.fillStyle = '#17324a'; c.font = '700 19px "Bagel Fat One", sans-serif'; c.textAlign = 'center'; shape(c, '#fafafa', () => oval(c, 0, 25, 10, 10)); c.fillStyle = '#17324a'; c.fillText('5', 0, 32); },
  boxer(c) { shape(c, '#ffffff', () => { c.moveTo(-19, 2); c.lineTo(19, 2); c.lineTo(24, 34); c.lineTo(4, 36); c.lineTo(0, 24); c.lineTo(-4, 36); c.lineTo(-24, 34); }); shape(c, '#e8485c', () => c.roundRect(-20, 0, 40, 7, 2)); for (const [x, y] of [[-12, 16], [0, 14], [12, 16], [-15, 27], [15, 27]]) shape(c, '#3cb371', () => { for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78; oval(c, x + Math.cos(a) * 2.5, y + Math.sin(a) * 2.5, 2.3, 2.3); } }); },
  romper(c) { torso(c, '#9be0c4', '#64bd9b', 15, 34); shape(c, '#9be0c4', () => { c.moveTo(-14, 28); c.lineTo(14, 28); c.lineTo(16, 34); c.quadraticCurveTo(6, 36, 5, 44); c.lineTo(-5, 44); c.quadraticCurveTo(-6, 36, -16, 34); }); shape(c, '#fff', () => oval(c, 0, 19, 7.5, 6.5)); shape(c, '#64bd9b', () => { c.moveTo(-7, 14); c.lineTo(-6, 8); c.lineTo(-1, 13); c.moveTo(7, 14); c.lineTo(6, 8); c.lineTo(1, 13); }); },
  pyjama(c) { torso(c, '#8f9df0', '#6c7ad3', 19); for (const [x, y] of [[-8, 14], [8, 20], [-7, 31], [9, 37], [0, 25]]) shape(c, '#fff0a8', () => star(c, x, y, 3.8)); shape(c, '#fff', () => { c.moveTo(-9, 0); c.lineTo(0, 11); c.lineTo(9, 0); }); },
  tutu(c) { shape(c, '#ff9fc6', () => { c.moveTo(-9, 0); c.quadraticCurveTo(0, 6, 9, 0); c.lineTo(10, 20); c.lineTo(-10, 20); }); ['#ffd3e5', '#ffb4d2', '#ff8fbc'].forEach((k, i) => shape(c, k, () => { const w = 28 - i * 5, y = 40 - i * 6; c.moveTo(-9, 18); c.lineTo(9, 18); c.lineTo(w, y); for (let x = w; x > -w; x -= w / 3) c.quadraticCurveTo(x - w / 6, y + 8, x - w / 3, y); })); },
  trui(c) { torso(c, '#d9503f', '#b33a2c', 20); line(c, '#ffe9c9', 2.6, () => { c.moveTo(-14, 20); for (let i = 0; i < 6; i++) c.lineTo(-14 + (i + 0.5) * 4.7, i % 2 ? 20 : 26); }); line(c, '#ffe9c9', 2.6, () => { c.moveTo(-14, 32); c.lineTo(14, 32); }); shape(c, '#8f2a1f', () => c.roundRect(-9, -1, 18, 6, 3)); },
  vest(c) { torso(c, '#3b8d7d', '#2a6d60', 19); shape(c, '#fff4da', () => { c.moveTo(-8, 0); c.lineTo(8, 0); c.lineTo(0, 22); }); line(c, '#fff4da', 1.6, () => { c.moveTo(0, 22); c.lineTo(0, 44); }); for (const y of [27, 34, 41]) shape(c, '#ffd05a', () => oval(c, 4, y, 2.1, 2.1)); for (const y of [30, 37]) line(c, '#5fb5a4', 2, () => { c.moveTo(-15, y); c.lineTo(-6, y); c.moveTo(9, y); c.lineTo(15, y); }); },
  cape(c) { shape(c, '#7d3cc9', () => { c.moveTo(-9, 0); c.lineTo(9, 0); c.bezierCurveTo(14, 20, 24, 32, 25, 46); c.quadraticCurveTo(14, 42, 8, 50); c.quadraticCurveTo(0, 42, -8, 50); c.quadraticCurveTo(-14, 42, -25, 46); c.bezierCurveTo(-24, 32, -14, 20, -9, 0); }); shape(c, '#5a2699', () => { c.moveTo(2, 2); c.lineTo(9, 0); c.bezierCurveTo(14, 20, 24, 32, 25, 46); c.quadraticCurveTo(14, 42, 10, 48); }); shape(c, '#ffd447', () => star(c, -2, 24, 9)); },
  deken(c) { ['#f48b6a', '#ffd879', '#6cc3b4', '#ffd879', '#7d93e0', '#f48b6a', '#6cc3b4', '#f48b6a', '#ffd879'].forEach((k, i) => shape(c, k, () => c.rect(-21 + (i % 3) * 14, Math.floor(i / 3) * 15, 14.2, 15.2))); line(c, '#fff8e8', 1.8, () => { c.setLineDash([3, 4]); c.rect(-19, 2, 38, 41); }); c.setLineDash([]); },
  stropdas(c) { shape(c, '#27407f', () => { c.moveTo(-8, 0); c.lineTo(8, 0); c.lineTo(5, 10); c.lineTo(12, 40); c.lineTo(0, 52); c.lineTo(-12, 40); c.lineTo(-5, 10); }); c.save(); c.clip(); for (const y of [16, 28, 40]) line(c, '#ffc94a', 4, () => { c.moveTo(-15, y + 8); c.lineTo(15, y - 6); }); c.restore(); shape(c, '#1a2d5e', () => { c.moveTo(-8, 0); c.lineTo(8, 0); c.lineTo(5, 10); c.lineTo(-5, 10); }); },
};
function sock(c, a, b, extra) {
  const h = 26 + extra;
  shape(c, a, () => { c.moveTo(-9, 0); c.lineTo(9, 0); c.lineTo(9, h); c.bezierCurveTo(12, h + 4, 23, h + 5, 23, h + 12); c.bezierCurveTo(23, h + 19, 8, h + 18, 0, h + 16); c.bezierCurveTo(-10, h + 13, -9, h + 4, -9, 0); });
  c.save(); c.clip(); for (let y = 6; y < h + 4; y += 11) shape(c, b, () => c.rect(-12, y, 36, 5)); shape(c, b, () => oval(c, 23, h + 13, 8, 10)); c.restore();
}
function torso(c, a, b, w, h = 46) {
  shape(c, b, () => { c.moveTo(-w + 6, 0); c.lineTo(-w - 9, 20); c.lineTo(-w + 1, 26); c.lineTo(-w + 8, 14); c.moveTo(w - 6, 0); c.lineTo(w + 9, 20); c.lineTo(w - 1, 26); c.lineTo(w - 8, 14); });
  shape(c, a, () => { c.moveTo(-w + 5, 0); c.quadraticCurveTo(0, 7, w - 5, 0); c.lineTo(w - 2, h); c.lineTo(-w + 2, h); });
}
/** Kledingstuk, opgehangen op (0,0), ongeveer 50×50. */
export function garment(c, id) { c.save(); W[id](c); c.restore(); }
export function peg(c, color = '#e4b06b') {
  shape(c, color, () => c.roundRect(-3.6, -8, 7.2, 15, 2.4)); shape(c, '#00000033', () => c.rect(0, -8, 3.6, 15)); shape(c, '#8c95a8', () => c.rect(-4, -2, 8, 2.6));
}
export { star, oval, line };
