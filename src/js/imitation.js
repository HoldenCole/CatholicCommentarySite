// Thomas à Kempis, The Imitation of Christ: contents (#/imitation), a chapter (#/imitation/B/C) with the Latin and
// the Scripture it uses, each verse with what the Fathers say on it; and a chapter for each day.
import { getJSON, passageVerses } from './data.js';
import { openPanel, commentaryCount } from './commentary.js';
import { refString, fmtRanges } from './format.js';
import { esc } from './util.js';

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
  try { ch = await getJSON(`imitation/${b}-${c}.json`); } catch { view.innerHTML = '<div class="error">Chapter not found. <a href="#/imitation">See the contents</a>.</div>'; return; }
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
    const today = new Date().toISOString().slice(0, 10);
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
  const today = await chapterForDay(new Date().toISOString().slice(0, 10));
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
