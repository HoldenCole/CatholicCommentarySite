// Teachings & topics: index page and individual topic pages.
import { TOPICS, TOPIC_BY_ID, TOPIC_CATEGORIES } from '../lib/topics.js';
import { parseReference } from '../lib/reference.js';
import { fmtRanges } from './format.js';
import { getJSON, passageVerses } from './data.js';
import { openPanel, commentaryCount } from './commentary.js';
import { searchGroups } from './search-engine.js';
import { renderResults } from './results.js';
import { esc } from './util.js';

let cccP;
export const catechism = () => (cccP ||= getJSON('catechism.json'));

/** vatican.va pages covering paragraphs a..b */
export async function cccPages(a, b) {
  const c = await catechism();
  return c.pages.filter((p) => p.first && p.first <= b && p.last >= a).map((p) => ({ ...p, url: c.base + p.file }));
}

export const cccLabel = ([a, b]) => (a === b ? `CCC ${a}` : `CCC ${a}–${b}`);

export function renderTopics(view) {
  view.classList.add('wide');
  view.innerHTML = `
    <h1 class="page-title">Teachings &amp; Topics</h1>
    <p class="hint">Each teaching gathers the Catechism, the key passages of Scripture, and what the Fathers, Doctors, Popes and saints wrote about it. You can also type any word or theme into the search box above — e.g. <a href="#/search?q=real%20presence">real presence</a>, <a href="#/search?q=guardian%20angel">guardian angel</a>, <a href="#/search?q=CCC%201030">CCC 1030</a>.</p>
    <p class="hint"><a href="#/summa">Read the <em>Summa Theologica</em> of St. Thomas Aquinas →</a></p>
    ${TOPIC_CATEGORIES.map(([label, cat]) => `
      <section class="book-section"><h2>${esc(label)}</h2>
        <div class="topic-grid">${TOPICS.filter((t) => t.cat === cat).map(topicCard).join('')}</div>
      </section>`).join('')}`;
}

export const topicCard = (t) => `<a class="topic-card" href="#/topic/${t.id}"><span class="topic-title">${esc(t.title)}</span><span class="topic-sum">${esc(t.summary)}</span></a>`;

export async function renderTopic(view, id) {
  const t = TOPIC_BY_ID[id];
  if (!t) { view.innerHTML = '<div class="error">Unknown teaching. <a href="#/topics">See all teachings</a>.</div>'; return; }
  view.classList.add('wide');
  const catLabel = TOPIC_CATEGORIES.find(([, c]) => c === t.cat)?.[0];
  view.innerHTML = `
    <div class="crumbs"><a href="#/topics">Teachings</a> › ${esc(catLabel)}</div>
    <h1 class="page-title">${esc(t.title)}</h1>
    <p class="topic-lead">${esc(t.summary)}</p>
    <div class="topic-layout">
      <div>
        <h2 class="subhead">What the Fathers &amp; saints wrote</h2>
        <div id="t-results"></div>
      </div>
      <aside class="topic-side">
        <h2 class="subhead">In the Catechism</h2>
        <div id="t-ccc"><div class="loading">…</div></div>
        <h2 class="subhead">Key passages of Scripture</h2>
        <div id="t-scripture"></div>
      </aside>
    </div>`;

  // Catechism
  (async () => {
    const box = view.querySelector('#t-ccc');
    const parts = [];
    for (const r of t.ccc) {
      const pages = await cccPages(r[0], r[1]);
      const shown = pages.slice(0, 6);
      parts.push(`<div class="ccc-block"><div class="ccc-range">${cccLabel(r)}</div><ul class="ccc-list">${shown.map((p) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(tidy(p.title))}</a> <span class="muted small">${p.first}${p.last !== p.first ? `–${p.last}` : ''}</span></li>`).join('')}${pages.length > shown.length ? `<li class="muted small">…and ${pages.length - shown.length} more sections</li>` : ''}</ul></div>`);
    }
    box.innerHTML = `${parts.join('')}<p class="muted small">Opens the Catechism on vatican.va.</p>`;
  })();

  // Scripture
  (async () => {
    const box = view.querySelector('#t-scripture');
    for (const ref of t.scripture) {
      const ranges = parseReference(ref);
      const verses = (await Promise.all(ranges.map(passageVerses))).flat();
      let snippet = verses.map((v) => v.text).join(' ');
      if (snippet.length > 220) snippet = `${snippet.slice(0, 220).replace(/\s+\S*$/, '')}…`;
      const card = document.createElement('div');
      card.className = 'scripture-card';
      card.innerHTML = `<a class="sc-ref" href="#/passage/${encodeURIComponent(ref)}?ps=modern">${esc(fmtRanges(ranges))}</a>
        <div class="sc-text">${esc(snippet)}</div>
        <button class="comm-btn small-btn" data-comm>Commentary <span class="count">…</span></button>`;
      card.querySelector('[data-comm]').onclick = () => openPanel(ranges, { title: fmtRanges(ranges), subtitle: t.title });
      commentaryCount(ranges).then((n) => { card.querySelector('.count').textContent = n; });
      box.append(card);
    }
  })();

  // Writings
  const scores = await searchGroups(t.queries);
  await renderResults(view.querySelector('#t-results'), scores, t.queries.flat(), { emptyHtml: '<p class="empty">No writings found for this teaching yet.</p>', highlight: false });
}

export const tidy = (s) => s.replace(/^(Article|Paragraph|Chapter|Section) [\w]+\.?\s*/i, '').replace(/\s+/g, ' ').trim().replace(/^[A-Z\s"'\-,]+$/, (m) => m.toLowerCase().replace(/(^|\s|")\w/g, (x) => x.toUpperCase()));
