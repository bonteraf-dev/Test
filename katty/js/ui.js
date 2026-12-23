// Menu's in gewone HTML: leesbaar, aanraakbaar en bruikbaar met een schermlezer.
import { G, RARE, PEGS, describe } from './garments.js';
import { garment, peg, katty, fish, newTail, moveTail, COATS, HATS, star, shape } from './art.js';
import { DAKEN } from './daken.js';
import { save, store, STAMPS, unlocked, today } from './save.js';
import { MAX_LIVES } from './sim.js';

export const $ = (id) => document.getElementById(id);
export const num = (n) => Math.round(n).toLocaleString('nl');
const stars = (n) => `<span class="ster" aria-label="${n} van 3 sterren">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;

/** Tekent alle <canvas data-…> binnen el. */
export function paint(el) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  for (const cv of el.querySelectorAll('canvas[data-g],canvas[data-kat],canvas[data-vis]')) {
    const w = +cv.dataset.w || 56, h = +cv.dataset.h || 62;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    if (cv.dataset.g) { const s = Math.min(w / 62, h / 66); c.translate(w / 2, 9 * s); c.scale(s, s); garment(c, cv.dataset.g); peg(c); }
    else if (cv.dataset.kat) { const t = newTail(); for (let i = 0; i < 90; i++) moveTail(t, 0, 0, 1, 1 / 60); const s = Math.min(w / 104, h / 138); c.translate(w / 2 - 7 * s, h - 3 * s); c.scale(s, s); katty(c, cv.dataset.kat, cv.dataset.hoed, { tail: t, t: 1, mood: cv.dataset.stem || 'kalm' }); }
    else { c.translate(w / 2 - 1, h / 2); c.scale(w / 50, w / 50); fish(c); }
  }
}
const vis = (n) => `<span class="vis"><canvas data-vis data-w="24" data-h="16" aria-hidden="true"></canvas>${num(n)}<span class="sr"> vis</span></span>`;

let open = null;
export function show(id) {
  for (const s of document.querySelectorAll('.scherm')) s.hidden = s.id !== id;
  open = id;
  document.body.dataset.scherm = id || 'spel';
  $('hud').hidden = !!id && id !== 'pauze' && id !== 'rek';
  if (id) { paint($(id)); $(id).querySelector('.blad')?.scrollTo(0, 0); }
}
export const current = () => open;

let toastT;
export function toast(html, secs = 2.8) { const t = $('toast'); t.innerHTML = html; t.hidden = false; paint(t); clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, secs * 1000); }
export function banner(a, b, secs = 1.7) {
  const el = $('banner'); el.innerHTML = `<b></b><span></span>`; el.firstChild.textContent = a; el.lastChild.textContent = b || '';
  el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; clearTimeout(banner.t); banner.t = setTimeout(() => { el.hidden = true; }, secs * 1000);
}
export function hint(text) { const h = $('hint'); h.hidden = !text; if (text && h.textContent !== text) h.textContent = text; }

let hudKey = '';
export function hud(run, tutorial) {
  const key = `${run.score}|${run.lives}|${run.fish}|${tutorial}`;
  if (key === hudKey) return;
  hudKey = key;
  $('score').textContent = tutorial ? 'Oefenen' : num(run.score); $('score').dataset.lang = run.score >= 1e6 ? 'ja' : '';
  $('levens').textContent = tutorial ? '' : run.lives;
  $('levensdoos').hidden = tutorial; $('visdoos').hidden = tutorial;
  $('visaantal').textContent = run.fish;
}

export function title(hasRun) {
  const day = save.daily[today()];
  $('verder').hidden = !hasRun;
  $('spelen').textContent = hasRun ? 'Nieuwe was' : 'Spelen';
  $('spelen').classList.toggle('stil', !!hasRun);
  $('dagbest').textContent = day ? `vandaag ${num(day)}` : 'elke dag anders';
  $('record').textContent = save.best ? `Record ${num(save.best)}` : 'Eén duim is genoeg';
  $('stempeltal').textContent = `${save.stamps.length} van ${STAMPS.length}`;
  $('kasttal').innerHTML = vis(save.fish);
}

// ───────────── Het rek: kies een stuk ─────────────
let sel = -1, choosing = null;
export function rack(state, act) {
  const { run, three } = state, el = $('rekblad');
  const line = Array.from({ length: PEGS }, (_, i) => {
    const g = run.line[i];
    return g ? `<button class="knijp${sel === i ? ' aan' : ''}" data-i="${i}" aria-pressed="${sel === i}" aria-label="${G[g.id].name}, ${g.lv + 1} van 3 sterren, plek ${i + 1}"><canvas data-g="${g.id}" data-w="50" data-h="54"></canvas>${stars(g.lv + 1)}</button>` : `<span class="knijp leeg"><i>${i + 1}</i></span>`;
  }).join('');
  const g = sel >= 0 && run.line[sel];
  const info = choosing ? `<p class="uitleg"><b>Je lijn is vol.</b> Tik het stuk aan dat plaatsmaakt voor ${G[choosing].name}. <button class="link" data-act="toch-niet">Toch niet</button></p>`
    : g ? `<p class="uitleg"><b>${G[g.id].name}.</b> ${describe(g.id, g.lv)}${g.grown ? ` Nu +${g.grown}.` : ''} Tik een ander stuk om te wisselen. <button class="link" data-act="weg">Weggeven (+4 vis)</button></p>`
      : `<p class="uitleg">${run.line.length > 1 ? 'Werkt van links naar rechts: eerst +, dan ×. Tik een stuk om het te verplaatsen.' : 'Vijf knijpers. Je was werkt bij elke sprong, van links naar rechts.'}</p>`;
  const cards = three.map((id) => {
    const have = run.line.find((q) => q.id === id), lv = have ? have.lv + 1 : 0;
    return `<button class="kaart r${G[id].rare}" data-kies="${id}"><canvas data-g="${id}" data-w="60" data-h="66"></canvas><span class="tekst"><span class="kop"><b>${G[id].name}</b><em>${have ? `naar ${lv + 1} sterren` : RARE[G[id].rare]}</em></span><span>${describe(id, lv)}</span></span></button>`;
  }).join('');
  el.innerHTML = `<div class="lijn">${line}</div>${info}<h2>Kies een stuk</h2><div class="kaarten">${cards || '<p class="uitleg">Alles hangt al op drie sterren. Netjes!</p>'}</div>
    <div class="rij"><button class="knop stil" data-act="anders" ${run.fish < 3 ? 'disabled' : ''}>Andere was ${vis(3)}</button><button class="knop stil" data-act="over">Overslaan ${vis(5).replace('</canvas>', '</canvas>+')}</button></div>`;
  paint(el);
  el.onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.i !== undefined) {
      const i = +b.dataset.i;
      if (choosing) { const id = choosing; choosing = null; sel = -1; act('vervang', id, i); return; }
      if (sel === i) sel = -1; else if (sel < 0) sel = i;
      else { [run.line[sel], run.line[i]] = [run.line[i], run.line[sel]]; sel = -1; act('geschoven'); }
      rack(state, act);
    } else if (b.dataset.kies) {
      const id = b.dataset.kies; sel = -1;
      if (!run.line.some((q) => q.id === id) && run.line.length >= PEGS) { choosing = id; rack(state, act); el.closest('.blad').scrollTo({ top: 0, behavior: 'smooth' }); } else { choosing = null; act('kies', id); }
    } else if (b.dataset.act === 'toch-niet') { choosing = null; rack(state, act); } else if (b.dataset.act === 'weg') { const i = sel; sel = -1; act('weg', i); } else { sel = -1; choosing = null; act(b.dataset.act); }
  };
}
export function resetRack() { sel = -1; choosing = null; }

export function result(run, extra) {
  const th = DAKEN[extra.dak], rec = extra.record;
  $('eindblad').innerHTML = `<canvas data-kat="${save.coat}" data-hoed="${save.hat}" data-stem="${run.won || rec ? 'blij' : 'schrik'}" data-w="112" data-h="140"></canvas>
    <h1>${run.won ? 'Alles is droog!' : rec ? 'Nieuw record!' : 'De was is binnen'}</h1><p class="groot">${num(run.score)}</p>
    <p class="uitleg">${run.daily ? 'Dagwas. ' : ''}${run.won ? 'Alle vijf daken gehaald' : `Gestrand op ${th.name.toLowerCase()}`}, ronde ${run.round + 1}.${rec ? '' : ` Record: ${num(extra.best)}.`}</p>
    <dl class="cijfers"><div><dt>Langste reeks</dt><dd>${run.best}</dd></div><div><dt>Strak</dt><dd>${run.count ? Math.round(run.perfects / run.count * 100) : 0}%</dd></div><div><dt>Beste sprong</dt><dd>${num(run.maxPass)}</dd></div><div><dt>Vis erbij</dt><dd>+${num(run.fish)}</dd></div></dl>
    ${run.line.length ? `<div class="lijn klein">${run.line.map((g) => `<span class="knijp"><canvas data-g="${g.id}" data-w="42" data-h="46"></canvas>${stars(g.lv + 1)}</span>`).join('')}</div>` : ''}
    ${extra.stamps.map((s) => `<p class="stempel">${s.g ? `<canvas data-g="${s.g}" data-w="44" data-h="48"></canvas>` : ''}<span><b>Stempel: ${s.name}</b><br>${s.g ? `${G[s.g].name} hangt nu tussen je was.` : `+${s.fish} vis.`}</span></p>`).join('')}`;
}

export function wardrobe(changed) {
  const tile = (kind, id, o) => {
    const own = save[kind + 's'].includes(id), on = save[kind] === id;
    return `<button class="tegel${on ? ' aan' : ''}" data-kind="${kind}" data-id="${id}" aria-pressed="${on}" ${!own && save.fish < o.price ? 'data-arm' : ''}><canvas data-kat="${kind === 'coat' ? id : save.coat}" data-hoed="${kind === 'hat' ? id : save.hat}" data-w="78" data-h="100"></canvas><b>${o.name}</b><span>${on ? 'Draagt ze nu' : own ? 'Aantrekken' : vis(o.price)}</span></button>`;
  };
  const el = $('kastblad');
  el.innerHTML = `<h1>Kledingkast</h1><p class="uitleg">Je hebt ${vis(save.fish)}. Uiterlijk verandert niets aan de regels.</p>
    <h2>Vacht</h2><div class="tegels">${Object.entries(COATS).map(([i, o]) => tile('coat', i, o)).join('')}</div><h2>Op het hoofd</h2><div class="tegels">${Object.entries(HATS).map(([i, o]) => tile('hat', i, o)).join('')}</div>`;
  paint(el);
  el.onclick = (ev) => {
    const b = ev.target.closest('.tegel'); if (!b) return;
    const { kind, id } = b.dataset, o = (kind === 'coat' ? COATS : HATS)[id], list = save[kind + 's'];
    if (!list.includes(id)) { if (save.fish < o.price) { toast(`Nog ${num(o.price - save.fish)} vis te gaan.`); return; } save.fish -= o.price; list.push(id); changed('koop'); }
    save[kind] = id; store(); changed('tik'); const y = el.parentElement.scrollTop; wardrobe(changed); el.parentElement.scrollTop = y;
  };
}

export function stamps() {
  const have = unlocked();
  $('stempelblad').innerHTML = `<h1>Stempelkaart</h1><p class="uitleg">Elke stempel hangt een nieuw kledingstuk tussen je was.</p><div class="doelen">${STAMPS.map((s) => {
    const ok = save.stamps.includes(s.id), v = Math.min(s.goal, save.stats[s.stat]);
    return `<div class="doel${ok ? ' ok' : ''}">${s.g ? `<canvas data-g="${s.g}" data-w="48" data-h="52"></canvas>` : `<canvas data-vis data-w="46" data-h="34"></canvas>`}<div><b>${s.name}</b><span>${s.text}</span>${ok ? `<em>${s.g ? G[s.g].name : `+${s.fish} vis`}</em>` : `<div class="balk" role="progressbar" aria-valuenow="${v}" aria-valuemax="${s.goal}" aria-label="${s.name}"><i style="width:${v / s.goal * 100}%"></i></div><small>${num(v)} van ${num(s.goal)}</small>`}</div></div>`;
  }).join('')}</div>
  <h2>Al je was</h2><p class="uitleg">${have.length} van ${Object.keys(G).length} stukken. Waarden bij één, twee en drie sterren.</p><div class="doelen">${Object.keys(G).map((id) => have.includes(id) ? `<div class="doel"><canvas data-g="${id}" data-w="48" data-h="52"></canvas><div><b>${G[id].name}</b><span>${describe(id, 0)}</span><small>${RARE[G[id].rare]} · ${G[id].v.map((q) => String(q).replace('.', ',')).join(' / ')}</small></div></div>` : '').join('')}</div>`;
}

export function settings(changed, reset) {
  const s = save.set, el = $('instelblad');
  const sw = (k, a, b) => `<label class="zet"><span><b>${a}</b><small>${b}</small></span><input type="checkbox" id="z-${k}" data-k="${k}" ${s[k] ? 'checked' : ''}></label>`;
  el.innerHTML = `<h1>Instellingen</h1><label class="zet"><span><b>Muziek</b></span><input type="range" id="z-music" data-k="music" min="0" max="1" step="0.1" value="${s.music}"></label><label class="zet"><span><b>Geluid</b></span><input type="range" id="z-sfx" data-k="sfx" min="0" max="1" step="0.1" value="${s.sfx}"></label>
    ${sw('buzz', 'Trillen', 'Werkt op Android; iPhones ondersteunen dit niet in de browser.')}${sw('calm', 'Rustig beeld', 'Geen schudden, flitsen of draaiende stralen.')}
    <label class="zet"><span><b>Hulpring</b><small>Tik als de ring Katty raakt.</small></span><select id="z-ring" data-k="ring"><option value="altijd">Altijd</option><option value="dak1">Eerste dak</option><option value="nooit">Nooit</option></select></label>
    <div class="rij"><button class="knop stil" id="opnieuw-leren">Oefenronde</button><button class="knop stil" id="wissen">Alles wissen</button></div>`;
  el.querySelector('#z-ring').value = s.ring;
  el.oninput = (ev) => { const i = ev.target, k = i.dataset.k; if (!k) return; s[k] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value; store(); changed(k); };
  const w = el.querySelector('#wissen'); let sure = false;
  w.onclick = () => { if (!sure) { sure = true; w.textContent = 'Zeker weten? Tik nog eens'; w.classList.add('gevaar'); return; } reset(); };
}
export { MAX_LIVES };
