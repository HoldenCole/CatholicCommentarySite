// Personal study tools, kept in this browser (localStorage): saved excerpts, bookmarked passages,
// notes on passages; copy-with-citation; footnote / bibliography citations (cite.js); the "My Study" page with export / import.
import { citation, citeHtml, citePlain } from './cite.js';
import { backupHtml, wireBackup } from './backup.js';
import { authors, passageVerses } from './data.js';
import { esc, store, paragraphs } from './util.js';
import { parseReference } from '../lib/reference.js';
import { fmtRanges } from './format.js';
import { studyStartHtml, studyContinueHtml, wireStudyStart } from './paths.js';

const KEY = 'cc.study';
const empty = () => ({ excerpts: [], passages: [], notes: {}, highlights: {} });
export const HL_COLORS = [['gold', 'Gold'], ['green', 'Green'], ['blue', 'Blue'], ['rose', 'Rose']];

/** Only well-formed pieces are kept, whatever an older version or a restored file left behind */
function clean(raw) {
  const d = empty();
  if (!raw || typeof raw !== 'object') return d;
  const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str = (x) => typeof x === 'string';
  if (Array.isArray(raw.excerpts)) d.excerpts = raw.excerpts.filter((x) => obj(x) && str(x.key));
  if (Array.isArray(raw.passages)) d.passages = raw.passages.filter((x) => obj(x) && str(x.ref));
  if (obj(raw.notes)) for (const [k, n] of Object.entries(raw.notes)) if (obj(n) && str(n.text)) d.notes[k] = n;
  if (obj(raw.highlights)) {
    d.highlights = {};
    for (const [k, h] of Object.entries(raw.highlights)) {
      if (!obj(h) || !HL_COLORS.some(([c]) => c === h.color)) continue;
      d.highlights[k] = { ...h, tags: Array.isArray(h.tags) ? h.tags.filter(str) : [] };
    }
  }
  for (const [k, v] of Object.entries(raw)) if (!(k in d)) d[k] = v;
  return d;
}
export function load() {
  try { return clean(JSON.parse(store(KEY) || '{}')); } catch { return empty(); }
}
function save(data) { store(KEY, JSON.stringify(data)); updateBadge(); }
/** Add another device's study to this one: nothing is deleted; the newer note or highlight wins */
export function mergeStudy(raw) {
  const incoming = clean(raw);
  const d2 = load();
  for (const x of incoming.excerpts || []) if (!d2.excerpts.some((y) => y.key === x.key)) d2.excerpts.push(x);
  for (const p of incoming.passages || []) if (!d2.passages.some((y) => y.ref === p.ref)) d2.passages.push(p);
  for (const [ref, n] of Object.entries(incoming.notes || {})) if (!d2.notes[ref] || (d2.notes[ref].updated || 0) < (n.updated || 0)) d2.notes[ref] = n;
  d2.highlights ||= {};
  for (const [ref, h] of Object.entries(incoming.highlights || {})) if (!d2.highlights[ref] || (d2.highlights[ref].at || 0) < (h.at || 0)) d2.highlights[ref] = h;
  save(d2);
}

const label = (ref) => { const r = parseReference(ref); return r.length ? fmtRanges(r) : ref; };
const panelLink = (ref) => `#/passage/${encodeURIComponent(ref)}?ps=modern`;

