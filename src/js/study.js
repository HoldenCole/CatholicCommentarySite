// Personal study tools, kept in this browser (localStorage): saved excerpts, bookmarked passages,
// notes on passages; copy-with-citation; footnote / bibliography citations (cite.js); the "My Study" page with export / import.
import { citation, citeHtml, citePlain } from './cite.js';
import { authors } from './data.js';
import { esc, store, paragraphs } from './util.js';
import { parseReference } from '../lib/reference.js';
import { fmtRanges } from './format.js';

const KEY = 'cc.study';
const empty = () => ({ excerpts: [], passages: [], notes: {} });

export function load() {
  try { return { ...empty(), ...JSON.parse(store(KEY) || '{}') }; } catch { return empty(); }
}
function save(data) { store(KEY, JSON.stringify(data)); updateBadge(); }

const label = (ref) => { const r = parseReference(ref); return r.length ? fmtRanges(r) : ref; };
const panelLink = (ref) => `#/passage/${encodeURIComponent(ref)}?ps=modern`;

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
  return `<div class="study-tools" data-ref="${esc(ref)}">
    <button class="act" data-bookmark aria-pressed="${marked}">${marked ? '★ Bookmarked' : '☆ Bookmark'}</button>
    <button class="act" data-note-toggle aria-expanded="${!!note}">✎ ${note ? 'My note' : 'Add a note'}</button>
    <button class="act desk-only" data-print>⎙ Print</button>
    <textarea class="note-box" data-note placeholder="Your notes on this passage — saved in this browser" ${note ? '' : 'hidden'}>${esc(note)}</textarea>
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
  return { author, source, on: ref ? label(ref) : on, text, url: entry.dataset.url || '', ref };
}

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
  const btn = ev.target.closest('[data-star], [data-copy], [data-cite], [data-homily], [data-cite-copy], [data-bookmark], [data-note-toggle], [data-print]');
  if (!btn) return;
  if (btn.hasAttribute('data-print')) { window.print(); return; }
  if (btn.hasAttribute('data-bookmark') || btn.hasAttribute('data-note-toggle')) {
    const box = btn.closest('.study-tools');
    const ref = box.dataset.ref;
    if (btn.hasAttribute('data-bookmark')) {
      const on = toggleBookmark(ref);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? '★ Bookmarked' : '☆ Bookmark';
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
    const c = citation({ a: A[entry.dataset.a], t: entry.dataset.t, k: entry.dataset.k, u: entry.dataset.url, b: !!entry.dataset.b, on: x.on });
    const { addToHomily } = await import('./workbench.js');
    addToHomily({ text: x.text.replace(/^…\s*/, '').replace(/\s*Continue reading.*$/s, ''), who: x.author, cite: c.note, ref: x.on });
    btn.textContent = '✓ In homily';
    return;
  }
  if (btn.hasAttribute('data-cite')) {
    const open = entry.querySelector('.cite-box');
    if (open) { open.remove(); return; }
    const A = await authors();
    const c = citation({ a: A[entry.dataset.a], t: entry.dataset.t, k: entry.dataset.k, u: entry.dataset.url, b: !!entry.dataset.b, on: x.on });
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
document.addEventListener('input', (ev) => {
  const ta = ev.target.closest('[data-note]');
  if (!ta) return;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => {
    setNote(ta.closest('.study-tools').dataset.ref, ta.value);
    const t = ta.closest('.study-tools').querySelector('[data-note-toggle]');
    if (t) t.textContent = `✎ ${ta.value.trim() ? 'My note' : 'Add a note'}`;
  }, 400);
});

export function updateBadge() {
  const d = load();
  const n = d.excerpts.length + d.passages.length + Object.keys(d.notes).length;
  const el = document.getElementById('study-count');
  if (el) { el.textContent = n || ''; el.hidden = !n; }
}

// ---------------------------------------------------------------- My Study page
export function renderStudy(view) {
  view.classList.add('wide');
  const d = load();
  const notes = Object.entries(d.notes).sort((a, b) => b[1].updated - a[1].updated);
  view.innerHTML = `
    <div class="chapter-head"><h1 class="page-title">My Study</h1>
      <div class="jump"><button class="btn" data-export>Export</button><label class="btn">Import<input type="file" accept="application/json" data-import hidden></label><button class="btn desk-only" data-print>Print</button></div></div>
    <p class="hint">Saved in this browser only. Use Export to keep a copy or move it to another device.</p>

    <h2 class="subhead">Bookmarked passages <span class="muted">(${d.passages.length})</span></h2>
    ${d.passages.length ? `<div class="topic-grid">${d.passages.map((p) => `<a class="topic-card" href="${panelLink(p.ref)}"><span class="topic-title">${esc(label(p.ref))}</span>${d.notes[p.ref] ? `<span class="topic-sum">${esc(d.notes[p.ref].text)}</span>` : ''}</a>`).join('')}</div>` : '<p class="muted">Use ☆ Bookmark in any commentary view.</p>'}

    <h2 class="subhead">My notes <span class="muted">(${notes.length})</span></h2>
    ${notes.length ? notes.map(([ref, n]) => `<div class="note-card"><a href="${panelLink(ref)}" class="sc-ref">${esc(label(ref))}</a><div class="study-tools" data-ref="${esc(ref)}"><textarea class="note-box" data-note>${esc(n.text)}</textarea></div></div>`).join('') : '<p class="muted">Use ✎ Add a note in any commentary view.</p>'}

    <h2 class="subhead">Saved excerpts <span class="muted">(${d.excerpts.length})</span></h2>
    ${d.excerpts.length ? d.excerpts.map((x) => `<section class="author">
      <div class="author-head"><span class="author-name">${esc(x.author)}</span>${x.on ? `<span class="author-year">on ${x.ref ? `<a href="${panelLink(x.ref)}">${esc(x.on)}</a>` : esc(x.on)}</span>` : ''}</div>
      <div class="entry" data-url="${esc(x.url)}" data-ref="${esc(x.ref)}"><div class="entry-meta">${x.source ? `<span>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.source)} ↗</a>` : esc(x.source)}</span>` : ''}</div>
        <div class="quote">${paragraphs(x.text)}</div>
        <div class="entry-actions"><button class="act" data-star="${esc(x.key)}" aria-pressed="true">★ Saved</button><button class="act" data-copy>Copy</button></div></div>
    </section>`).join('') : '<p class="muted">Use ☆ Save on any excerpt.</p>'}`;

  view.querySelector('[data-export]').onclick = () => {
    const blob = new Blob([JSON.stringify(load(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `glossa-study-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  view.querySelector('[data-import]').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const incoming = JSON.parse(await file.text());
      const d2 = load();
      for (const x of incoming.excerpts || []) if (!d2.excerpts.some((y) => y.key === x.key)) d2.excerpts.push(x);
      for (const p of incoming.passages || []) if (!d2.passages.some((y) => y.ref === p.ref)) d2.passages.push(p);
      for (const [ref, n] of Object.entries(incoming.notes || {})) if (!d2.notes[ref] || d2.notes[ref].updated < n.updated) d2.notes[ref] = n;
      save(d2);
      renderStudy(view);
    } catch {
      alert('That file could not be read as a study export.');
    }
  };
}

updateBadge();
