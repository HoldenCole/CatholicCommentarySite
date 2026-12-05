// Commentary list: filters (kind, who, writer, other traditions), sorting, focused excerpts.
// The slide-over panel is driven by the URL (?c=<reference>) so Back closes it and links can be shared.
import { entryQuality } from './quality.js';
import { authors, commentaryFor, countFor, passageVerses, crossRefs } from './data.js';
import { esc, store, plural } from './util.js';
import { fmtRanges, fmtRange, refString } from './format.js';
import { excerptOf, keywordMatcher, viaNote, isLong } from './excerpt.js';
import { passageTools, isSaved } from './study.js';
import { BOOK_BY_ID } from '../lib/books.js';
import { parseReference } from '../lib/reference.js';
import { fromCanonical } from '../lib/versification.js';
import { design } from './designs.js';
import { pref } from './prefs.js';

export const KINDS = [
  ['all', 'All'],
  ['commentary', 'Commentary'],
  ['homily', 'Homilies'],
  ['letter', 'Letters'],
  ['papal', 'Papal teaching'],
  ['summa', 'Summa'],
  ['writing', 'Other'],
];
export const WHO = [
  ['all', 'All'],
  ['fathers', 'Fathers'],
  ['doctors', 'Doctors'],
  ['popes', 'Popes'],
  ['saints', 'Saints'],
  ['mystics', 'Mystics'],
  ['douay', 'Haydock'],
];
export const DEFAULT_TRADITIONS = new Set(['catholic', 'scripture']);
const TRADITION_LABEL = {
  orthodox: 'Eastern Orthodox', oriental: 'Oriental Orthodox / Church of the East', eastern: 'Eastern, not in communion',
  heterodox: 'Heterodox', protestant: 'Protestant', jewish: 'Jewish', apocryphal: 'Apocryphal', scripture: 'Scripture',
};
const FATHERS_UNTIL = 750; // through St John Damascene

export const whoMatch = {
  all: () => true,
  fathers: (a) => a.year != null && a.year <= FATHERS_UNTIL && a.tradition === 'catholic',
  doctors: (a) => a.roles.includes('doctor'),
  popes: (a) => a.roles.includes('pope'),
  saints: (a) => a.roles.includes('saint') || a.roles.includes('blessed'),
  mystics: (a) => !!a.mystic,
  douay: (a) => a.id === 'haydock' || a.id === 'challoner',
};

const isPseudo = (a) => /^Pseudo-/.test(a.folder || '');

export function yearLabel(a) {
  if (a.year == null || a.year >= 9000) return isPseudo(a) ? 'date uncertain' : '';
  if (a.year < 0) return `c. ${-a.year} BC`;
  if (a.tradition === 'scripture') return `c. AD ${a.year}`;
  if (a.kind === 'council') return String(a.year);
  if (a.kind && a.kind !== 'person') return `c. ${a.year}`;
  if (a.roles?.includes('pope') && a.reigning) return 'reigning pope';
  return a.roles?.includes('pope') && a.year >= 1878 ? `pope until ${a.until || a.year}` : `d. ${a.year}`;
}

