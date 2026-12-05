// The Today page in the preview designs (A is the plain page; see designs.js):
//  B "Daily habit"  – a hero card for the day's Gospel with one clear next step, "continue where you left off",
//                     and the Fathers as a swipeable row (after Hallow and YouVersion)
//  C "Study desk"   – a liturgical banner with a strip of nearby days, the readings beside the Fathers in two
//                     columns (after Universalis, Catena and Olive Tree)
//  D "Calm reader"  – the Gospel first in large type, the other readings folded away (after Dwell and the ESV app)
import { design } from './designs.js';
import { pref } from './prefs.js';
import { openPanel } from './commentary.js';
import { BOOK_BY_ID } from '../lib/books.js';
import { fmtRanges } from './format.js';
import { esc, store, addDays } from './util.js';

const COLOR = { purple: 'purple', violet: 'purple', white: 'white', red: 'red', green: 'green', rose: 'rose', pink: 'rose', black: 'black', gold: 'gold' };

/** A row of nearby days to jump between (design C) */
export function dateStrip(date, form, today) {
  const days = Array.from({ length: 15 }, (_, i) => addDays(date, i - 7));
  return `<div class="datestrip" role="list">${days.map((d) => {
    const x = new Date(`${d}T12:00:00`);
    return `<a role="listitem" href="#/today?form=${form === 'ef' ? 'ef' : 'of'}&date=${d}" class="${d === date ? 'on' : ''}${d === today ? ' is-today' : ''}"><span>${x.toLocaleDateString('en-US', { weekday: 'short' })}</span><b>${x.getDate()}</b></a>`;
  }).join('')}</div>`;
}

/**
 * After the day is drawn: rearrange it for the chosen design.
 * info: { form, date, title, color, gospel: { ranges, label } | null }
 */
export function decorateDay(el, info) {
  const ui = design();
  const day = el;
  day.dataset.lc = COLOR[(info.color || '').toLowerCase()] || 'green';
  // mark the Gospel's card so the designs can single it out
  for (const card of day.querySelectorAll('.reading, .proper.major:not(.matins)')) {
    const label = card.querySelector('.reading-label')?.textContent || '';
    if (/gospel|evangel/i.test(label) && !/acclamation|alleluia|tract|gradual|procession/i.test(label)) card.classList.add('is-gospel');
    if (!card.querySelector('.fold-btn')) {
      const b = document.createElement('button');
      b.className = 'fold-btn';
      b.textContent = 'Read it all';
      b.onclick = () => { card.classList.add('unfolded'); b.remove(); };
      card.append(b);
    }
  }
  if (ui === 'b') heroB(day, info);
  if (ui === 'c') { actionsC(day, info); colsC(day); }
  if (ui === 'd') calmD(day, info);
}

