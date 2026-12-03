// Teachings, arranged as the Catechism is (Creed, Sacraments, Life in Christ, Prayer): the index with a finder,
// and a page per teaching with the key Scripture, the Catechism, St. Thomas's Summa, related teachings and the writings.
import { TOPICS, TOPIC_BY_ID, TOPIC_CATEGORIES, TOPIC_PARTS } from '../lib/topics.js';
import { parseReference, rangesOverlap } from '../lib/reference.js';
import { fmtRanges } from './format.js';
import { getJSON, versesFor, commentaryFor } from './data.js';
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
const fold = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
const sectionOf = (t) => TOPIC_CATEGORIES.find(([, c]) => c === t.cat);
const partOf = (t) => TOPIC_PARTS.find(([p]) => p === sectionOf(t)?.[2]);
const PART_NUM = { creed: 'I', sacraments: 'II', life: 'III', prayer: 'IV' };

export const topicCard = (t) => `<a class="topic-card" href="#/topic/${t.id}">
  <span class="topic-title">${esc(t.title)}</span>
  <span class="topic-sum">${esc(t.summary)}</span>
  <span class="topic-meta">${esc(cccLabel(t.ccc[0]))}${t.ccc.length > 1 ? ' …' : ''} · ${t.scripture.length} key passages${t.summa?.length ? ' · Summa' : ''}</span>
</a>`;

export function renderTopics(view, params = new URLSearchParams()) {
  view.classList.add('wide');
  const q0 = params.get('q') || '';
  view.innerHTML = `
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">Teachings</h1>
    <p class="hint">${TOPICS.length} teachings of the Church, arranged as the Catechism is. Each gathers the key passages of Scripture, the Catechism, St. Thomas’s <em>Summa</em>, and what the Fathers, Doctors, Popes and saints wrote. See also <a href="#/rosary">the Mysteries of the Rosary</a> and <a href="#/story">the Story of Salvation</a>.</p>
    <div class="writer-tools">
      <label class="writer-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" id="t-q" placeholder="Find a teaching, e.g. purgatory" value="${esc(q0)}" autocomplete="off" aria-label="Find a teaching"></label>
      <nav class="part-nav" aria-label="Parts of the Catechism">${TOPIC_PARTS.map(([id, name]) => `<button class="chip" data-part="${id}"><span class="n">${PART_NUM[id]}</span> ${esc(name)}</button>`).join('')}</nav>
    </div>
    <div id="t-list"></div>
    <p class="hint">Any other word or theme can be searched in the box at the top (e.g. <a href="#/search?q=guardian%20angel">guardian angel</a>, <a href="#/search?q=CCC%201030">CCC 1030</a>). Or read the <a href="#/summa"><em>Summa Theologica</em></a> of St. Thomas Aquinas, or <a href="#/imitation"><em>The Imitation of Christ</em></a> with the Scripture in each chapter.</p>`;

  const openParts = new Set();
  const draw = (q) => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    const hit = (t) => !words.length || words.every((w) => fold(`${t.title} ${t.aliases.join(' ')} ${t.summary}`).includes(w));
    const html = TOPIC_PARTS.map(([part, name, sub]) => {
      const sections = TOPIC_CATEGORIES.filter(([, , p]) => p === part).map(([label, cat]) => [label, TOPICS.filter((t) => t.cat === cat && hit(t))]).filter(([, l]) => l.length);
      if (!sections.length) return '';
      // folded, so the four Parts of the Catechism show at a glance; a search opens them
      const n = sections.reduce((a, [, l]) => a + l.length, 0);
      return `<details class="part-section fold" id="part-${part}"${words.length || openParts.has(part) ? ' open' : ''} data-part-sec="${part}">
        <summary><h2 class="part-title"><span class="part-num">Part ${PART_NUM[part]}</span> ${esc(name)}</h2>
        <p class="hint">${esc(sub)} · ${n} ${n === 1 ? 'teaching' : 'teachings'}</p></summary>
        ${sections.map(([label, list]) => `<div class="book-section"><h3 class="section-label">${esc(label)} <span class="muted">(${list.length})</span></h3><div class="topic-grid">${list.map(topicCard).join('')}</div></div>`).join('')}
      </details>`;
    }).join('');
    const box = view.querySelector('#t-list');
    box.innerHTML = html || `<p class="empty">No teaching matches “${esc(q)}”. <a href="#/search?q=${encodeURIComponent(q)}">Search all the writings for it</a>.</p>`;
    box.querySelectorAll('[data-part-sec]').forEach((d) => { d.ontoggle = () => (d.open ? openParts.add(d.dataset.partSec) : openParts.delete(d.dataset.partSec)); });
    history.replaceState(history.state, '', `#/topics${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };
  view.querySelector('#t-q').addEventListener('input', (e) => draw(e.target.value));
  view.querySelector('.part-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-part]');
    const d = b && view.querySelector(`#part-${b.dataset.part}`);
    if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  draw(q0);
}

/** Teachings that share key passages or Catechism paragraphs with this one, then its neighbours in the section */
function related(t) {
  const mine = t.scripture.flatMap((r) => parseReference(r));
  const score = (o) => {
    let s = 0;
    for (const r of o.scripture.flatMap((x) => parseReference(x))) if (mine.some((m) => rangesOverlap(m, r))) s += 2;
    for (const [a, b] of o.ccc) if (t.ccc.some(([c, d]) => a <= d && c <= b)) s += 3;
    if (o.cat === t.cat) s += 1;
    return s;
  };
  return TOPICS.filter((o) => o !== t).map((o) => [o, score(o)]).filter(([, s]) => s > 0).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([o]) => o);
}

