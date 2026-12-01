// Commentary list: filters (kind, who, other traditions) + entries grouped by author.
import { authors, commentaryFor } from './data.js';
import { esc, paragraphs, store, plural } from './util.js';
import { formatRange } from '../lib/reference.js';

export const KINDS = [
  ['all', 'All'],
  ['commentary', 'Commentary'],
  ['homily', 'Homilies & sermons'],
  ['letter', 'Letters'],
  ['writing', 'Other writings'],
];
export const WHO = [
  ['all', 'Everyone'],
  ['fathers', 'Church Fathers'],
  ['doctors', 'Doctors'],
  ['popes', 'Popes'],
  ['saints', 'Saints'],
];
export const DEFAULT_TRADITIONS = new Set(['catholic', 'scripture']);
const TRADITION_LABEL = {
  eastern: 'Eastern, not in communion', heterodox: 'Heterodox', protestant: 'Protestant', jewish: 'Jewish', apocryphal: 'Apocryphal', scripture: 'Scripture',
};
const FATHERS_UNTIL = 750; // through St John Damascene

export const whoMatch = {
  all: () => true,
  fathers: (a) => a.year != null && a.year <= FATHERS_UNTIL && a.tradition === 'catholic',
  doctors: (a) => a.roles.includes('doctor'),
  popes: (a) => a.roles.includes('pope'),
  saints: (a) => a.roles.includes('saint') || a.roles.includes('blessed'),
};

export function yearLabel(a) {
  if (a.year == null || a.year >= 9000) return '';
  if (a.year < 0) return `c. ${-a.year} BC`;
  return a.tradition === 'scripture' ? `c. AD ${a.year}` : `fl. ${a.year}`;
}

export function badges(a) {
  const out = [];
  if (a.roles.includes('pope')) out.push('<span class="badge pope">Pope</span>');
  if (a.roles.includes('doctor')) out.push('<span class="badge doctor">Doctor of the Church</span>');
  else if (a.roles.includes('saint')) out.push('<span class="badge">Saint</span>');
  else if (a.roles.includes('blessed')) out.push('<span class="badge">Blessed</span>');
  else if (a.tradition === 'catholic' && a.year != null && a.year <= FATHERS_UNTIL) out.push('<span class="badge">Early Church writer</span>');
  if (!DEFAULT_TRADITIONS.has(a.tradition) || a.tradition === 'scripture') out.push(`<span class="badge trad">${esc(TRADITION_LABEL[a.tradition] || a.tradition)}</span>`);
  if (a.caution) out.push('<span class="badge caution" title="An orthodox writer some of whose opinions were later censured or are disputed; read with the Church.">Read with care</span>');
  return out.join(' ');
}

export const verseLabel = (e) => {
  const [c1, v1] = e.s, [c2, v2] = e.e;
  const f = (c, v) => (v > 1000 ? `${c}:${v - 1000} (Song of the Three)` : `${c}:${v}`);
  if (c1 === c2 && v1 === v2) return f(c1, v1);
  if (c1 === c2) return `${f(c1, v1)}–${v2 > 1000 ? v2 - 1000 : v2}`;
  return `${f(c1, v1)}–${f(c2, v2)}`;
};

/**
 * Render commentary for `ranges` into `el`.
 * opts: { title, subtitle, onClose (shows close button), inline }
 */
