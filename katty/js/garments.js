// Alle kledingstukken. Ze worden bij elke sprong van links naar rechts afgewerkt:
// eerst optellen en dan vermenigvuldigen levert dus meer op dan andersom.
//   v     waarde per niveau (★1, ★2, ★3)
//   text  omschrijving; krijgt de waarde van het niveau
//   pass  (c, v, i, line) past c.pts aan en geeft true terug als het stuk iets deed
//   mod   (m, v) past vaste eigenschappen van de ronde aan
const x = (n) => '×' + String(n).replace('.', ',');
const isSock = (g) => g && G[g.id].sock;

export const G = {
  sok: {
    name: 'Streepsok', rare: 0, v: [6, 10, 15], sock: true,
    text: (v) => `+${v} per sprong. Naast een andere sok: dubbel.`,
    pass(c, v, i, line) { c.pts += v * (isSock(line[i - 1]) || isSock(line[i + 1]) ? 2 : 1); return true; },
  },
  kniekous: {
    name: 'Kniekous', rare: 0, v: [16, 26, 40], sock: true,
    text: (v) => `+${v} bij een hoge sprong. Telt als sok.`,
    pass(c, v) { if (!c.high) return false; c.pts += v; return true; },
  },
  schort: {
    name: 'Keukenschort', rare: 0, v: [3, 4, 6],
    text: (v) => `+${v} per sprong voor elk leven dat je hebt.`,
    pass(c, v) { c.pts += v * c.lives; return true; },
  },
  sjaal: {
    name: 'Zijden sjaal', rare: 0, v: [35, 60, 90],
    text: (v) => `Strak springen is ${v}% makkelijker.`,
    mod(m, v) { m.perfect *= 1 + v / 100; },
  },
  laken: {
    name: 'Groot laken', rare: 0, v: [6, 10, 14],
    text: (v) => `De lijn draait ${v}% trager.`,
    mod(m, v) { m.speed *= 1 - v / 100; },
  },
  hoedje: {
    name: 'Vissershoedje', rare: 0, v: [25, 45, 70],
    text: (v) => `${v}% meer vis, en vis zwemt vanzelf naar je toe.`,
    mod(m, v) { m.fishRate *= 1 + v / 100; m.magnet = true; },
  },
  zwembroek: {
    name: 'Zwembroek', rare: 0, v: [2, 3, 4],
    text: (v) => `Elke vis telt voor ${v}.`,
    mod(m, v) { m.fishValue = Math.max(m.fishValue, v); },
  },
  strandlaken: {
    name: 'Strandlaken', rare: 0, v: [1.4, 1.7, 2.1],
    text: (v) => `${x(v)} op de plekken links en rechts.`,
    pass(c, v) { if (!c.edge) return false; c.pts *= v; return true; },
  },
  slaapmuts: {
    name: 'Slaapmuts', rare: 0, v: [35, 55, 80],
    text: (v) => `Te laat? Je krijgt ${v} milliseconden extra.`,
    mod(m, v) { m.late += v / 1000; },
  },
  regenjas: {
    name: 'Regenjas', rare: 1, v: [60, 120, 220],
    text: (v) => `Bloempotten en meeuwen ketsen af: +${v}.`,
    mod(m, v) { m.deflect = v; },
  },
  ovenwant: {
    name: 'Ovenwant', rare: 1, v: [1.5, 1.8, 2.2],
    text: (v) => `${x(v)} zolang je reeks 10 of hoger is.`,
    pass(c, v) { if (c.combo < 10) return false; c.pts *= v; return true; },
  },
  spijkerbroek: {
    name: 'Spijkerbroek', rare: 1, v: [1.4, 1.65, 2],
    text: (v) => `${x(v)} per sprong, maar de lijn draait 6% sneller.`,
    pass(c, v) { c.pts *= v; return true; },
    mod(m) { m.speed *= 1.06; },
  },
  voetbalshirt: {
    name: 'Voetbalshirt', rare: 1, v: [3, 4, 5.5],
    text: (v) => `Elke 5e sprong telt ${x(v)}.`,
    pass(c, v) { if (c.count % 5) return false; c.pts *= v; return true; },
  },
  boxer: {
    name: 'Geluksboxer', rare: 1, v: [15, 21, 28],
    text: (v) => `${v}% kans op ×4.`,
    pass(c, v) { if (c.rand() * 100 >= v) return false; c.pts *= 4; return true; },
  },
  romper: {
    name: 'Rompertje', rare: 1, v: [4, 6, 9],
    text: (v) => `Groeit: elke ronde blijvend +${v} per sprong.`,
    pass(c, v, i, line) { const n = line[i].grown || 0; c.pts += n; return n > 0; },
    round(g, v) { g.grown = (g.grown || 0) + v; },
  },
  pyjama: {
    name: 'Pyjama', rare: 1, v: [40, 60, 80],
    text: (v) => `Na een misser houd je ${v}% van je reeks.`,
    mod(m, v) { m.keep = Math.max(m.keep, v / 100); },
  },
  tutu: {
    name: 'Tutu', rare: 1, v: [2, 3, 4.5],
    text: (v) => `Zweef langer. Dubbelslag telt nog eens ${x(v)}.`,
    pass(c, v) { if (c.air < 2) return false; c.pts *= v; return true; },
    mod(m, v) { m.float *= 1 - 0.1 * v; },
  },
  trui: {
    name: 'Wollen trui', rare: 1, v: [1, 2, 3],
    text: (v) => `Vangt ${v} ${v > 1 ? 'missers' : 'misser'} per dak op.`,
    mod(m, v) { m.shield += v; },
  },
  vest: {
    name: 'Gebreid vest', rare: 2, v: [70, 95, 130],
    text: (v) => `Je reeks telt door tot ${v} in plaats van 40.`,
    mod(m, v) { m.comboCap = Math.max(m.comboCap, v); },
  },
  cape: {
    name: 'Cape', rare: 2, v: [20, 45, 80],
    text: (v) => `Spring nog eens in de lucht. Dat levert +${v} op.`,
    pass(c, v) { if (!c.airJumped) return false; c.pts += v; return true; },
    mod(m) { m.airJumps = 1; },
  },
  deken: {
    name: 'Dekentje', rare: 2, v: [0, 4, 9],
    text: (v) => `Foutloze ronde: +1 leven${v ? ` en ${v} vis` : ''}.`,
    mod(m, v) { m.cleanLife = true; m.cleanFish += v; },
  },
  stropdas: {
    name: 'Stropdas', rare: 2, v: [0, 12, 28],
    text: (v) => `Doet het stuk links ervan nog eens over${v ? `, en +${v}` : ''}.`,
    pass(c, v, i, line) {
      c.pts += v;
      const l = line[i - 1];
      if (!l || l.id === 'stropdas' || !G[l.id].pass) return v > 0;
      return G[l.id].pass(c, G[l.id].v[l.lv], i - 1, line) || v > 0;
    },
  },
};

export const RARE = ['Gewoon', 'Bijzonder', 'Zeldzaam'];
export const START = ['sok', 'kniekous', 'schort', 'sjaal', 'laken', 'hoedje', 'zwembroek', 'strandlaken',
  'slaapmuts', 'ovenwant', 'trui', 'voetbalshirt'];
export const PEGS = 5;
export const describe = (id, lv) => G[id].text(G[id].v[lv]);

/** Drie verschillende aanbiedingen; stukken op ★3 vallen af. */
export function offer(rand, line, unlocked, dak) {
  const pool = unlocked.filter((id) => !line.some((g) => g.id === id && g.lv === 2));
  const out = [];
  while (out.length < 3 && out.length < pool.length) {
    const w = pool.map((id) => out.includes(id) ? 0
      : [10, 5 + dak, 1.5 + dak * 0.9][G[id].rare] * (line.some((g) => g.id === id) ? 1.5 : 1));
    let r = rand() * w.reduce((a, b) => a + b, 0);
    let k = 0;
    while (k < w.length - 1 && (r -= w[k]) >= 0) k++;
    if (!out.includes(pool[k])) out.push(pool[k]);
  }
  return out;
}