// ---------------------------------------------------------------- highlights (a colour and tags on a passage)
export const highlightOf = (ref) => load().highlights[ref] || null;
export function setHighlight(ref, color) {
  const d = load();
  if (!color) delete d.highlights[ref];
  else d.highlights[ref] = { ...(d.highlights[ref] || { tags: [] }), color, at: Date.now() };
  save(d);
  document.dispatchEvent(new CustomEvent('study:highlights'));
}
export function setTags(ref, tags) {
  const d = load();
  if (!d.highlights[ref]) d.highlights[ref] = { color: 'gold', tags: [], at: Date.now() };
  d.highlights[ref].tags = tags;
  save(d);
}
/** The highlight colour of each verse of a chapter: canon maps the chapter's verse numbers to canonical [c, v] */
export function chapterHighlights(book, canon) {
  const out = {};
  for (const [ref, h] of Object.entries(load().highlights)) {
    for (const r of parseReference(ref)) {
      if (r.book !== book) continue;
      for (const [v, cv] of Object.entries(canon)) {
        if (!cv) continue;
        // ×10000: the Song of the Three is numbered from 3:1001
        const k = cv[0] * 10000 + cv[1];
        if (k >= r.start[0] * 10000 + r.start[1] && k <= r.end[0] * 10000 + Math.min(r.end[1], 9999)) out[v] = h.color;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- passages & notes
export const isBookmarked = (ref) => load().passages.some((p) => p.ref === ref);
export function toggleBookmark(ref) {
  const d = load();
  const i = d.passages.findIndex((p) => p.ref === ref);
  if (i >= 0) d.passages.splice(i, 1); else d.passages.unshift({ ref, added: Date.now() });
  save(d);
  return i < 0;
}
export const noteFor = (ref) => load().notes[ref]?.text || '';
export function setNote(ref, text) {
  const d = load();
  if (text.trim()) d.notes[ref] = { text, updated: Date.now() }; else delete d.notes[ref];
  save(d);
}

/** Bookmark + note controls for a passage (used in the commentary panel and passage pages). */
export function passageTools(ref) {
  const note = noteFor(ref);
  const marked = isBookmarked(ref);
  const hl = highlightOf(ref);
  return `<div class="study-tools" data-ref="${esc(ref)}">
    <button class="act" data-bookmark aria-pressed="${marked}">${marked ? '★ Saved' : '☆ Save passage'}</button>
    <button class="act" data-note-toggle aria-expanded="${!!note}">✎ ${note ? 'My note' : 'Add a note'}</button>
    <button class="act desk-only" data-study-print>⎙ Print</button>
    <span class="hl-pick" role="group" aria-label="Highlight">${HL_COLORS.map(([c, l]) => `<button class="hl-dot hl-${c}" data-hl="${c}" aria-pressed="${hl?.color === c}" title="Highlight ${l.toLowerCase()}" aria-label="Highlight ${l.toLowerCase()}"></button>`).join('')}${hl ? '<button class="hl-off" data-hl="" title="Remove the highlight" aria-label="Remove the highlight">✕</button>' : ''}</span>
    ${hl ? `<input class="hl-tags" data-tags value="${esc((hl.tags || []).join(', '))}" placeholder="Tags: grace, Advent homily…" aria-label="Tags for this passage">` : ''}
    <textarea class="note-box" data-note placeholder="Your notes on this passage — saved in this browser" ${note ? '' : 'hidden'}>${esc(note)}</textarea><span class="note-saved muted small" aria-live="polite"></span>
  </div>`;
}

// ---------------------------------------------------------------- excerpts
export const isSaved = (key) => load().excerpts.some((x) => x.key === key);

function excerptFromDom(entry) {
  const author = entry.closest('.author')?.querySelector('.author-name')?.textContent?.trim() || '';
  const meta = entry.querySelector('.entry-meta');
  const source = meta?.querySelector('a[href^="http"]')?.textContent?.replace(/\s*↗$/, '').trim() || '';
  const on = [...(meta?.querySelectorAll('span') || [])].find((s) => s.textContent.trim().startsWith('on '))?.textContent.trim().slice(3) || '';
  const text = entry.querySelector('.quote')?.innerText.trim() || '';
  const ref = entry.dataset.ref || '';
  // what a citation needs, kept with the saved excerpt so it can be cited from My Study too
  const cite = { a: entry.dataset.a || '', t: entry.dataset.t || '', k: entry.dataset.k || '', b: entry.dataset.b || '' };
  return { author, source, on: ref ? label(ref) : on, text, url: entry.dataset.url || '', ref, cite };
}
/** The writer of an excerpt, by id, or (for one saved before ids were kept) by name */
const writerOf = (A, entry, name) => A[entry.dataset.a] || Object.values(A).find((w) => w.name === name);

function citationText(x) {
  return `“${x.text.replace(/^…\s*/, '').replace(/\s*…$/, '')}”\n— ${x.author}${x.source ? `, ${x.source}` : ''}${x.on ? ` (on ${x.on})` : ''}`;
}

async function copy(text, btn) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select();
    try { document.execCommand('copy'); } catch { /* ignore */ }
    ta.remove();
  }
  const old = btn.textContent;
  btn.textContent = '✓ Copied';
  setTimeout(() => { btn.textContent = old; }, 1400);
}

// one delegated handler for every page
document.addEventListener('click', async (ev) => {
  const hlb = ev.target.closest('[data-hl]');
  if (hlb) {
    const box = hlb.closest('.study-tools');
    const ref = box.dataset.ref;
    setHighlight(ref, hlb.dataset.hl);
    box.outerHTML = passageTools(ref);
    return;
  }
  const btn = ev.target.closest('[data-star], [data-copy], [data-cite], [data-homily], [data-cite-copy], [data-bookmark], [data-note-toggle], [data-study-print]');
  if (!btn) return;
  if (btn.hasAttribute('data-study-print')) { window.print(); return; }
  if (btn.hasAttribute('data-bookmark') || btn.hasAttribute('data-note-toggle')) {
    const box = btn.closest('.study-tools');
    const ref = box.dataset.ref;
    if (btn.hasAttribute('data-bookmark')) {
      const on = toggleBookmark(ref);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? '★ Saved' : '☆ Save passage';
    } else {
      const ta = box.querySelector('[data-note]');
      ta.hidden = !ta.hidden;
      if (!ta.hidden) ta.focus();
    }
    return;
  }
  const entry = btn.closest('.entry');
  if (!entry) return;
  const x = excerptFromDom(entry);
  if (btn.hasAttribute('data-copy')) { copy(citationText(x), btn); return; }
  if (btn.hasAttribute('data-cite-copy')) { copy(citePlain(btn.closest('.cite-row').querySelector('.cite-text').dataset.plain), btn); return; }
  if (btn.hasAttribute('data-homily')) {
    const A = await authors();
    const c = citation({ a: writerOf(A, entry, x.author), t: entry.dataset.t, k: entry.dataset.k, u: entry.dataset.url, b: !!entry.dataset.b, on: x.on });
    const { addToHomily } = await import('./workbench.js');
    addToHomily({ text: x.text.replace(/^…\s*/, '').replace(/\s*Continue reading.*$/s, ''), who: x.author, cite: c.note, ref: x.on });
    btn.textContent = '✓ In homily';
    return;
  }
  if (btn.hasAttribute('data-cite')) {
    const open = entry.querySelector('.cite-box');
    if (open) { open.remove(); return; }
    const A = await authors();
    const c = citation({ a: writerOf(A, entry, x.author), t: entry.dataset.t || x.source, k: entry.dataset.k, u: entry.dataset.url, b: !!entry.dataset.b, on: x.on });
    const row = (label, text) => `<div class="cite-row"><span class="cite-label">${label}</span><span class="cite-text" data-plain="${esc(text)}">${citeHtml(text, esc)}</span><button class="act" data-cite-copy>Copy</button></div>`;
    btn.closest('.entry-actions').insertAdjacentHTML('afterend', `<div class="cite-box">${row('Footnote', c.note)}${row('Bibliography', c.bib)}<p class="muted small">Chicago style. ${c.verified ? 'The printed edition this translation comes from is named; add the page from the printed volume.' : c.unverified ? '<strong>The database does not name this translation’s printed edition</strong>, so it is cited online; for a paper, find the passage in a printed edition.' : 'Online sources are cited with today’s date.'}</p></div>`);
    return;
  }
  const key = btn.dataset.star;
  const d = load();
  const i = d.excerpts.findIndex((e) => e.key === key);
  if (i >= 0) d.excerpts.splice(i, 1); else d.excerpts.unshift({ key, ...x, added: Date.now() });
  save(d);
  btn.setAttribute('aria-pressed', String(i < 0));
  btn.textContent = i < 0 ? '★ Saved' : '☆ Save';
});

let noteTimer;
document.addEventListener('change', (ev) => {
  const t = ev.target.closest('.study-tools [data-tags]');
  if (!t) return;
  setTags(t.closest('.study-tools').dataset.ref, t.value.split(',').map((x) => x.trim()).filter(Boolean));
});
document.addEventListener('input', (ev) => {
  const ta = ev.target.closest('.study-tools [data-note]');
  if (!ta) return;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => {
    setNote(ta.closest('.study-tools').dataset.ref, ta.value);
    const t = ta.closest('.study-tools').querySelector('[data-note-toggle]');
    if (t) t.textContent = `✎ ${ta.value.trim() ? 'My note' : 'Add a note'}`;
    // notes save as they are typed: say so, so no one goes looking for a Save button
    const ok = ta.closest('.study-tools').querySelector('.note-saved');
    if (ok) ok.textContent = '✓ Saved automatically';
  }, 400);
});

export function updateBadge() {
  const d = load();
  const n = d.excerpts.length + d.passages.length + Object.keys(d.notes).length + Object.keys(d.highlights || {}).length;
  const el = document.getElementById('study-count');
  if (el) { el.textContent = n || ''; el.hidden = !n; }
}

// ---------------------------------------------------------------- My Study page
const storeKeys = (prefix) => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(prefix)) out.push(k); } } catch { /* none */ } return out; };
const dayName = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' });

