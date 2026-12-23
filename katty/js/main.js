import { Stage } from './stage.js';
import { Sound } from './audio.js';
import { Round, newRun, roundInfo, DT } from './sim.js';
import { offer, G, PEGS } from './garments.js';
import { DAKEN } from './daken.js';
import { rng, hash } from './rng.js';
import { save, load, store, wipe, checkStamps, unlocked, today } from './save.js';
import * as ui from './ui.js';
const { $ } = ui;

load();
const stage = new Stage($('spel')), sound = new Sound();
sound.volumes(save.set.sfx, save.set.music); stage.calm = save.set.calm;

let mode = 'titel';               // titel | spel | tel | pauze | rek | einde
let run = null, sim = null, rek = null, lesson = null, acc = 0, last = 0, slow = 1, endT = 0, count = 0, musicStep = null, bar = 0;
const buzz = (p) => { if (save.set.buzz && navigator.vibrate) { try { navigator.vibrate(p); } catch { /* mag niet */ } } };

// ───────────── Van scherm naar scherm ─────────────
function toTitle() {
  mode = 'titel'; run = null; lesson = null; ui.hint('');
  sim = new Round(newRun(7), { tutorial: true }); sim.demo = true;
  stage.setTheme(Math.min(4, Math.max(0, (save.stats.dak || 1) - 1))); sound.theme = stage.theme;
  ui.title(!!save.run); ui.show('titel'); sound.menu(true); floor();
}
/** Op het titelscherm staat het dak altijd net boven de knoppen. */
function floor() { stage.setFloor(mode === 'titel' && innerHeight > 480 ? $('record').getBoundingClientRect().top - 12 : 0); }
function begin(opts = {}) {
  const daily = !!opts.daily;
  run = newRun(daily ? hash('waslijn ' + today()) : (Math.random() * 2 ** 32) >>> 0, { daily });
  if (daily) run.day = today();
  save.run = null; save.stats.runs++; store();
  if (!save.taught) startLesson(); else startRound();
}
function startRound() {
  sim = new Round(run); mode = 'spel'; lesson = null; acc = 0; musicStep = null;
  floor();
  const i = sim.info; stage.setTheme(i.dak); sound.theme = stage.theme; sound.menu(false);
  stage.parts = []; stage.texts = []; ui.show(null); ui.hud(run, false); ui.hint('');
  save.stats.dak = Math.max(save.stats.dak, i.dak + 1); save.bestRound = Math.max(save.bestRound, run.round + 1);
  if (i.endless) ui.banner(`Nachtwas ${run.round - 14}`, i.theme.name);
  else ui.banner(i.part === 0 ? i.theme.name : `Ronde ${i.part + 1} van 3`, i.part === 0 ? i.theme.tip : sim.twin && i.part === 1 ? 'Daar is de tweede lijn!' : i.part === 2 ? 'Laatste ronde op dit dak' : '', i.part === 0 ? 2.8 : 1.6);
}
function openRack() {
  const r = rng((run.seed ^ Math.imul(run.round * 31 + run.rerolls + 7, 40503)) >>> 0);
  rek = { run, three: offer(r, run.line, run.daily ? Object.keys(G) : unlocked(), Math.min(4, Math.floor(run.round / 3))) };
  mode = 'rek'; ui.resetRack(); keep(); drawRack();
}
function drawRack() {
  const i = roundInfo(run.round);
  $('rektitel').textContent = i.endless ? 'Hierna: Nachtwas' : i.part === 0 ? `Hierna: ${i.theme.name}` : `Hierna: ronde ${i.part + 1} van 3`;
  ui.rack(rek, rackAct); ui.show('rek'); ui.hud(run, false);
}
function rackAct(what, a, b) {
  if (what === 'geschoven') { sound.play('tik'); keep(); return; }
  if (what === 'weg') { run.line.splice(a, 1); run.fish += 4; sound.play('fish'); keep(); drawRack(); return; }
  if (what === 'anders') { run.fish -= 3; run.rerolls++; sound.play('tik'); openRack(); return; }
  if (what === 'over') run.fish += 5;
  if (what === 'kies') { const g = run.line.find((q) => q.id === a); if (g) g.lv++; else run.line.push({ id: a, lv: 0 }); }
  if (what === 'vervang') run.line[b] = { id: a, lv: 0 };
  if (!run.line.every((g) => save.seen.includes(g.id))) save.seen = [...new Set([...save.seen, ...run.line.map((g) => g.id)])];
  sound.play('hang'); buzz(12); run.rerolls = 0; keep(); startRound();
}
/** Bewaar een lopende was, zodat je na een telefoontje gewoon verder kunt. */
function keep() { save.run = run && run.lives > 0 ? JSON.parse(JSON.stringify(run)) : null; store(); }
function resumeRun() { run = save.run; sound.menu(false); stage.setTheme(roundInfo(run.round).dak); sound.theme = stage.theme; sim = new Round(run); openRack(); }