export function badges(a) {
  const out = [];
  if (a.roles.includes('doctor')) out.push('<span class="badge doctor">Doctor of the Church</span>');
  else if (a.roles.includes('pope')) out.push('<span class="badge pope">Pope</span>');
  else if (isPseudo(a)) out.push(`<span class="badge caution" title="Writings once attributed to ${esc(a.folder.replace(/^Pseudo-/, ''))} but now known to be by an unknown author.">Pseudonymous</span>`);
  else if (a.tradition === 'catholic' && a.kind === 'person' && !a.roles.includes('saint') && !a.roles.includes('blessed') && a.year != null && a.year <= FATHERS_UNTIL) out.push('<span class="badge">Early Church writer</span>');
  if (!DEFAULT_TRADITIONS.has(a.tradition) || a.tradition === 'scripture') out.push(`<span class="badge trad">${esc(TRADITION_LABEL[a.tradition] || a.tradition)}</span>`);
  // a tap opens the reason (a title alone shows only to a mouse)
  if (a.caution) out.push(`<details class="badge-why"><summary class="badge caution">Read with care</summary><span class="why">${esc(a.note || 'An orthodox writer some of whose opinions were later censured or are disputed; read with the Church.')}</span></details>`);
  if (a.order) out.push(`<span class="badge order" title="${esc(a.founder ? `Founder of the ${a.order} family` : `A member of the ${a.order} family`)}">${esc(a.order)}${a.founder ? ' (founder)' : ''}</span>`);
  if (a.kind === 'council') out.push('<span class="badge">Council</span>');
  else if (a.kind === 'liturgy') out.push('<span class="badge">Liturgy</span>');
  else if (a.kind === 'document') out.push('<span class="badge">Early document</span>');
  return out.join('');
}

export const verseLabel = (e) => {
  const [c1, v1] = e.s, [c2, v2] = e.e;
  const f = (c, v) => (v > 1000 ? `${c}:${v - 1000} (Song of the Three)` : `${c}:${v}`);
  if (c1 === c2 && v1 === v2) return f(c1, v1);
  if (c1 === c2) return `${f(c1, v1)}–${v2 > 1000 ? v2 - 1000 : v2}`;
  return `${f(c1, v1)}–${f(c2, v2)}`;
};

/** The verses in the Douay-Rheims's own numbering, which the text beside them uses; where the modern numbering
 * differs (John 6, much of the Psalms and the Prophets), it is given too */
export function verseLabelDR(e, book) {
  const modern = verseLabel(e);
  if (!book || book === 'PSA' || e.s[1] > 1000 || e.e[1] > 900) return esc(modern);
  const [c1, v1] = fromCanonical('vulgate', book, e.s[0], e.s[1]);
  const [c2, v2] = fromCanonical('vulgate', book, e.e[0], e.e[1]);
  const dr = verseLabel({ s: [c1, v1], e: [c2, v2] });
  return dr === modern ? esc(dr) : `${esc(dr)} <span class="muted" title="The Douay-Rheims numbers this verse differently from modern Bibles">(${esc(modern)} in modern Bibles)</span>`;
}

/** Filter rows shared by the commentary panel and search results. */
export function filterRows(state, kindCount, whoCount, hidden, { who = true } = {}) {
  const row = (label, items, key, count) => `<div class="chip-row"><span class="chip-label">${label}</span><div class="chips">${items.map(([k, l]) => { const n = count(k); return `<button class="chip" data-${key}="${k}" aria-pressed="${state[key] === k}" ${n || k === 'all' ? '' : 'disabled'}>${l}<span class="n">${n}</span></button>`; }).join('')}</div></div>`;
  return `<div class="filters">
    ${row('Type', KINDS, 'kind', kindCount)}
    ${who ? row('From', WHO, 'who', whoCount) : ''}
    ${who ? `<label class="toggle"><input type="checkbox" data-others ${state.others ? 'checked' : ''}> Include writers outside the Catholic tradition${!state.others && hidden ? ` (${hidden})` : ''}</label>` : ''}
  </div>`;
}

