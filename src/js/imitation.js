// Thomas à Kempis, The Imitation of Christ: contents (#/imitation), a chapter (#/imitation/B/C) with the Latin and
// the Scripture it uses, each verse with what the Fathers say on it; and a chapter for each day.
import { getJSON, passageVerses } from './data.js';
import { openPanel, commentaryCount } from './commentary.js';
import { refString, fmtRanges } from './format.js';
import { esc, isoDate } from './util.js';

const index = () => getJSON('imitation/index.json');

/** The chapter that echoes a Gospel passage best: { book, chapter, title } or null */
export async function chapterForGospel(ranges) {
  let G;
  try { G = await getJSON('imitation/gospels.json'); } catch { return null; }
  const score = new Map();
  for (const r of ranges) for (const [s, e, id, sc] of G[r.book] || []) {
    const a = s[0] * 1000 + s[1], z = e[0] * 1000 + e[1], ra = r.start[0] * 1000 + r.start[1], rz = r.end[0] * 1000 + Math.min(r.end[1], 999);
    if (z >= ra && a <= rz) score.set(id, (score.get(id) || 0) + sc);
  }
  if (!score.size) return null;
  const [id] = [...score].sort((x, y) => y[1] - x[1])[0];
  const [b, c] = id.split('-').map(Number);
  const ix = await index();
  return { book: b, chapter: c, title: ix.books[b - 1].chapters.find((x) => x[0] === c)?.[1] || '', echo: true };
}

// Chapters that suit each season, in the order they are offered through it
const SEASON_CHAPTERS = {
  // longing, watching, preparing a place for Him
  advent: ['3-49', '4-12', '1-25', '3-3', '2-1', '4-14', '3-21', '1-11', '3-48', '4-17', '1-21', '3-33', '4-13', '4-16'],
  // His love and lowliness, and the gifts of God
  christmas: ['2-7', '3-5', '4-2', '2-8', '3-34', '2-2', '3-22', '3-13', '2-10', '3-21', '3-8', '3-4'],
  // sorrow for sin, self-knowledge, temptation, amendment, the cross
  lent: ['1-21', '1-22', '1-25', '1-13', '2-12', '3-56', '3-32', '3-12', '4-7', '1-23', '1-24', '3-20', '1-12', '2-11', '3-37', '3-27', '3-55', '3-54'],
  // the Passion
  passion: ['2-12', '2-11', '3-56', '4-8', '3-18', '3-19', '3-47', '4-9'],
  // friendship with the risen Lord, love, joy, the life to come
  easter: ['2-8', '3-5', '2-6', '4-2', '3-49', '2-7', '3-34', '4-11', '3-6', '3-59', '3-23', '3-48', '3-25', '3-21', '3-10'],
  // Corpus Christi, Holy Thursday: the fourth book
  eucharist: ['4-1', '4-2', '4-4', '4-11', '4-13', '4-14', '4-17', '4-3', '4-18'],
};

/**
 * The season of a day, from what the calendars give: the current calendar's season, the 1962
 * Missal's temporal id ("tempora:Quad2-3"), or the title.
 */
export function seasonOf({ ofSeason = '', efId = '', title = '' } = {}) {
  if (/body and blood|corpus christi|lord'?s supper|holy thursday|feria v in cena|sacred heart/i.test(title)) return 'eucharist';
  if (/holy week|palm sunday|good friday|passion|holy saturday/i.test(title) || /^tempora:Quad[56]/.test(efId) || ofSeason === 'EASTER_TRIDUUM') return 'passion';
  const m = efId.match(/^tempora:([A-Za-z]+)/);
  if (m) return { Adv: 'advent', Nat: 'christmas', Quadp: 'lent', Quad: 'lent', Pasc: 'easter' }[m[1]] || 'ordinary';
  return { ADVENT: 'advent', CHRISTMAS: 'christmas', LENT: 'lent', EASTER: 'easter' }[ofSeason]
    || (/advent/i.test(title) ? 'advent' : /lent|ash wednesday/i.test(title) ? 'lent' : /easter|pasch/i.test(title) ? 'easter' : /christmas|nativity of the lord|epiphany/i.test(title) ? 'christmas' : 'ordinary');
}

const doy = (iso) => { const d = new Date(`${iso}T12:00:00`); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); };

/**
 * The chapter for a day, chosen for it: one that echoes the Gospel (strongly weighted), that
 * suits the season or the feast, and, among the closest, a different one from day to day.
 * Falls back to the chapters in order. Returns { book, chapter, title, why: 'echo'|'season'|'order', season }.
 */