/** The prayer journal (written on My daily reading and in "Pray with the Gospel"), newest first */
function journalHtml() {
  const days = storeKeys('cc.daily.note.').map((k) => [k.slice(14), store(k)]).filter(([d, t]) => /^\d{4}-\d\d-\d\d$/.test(d) && t && t.trim()).sort((a, b) => b[0].localeCompare(a[0]));
  return `<h2 class="subhead" id="st-journal">My journal <span class="muted">(${days.length})</span></h2>
    ${days.length ? `<ul class="st-journal">${days.map(([d, t]) => `<li><a href="#/daily?date=${d}">${esc(dayName(d))}</a><div class="st-jtext">${paragraphs(t)}</div></li>`).join('')}</ul>` : '<p class="muted">What you write on My daily reading, or after praying with the Gospel, is kept here day by day.</p>'}`;
}

/** Homily outlines, one per day: open one to go on with it or reuse it */
function outlinesHtml() {
  const list = storeKeys('cc.wb.').filter((k) => k !== 'cc.wb.current').map((k) => {
    const [form, date] = k.slice(6).split('.');
    let doc = null; try { doc = JSON.parse(store(k) || 'null'); } catch { /* skip */ }
    return doc && (doc.title || doc.blocks?.length) && /^\d{4}-\d\d-\d\d$/.test(date || '') ? { key: k.slice(6), form, date, doc } : null;
  }).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date));
  return `<h2 class="subhead" id="st-outlines">Homily outlines <span class="muted">(${list.length})</span></h2>
    ${list.length ? `<ul class="st-outlines">${list.map((o) => `<li><a href="#/workbench?form=${o.form}&date=${o.date}">${esc(o.doc.title || 'Untitled')}</a> <span class="muted small">${esc(dayName(o.date))}${o.form === 'ef' ? ' · 1962' : ''} · ${o.doc.blocks?.length || 0} parts</span> <button class="linklike small" data-del-outline="${esc(o.key)}" aria-label="Delete this outline">Delete</button></li>`).join('')}</ul>` : '<p class="muted">Outlines made in Homily preparation are listed here.</p>'}`;
}