/** One excerpt: meta line (kind, verse, source, provenance) + focused text with "Read more". */
export function entryHtml(e, a, idx, ex, { where = null, book = null } = {}) {
  const via = viaNote(e);
  const kind = a.tradition === 'scripture' ? 'Quoted in Scripture' : e.k === 'papal' ? 'Papal teaching' : e.k === 'summa' ? 'Summa Theologica' : e.k;
  const key = e.i != null ? String(e.i) : `${e.a}:${e.s}:${e.q.length}`;
  const b = book || e.book;
  const ref = b ? refString([{ book: b, start: e.s, end: e.e[0] === e.s[0] && e.e[1] > 900 ? e.s : e.e }]) : '';
  const saved = isSaved(key);
  return `<div class="entry" data-url="${esc(e.u || '')}" data-ref="${esc(ref)}" data-a="${esc(e.a)}" data-t="${esc(e.t || '')}" data-k="${esc(e.k)}"${e.b ? ' data-b="1"' : ''}>
    <div class="entry-meta">${e.b ? '<span class="brev-tag">Roman Breviary · Matins</span>' : ''}<span class="kind">${esc(kind)}</span>
      <span>on ${where || verseLabelDR(e, b)}</span>
      ${e.t ? `<span>${e.u ? (e.u.startsWith('#') ? `<a href="${esc(e.u)}">${esc(e.t)}</a>` : `<a href="${esc(e.u)}" target="_blank" rel="noopener">${esc(e.t)} ↗</a>`) : esc(e.t)}</span>` : ''}
      ${via ? `<span class="via">${esc(via)}</span>` : ''}</div>
    <div class="quote${ex.focused ? ' focused' : ''}">${ex.html}</div>
    ${ex.focused ? `<button class="more more-btn" data-full="${idx}">Continue reading: the whole ${isLong(e) ? 'homily' : 'passage'} (${Math.round(e.q.split(/\s+/).length / 10) * 10} words) ↓</button>` : ''}
    <div class="entry-actions"><button class="act" data-star="${esc(key)}" aria-pressed="${saved}">${saved ? '★ Saved' : '☆ Save'}</button><button class="act" data-copy title="Copy the passage with its source">Copy</button><button class="act" data-cite title="Footnote and bibliography for papers">Cite</button><button class="act" data-homily title="Add to the homily you are preparing (Homily preparation)">+ Homily</button></div>
  </div>`;
}

export function authorHead(a) {
  return `<div class="author-head"><span class="author-name"><a href="#/author/${esc(a.id)}" title="Everything by ${esc(a.name)}">${esc(a.name)}</a></span>
    <span class="author-year">${esc(yearLabel(a))}</span>${badges(a)}</div>`;
}

/**
 * Render commentary for `ranges` into `el`.
 * opts: { title, subtitle, onClose (shows close button), inline, showText }
 */