export async function chapterForReadings({ date, gospel = null, season = 'ordinary' }) {
  const ix = await index();
  const titleOf = (b, c) => ix.books[b - 1].chapters.find((x) => x[0] === c)?.[1] || '';
  const score = new Map(), echo = new Map();
  if (gospel) {
    const G = await getJSON('imitation/gospels.json').catch(() => ({}));
    for (const r of gospel) for (const [s, e, id, sc] of G[r.book] || []) {
      const a = s[0] * 1000 + s[1], z = e[0] * 1000 + e[1], ra = r.start[0] * 1000 + r.start[1], rz = r.end[0] * 1000 + Math.min(r.end[1], 999);
      if (z >= ra && a <= rz) echo.set(id, Math.max(echo.get(id) || 0, sc));
    }
    // a faint echo (a word or two in common) counts for little; a close one for a great deal
    for (const [id, sc] of echo) score.set(id, Math.min((sc - 0.075) / 0.06, 2.5) * 2);
  }
  const fit = SEASON_CHAPTERS[season] || [];
  fit.forEach((id) => score.set(id, (score.get(id) || 0) + 2));
  if (!score.size) { const t = await chapterForDay(date); return { ...t, why: 'order', season }; }
  const ranked = [...score].sort((x, y) => y[1] - x[1]);
  // the strongest, and those nearly as strong, taken in turn from day to day
  const top = ranked.filter(([, v]) => v >= ranked[0][1] - 0.6).slice(0, 14);
  const [id] = top[doy(date) % top.length];
  const [b, c] = id.split('-').map(Number);
  const why = (echo.get(id) || 0) >= 0.09 ? 'echo' : fit.includes(id) ? 'season' : 'echo';
  return { book: b, chapter: c, title: titleOf(b, c), why, season, echo: why === 'echo' };
}

/** "for Advent", "for Lent"… */
export const seasonLabel = (s) => ({ advent: 'for Advent', christmas: 'for Christmastide', lent: 'for Lent', passion: 'for the Passion', easter: 'for Eastertide', eucharist: 'for the feast' }[s] || '');

/** The chapter for a date: the 114 chapters read in order through the year */
export async function chapterForDay(iso) {
  const ix = await index();
  const all = ix.books.flatMap((b) => b.chapters.map((c) => [b.n, c[0], c[1]]));
  const d = new Date(`${iso}T12:00:00`);
  const day = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const [b, c, title] = all[(day - 1) % all.length];
  return { book: b, chapter: c, title };
}

