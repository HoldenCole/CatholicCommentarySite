// Ranked list of writings (from a search or a topic) with the same filters as the commentary panel.
import { authors } from './data.js';
import { docsMeta, loadDocs, STRIDE } from './search-engine.js';
import { DEFAULT_TRADITIONS, whoMatch, verseLabel, filterRows, authorHead, entryHtml } from './commentary.js';
import { excerptOf, isLong } from './excerpt.js';
import { esc, store, plural } from './util.js';
import { normTerm } from '../lib/search-text.js';
import { BOOK_BY_ID } from '../lib/books.js';

const PAGE = 20;
// small multiplier for Doctors, Popes and saints when relevance is otherwise similar
const AUTH_BONUS = (a) => 1 + (a.roles.includes('doctor') ? 0.08 : 0) + (a.roles.includes('pope') ? 0.08 : 0) + (a.roles.includes('saint') ? 0.05 : 0);

/** Word matcher for search terms ("word" exact, "word*" prefix). */
export function termMatcher(terms) {
  const exact = new Set(), prefixes = [];
  for (const t of terms) {
    if (t.endsWith('*')) prefixes.push(t.slice(0, -1));
    else { const n = normTerm(t); if (n) exact.add(n); }
  }
  return (w) => {
    const n = normTerm(w);
    return !!n && (exact.has(n) || prefixes.some((p) => n.startsWith(p)));
  };
}

/** Reorder so that no writer has more than `per` places in any run of `window` results (keeps relative order). */
export function diversify(order, authorOf, per = 2, window = 10) {
  const out = [], waiting = [...order];
  while (waiting.length) {
    const recent = out.slice(-window + 1).map(authorOf);
    const i = waiting.findIndex((id) => recent.filter((a) => a === authorOf(id)).length < per);
    out.push(...waiting.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}

/**
 * scores: Map(docId -> score); terms: words to highlight.
 * opts.boost: Map(docId -> multiplier); opts.diversify: spread writers out near the top
 * opts: { emptyHtml }
 */
export async function renderResults(el, scores, terms = [], opts = {}) {
  el.innerHTML = '<div class="loading">Searching the Fathers…</div>';
  const [meta, A] = await Promise.all([docsMeta(), authors()]);
  const authorOf = (id) => A[meta.authors[meta.docs[id * STRIDE]]];
  const kindOf = (id) => meta.kinds[meta.docs[id * STRIDE + 1]];
  const all = [...scores.keys()].filter((id) => authorOf(id));
  const state = { kind: 'all', who: 'all', others: opts.others || store('cc.others') === '1', shown: PAGE };
  const match = termMatcher(terms);
  const highlight = opts.highlight === false ? null : match;
  el.classList.add('results');
  let entries = [];
  let token = 0;

  const ranked = (list) => {
    const order = list
      .map((id) => [id, scores.get(id) * AUTH_BONUS(authorOf(id)) * (opts.boost?.get(id) || 1)])
      .sort((x, y) => y[1] - x[1] || (authorOf(x[0]).year ?? 9999) - (authorOf(y[0]).year ?? 9999))
      .map(([id]) => id);
    // only the top of the list needs spreading out (and this keeps long lists fast)
    return opts.diversify ? [...diversify(order.slice(0, 300), (id) => meta.docs[id * STRIDE]), ...order.slice(300)] : order;
  };

  async function draw() {
    const my = ++token;
    const base = all.filter((id) => state.others || DEFAULT_TRADITIONS.has(authorOf(id).tradition));
    const byWho = base.filter((id) => whoMatch[state.who](authorOf(id)));
    const shown = byWho.filter((id) => state.kind === 'all' || kindOf(id) === state.kind);
    const kindCount = (k) => byWho.filter((id) => k === 'all' || kindOf(id) === k).length;
    const whoCount = (w) => base.filter((id) => whoMatch[w](authorOf(id)) && (state.kind === 'all' || kindOf(id) === state.kind)).length;
    const order = ranked(shown);
    const page = order.slice(0, state.shown);
    const loaded = await loadDocs(page);
    if (my !== token) return;
    entries = loaded;
    el.innerHTML = `
      ${all.length ? filterRows(state, kindCount, whoCount, all.length - base.length, { who: !opts.hideAuthor }) : ''}
      ${all.length ? `<p class="result-count">${plural(order.length, 'writing')}${order.length ? ` · ${opts.orderLabel || 'most relevant first'}` : ''}</p>` : ''}
      <div class="comm-body" style="padding:0">
        ${entries.length ? entries.map((e, i) => resultBlock(e, A[e.a], i)).join('') : opts.emptyHtml || '<p class="empty">No writings match.</p>'}
      </div>
      ${order.length > page.length ? `<p><button class="btn" data-more-results>Show more (${order.length - page.length} remaining)</button></p>` : ''}`;
  }

  function resultBlock(e, a, i) {
    const b = BOOK_BY_ID[e.book];
    const where = `${b.id === 'PSA' ? 'Psalm' : b.name} ${verseLabel(e)}`;
    const ref = `${b.name} ${e.s[0]}:${e.s[1] > 1000 ? 1 : e.s[1]}${e.e[0] === e.s[0] && e.e[1] !== e.s[1] && e.e[1] < 1000 ? `-${e.e[1]}` : ''}`;
    const link = `<a href="#/passage/${encodeURIComponent(ref)}?ps=modern">${esc(where)}</a>`;
    if (opts.hideAuthor) return `<section class="author"><div class="ref-head">${link}</div>${entryHtml(e, a, i, excerptOf(e, { match, highlight, long: isLong(e) }), { where: link, book: e.book })}</section>`;
    return `<section class="author">${authorHead(a)}${entryHtml(e, a, i, excerptOf(e, { match, highlight, long: isLong(e) }), { where: link, book: e.book })}</section>`;
  }

  el.onclick = (ev) => {
    const t = ev.target.closest('button, input');
    if (!t) return;
    if (t.dataset.kind) { state.kind = t.dataset.kind; state.shown = PAGE; draw(); }
    else if (t.dataset.who) { state.who = t.dataset.who; state.shown = PAGE; draw(); }
    else if (t.hasAttribute('data-others')) { state.others = t.checked; store('cc.others', t.checked ? '1' : '0'); draw(); }
    else if (t.hasAttribute('data-more-results')) { state.shown += PAGE; draw(); }
    else if (t.dataset.full != null) {
      const e = entries[+t.dataset.full];
      t.previousElementSibling.innerHTML = excerptOf(e, { match, highlight, long: isLong(e) }).full();
      t.previousElementSibling.classList.remove('focused');
      t.remove();
    }
  };
  await draw();
}