export async function renderTopic(view, id) {
  const t = TOPIC_BY_ID[id];
  if (!t) { view.innerHTML = '<h1 class="page-title">Teaching not found</h1><p class="error">There is nothing at this address. <a href="#/topics">See all teachings</a>.</p>'; return; }
  view.classList.add('wide');
  const section = sectionOf(t), part = partOf(t);
  const rel = related(t);
  view.innerHTML = `
    <div class="crumbs"><a href="#/topics">Teachings</a> › <a href="#/topics" data-jump-part="${part[0]}">${esc(part[1])}</a> › ${esc(section[0])}</div>
    <h1 class="page-title">${esc(t.title)}</h1>
    <p class="topic-lead">${esc(t.summary)}</p>
    <nav class="topic-nav chips" aria-label="On this page">
      <button class="chip" data-go="t-scripture-h">Scripture</button>
      <button class="chip" data-go="t-ccc-h">Catechism</button>
      ${t.summa?.length ? '<button class="chip" data-go="t-summa-h">Summa</button>' : ''}
      <button class="chip" data-go="t-results-h">Fathers &amp; saints</button>
      ${rel.length ? '<button class="chip" data-go="t-related-h">Related</button>' : ''}
    </nav>
    <div class="topic-layout topic-areas">
      <div class="area-scripture">
        <h2 class="subhead" id="t-scripture-h">Key passages of Scripture</h2>
        <div id="t-scripture" class="scripture-grid"></div>
      </div>
      <div class="area-writings">
        <h2 class="subhead" id="t-results-h">What the Fathers, Doctors &amp; Popes wrote</h2>
        <div id="t-results"></div>
      </div>
      <aside class="topic-side area-side">
        <h2 class="subhead" id="t-ccc-h">In the Catechism</h2>
        <div id="t-ccc"><div class="loading">…</div></div>
        ${t.summa?.length ? '<h2 class="subhead" id="t-summa-h">In the <em>Summa</em> of St. Thomas</h2><div id="t-summa"><div class="loading">…</div></div>' : ''}
        ${rel.length ? `<h2 class="subhead" id="t-related-h">Related teachings</h2><ul class="related-list">${rel.map((o) => `<li><a href="#/topic/${o.id}">${esc(o.title)}</a></li>`).join('')}</ul>` : ''}
      </aside>
    </div>`;

  view.querySelector('.topic-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) view.querySelector(`#${b.dataset.go}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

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

  // Summa Theologica
  if (t.summa?.length) (async () => {
    const box = view.querySelector('#t-summa');
    try {
      const ix = await getJSON('summa/index.json');
      const title = {};
      for (const p of ix.parts) for (const tr of p.treatises) for (const [n, name, arts] of tr.questions) title[`${p.id}.${n}`] = [name, arts];
      const items = [];
      for (const [p, a, b = a] of t.summa) for (let n = a; n <= b; n++) if (title[`${p}.${n}`]) items.push([p, n, ...title[`${p}.${n}`]]);
      const shown = items.slice(0, 8);
      box.innerHTML = `<ul class="ccc-list summa-list">${shown.map(([p, n, name, arts]) => `<li><a href="#/summa/${p}/${n}">${esc(name)}</a> <span class="muted small">${p}, q. ${n}</span></li>`).join('')}${items.length > shown.length ? `<li class="muted small">…and ${items.length - shown.length} more questions (${esc(t.summa.map(([p, a, b]) => `${p} ${b ? `qq. ${a}–${b}` : `q. ${a}`}`).join('; '))})</li>` : ''}</ul>`;
    } catch {
      box.innerHTML = '<p class="muted small">Not available offline.</p>';
    }
  })();

  // Scripture
  (async () => {
    const box = view.querySelector('#t-scripture');
    for (const ref of t.scripture) {
      const ranges = parseReference(ref);
      const verses = (await versesFor(ranges));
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

  // Writings: words of the teaching, weighted towards commentary on its key passages, with the writers spread out
  const keyRanges = t.scripture.flatMap((r) => parseReference(r));
  const [scores, onKey] = await Promise.all([searchGroups(t.queries), commentaryFor(keyRanges).catch(() => [])]);
  const boost = new Map();
  for (const e of onKey) if (e.i != null && scores.has(e.i)) boost.set(e.i, 1.6);
  await renderResults(view.querySelector('#t-results'), scores, t.queries.flat(), { emptyHtml: '<p class="empty">No writings found for this teaching yet.</p>', highlight: false, boost, diversify: true });
}

export const tidy = (s) => s.replace(/^(Article|Paragraph|Chapter|Section) [\w]+\.?\s*/i, '').replace(/\s+/g, ' ').trim().replace(/^[A-Z\s"'\-,]+$/, (m) => m.toLowerCase().replace(/(^|\s|")\w/g, (x) => x.toUpperCase()));