export function renderStudy(view) {
  view.classList.add('wide');
  const d = load();
  const notes = Object.entries(d.notes).sort((a, b) => b[1].updated - a[1].updated);
  const hls = Object.entries(d.highlights || {}).sort((a, b) => b[1].at - a[1].at);
  const tags = [...new Set(hls.flatMap(([, h]) => h.tags || []))].sort();
  view.innerHTML = `
    <div class="chapter-head"><h1 class="page-title">My Study</h1>
      <div class="jump"><button class="btn desk-only" data-study-print>Print</button></div></div>
    ${studyContinueHtml()}
    ${hls.length || d.passages.length || notes.length || d.excerpts.length ? '' : '<p class="muted st-empty">As you read, what you highlight, note and save gathers here: tap a verse in the Bible, or ☆ Save under any excerpt.</p>'}
<div class="st-mine${hls.length || d.passages.length || notes.length || d.excerpts.length ? '' : ' is-empty'}">
    <h2 class="subhead">Highlights <span class="muted">(${hls.length})</span></h2>
    ${tags.length ? `<div class="chips hl-filter">${['', ...tags].map((t) => `<button class="chip" data-tagf="${esc(t)}" aria-pressed="${t === ''}">${t ? esc(t) : 'All'}${t ? `<span class="n">${hls.filter(([, h]) => (h.tags || []).includes(t)).length}</span>` : ''}</button>`).join('')}</div>` : ''}
    ${hls.length ? `<ul class="hl-list">${hls.map(([ref, h]) => `<li data-tagset="${esc((h.tags || []).join('|'))}"><span class="hl-bar hl-${h.color}"></span><a href="${panelLink(ref)}">${esc(label(ref))}</a>${(h.tags || []).length ? ` <span class="muted small">${h.tags.map(esc).join(' · ')}</span>` : ''}<p class="hl-text" data-hltext="${esc(ref)}"></p></li>`).join('')}</ul>` : '<p class="muted">Tap a verse, then choose a colour under it. Add tags to gather passages by theme.</p>'}

    <h2 class="subhead">Saved passages <span class="muted">(${d.passages.length})</span></h2>
    ${d.passages.length ? `<div class="topic-grid">${d.passages.map((p) => `<a class="topic-card" href="${panelLink(p.ref)}"><span class="topic-title">${esc(label(p.ref))}</span>${d.notes[p.ref] ? `<span class="topic-sum">${esc(d.notes[p.ref].text)}</span>` : ''}</a>`).join('')}</div>` : '<p class="muted">Use ☆ Save passage above the commentary on any verse.</p>'}

    <h2 class="subhead">My notes <span class="muted">(${notes.length})</span></h2>
    ${notes.length ? notes.map(([ref, n]) => `<div class="note-card"><a href="${panelLink(ref)}" class="sc-ref">${esc(label(ref))}</a><div class="study-tools" data-ref="${esc(ref)}"><textarea class="note-box" data-note>${esc(n.text)}</textarea></div></div>`).join('') : '<p class="muted">Use ✎ Add a note in any commentary view.</p>'}

    <h2 class="subhead">Saved excerpts <span class="muted">(${d.excerpts.length})</span></h2>
    ${d.excerpts.length ? d.excerpts.map((x) => `<section class="author">
      <div class="author-head"><span class="author-name">${esc(x.author)}</span>${x.on ? `<span class="author-year">on ${x.ref ? `<a href="${panelLink(x.ref)}">${esc(x.on)}</a>` : esc(x.on)}</span>` : ''}</div>
      <div class="entry" data-url="${esc(x.url)}" data-ref="${esc(x.ref)}" data-a="${esc(x.cite?.a || '')}" data-t="${esc(x.cite?.t || '')}" data-k="${esc(x.cite?.k || '')}"${x.cite?.b ? ' data-b="1"' : ''}><div class="entry-meta">${x.source ? `<span>${/^https?:\/\//i.test(x.url || '') ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.source)} ↗</a>` : esc(x.source)}</span>` : ''}</div>
        <div class="quote">${paragraphs(x.text)}</div>
        <div class="entry-actions"><button class="act" data-star="${esc(x.key)}" aria-pressed="true">★ Saved</button><button class="act" data-copy>Copy</button><button class="act" data-cite>Cite</button></div></div>
    </section>`).join('') : '<p class="muted">Use ☆ Save on any excerpt.</p>'}
    ${d.excerpts.length ? `<p><button class="btn" data-bibliography>Copy a bibliography of all saved excerpts</button></p>` : ''}

