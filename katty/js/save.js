// Voortgang op dit toestel. Werkt ook als opslag geblokkeerd is; dan blijft alles tot het sluiten bewaard.
import { START } from './garments.js';

const KEY = 'katty.v1';
const fresh = () => ({
  fish: 0, coats: ['lapjes'], hats: ['geen', 'sjaaltje'], coat: 'lapjes', hat: 'sjaaltje', stamps: [], seen: [], best: 0, bestRound: 0, taught: false,
  daily: {}, run: null,
  stats: { runs: 0, passes: 0, strak: 0, high: 0, trips: 0, pots: 0, clean: 0, combo: 0, doubles: 0, fish: 0, dak: 0, score: 0, wins: 0 },
  set: { sfx: 0.8, music: 0.7, buzz: true, ring: 'dak1', calm: null },
});
export const save = fresh();

export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d) { const f = fresh(); Object.assign(save, f, d, { stats: { ...f.stats, ...d.stats }, set: { ...f.set, ...d.set } }); }
  } catch { /* geen opslag */ }
  if (save.set.calm === null) save.set.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
}
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* geen opslag */ } }
export function wipe() { const f = fresh(); for (const k of Object.keys(save)) delete save[k]; Object.assign(save, f, { set: { ...f.set, calm: false } }); store(); }

// Stempelkaart: elk doel geeft een nieuw kledingstuk (g) of vis.
export const STAMPS = [
  { id: 'pots', name: 'Kijk omhoog', text: 'Ontwijk 3 bloempotten', stat: 'pots', goal: 3, g: 'regenjas' },
  { id: 'dak2', name: 'Eén dak verder', text: 'Bereik het tweede dak', stat: 'dak', goal: 2, g: 'spijkerbroek' },
  { id: 'reeks25', name: 'In de maat', text: 'Haal 25 op rij', stat: 'combo', goal: 25, g: 'boxer' },
  { id: 'runs', name: 'Vaste klant', text: 'Speel 5 keer', stat: 'runs', goal: 5, g: 'romper' },
  { id: 'trips', name: 'Vallen en opstaan', text: 'Struikel 10 keer', stat: 'trips', goal: 10, g: 'pyjama' },
  { id: 'hoog', name: 'Hoogvlieger', text: 'Maak 60 hoge sprongen', stat: 'high', goal: 60, g: 'tutu' },
  { id: 'reeks50', name: 'Onverstoorbaar', text: 'Haal 50 op rij', stat: 'combo', goal: 50, g: 'vest' },
  { id: 'dak3', name: 'Zeelucht', text: 'Bereik de haven', stat: 'dak', goal: 3, g: 'cape' },
  { id: 'clean', name: 'Vlekkeloos', text: 'Speel 5 foutloze rondes', stat: 'clean', goal: 5, g: 'deken' },
  { id: 'score', name: 'Schone lei', text: 'Scoor 20.000 in één keer', stat: 'score', goal: 20000, g: 'stropdas' },
  { id: 'double', name: 'Twee voor één', text: 'Maak een dubbelslag', stat: 'doubles', goal: 1, fish: 40 },
  { id: 'win', name: 'Droog en opgevouwen', text: 'Haal alle vijf daken', stat: 'wins', goal: 1, fish: 100 },
];
/** Nieuwe stempels sinds de vorige keer; schrijft beloningen meteen bij. */
export function checkStamps() {
  const got = STAMPS.filter((s) => !save.stamps.includes(s.id) && save.stats[s.stat] >= s.goal);
  for (const s of got) { save.stamps.push(s.id); save.fish += s.fish || 0; }
  return got;
}
export const unlocked = () => [...START, ...STAMPS.filter((s) => s.g && save.stamps.includes(s.id)).map((s) => s.g)];
export function today(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