function finish() {
  mode = 'einde';
  const s = save.stats, dak = roundInfo(run.round).dak;
  const best = run.daily ? save.daily[run.day] || 0 : save.best, record = run.score > best && run.score > 0;
  if (run.daily) save.daily = { [run.day]: Math.max(best, run.score) }; else save.best = Math.max(save.best, run.score);
  s.score = Math.max(s.score, run.score); s.fish += run.fish; save.fish += run.fish; save.run = null;
  const got = checkStamps(); store();
  ui.result(run, { dak, best: Math.max(best, run.score), record, stamps: got }); ui.show('einde'); sound.menu(true);
}
function pause() {
  if (mode !== 'spel' && mode !== 'tel') return;
  mode = 'pauze'; sim.release(); keepScore(); $('pauzeronde').textContent = lesson ? 'Oefenronde' : `${sim.info.theme.name}, nog ${sim.info.passes - sim.passed} sprongen`; ui.show('pauze');
}
const keepScore = () => store();
function unpause() { ui.show(null); mode = 'tel'; count = 1.5; tick = -1; }
let tick = -1;

// ───────────── Oefenronde ─────────────
const LESSONS = [
  { text: 'Tik zodra de ring Katty raakt', need: 3, on: (e) => e.type === 'pass' },
  { text: 'Houd vast voor een hoge sprong en pak de vis', need: 2, on: (e) => e.type === 'fish', fish: { spot: 0, y: 186 } },
  { text: 'Tik en veeg opzij om van plek te wisselen', need: 2, on: (e) => e.type === 'move' },
  { text: 'Veeg in de lucht omlaag om sneller te landen', need: 1, on: (e) => e.type === 'dive' },
];
function startLesson() {
  run = run || newRun(1); sim = new Round(run, { tutorial: true }); lesson = { i: 0, n: 0 }; mode = 'spel'; acc = 0; musicStep = null;
  floor(); stage.setTheme(0); sound.theme = stage.theme; sound.menu(false); ui.show(null); ui.hud(run, true); ui.hint(LESSONS[0].text);
}
function teach(e) {
  const l = LESSONS[lesson.i];
  if (!l) return;
  if (l.on(e) && ++lesson.n >= l.need) {
    lesson.i++; lesson.n = 0; sound.play('life'); buzz(20); sim.items = [];
    if (LESSONS[lesson.i]) ui.hint(LESSONS[lesson.i].text);
    else { ui.hint('Je kunt het. Daar gaan we!'); lesson.end = 1.5; save.taught = true; store(); }
  }
  const f = LESSONS[lesson.i]?.fish;
  if (e.type === 'rev' && f && !sim.items.length) sim.items.push({ spot: 0, x: sim.k.x, y: f.y, high: true, life: 4, t: 0 });
}