</div>
    ${journalHtml()}
    ${outlinesHtml()}
    ${studyStartHtml()}
    <h2 class="subhead">Backup <span class="muted small">your notes, highlights, journal, study paths, homily outlines and settings</span></h2>
    ${backupHtml()}`;
  wireStudyStart(view);

  // the verses of each highlight, and the tag filter
  for (const el of view.querySelectorAll('[data-hltext]')) {
    Promise.all(parseReference(el.dataset.hltext).map((r) => passageVerses(r))).then((vs) => { const t = vs.flat().map((v) => v.text).join(' '); el.textContent = t.length > 260 ? `${t.slice(0, 260)}…` : t; }).catch(() => {});
  }
  view.querySelector('.hl-filter')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tagf]');
    if (!b) return;
    view.querySelectorAll('[data-tagf]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    view.querySelectorAll('[data-tagset]').forEach((li) => { li.hidden = b.dataset.tagf && !li.dataset.tagset.split('|').includes(b.dataset.tagf); });
  });
  view.querySelector('[data-bibliography]')?.addEventListener('click', async (e) => {
    const A = await authors();
    const bibs = [...new Set(load().excerpts.map((x) => {
      const w = A[x.cite?.a] || Object.values(A).find((a) => a.name === x.author);
      return w ? citation({ a: w, t: x.cite?.t || x.source, k: x.cite?.k, u: x.url, b: !!x.cite?.b, on: x.on }).bib : '';
    }).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    copy(bibs.map(citePlain).join('\n\n'), e.target);
  });
  view.querySelector('.st-outlines')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-del-outline]');
    if (!b || !confirm('Delete this homily outline?')) return;
    store(`cc.wb.${b.dataset.delOutline}`, '');
    b.closest('li').remove();
  });
  const tab = new URLSearchParams(location.hash.split('?')[1] || '').get('tab');
  if (tab) view.querySelector(`#st-${tab}`)?.scrollIntoView({ block: 'start' });
  wireBackup(view, (msg) => { renderStudy(view); const n = view.querySelector('.backup p'); if (n) n.textContent = msg; });
}

updateBadge();
