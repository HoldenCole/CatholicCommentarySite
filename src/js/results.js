// Ranked list of writings (from a search or a topic) with the same filters as the commentary panel.
import { authors } from './data.js';
import { docsMeta, loadDocs, STRIDE } from './search-engine.js';
import { KINDS, WHO, DEFAULT_TRADITIONS, whoMatch, badges, yearLabel, verseLabel } from './commentary.js';
import { esc, store, plural } from './util.js';
import { normTerm } from '../lib/search-text.js';
import { BOOK_BY_ID } from '../lib/books.js';

const PAGE = 20;
// small multiplier for Doctors, Popes and saints when relevance is otherwise similar
const AUTH_BONUS = (a) => 1 + (a.roles.includes('doctor') ? 0.08 : 0) + (a.roles.includes('pope') ? 0.08 : 0) + (a.roles.includes('saint') ? 0.05 : 0);

/**
 * scores: Map(docId -> score); terms: words to highlight.
 * opts: { emptyText }
 */
export async function renderResults(el, scores, terms = [], opts = {}) {
  el.innerHTML = '<div class="loading">Searching the Fathers…</div>';
  const [meta, A] = await Promise.all([docsMeta(), authors()]);
  const authorOf = (id) => A[meta.authors[meta.docs[id * STRIDE]]];
  const kindOf = (id) => meta.kinds[meta.docs[id * STRIDE + 1]];
  const all = [...scores.keys()].filter((id) => authorOf(id));
  const state = { kind: 'all', who: 'all', others: store('cc.others') === '1', shown: PAGE };
  const ranked = (list) => list
    .map((id) => [id, scores.get(id) * AUTH_BONUS(authorOf(id))])
    .sort((x, y) => y[1] - x[1] || (authorOf(x[0]).year ?? 9999) - (authorOf(y[0]).year ?? 9999))
    .map(([id]) => id);

  const hl = highlighter(terms);
  let renderToken = 0;

  async function draw() {
    const token = ++renderToken;
    const base = all.filter((id) => state.others || DEFAULT_TRADITIONS.has(authorOf(id).tradition));
    const byWho = base.filter((id) => whoMatch[state.who](authorOf(id)));
    const shown = byWho.filter((id) => state.kind === 'all' || kindOf(id) === state.kind);
    const kindCount = (k) => byWho.filter((id) => k === 'all' || kindOf(id) === k).length;
    const whoCount = (w) => base.filter((id) => whoMatch[w](authorOf(id))).length;
    const hidden = all.length - base.length;
    const order = ranked(shown);
    const page = order.slice(0, state.shown);
    const entries = await loadDocs(page);
    if (token !== renderToken) return;
    el.innerHTML = `
      <div class="filters" style="margin-bottom:8px">
        <div class="chips">${KINDS.map(([k, l]) => { const n = kindCount(k); return `<button class="chip" data-kind="${k}" aria-pressed="${state.kind === k}" ${n || k === 'all' ? '' : 'disabled'}>${l}<span class="n">${n}</span></button>`; }).join('')}</div>
        <div class="chips">${WHO.map(([w, l]) => { const n = whoCount(w); return `<button class="chip" data-who="${w}" aria-pressed="${state.who === w}" ${n || w === 'all' ? '' : 'disabled'}>${l}<span class="n">${n}</span></button>`; }).join('')}</div>
        <label class="toggle"><input type="checkbox" data-others ${state.others ? 'checked' : ''}> Include writers outside the Catholic tradition${!state.others && hidden ? ` (${hidden} more)` : ''}</label>
      </div>
      <p class="muted small">${plural(order.length, 'writing')}${order.length ? ', most relevant first' : ''}</p>
      <div class="comm-body" style="padding:0">
        ${entries.length ? entries.map((e) => resultBlock(e, A[e.a], hl)).join('') : `<p class="empty">${esc(opts.emptyText || 'No writings match.')}</p>`}
      </div>
      ${order.length > page.length ? `<p><button class="btn" data-more-results>Show more (${order.length - page.length} remaining)</button></p>` : ''}`;
  }

  el.onclick = (ev) => {
    const t = ev.target.closest('button, input');
    if (!t) return;
    if (t.dataset.kind) { state.kind = t.dataset.kind; state.shown = PAGE; draw(); }
    else if (t.dataset.who) { state.who = t.dataset.who; state.shown = PAGE; draw(); }
    else if (t.hasAttribute('data-others')) { state.others = t.checked; store('cc.others', t.checked ? '1' : '0'); draw(); }
    else if (t.hasAttribute('data-more-results')) { state.shown += PAGE; draw(); }
    else if (t.hasAttribute('data-more')) {
      const q = t.previousElementSibling;
      t.textContent = q.classList.toggle('clamped') ? 'Read more' : 'Show less';
    }
  };
  await draw();
}

function resultBlock(e, a, hl) {
  const b = BOOK_BY_ID[e.book];
  const where = `${b.id === 'PSA' ? 'Psalm' : b.name} ${verseLabel(e)}`;
  const refLink = `#/passage/${encodeURIComponent(`${b.name} ${e.s[0]}:${e.s[1] > 1000 ? 1 : e.s[1]}${e.e[0] === e.s[0] && e.e[1] !== e.s[1] && e.e[1] < 1000 ? `-${e.e[1]}` : ''}`)}`;
  const long = e.q.length > 700;
  return `<section class="author">
    <div class="author-head"><span class="author-name">${esc(a.name)}</span><span class="author-year">${esc(yearLabel(a))}</span> ${badges(a)}</div>
    <div class="entry">
      <div class="entry-meta"><span class="kind">${esc(a.tradition === 'scripture' ? 'Quoted in Scripture' : e.k)}</span>
        <span>on <a href="${refLink}">${esc(where)}</a></span>
        ${e.t ? `<span>${e.u ? `<a href="${esc(e.u)}" target="_blank" rel="noopener">${esc(e.t)} ↗</a>` : esc(e.t)}</span>` : ''}</div>
      <div class="quote ${long ? 'clamped' : ''}">${hl(e.q)}</div>
      ${long ? '<button class="more" data-more>Read more</button>' : ''}
    </div>
  </section>`;
}

/** Returns fn(text) -> paragraphs HTML with matching words wrapped in <mark>. */
function highlighter(terms) {
  const exact = new Set(), prefixes = [];
  for (const t of terms) {
    if (t.endsWith('*')) prefixes.push(t.slice(0, -1));
    else exact.add(t);
  }
  const match = (w) => {
    const n = normTerm(w);
    return n && (exact.has(n) || prefixes.some((p) => n.startsWith(p)));
  };
  return (text) => String(text).split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => `<p>${p.split(/(\b[\w'’]+\b)/).map((tok, i) => (i % 2 && match(tok) ? `<mark>${esc(tok)}</mark>` : esc(tok))).join('')}</p>`).join('');
}
