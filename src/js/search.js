// Search page: teachings, Catechism and full-text search of the writings.
import { TOPICS } from '../lib/topics.js';
import { findBook, BOOK_BY_ID } from '../lib/books.js';
import { searchText } from './search-engine.js';
import { renderResults } from './results.js';
import { catechism, topicCard, tidy } from './teachings.js';
import { esc } from './util.js';

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

export function matchTopics(q) {
  const nq = norm(q);
  if (nq.length < 3) return [];
  const scored = [];
  for (const t of TOPICS) {
    let s = 0;
    for (const name of [t.title, ...t.aliases]) {
      const n = norm(name);
      if (n === nq) s = Math.max(s, 3);
      else if (n.includes(nq) || (nq.includes(n) && n.length >= 4)) s = Math.max(s, 2);
    }
    if (!s && norm(t.summary).includes(nq)) s = 1;
    if (s) scored.push([t, s]);
  }
  return scored.sort((a, b) => b[1] - a[1]).map(([t]) => t).slice(0, 6);
}

export async function renderSearch(view, q) {
  view.classList.add('wide');
  if (!q) { view.innerHTML = '<h1 class="page-title">Search</h1><p class="error">Type a passage, teaching or topic into the search box.</p>'; return; }
  document.getElementById('search-input').value = q;
  const topics = matchTopics(q);
  const book = /\d/.test(q) ? null : findBook(q);
  view.innerHTML = `
    <h1 class="page-title">Search: “${esc(q)}”</h1>
    ${book ? `<p class="hint">Looking for the book? <a href="#/bible/${book}">Open ${esc(BOOK_BY_ID[book].name)}</a></p>` : ''}
    ${topics.length ? `<h2 class="subhead">Teachings</h2><div class="topic-grid">${topics.map(topicCard).join('')}</div>` : ''}
    <div id="s-ccc"></div>
    <h2 class="subhead">Writings of the Fathers &amp; saints</h2>
    <div id="s-results"></div>`;

  // Catechism: paragraph number or section headings
  catechism().then((c) => {
    const box = view.querySelector('#s-ccc');
    if (!box) return;
    const m = q.match(/^\s*(?:ccc|catechism)?\s*(?:no\.?|§|#|para(?:graph)?)?\s*(\d{1,4})\s*$/i);
    let pages = [];
    if (m && +m[1] >= 1 && +m[1] <= 2865) {
      const n = +m[1];
      pages = c.pages.filter((p) => p.first && p.first <= n && n <= p.last);
      const inTopics = TOPICS.filter((t) => t.ccc.some(([a, b]) => a <= n && n <= b));
      box.innerHTML = `<h2 class="subhead">Catechism ¶${n}</h2>
        <ul class="ccc-list">${pages.map((p) => `<li><a href="${esc(c.base + p.file)}" target="_blank" rel="noopener">Read CCC ${n} — ${esc(tidy(p.title))} ↗</a> <span class="muted small">(${esc(p.path.slice(-1)[0] ? tidy(p.path.slice(-1)[0]) : '')})</span></li>`).join('')}</ul>
        ${inTopics.length ? `<p class="hint">Related teachings:</p><div class="topic-grid">${inTopics.map(topicCard).join('')}</div>` : ''}`;
      return;
    }
    const words = norm(q).split(' ').filter((w) => w.length >= 3);
    if (!words.length) return;
    pages = c.pages.filter((p) => p.first && words.every((w) => norm(`${p.title}`).includes(w))).slice(0, 8);
    if (pages.length) {
      box.innerHTML = `<h2 class="subhead">In the Catechism</h2><ul class="ccc-list">${pages.map((p) => `<li><a href="${esc(c.base + p.file)}" target="_blank" rel="noopener">${esc(tidy(p.title))} ↗</a> <span class="muted small">CCC ${p.first}${p.last !== p.first ? `–${p.last}` : ''}</span></li>`).join('')}</ul>`;
    }
  }).catch(() => {});

  if (/^\s*(?:ccc|catechism)?\s*\d{1,4}\s*$/i.test(q)) {
    view.querySelector('#s-results').innerHTML = '<p class="muted">Enter words to search the writings.</p>';
    return;
  }
  const { scores, terms, partial, corrected } = await searchText(q);
  const el = view.querySelector('#s-results');
  if (corrected) {
    el.insertAdjacentHTML('beforebegin', `<p class="note">Showing results for <strong>${esc(corrected)}</strong>. No writings contain “${esc(q)}”.</p>`);
    if (!topics.length) {
      const more = matchTopics(corrected);
      if (more.length) view.querySelector('#s-ccc').insertAdjacentHTML('beforebegin', `<h2 class="subhead">Teachings</h2><div class="topic-grid">${more.map(topicCard).join('')}</div>`);
    }
  }
  if (partial) el.insertAdjacentHTML('beforebegin', '<p class="note">No writing contains all of those words, so these contain at least one of them.</p>');
  const emptyHtml = `<div class="empty-help">
    <p><strong>No writings contain “${esc(q)}”.</strong></p>
    <ul>
      <li>The Fathers and medieval saints wrote long before some later words and devotions (the Rosary, for example, or many modern terms). Try the older words they used: <em>full of grace</em> rather than <em>Hail Mary</em>, <em>the mysteries</em> or <em>the sacrifice</em> for the Mass.</li>
      <li>Try a single key word, or check the spelling.</li>
      <li>Browse the <a href="#/topics">Teachings</a>, which gather the right passages for each doctrine.</li>
    </ul></div>`;
  await renderResults(el, scores, terms, { emptyHtml });
}