// ───────────── Gebeurtenissen uit de spelkern ─────────────
function handle(e) {
  stage.event(e, sim);
  if (sim.demo) return;
  sound.play(e.type === 'trip' && e.dead ? 'dead' : e.type, e);
  if (lesson) teach(e);
  const s = save.stats;
  if (e.type === 'pass') { buzz(e.grade === 'strak' ? 14 : 6); if (!lesson) { s.passes++; if (e.grade === 'strak') s.strak++; if (e.high) s.high++; if (e.air > 1) s.doubles++; s.combo = Math.max(s.combo, e.combo); } }
  if (e.type === 'trip') { buzz([40, 40, 70]); slow = 0.35; if (!lesson && !e.saved) s.trips++; }
  if (e.type === 'potland' && !e.hit) s.pots++;
  if (e.type === 'life') buzz([15, 30, 15]);
  if (e.type === 'done') { if (e.clean) s.clean++; endT = 1.25; ui.banner(run.won && run.round === DAKEN.length * 3 ? 'Alles is droog!' : e.clean ? 'Foutloos!' : 'Ronde klaar', '', 1.2); if (run.won && run.round === 15) { s.wins++; sound.play('won'); } }
  if (e.type === 'trip' && e.dead) endT = 1.7;
}
function autoplay() { // Katty springt vanzelf op het titelscherm
  const k = sim.k, left = sim.timeToPass();
  if (!k.air && left < 0.17 && left > 0.1) { sim.press(); sim.hold = sim.rev % 3 === 0 ? 0.24 : 0.07; }
  if (sim.hold > 0 && (sim.hold -= DT) <= 0) sim.release();
}
function music(offset) {
  if (sim.phase !== 'play' || sim.demo) { musicStep = null; return; }
  const u = (sim.phi - Math.PI) / (sim.twin ? Math.PI : Math.PI * 2) * 8, i = Math.floor(u);
  if (musicStep !== null && i > musicStep && sound.on) { const q = ((i % 8) + 8) % 8; if (q === 0) bar++; sound.step(q, bar, sound.now + 0.01 + offset, { combo: run.combo, spin: sim.spin }); }
  musicStep = i;
}

// ───────────── Hoofdlus ─────────────
let slowFrames = 0, frames = 0, skip = false;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = Math.min(0.1, (now - last) / 1000 || 0);
  const resting = mode === 'pauze' || mode === 'rek' || mode === 'einde';
  if (resting && (skip = !skip)) return;           // achter een menu volstaat het halve tempo
  last = now;
  if (document.hidden) return;
  const dt = Math.min(0.05, raw);
  if (mode === 'spel' && raw > 0) { frames++; if (raw > 0.024) slowFrames++; if (frames >= 120) { if (slowFrames > 60) stage.lower(); frames = slowFrames = 0; } }
  if (mode === 'tel') { count -= dt; const n = Math.ceil(count / 0.5); if (n !== tick) { tick = n; if (n > 0) { ui.banner(String(n), '', 0.5); sound.play('tel'); } else { mode = 'spel'; acc = 0; } } }
  if (mode === 'spel' || mode === 'titel') {
    slow += (1 - slow) * Math.min(1, dt * 4);
    acc += dt * slow;
    let n = 0;
    while (acc >= DT) {
      if (sim.demo) autoplay();
      sim.step(); acc -= DT; n++; music(n * DT);
      for (const e of sim.take()) handle(e);
    }
    if (!sim.demo) ui.hud(run, !!lesson);
    if (lesson?.end && (lesson.end -= dt) <= 0) { lesson = null; run.combo = 0; run.count = 0; run.fish = 0; run.score = 0; if (run.practice) toTitle(); else startRound(); }
    else if (!lesson && !sim.demo && (sim.phase === 'done' || sim.phase === 'dead') && (endT -= dt) <= 0) sim.phase === 'dead' ? finish() : openRack();
  }
  const ring = lesson || (!sim.demo && (save.set.ring === 'altijd' || (save.set.ring === 'dak1' && sim.info.dak === 0 && !sim.info.endless)));
  stage.draw(sim, resting || mode === 'tel' ? 0.0001 : dt * slow, { coat: save.coat, hat: save.hat, ring, hud: (mode === 'spel' || mode === 'tel' || mode === 'pauze') && !lesson });
}