export async function renderImitation(view, args) {
  view.classList.add('wide');
  const ix = await index();
  const b = +args[0], c = +args[1];
  if (!b) return contents(view, ix);
  let ch;
  try { ch = await getJSON(`imitation/${b}-${c}.json`); } catch { view.innerHTML = '<h1 class="page-title">Chapter not found</h1><p class="error">There is nothing at this address. <a href="#/imitation">See the contents</a>.</p>'; return; }
  const all = ix.books.flatMap((bk) => bk.chapters.map((x) => [bk.n, x[0]]));
  const i = all.findIndex(([x, y]) => x === b && y === c);
  const nav = (p, label) => (p ? `<a class="btn" href="#/imitation/${p[0]}/${p[1]}">${label}</a>` : '<span></span>');
  view.innerHTML = `<div class="im-page">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/imitation">The Imitation of Christ</a> › Book ${b}: ${esc(ch.bookTitle)}</div>
    <h1 class="page-title"><span class="st-num">Chapter ${c}</span>${esc(ch.title)}</h1>
    ${ch.latinTitle ? `<p class="im-latin-title">${esc(ch.latinTitle)}</p>` : ''}
    <div class="im-layout">
      <div class="im-text">${ch.paras.map((p) => `<p>${esc(p)}</p>`).join('')}
        ${ch.latin.length ? `<details class="collapsible"><summary>The Latin text</summary><div class="im-latin">${ch.latin.map((p) => `<p>${esc(p)}</p>`).join('')}</div></details>` : ''}
        <div class="chapter-nav">${nav(all[i - 1], '‹ Previous chapter')}${nav(all[i + 1], 'Next chapter ›')}</div>
      </div>
      <aside class="im-side">
        ${ch.gospel?.length ? `<h2 class="subhead">Meditate with the Gospel</h2>
        <p class="muted small">The Gospel passages this chapter quotes, and those it echoes most closely in its words. Choose one to read the two side by side.</p>
        <div class="im-gospel">${ch.gospel.map(([book, s, e, , how], k) => `<button class="im-g" data-gk="${k}"><span class="im-g-ref">${esc(fmtRanges([{ book, start: s, end: e }]))}</span><span class="muted small">${how === 'q' ? 'quoted' : 'echoed'}</span></button>`).join('')}</div>` : ''}
        <h2 class="subhead">Scripture in this chapter</h2>
        <div id="im-refs">${ch.refs.length ? '' : '<p class="muted small">No direct quotation found in this chapter. Its teaching echoes the Gospel throughout. Try searching for one of its words.</p>'}</div>
        ${ch.refs.length ? '<p class="muted small">Found by matching the Latin text with the Vulgate. Each verse opens with what the Fathers, Doctors and saints say on it.</p>' : ''}
      </aside>
    </div>
    <p class="note">Translated by Aloysius Croft and Harold Bolton (Milwaukee: Bruce, 1940), public domain, from the Christian Classics Ethereal Library; Latin from The Latin Library.</p>
  </div>`;
  // meditation: the Gospel beside the chapter, and three questions; the answers go into today's journal
  view.querySelector('.im-gospel')?.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-gk]');
    if (!btn) return;
    const [book, s, e] = ch.gospel[+btn.dataset.gk];
    const ranges = [{ book, start: s, end: e }];
    const text = (await passageVerses(ranges[0])).map((v) => v.text).join(' ');
    const today = isoDate(new Date());
    let box = view.querySelector('.im-med');
    if (!box) { box = document.createElement('section'); box.className = 'im-med'; view.querySelector('.im-text').prepend(box); }
    box.innerHTML = `<div class="im-med-head"><span class="bh-kicker">Meditate with the Gospel</span><button class="linklike small" data-close-med>Close</button></div>
      <blockquote class="im-med-gospel"><p>${esc(text)}</p><footer><a href="#/passage/${encodeURIComponent(refString(ranges))}">${esc(fmtRanges(ranges))}</a> · <button class="linklike" data-med-comm>What the Fathers say</button></footer></blockquote>
      <ol class="im-med-steps"><li>Read the Gospel slowly. Which word stays with you?</li><li>Read the chapter below. What does à Kempis draw from the Gospel for your life?</li><li>Speak to Christ about it, and take one thing with you today.</li></ol>
      <textarea class="d-journal" data-med-note rows="3" placeholder="A word, a thought, a resolution…"></textarea>
      <p class="muted small" data-med-saved>Your note is added to today’s journal on My daily reading.</p>`;
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    box.querySelector('[data-close-med]').onclick = () => box.remove();
    box.querySelector('[data-med-comm]').onclick = () => openPanel(ranges, { title: fmtRanges(ranges), subtitle: `With the Imitation ${b}.${c}` });
    const key = `cc.daily.note.${today}`;
    const head = `Imitation ${b}.${c} with ${fmtRanges(ranges)}: `;
    box.querySelector('[data-med-note]').addEventListener('change', (e2) => {
      const v = e2.target.value.trim();
      if (!v) return;
      let note = '';
      try { note = localStorage.getItem(key) || ''; } catch {}
      try { localStorage.setItem(key, `${note}${note ? '\n\n' : ''}${head}${v}`); } catch {}
      box.querySelector('[data-med-saved]').textContent = 'Added to today’s journal.';
    });
  });
  const box = view.querySelector('#im-refs');
  for (const [book, s, e, phrase] of ch.refs) {
    const ranges = [{ book, start: s, end: e }];
    const verses = (await passageVerses(ranges[0])).map((v) => v.text).join(' ');
    const card = document.createElement('div');
    card.className = 'scripture-card';
    card.innerHTML = `<a class="sc-ref" href="#/passage/${encodeURIComponent(refString(ranges))}">${esc(fmtRanges(ranges))}</a>
      <div class="sc-text">${esc(verses.length > 200 ? `${verses.slice(0, 200)}…` : verses)}</div>
      ${phrase ? `<div class="muted small im-phrase">“${esc(phrase)}…”</div>` : ''}
      <button class="comm-btn small-btn" data-comm>The Fathers on this verse <span class="count">…</span></button>`;
    card.querySelector('[data-comm]').onclick = () => openPanel(ranges, { title: fmtRanges(ranges), subtitle: `The Imitation of Christ ${b}.${c}` });
    commentaryCount(ranges).then((n) => { card.querySelector('.count').textContent = n; });
    box.append(card);
  }
}

async function contents(view, ix) {
  // the same chapter My daily reading gives today (chosen for the Gospel and the season)
  const iso = isoDate(new Date());
  const form = localStorage.getItem('cc.form') === 'ef' ? 'ef' : 'of';
  const today = (await import('./daily.js').then((m) => m.imitationFor(form, iso)).catch(() => null)) || await chapterForDay(iso);
  if (!today.title) { const ix2 = await index(); today.title = ix2.books[today.book - 1]?.chapters.find((x) => x[0] === today.chapter)?.[1] || ''; }
  view.innerHTML = `<div class="summa-page">
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">The Imitation of Christ</h1>
    <p class="hint">Thomas à Kempis (c. 1380–1471), Canon Regular. The most read book of devotion after the Bible, written almost entirely in the words of Scripture. Each chapter shows the verses it uses, and each verse what the Fathers, Doctors and saints say on it.</p>
    <a class="gu-card im-today" href="#/imitation/${today.book}/${today.chapter}"><span class="muted small">Today’s chapter</span><span class="gu-title">Book ${today.book}, Chapter ${today.chapter}: ${esc(today.title)}</span></a>
    ${ix.books.map((b) => `<section class="st-part"><h2 class="subhead">Book ${b.n} <span class="muted">· ${esc(b.title)}</span></h2>
      <ol class="st-qs">${b.chapters.map(([n, t, refs]) => `<li value="${n}"><a href="#/imitation/${b.n}/${n}">${esc(t)}</a>${refs ? ` <span class="muted small">${refs} verse${refs === 1 ? '' : 's'}</span>` : ''}</li>`).join('')}</ol></section>`).join('')}
    <p class="note">${esc(ix.source)}.</p>
  </div>`;
}