function heroB(day, info) {
  if (day.querySelector('.hero')) return;
  const g = day.querySelector('.is-gospel');
  const src = g?.querySelector('.scripture, .proper-text.en')?.cloneNode(true);
  src?.querySelectorAll('.vn, .ps-head').forEach((x) => x.remove());
  const text = (src?.textContent || '').replace(/\s+/g, ' ').trim();
  const first = text.length > 260 ? `${text.slice(0, 260).replace(/\s+\S*$/, '')}…` : text;
  const last = (store('cc.last') || '').split('/');
  const lastBook = BOOK_BY_ID[last[0]];
  const hero = document.createElement('section');
  hero.className = 'hero';
  hero.innerHTML = `
    <div class="hero-band"></div>
    <div class="hero-body">
      <div class="hero-date">${esc(new Date(`${info.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))}</div>
      <h1 class="hero-title">${esc(info.title)}</h1>
      ${info.gospel ? `<div class="hero-label">Today’s Gospel · ${esc(fmtRanges(info.gospel.ranges))}</div>
      <p class="hero-text">${esc(first)}</p>
      <div class="hero-actions">
        <button class="btn primary" data-h="read">Read the Gospel</button>
        <a class="btn" href="#/daily?form=${info.form}&date=${info.date}&pray=1">Pray with it</a>
        <button class="btn" data-h="fathers">What the Fathers say</button>
      </div>` : ''}
    </div>`;
  hero.onclick = (e) => {
    const b = e.target.closest('[data-h]');
    if (!b) return;
    if (b.dataset.h === 'read') { g?.classList.add('unfolded'); g?.querySelector('.fold-btn')?.remove(); g?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    if (b.dataset.h === 'fathers') openPanel(info.gospel.ranges, { title: fmtRanges(info.gospel.ranges), subtitle: 'Today’s Gospel', who: 'fathers', view: pref('comm') });
  };
  const cont = document.createElement('div');
  cont.className = 'continue-row';
  cont.innerHTML = `${lastBook ? `<a class="continue-card" href="#/bible/${last[0]}/${last[1]}"><span class="muted small">Continue reading</span><b>${esc(lastBook.name)} ${esc(last[1])}</b></a>` : ''}
    <a class="continue-card" href="#/daily?form=${info.form}&date=${info.date}"><span class="muted small">Your daily reading</span><b>Readings, a Father, the Imitation</b></a>
    <a class="continue-card" href="#/library"><span class="muted small">Explore</span><b>Summa, Imitation, Liturgical Year…</b></a>`;
  day.prepend(hero, cont);
}

function colsC(day) {
  if (day.querySelector('.day-cols')) return;
  const main = day.querySelector('#readings, #propers');
  if (!main) return;
  const cols = document.createElement('div');
  cols.className = 'day-cols';
  const left = document.createElement('div');
  left.className = 'day-main';
  const right = document.createElement('aside');
  right.className = 'day-side';
  right.innerHTML = '<div class="side-title">Read with the Church</div>';
  main.before(cols);
  left.append(main);
  for (const id of ['#deeper', '#story-day', '#gueranger', '#ccc-day', '#saints']) { const x = day.querySelector(id); if (x) right.append(x); }
  for (const x of [...day.querySelectorAll('#proper')]) left.append(x);
  cols.append(left, right);
}

function calmD(day) {
  const box = day.querySelector('#readings, #propers');
  const g = box?.querySelector('.is-gospel');
  if (g && box.firstElementChild !== g) {
    box.prepend(g);
    // the 1962 Matins homily and Goffine stay with the Gospel
    for (const id of ['#goffine', '.matins']) { const x = box.querySelector(id); if (x) g.after(x); }
  }
  g?.classList.add('unfolded');
  g?.querySelector('.fold-btn')?.remove();
}

/** C keeps B's best idea: one row of clear next steps under the day's heading */
function actionsC(day, info) {
  const head = day.querySelector('.day-head');
  if (!head || head.querySelector('.day-actions') || !info.gospel) return;
  const g = day.querySelector('.is-gospel');
  const last = (store('cc.last') || '').split('/');
  const lastBook = BOOK_BY_ID[last[0]];
  const row = document.createElement('div');
  row.className = 'day-actions';
  // the buttons, the mode's first choice first and filled (prefs: "First button on Today")
  const btns = {
    read: (p) => `<button class="btn${p}" data-h="read">Read the Gospel <span class="muted-inv">${fmtRanges(info.gospel.ranges).split(/(?<=[;,])\s+/).map((x) => `<span class="nw">${esc(x)}</span>`).join(' ')}</span></button>`,
    pray: (p) => `<a class="btn${p}" href="#/daily?form=${info.form}&date=${info.date}&pray=1">✠ Pray with it</a>`,
    fathers: (p) => `<button class="btn${p}" data-h="fathers">What the Fathers say</button>`,
    prepare: (p) => `<a class="btn${p}" href="#/workbench?form=${info.form}&date=${info.date}">✎ Prepare the homily</a>`,
  };
  const first = pref('first');
  const order = [first, ...['read', 'pray', 'fathers'].filter((k) => k !== first)];
  row.innerHTML = `${order.map((k, i) => btns[k](i === 0 ? ' primary' : '')).join('')}
    ${lastBook ? `<a class="btn ghost" href="#/bible/${last[0]}/${last[1]}">Continue ${esc(lastBook.name)} ${esc(last[1])} →</a>` : ''}`;
  row.onclick = (e) => {
    const b = e.target.closest('[data-h]');
    if (!b) return;
    if (b.dataset.h === 'read') g?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (b.dataset.h === 'fathers') openPanel(info.gospel.ranges, { title: fmtRanges(info.gospel.ranges), subtitle: 'Today’s Gospel', who: 'fathers', view: pref('comm') });
  };
  head.querySelector('.day-links')?.before(row);
  // the homily button above already goes there: no second link below it
  if (order.includes('prepare')) head.querySelector('.day-links .prep-link[href^="#/workbench"]')?.remove();
}