export async function renderCommentary(el, ranges, opts = {}) {
  el.innerHTML = '<div class="loading">Gathering commentary…</div>';
  // a later call into the same place wins, however long this one takes
  const token = (el._ccToken = (el._ccToken || 0) + 1);
  const [A, entries, verses, xrefs] = await Promise.all([authors(), commentaryFor(ranges), Promise.all(ranges.map(passageVerses)), crossRefs(ranges)]);
  if (el._ccToken !== token) return;
  const verseTexts = verses.flat().map((v) => v.text);
  const match = keywordMatcher(verseTexts);
  // the verses as a writer may cite them: in our numbering and in the Vulgate's (St. Thomas's "Ps. 22:1" is our Psalm 23:1)
  const refs = [...new Set(ranges.flatMap((r) => (r.start[0] === r.end[0] && r.end[1] - r.start[1] < 12 ? Array.from({ length: r.end[1] - r.start[1] + 1 }, (_, i) => [r.start[0], r.start[1] + i]) : [r.start])
    .flatMap(([c, v]) => [`${c}:${v}`, fromCanonical('vulgate', r.book, c, v).join(':')])))];
  const state = {
    kind: opts.kind || 'all',
    who: opts.who || pref('who'),
    xrefsOpen: pref('xrefs') === 'open',
    writer: opts.writer || 'all',
    sort: store('cc.sort') === 'focus' ? 'focus' : 'date',
    others: store('cc.others') === '1',
    limit: 25,
    // a few chosen voices first, unless the reader asked for everything or came for a particular writer or kind
    view: opts.view || (opts.writer || opts.who || opts.kind ? 'all' : pref('comm')),
    filtOpen: design() === 'c' && matchMedia('(min-width: 900px)').matches,
  };
  const title = opts.title || fmtRanges(ranges);
  // how many verses an entry or the selection covers ("8:1–8:999" is the whole chapter)
  const span = (s, e) => (e[0] - s[0]) * 30 + Math.min(e[1], 40) - Math.min(s[1], 40) + 1;
  const width = (e) => span(e.s, e.e);
  const selWidth = ranges.reduce((n, r) => n + span(r.start, r.end), 0);
  const broad = (e) => width(e) > Math.max(20, selWidth * 4 + 5);
  const lead = pref('lead');
  const LEAD_NAME = { homily: 'Homilies', mystics: 'The mystics', fathers: 'The Fathers' };
  const leads = (e) => (lead === 'homily' ? e.k === 'homily' : lead === 'mystics' ? whoMatch.mystics(A[e.a]) : lead === 'fathers' ? whoMatch.fathers(A[e.a]) : false);
  let shownEntries = [];

  // ---- a few chosen voices: on these verses, plainly about them, from different writers and ages ----
  const tri = (t) => { const w = t.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((x) => x.length > 2); const g = []; for (let i = 0; i + 2 < w.length; i++) g.push(w.slice(i, i + 3).join(' ')); return g; };
  const grams = new Set(verseTexts.flatMap(tri));
  const OBJ = /^(\W*)(Obj(ection)?\.?\s*\d|Reply\s+Obj|On the contrary|I answer that)/i;
  function chosen(n = 5) {
    const scored = [];
    for (const e of visible()) {
      const a = A[e.a];
      if (a.tradition === 'scripture' || broad(e)) continue;
      const q = e.q.replace(/\s+/g, ' ');
      if (q.length < 180 || OBJ.test(q.trimStart().replace(/^[…\s.]+/, '')) || /\((objection|On the contrary)/i.test(e.t || '')) continue;
      const head = q.slice(0, 1500);
      const hits = new Set((head.match(/[A-Za-z']{4,}/g) || []).filter((w) => match(w)).map((w) => w.toLowerCase())).size;
      const quotes = tri(head).some((g) => grams.has(g));
      if (!quotes && hits < 2) continue; // a word in passing is not enough
      const score = (e.b ? 3 : 0) + (leads(e) ? 3 : 0) + (quotes ? 3 : 0) + Math.min(hits, 8) * 0.5
        + (a.roles.includes('doctor') ? 1.5 : a.roles.includes('saint') || a.roles.includes('blessed') ? 1 : 0) + (whoMatch.fathers(a) ? 1 : 0)
        + (width(e) <= selWidth + 3 ? 2 : 0) + (e.k === 'homily' ? 0.5 : 0) - (/catena/i.test(e.t || '') ? 1.5 : 0) - (e.k === 'summa' ? 1 : 0)
        - Math.abs(q.length - 900) / 1500 + entryQuality(q, grams);
      scored.push({ e, score });
    }
    scored.sort((x, y) => y.score - x.score);
    const used = new Set(), out = [];
    const ages = {};
    const age = (a) => (a.year == null ? 'x' : a.year <= FATHERS_UNTIL ? 'f' : a.year <= 1600 ? 'm' : 'n');
    for (const { e } of scored) {
      if (out.length >= n) break;
      const a = A[e.a];
      const who = whoMatch.douay(a) ? 'douay' : e.a; // Haydock repeats Challoner: one of the two
      if (used.has(who)) continue;
      if ((ages[age(a)] || 0) >= 3) continue; // not all from one age
      if (e.b && out.filter((x) => x.b).length >= 2) continue; // two Matins homilies at most
      used.add(who); ages[age(a)] = (ages[age(a)] || 0) + 1; out.push(e);
    }
    return out.sort((x, y) => (x.b ? -1 : 0) - (y.b ? -1 : 0) || leads(y) - leads(x) || (A[x.a].year ?? 9999) - (A[y.a].year ?? 9999));
  }

  function drawChosen() {
    const base = visible();
    const picks = chosen(selWidth > 12 ? 6 : 5);
    shownEntries = picks;
    const nWriters = new Set(base.map((e) => e.a)).size;
    el.innerHTML = `
      <div class="comm-top">
        <div>
          <h2 class="comm-title">${esc(title)}</h2>
          <div class="comm-sub">${esc(opts.subtitle || '')}${opts.subtitle ? ' · ' : ''}${picks.length ? `${plural(picks.length, 'voice')} chosen from ${plural(nWriters, 'writer')}` : ''}</div>
        </div>
        ${opts.onClose ? '<button class="btn icon ghost" data-close aria-label="Close commentary">✕</button>' : ''}
      </div>
      <div class="comm-head">
        ${passageTools(refString(ranges))}
        ${opts.showText && verseTexts.length ? `<div class="panel-text clamped" data-text>${esc(verseTexts.join(' '))}</div>` : ''}
      </div>
      <div class="comm-body chosen">
        ${picks.length ? `<p class="chosen-note">A few voices on these verses, from different ages of the Church. Read slowly; stay with what speaks to you.</p>
          ${picks.map((e, i) => `<section class="author">${authorHead(A[e.a])}${entryHtml(e, A[e.a], i, excerptOf(e, { match, refs, long: isLong(e) }), { book: ranges[0].book })}</section>`).join('')}`
          : `<p class="empty">${entries.length ? 'Nothing here speaks of these verses closely. See everything below.' : (navigator.onLine ? 'No commentary has been collected for this passage yet.' : 'You’re offline, and the commentary on this passage hasn’t been saved on this device yet.')}</p>`}
        ${base.length > picks.length ? `<p class="see-all"><button class="btn" data-view="all">See everything: ${plural(base.length, 'excerpt')} from ${plural(nWriters, 'writer')}, with filters</button></p>` : ''}
        ${xrefs.length ? `<details class="xrefs" ${state.xrefsOpen ? 'open' : ''}><summary>Related passages <span class="n">${xrefs.length}</span></summary>
          <ul>${xrefs.map((x, i) => `<li><button class="xref" data-xref="${i}">${esc(fmtRange(x.range))}</button><div class="xref-text" hidden></div></li>`).join('')}</ul></details>` : ''}
      </div>`;
  }

  function visible() {
    return entries.filter((e) => A[e.a] && (state.others || DEFAULT_TRADITIONS.has(A[e.a].tradition)));
  }

  function draw() {
    if (state.view === 'chosen') return drawChosen();
    const base = visible();
    const byWho = base.filter((e) => whoMatch[state.who](A[e.a]));
    const byKind = byWho.filter((e) => state.kind === 'all' || e.k === state.kind);
    const shown = byKind.filter((e) => state.writer === 'all' || e.a === state.writer);
    // each count says how many the button would show, with the other filters as they are
    const byWriter = (e) => state.writer === 'all' || e.a === state.writer;
    const kindCount = (k) => byWho.filter((e) => (k === 'all' || e.k === k) && byWriter(e)).length;
    const whoCount = (w) => base.filter((e) => whoMatch[w](A[e.a]) && (state.kind === 'all' || e.k === state.kind) && byWriter(e)).length;
    const hiddenOthers = entries.length - base.length;

    // writers available under the current Type/From filters
    const writers = new Map();
    for (const e of byKind) writers.set(e.a, (writers.get(e.a) || 0) + 1);
    const writerOpts = [...writers].sort(([x], [y]) => (A[x].year ?? 9999) - (A[y].year ?? 9999) || A[x].name.localeCompare(A[y].name));
    if (state.writer !== 'all' && !writers.has(state.writer)) state.writer = 'all';

    // Homilies the Church appoints at Matins come first; Scripture cross-quotations last
    // …and writing on a whole section (a prologue, a sermon on ten chapters) after what is on these verses
    // …and what the mode brings to the top (homilies, the mystics, the Fathers) before everyone else
    // (in "oldest first", the Matins homilies keep their place by date; what the mode brings to the top still leads,
    // as the note above the list says)
    const rank = (e) => (A[e.a].tradition === 'scripture' ? 2 : broad(e) ? 1 : state.sort !== 'date' && e.b ? -1 : leads(e) ? -0.5 : 0);
    const byDate = (x, y) => rank(x) - rank(y) || (A[x.a].year ?? 9999) - (A[y.a].year ?? 9999) || A[x.a].name.localeCompare(A[y.a].name) || x.s[0] - y.s[0] || x.s[1] - y.s[1];
    const ordered = [...shown].sort(state.sort === 'focus' ? (x, y) => leads(y) - leads(x) || width(x) - width(y) || x.q.length - y.q.length || byDate(x, y) : byDate);
    const nLead = lead !== 'none' ? shown.filter(leads).length : 0;
    shownEntries = ordered.slice(0, state.limit);

    // group consecutive entries by author (chronological view groups; focused view rarely repeats)
    const blocks = [];
    for (const e of shownEntries) {
      const last = blocks[blocks.length - 1];
      const wide = state.sort === 'date' && broad(e) && A[e.a].tradition !== 'scripture';
      if (last && last.a === e.a && last.wide === wide) last.list.push(e); else blocks.push({ a: e.a, list: [e], wide });
    }
    const firstWide = blocks.findIndex((b) => b.wide);

    el.innerHTML = `
      <div class="comm-top">
        <div>
          <h2 class="comm-title">${esc(title)}</h2>
          <div class="comm-sub">${esc(opts.subtitle || '')}${opts.subtitle ? ' · ' : ''}${plural(base.length, 'excerpt')} from ${plural(new Set(base.map((e) => e.a)).size, 'writer')}</div>
        </div>
        ${opts.onClose ? '<button class="btn icon ghost" data-close aria-label="Close commentary">✕</button>' : ''}
      </div>
      <div class="comm-head">
        ${passageTools(refString(ranges))}
        ${opts.showText && verseTexts.length ? `<div class="panel-text clamped" data-text>${esc(verseTexts.join(' '))}</div>` : ''}
        ${xrefs.length ? `<details class="xrefs" ${state.xrefsOpen ? 'open' : ''}><summary>Related passages <span class="n">${xrefs.length}</span></summary>
          <ul>${xrefs.map((x, i) => `<li><button class="xref" data-xref="${i}" title="${x.src === 'o' ? 'Cross-reference (OpenBible.info)' : 'Cited in Haydock / Challoner'}">${esc(fmtRange(x.range))}</button><div class="xref-text" hidden></div></li>`).join('')}</ul></details>` : ''}
        ${design() === 'a' ? '' : `<details class="filt-wrap" ${state.filtOpen ? 'open' : ''}><summary>Filter and sort <span class="muted small">${esc(([state.kind !== 'all' ? state.kind : '', state.who !== 'all' ? state.who : '', state.writer !== 'all' ? A[state.writer]?.name : ''].filter(Boolean).join(' · ') || 'everything') + (state.sort === 'focus' ? ', most focused first' : ', oldest first'))}</span></summary>`}
        ${filterRows(state, kindCount, whoCount, hiddenOthers)}
        <div class="sort-row">
          <label>Writer <select data-writer><option value="all">All writers (${writers.size})</option>${writerOpts.map(([id, n]) => `<option value="${esc(id)}" ${state.writer === id ? 'selected' : ''}>${esc(A[id].name)} (${n})</option>`).join('')}</select></label>
          <label>Order <select data-sort><option value="date" ${state.sort === 'date' ? 'selected' : ''}>Oldest first</option><option value="focus" ${state.sort === 'focus' ? 'selected' : ''}>Most focused</option></select></label>
        </div>
        ${design() === 'a' ? '' : '</details>'}
      </div>
      <div class="comm-body">
        ${pref('comm') === 'chosen' ? '<p class="lead-note"><button class="linklike" data-view="chosen">← Back to a few chosen voices</button></p>' : ''}
        ${nLead ? `<p class="lead-note">${esc(LEAD_NAME[lead])} first (${nLead}), then everyone in order. <a href="#/settings">Change</a></p>` : ''}
        ${blocks.length ? blocks.map((b, i) => `${i === firstWide ? '<h3 class="wider-head">On the wider passage <span class="muted small">These speak of a whole section or book, not of these verses especially.</span></h3>' : ''}<section class="author">${authorHead(A[b.a])}${b.list.map((e) => entryHtml(e, A[e.a], shownEntries.indexOf(e), excerptOf(e, { match, refs, long: isLong(e) }), { book: ranges[0].book })).join('')}</section>`).join('') : `<p class="empty">${entries.length ? 'Nothing matches these filters.' : (navigator.onLine ? 'No commentary has been collected for this passage yet.' : 'You’re offline, and the commentary on this passage hasn’t been saved on this device yet. It will be kept once you open it while online.')}</p>`}
        ${ordered.length > shownEntries.length ? `<p><button class="btn" data-more-entries>Show ${Math.min(50, ordered.length - shownEntries.length)} more (${ordered.length - shownEntries.length} remaining)</button></p>` : ''}
      </div>`;
  }

  // the panel's element lives on between passages: one toggle listener, for the current passage
  if (el._onToggle) el.removeEventListener('toggle', el._onToggle, true);
  el._onToggle = (ev) => { if (ev.target.matches?.('.xrefs')) state.xrefsOpen = ev.target.open; if (ev.target.matches?.('.filt-wrap')) state.filtOpen = ev.target.open; };
  el.addEventListener('toggle', el._onToggle, true);
  el.onclick = async (ev) => {
    const t = ev.target.closest('button, input, [data-text]');
    if (!t) return;
    if (t.dataset.xref != null) {
      const box = t.nextElementSibling;
      if (!box.hidden) { box.hidden = true; return; }
      const x = xrefs[+t.dataset.xref];
      if (!box.dataset.loaded) {
        const vs = await passageVerses(x.range);
        const text = vs.map((v) => v.text).join(' ');
        box.innerHTML = `${esc(text.length > 420 ? `${text.slice(0, 420).replace(/\s+\S*$/, '')}…` : text)} <a href="#/passage/${encodeURIComponent(refString([x.range]))}?ps=modern">Open</a>`;
        box.dataset.loaded = '1';
      }
      box.hidden = false;
      return;
    }
    if (t.dataset.view) { state.view = t.dataset.view; state.limit = 25; draw(); el.scrollTop = 0; el.closest('#panel-inner')?.scrollTo?.(0, 0); return; }
    if (t.dataset.kind) { state.kind = t.dataset.kind; state.limit = 25; draw(); }
    else if (t.dataset.who) { state.who = t.dataset.who; state.limit = 25; draw(); }
    else if (t.hasAttribute('data-others')) { state.others = t.checked; store('cc.others', t.checked ? '1' : '0'); draw(); }
    else if (t.hasAttribute('data-more-entries')) { state.limit += 50; draw(); }
    else if (t.hasAttribute('data-text')) t.classList.toggle('clamped');
    else if (t.dataset.full != null) {
      const e = shownEntries[+t.dataset.full];
      t.previousElementSibling.innerHTML = excerptOf(e, { match, long: isLong(e) }).full?.() ?? t.previousElementSibling.innerHTML;
      t.previousElementSibling.classList.remove('focused');
      t.remove();
    } else if (t.hasAttribute('data-close')) opts.onClose?.();
  };
  el.onchange = (ev) => {
    const t = ev.target;
    if (t.matches('[data-writer]')) { state.writer = t.value; state.limit = 25; draw(); }
    if (t.matches('[data-sort]')) { state.sort = t.value; store('cc.sort', t.value); draw(); }
  };
  draw();
}

/** Count Catholic-tradition commentary entries for ranges (for buttons) – uses lightweight spans. */
export const commentaryCount = (ranges) => countFor(ranges);

// ---- slide-over panel, driven by the ?c= parameter in the URL ----
const panel = () => document.getElementById('panel');
const scrim = () => document.getElementById('scrim');
let openRef = null;
let pushedByUs = false;
const pendingOpts = new Map();
let lastFocus = null;

/** Hash with a query parameter set (or removed when value is null). */
function hashWith(key, value) {
  const raw = location.hash.replace(/^#\/?/, '') || 'today';
  const [path, query = ''] = raw.split('?');
  const params = new URLSearchParams(query);
  if (value == null) params.delete(key); else params.set(key, value);
  const q = params.toString();
  return `#/${path}${q ? `?${q}` : ''}`;
}

/** Open the commentary panel for ranges (adds ?c=… to the URL; Back closes it). */
export function openPanel(ranges, opts = {}) {
  const ref = refString(ranges);
  pendingOpts.set(ref, opts);
  lastFocus = document.activeElement;
  if (openRef === ref) return;
  // already open on another verse: change it in place, so ✕ (Back) still closes the panel
  if (openRef) { history.replaceState(history.state, '', hashWith('c', ref)); syncPanel(ref); return; }
  pushedByUs = true;
  location.hash = hashWith('c', ref);
}

export function closePanel() {
  if (!openRef) return;
  if (pushedByUs) { pushedByUs = false; history.back(); }
  else { history.replaceState(history.state, '', hashWith('c', null)); syncPanel(null); }
}

/** Called by the router on every navigation with the current ?c= value. */
export function syncPanel(ref) {
  const p = panel();
  if (!ref) {
    if (!openRef) return;
    openRef = null;
    pushedByUs = false;
    p.classList.remove('open');
    document.body.classList.remove('panel-open');
    p.setAttribute('aria-hidden', 'true');
    scrim().hidden = true;
    document.body.style.overflow = '';
    document.getElementById('view').inert = false;
    lastFocus?.focus?.({ preventScroll: true });
    return;
  }
  if (ref === openRef) return;
  const ranges = parseReference(ref);
  if (!ranges.length) return;
  openRef = ref;
  p.classList.add('open');
  document.body.classList.add('panel-open');
  p.setAttribute('aria-hidden', 'false');
  scrim().hidden = false;
  document.body.style.overflow = 'hidden';
  // on a phone or tablet the panel covers the page: keep the keyboard inside it
  const covers = matchMedia('(max-width: 999px)').matches;
  document.getElementById('view').inert = covers;
  // where it covers the page it is a dialog; beside the page on a wide screen it is not modal
  p.setAttribute('aria-modal', String(covers));
  const inner = document.getElementById('panel-inner');
  inner.scrollTop = 0;
  const opts = pendingOpts.get(ref) || {};
  renderCommentary(inner, ranges, { showText: true, ...opts, onClose: closePanel })
    .then(() => inner.focus({ preventScroll: true }))
    .catch((err) => {
      console.error(err);
      if (openRef !== ref) return;
      inner.innerHTML = `<div class="comm-head"><button class="close" aria-label="Close" data-close>✕</button></div><p class="empty">${navigator.onLine ? 'The commentary could not be loaded. Close this and try again.' : 'You’re offline, and the commentary on this passage hasn’t been saved on this device yet.'}</p>`;
      inner.querySelector('[data-close]').onclick = closePanel;
    });
}

export const panelIsOpen = () => !!openRef;

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openRef) closePanel(); });
document.addEventListener('click', (e) => { if (e.target.id === 'scrim') closePanel(); });