// ───────────── Aanraking: tik, houd vast, veeg ─────────────
const pad = $('spel'), touch = { id: null, x: 0, y: 0 };
pad.addEventListener('pointerdown', (e) => {
  e.preventDefault(); sound.unlock();
  if (mode !== 'spel') return;
  touch.id = e.pointerId; touch.x = e.clientX; touch.y = e.clientY;
  sim.press();
});
addEventListener('pointermove', (e) => {
  if (e.pointerId !== touch.id || mode !== 'spel') return;
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
  if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) { sim.move(Math.sign(dx)); touch.x = e.clientX; touch.y = e.clientY; } else if (dy > 34) { sim.dive(); touch.y = e.clientY; } else if (dy < -10) touch.y = e.clientY;
}, { passive: true });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (e.pointerId === touch.id) { touch.id = null; sim?.release(); } });
for (const t of ['touchstart', 'touchmove']) pad.addEventListener(t, (e) => e.preventDefault(), { passive: false });
addEventListener('contextmenu', (e) => { if (e.target === pad) e.preventDefault(); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'p') { if (mode === 'pauze') unpause(); else pause(); return; }
  if (mode !== 'spel') return;
  if ([' ', 'ArrowUp', 'w'].includes(e.key)) { e.preventDefault(); if (!e.repeat) { sound.unlock(); sim.press(); } }
  if (['ArrowLeft', 'a', 'ArrowRight', 'd'].includes(e.key)) { e.preventDefault(); if (!e.repeat) sim.move(['ArrowLeft', 'a'].includes(e.key) ? -1 : 1); }
  if (['ArrowDown', 's'].includes(e.key)) { e.preventDefault(); sim.dive(); }
});
addEventListener('keyup', (e) => { if ([' ', 'ArrowUp', 'w'].includes(e.key)) sim?.release(); });

// ───────────── Knoppen ─────────────
const on = (id, fn) => $(id).addEventListener('click', () => { sound.unlock(); sound.play('tik'); fn(); });
on('spelen', () => begin()); on('verder', resumeRun); on('dagwas', () => begin({ daily: true }));
on('naar-kast', () => { ui.wardrobe((w) => sound.play(w === 'koop' ? 'life' : 'tik')); ui.show('kast'); });
on('naar-stempels', () => { ui.stamps(); ui.show('stempels'); });
on('naar-instel', openSettings); on('pauze-instel', openSettings);
function openSettings() {
  ui.settings((k) => { sound.volumes(save.set.sfx, save.set.music); stage.calm = save.set.calm; if (k === 'sfx') sound.play('fish'); }, () => { wipe(); stage.calm = false; toTitle(); });
  $('opnieuw-leren').onclick = () => { if (mode === 'pauze') { ui.toast('Dat kan vanaf het titelscherm.'); return; } run = newRun(1); run.practice = true; startLesson(); };
  ui.show('instel');
}
for (const b of document.querySelectorAll('[data-terug]')) b.addEventListener('click', () => { sound.play('tik'); if (mode === 'pauze') ui.show('pauze'); else toTitle(); });
on('pauzeknop', pause); on('hervat', unpause);
on('stoppen', () => { if (lesson) { save.taught = true; store(); toTitle(); return; } finish(); });
on('nog-eens', () => begin({ daily: run.daily })); on('naar-titel', toTitle);
on('kopieer', async () => {
  const text = `Katty en de Wilde Waslijn${run.daily ? ` · Dagwas ${run.day}` : ''}\n${ui.num(run.score)} punten, ronde ${run.round + 1}, ${run.best} op rij\nMijn was: ${run.line.map((g) => G[g.id].name + ' ' + '★'.repeat(g.lv + 1)).join(', ') || 'geen'}`;
  try { await navigator.clipboard.writeText(text); ui.toast('Score gekopieerd.'); } catch { ui.toast('Kopiëren lukt hier niet.'); }
});

document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); sound.sleep(true); } else { last = performance.now(); sound.sleep(false); } });
addEventListener('blur', pause);
let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { stage.floor = 0; stage.resize(); floor(); }, 60); }).observe(pad);
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { const first = !sound.on; sound.unlock(); if (first && sound.on && mode === 'titel') sound.menu(true); }, { once: true });

if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});
document.fonts?.load('20px "Bagel Fat One"').catch(() => {});
toTitle();
requestAnimationFrame(frame);
if (location.hash === '#test') window.katty = { get sim() { return sim; }, get run() { return run; }, get mode() { return mode; }, stage, save, sound, set round(n) { run.round = n; startRound(); }, rack: () => openRack() };