export async function renderCommentary(el, ranges, opts = {}) {
  el.innerHTML = '<div class="loading">Gathering commentary…</div>';
  const [A, entries] = await Promise.all([authors(), commentaryFor(ranges)]);
  const state = {
    kind: 'all',
    who: 'all',
    others: store('cc.others') === '1',
    expandedAuthors: 25,
  };
  const title = opts.title || ranges.map(formatRange).join('; ');

  function visible() {
    return entries.filter((e) => {
      const a = A[e.a];
      if (!a) return false;
      if (!state.others && !DEFAULT_TRADITIONS.has(a.tradition)) return false;
      return true;
    });
  }

  function draw() {
    const base = visible();
    const byWho = base.filter((e) => whoMatch[state.who](A[e.a]));
    const shown = byWho.filter((e) => state.kind === 'all' || e.k === state.kind);
    const kindCount = (k) => byWho.filter((e) => k === 'all' || e.k === k).length;
    const whoCount = (w) => base.filter((e) => whoMatch[w](A[e.a])).length;
    const hiddenOthers = entries.length - base.length;

    // group by author
    const groups = new Map();
    for (const e of shown) {
      if (!groups.has(e.a)) groups.set(e.a, []);
      groups.get(e.a).push(e);
    }
    // Fathers & saints in chronological order; Scripture cross-references (a NT book quoting the passage) last
    const rank = (a) => (a.tradition === 'scripture' ? 1 : 0);
    const ordered = [...groups.entries()].sort(([x], [y]) => rank(A[x]) - rank(A[y]) || (A[x].year ?? 9999) - (A[y].year ?? 9999) || A[x].name.localeCompare(A[y].name));
    const limited = ordered.slice(0, state.expandedAuthors);

    el.innerHTML = `
      <div class="comm-head">
        <div class="comm-head-top">
          <div>
            <h2 class="comm-title">${esc(title)}</h2>
            <div class="comm-sub">${esc(opts.subtitle || '')}${opts.subtitle ? ' · ' : ''}${plural(base.length, 'passage')} from ${plural(new Set(base.map((e) => e.a)).size, 'author')}</div>
          </div>
          ${opts.onClose ? '<button class="btn icon ghost" data-close aria-label="Close commentary">✕</button>' : ''}
        </div>
        <div class="filters">
          <div class="chips" role="group" aria-label="Kind of writing">
            ${KINDS.map(([k, l]) => { const n = kindCount(k); return `<button class="chip" data-kind="${k}" aria-pressed="${state.kind === k}" ${n || k === 'all' ? '' : 'disabled'}>${l}<span class="n">${n}</span></button>`; }).join('')}
          </div>
          <div class="chips" role="group" aria-label="Who">
            ${WHO.map(([w, l]) => { const n = whoCount(w); return `<button class="chip" data-who="${w}" aria-pressed="${state.who === w}" ${n || w === 'all' ? '' : 'disabled'}>${l}<span class="n">${n}</span></button>`; }).join('')}
          </div>
          <label class="toggle"><input type="checkbox" data-others ${state.others ? 'checked' : ''}> Include writers outside the Catholic tradition${!state.others && hiddenOthers ? ` (${hiddenOthers} more)` : ''}</label>
        </div>
      </div>
      <div class="comm-body">
        ${limited.length ? limited.map(([id, list]) => authorBlock(A[id], list)).join('') : `<p class="empty">${entries.length ? 'Nothing matches these filters.' : 'No commentary has been collected for this passage yet.'}</p>`}
        ${ordered.length > limited.length ? `<p><button class="btn" data-more-authors>Show ${ordered.length - limited.length} more authors</button></p>` : ''}
      </div>`;
  }

  function authorBlock(a, list) {
    list.sort((x, y) => x.s[0] - y.s[0] || x.s[1] - y.s[1]);
    return `<section class="author">
      <div class="author-head"><span class="author-name">${a.wiki ? `<a href="${esc(a.wiki)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">${esc(a.name)}</a>` : esc(a.name)}</span>
        <span class="author-year">${esc(yearLabel(a))}</span> ${badges(a)}</div>
      ${list.map((e) => entryBlock(e)).join('')}
    </section>`;
  }

  function entryBlock(e) {
    const long = e.q.length > 900;
    const kind = A[e.a]?.tradition === 'scripture' ? 'Quoted in Scripture' : e.k;
    return `<div class="entry">
      <div class="entry-meta"><span class="kind">${esc(kind)}</span>
        <span>on ${esc(verseLabel(e))}</span>
        ${e.t ? `<span>${e.u ? `<a href="${esc(e.u)}" target="_blank" rel="noopener">${esc(e.t)} ↗</a>` : esc(e.t)}</span>` : ''}</div>
      <div class="quote ${long ? 'clamped' : ''}">${paragraphs(e.q)}</div>
      ${long ? '<button class="more" data-more>Read more</button>' : ''}
    </div>`;
  }

  el.onclick = (ev) => {
    const t = ev.target.closest('button, input');
    if (!t) return;
    if (t.dataset.kind) { state.kind = t.dataset.kind; draw(); }
    else if (t.dataset.who) { state.who = t.dataset.who; draw(); }
    else if (t.hasAttribute('data-others')) { state.others = t.checked; store('cc.others', t.checked ? '1' : '0'); draw(); }
    else if (t.hasAttribute('data-more-authors')) { state.expandedAuthors += 50; draw(); }
    else if (t.hasAttribute('data-more')) {
      const q = t.previousElementSibling;
      const clamped = q.classList.toggle('clamped');
      t.textContent = clamped ? 'Read more' : 'Show less';
    } else if (t.hasAttribute('data-close')) opts.onClose?.();
  };
  draw();
}

/** Count Catholic-tradition commentary entries for ranges (for buttons). */
export async function commentaryCount(ranges) {
  const [A, entries] = await Promise.all([authors(), commentaryFor(ranges)]);
  return entries.filter((e) => A[e.a] && DEFAULT_TRADITIONS.has(A[e.a].tradition)).length;
}

// ---- slide-over panel ----
const panel = () => document.getElementById('panel');
const scrim = () => document.getElementById('scrim');
let lastFocus = null;

export function openPanel(ranges, opts = {}) {
  lastFocus = document.activeElement;
  const p = panel();
  p.classList.add('open');
  p.setAttribute('aria-hidden', 'false');
  scrim().hidden = false;
  document.body.style.overflow = 'hidden';
  const inner = document.getElementById('panel-inner');
  inner.scrollTop = 0;
  renderCommentary(inner, ranges, { ...opts, onClose: closePanel }).then(() => inner.querySelector('[data-close]')?.focus());
}

export function closePanel() {
  const p = panel();
  if (!p.classList.contains('open')) return;
  p.classList.remove('open');
  p.setAttribute('aria-hidden', 'true');
  scrim().hidden = true;
  document.body.style.overflow = '';
  lastFocus?.focus?.();
}

document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });
document.addEventListener('click', (e) => { if (e.target.id === 'scrim') closePanel(); });
