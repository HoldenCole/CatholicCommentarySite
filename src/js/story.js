// The Story of Salvation (#/story): the periods of the history the Bible tells, and the threads that run from one
// book to another (#/story/<thread>), with the places where the Fathers and saints themselves make the connection.
// Also the small "In the story" bar shown with a chapter or a reading.
import { ERAS, THREADS, THREAD_BY_ID, ERA_BY_ID } from '../lib/story.js';
import { parseReference, rangesOverlap } from '../lib/reference.js';
import { BOOK_BY_ID } from '../lib/books.js';
import { authors, getJSON, versesFor } from './data.js';
import { openPanel, commentaryCount } from './commentary.js';
import { fmtRanges, refString } from './format.js';
import { esc } from './util.js';

const parsed = new Map();
const P = (ref) => { if (!parsed.has(ref)) parsed.set(ref, parseReference(ref)); return parsed.get(ref); };
const overlaps = (a, b) => a.some((x) => b.some((y) => rangesOverlap(x, y)));
const links = () => getJSON('story/links.json').catch(() => ({ threads: {} }));
const bookOnly = (r) => ({ book: r.book, start: [1, 1], end: [999, 999] });

/** The period a passage belongs to: the books that tell it first, then the books read alongside */
export function eraOf(ranges) {
  for (const key of ['tell', 'alongside']) {
    for (const e of ERAS) {
      if (e[key].some((ref) => overlaps(P(ref).map((r) => (/\d/.test(ref) ? r : bookOnly(r))), ranges))) return { era: e, told: key === 'tell' };
    }
  }
  return null;
}

/** Threads with a step in these ranges: [{ thread, step }] */
export function threadsFor(ranges) {
  const out = [];
  for (const t of THREADS) {
    const i = t.steps.findIndex(([ref]) => overlaps(P(ref), ranges));
    if (i >= 0) out.push({ thread: t, step: i });
  }
  return out;
}

const eraNo = (e) => ERAS.indexOf(e) + 1;

/** A slim bar: the period, and the threads this passage belongs to */
export function storyBar(ranges) {
  const found = eraOf(ranges);
  const ths = threadsFor(ranges);
  if (!found && !ths.length) return '';
  return `<div class="story-bar"><span class="sb-label">In the story of salvation</span>
    ${found ? `<a class="sb-era" href="#/story?era=${found.era.id}" data-era-n="${eraNo(found.era)}"><b>${eraNo(found.era)}</b> ${esc(found.era.title)}${found.told ? '' : ' <span class="muted small">(read alongside)</span>'}</a>` : ''}
    ${ths.map(({ thread, step }) => `<a class="sb-thread" href="#/story/${thread.id}?step=${step}">↝ ${esc(thread.title)} <span class="muted small">${step + 1} of ${thread.steps.length}</span></a>`).join('')}
  </div>`;
}

export async function renderStory(view, args, params) {
  view.classList.add('wide');
  if (args[0]) return renderThread(view, THREAD_BY_ID[args[0]], +(params.get('step') ?? -1));
  const sel = ERA_BY_ID[params.get('era')] || null;
  const L = await links();
  view.innerHTML = `
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">The Story of Salvation</h1>
    <p class="lede">The Bible tells one story, from creation to the new Jerusalem. Follow it through its periods, and the threads that run from book to book: what was hidden in the Old Testament is revealed in the New, as St. Augustine said, and the Fathers trace the links themselves.</p>
    <h2 class="subhead">The periods</h2>
    <p class="hint">Choose a period for its story, the books that tell it and the books to read alongside. Dates are approximate.</p>
    <ol class="era-line">${ERAS.map((e, i) => `<li><a href="#/story?era=${e.id}" class="${sel === e ? 'on' : ''}" aria-current="${sel === e}"><b>${i + 1}</b><span>${esc(e.title)}</span><small>${esc(e.when)}</small></a></li>`).join('')}</ol>
    <div id="era-detail">${sel ? eraDetail(sel) : ''}</div>
    <h2 class="subhead">Threads through Scripture</h2>
    <p class="hint">Each thread follows one figure from book to book to its fulfilment in Christ and the Church, with what the Fathers say of each link.</p>
    <div class="thread-grid">${THREADS.map((t) => threadCard(t, (L.threads[t.id] || []).reduce((n, [, , l]) => n + l.length, 0))).join('')}</div>`;
  if (sel) view.querySelector('.era-line .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

function threadCard(t, n) {
  const books = [...new Set(t.steps.map(([ref]) => P(ref)[0]?.book))].map((b) => BOOK_BY_ID[b]?.name.replace(/^(\d) /, '$1 ')).filter(Boolean);
  return `<a class="thread-card" href="#/story/${t.id}"><span class="tc-title">${esc(t.title)}</span>
    <span class="tc-path">${books.map(esc).join(' <i>→</i> ')}</span>
    <span class="tc-sum">${esc(t.summary)}</span>
    <span class="tc-meta">${t.steps.length} steps${n ? ` · ${n} passages where the writers connect them` : ''}</span></a>`;
}

function bookLinks(refs) {
  return refs.map((ref) => { const r = P(ref)[0]; if (!r) return ''; const ch = /\d/.test(ref) ? r.start[0] : 1; return `<a href="#/bible/${r.book}/${ch}">${esc(ref)}</a>`; }).join(' · ');
}

function eraDetail(e) {
  const ths = THREADS.filter((t) => t.steps.some(([ref]) => { const f = eraOf(P(ref)); return f?.era === e; }));
  return `<section class="era-card">
    <div class="era-num">${eraNo(e)}</div>
    <div><h3>${esc(e.title)} <span class="muted small">${esc(e.when)}</span></h3>
    <p>${esc(e.summary)}</p>
    <p><span class="muted">Told in</span> ${bookLinks(e.tell)}</p>
    ${e.alongside.length ? `<p><span class="muted">Read alongside</span> ${bookLinks(e.alongside)}</p>` : ''}
    <h4>Key moments</h4>
    <ul class="era-events">${e.events.map(([title, ref]) => `<li><a href="#/passage/${encodeURIComponent(ref)}?ps=modern">${esc(title)}</a> <span class="muted small">${esc(ref)}</span></li>`).join('')}</ul>
    ${ths.length ? `<p><span class="muted">Threads that pass through here:</span> ${ths.map((t) => `<a href="#/story/${t.id}">${esc(t.title)}</a>`).join(' · ')}</p>` : ''}
    <div class="era-nav">${ERAS[eraNo(e) - 2] ? `<a class="btn" href="#/story?era=${ERAS[eraNo(e) - 2].id}">‹ ${esc(ERAS[eraNo(e) - 2].title)}</a>` : '<span></span>'}${ERAS[eraNo(e)] ? `<a class="btn" href="#/story?era=${ERAS[eraNo(e)].id}">${esc(ERAS[eraNo(e)].title)} ›</a>` : ''}</div></div>
  </section>`;
}

async function renderThread(view, t, focus) {
  if (!t) { view.innerHTML = '<h1 class="page-title">Thread not found</h1><p class="error">There is nothing at this address. <a href="#/story">See all threads</a>.</p>'; return; }
  const [L, A] = await Promise.all([links(), authors()]);
  const tl = L.threads[t.id] || [];
  const steps = t.steps.map(([ref, title, note], i) => ({ ref, title, note, ranges: P(ref), era: eraOf(P(ref))?.era, from: tl.filter(([a]) => a === i) }));
  const ti = THREADS.indexOf(t);
  view.innerHTML = `<div class="thread-page">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/story">The Story of Salvation</a> ›</div>
    <h1 class="page-title">${esc(t.title)}</h1>
    <p class="lede">${esc(t.summary)}</p>
    ${t.ccc?.length ? `<p class="muted small">The Catechism on this: ${t.ccc.map(([a, b]) => `<a href="#/search?q=${encodeURIComponent(`CCC ${a}`)}">CCC ${a}${b !== a ? `–${b}` : ''}</a>`).join(', ')}</p>` : ''}
    <ol class="thread-path">${steps.map((s, i) => `<li class="ts${i === focus ? ' focus' : ''}${i === steps.length - 1 ? ' last' : ''}" id="step-${i}">
      <div class="ts-dot">${i + 1}</div>
      <div class="ts-body">
        <div class="ts-top">${s.era ? `<a class="ts-era" href="#/story?era=${s.era.id}">${eraNo(s.era)} · ${esc(s.era.title)}</a>` : ''}<a class="ts-ref" href="#/passage/${encodeURIComponent(s.ref)}?ps=modern">${esc(fmtRanges(s.ranges))}</a></div>
        <h3>${esc(s.title)}</h3>
        <p class="ts-note">${esc(s.note)}</p>
        <blockquote class="ts-text" data-text="${i}">…</blockquote>
        <div class="ts-actions"><button class="btn" data-comm="${i}">Commentary <span class="count" data-count="${i}">…</span></button></div>
        ${s.from.length ? `<details class="ts-links"${i === focus ? ' open' : ''}><summary>The Fathers connect this with ${s.from.map(([, j]) => esc(steps[j].title)).slice(0, 3).join('; ')}${s.from.length > 3 ? '…' : ''} <span class="n">${s.from.reduce((n, [, , l]) => n + l.length, 0)}</span></summary>
          ${s.from.map(([, j, list]) => `<div class="tl-group"><div class="tl-to">→ ${esc(steps[j].title)} <a href="#step-${j}" data-goto="${j}" class="muted small">${esc(fmtRanges(steps[j].ranges))}</a></div>
            ${list.map((f) => `<figure class="tl-quote"><blockquote>${esc(f.x)}</blockquote><figcaption><button class="linklike" data-open='${esc(JSON.stringify({ b: f.b, c: f.c, v: f.v, a: f.a }))}'>${esc(A[f.a]?.name || f.a)}</button>${f.t ? `, <span class="muted">${esc(f.t.replace(/\s*\(.*$/, '').slice(0, 80))}</span>` : ''}</figcaption></figure>`).join('')}</div>`).join('')}
        </details>` : ''}
      </div></li>`).join('')}</ol>
    <div class="chapter-nav">${THREADS[ti - 1] ? `<a class="btn" href="#/story/${THREADS[ti - 1].id}">‹ ${esc(THREADS[ti - 1].title)}</a>` : '<span></span>'}${THREADS[ti + 1] ? `<a class="btn" href="#/story/${THREADS[ti + 1].id}">${esc(THREADS[ti + 1].title)} ›</a>` : ''}</div>
  </div>`;
  // the Douay text of each step, and how much commentary it has
  steps.forEach(async (s, i) => {
    const vs = (await versesFor(s.ranges));
    const text = vs.map((v) => v.text).join(' ');
    const box = view.querySelector(`[data-text="${i}"]`);
    if (box) box.textContent = text.length > 420 ? `${text.slice(0, 420).replace(/\s+\S*$/, '')}…` : text;
    commentaryCount(s.ranges).then((n) => { const c = view.querySelector(`[data-count="${i}"]`); if (c) c.textContent = n || '—'; });
  });
  view.querySelector('.thread-path').addEventListener('click', (e) => {
    const c = e.target.closest('[data-comm]');
    if (c) { const s = steps[+c.dataset.comm]; openPanel(s.ranges, { title: fmtRanges(s.ranges), subtitle: `${t.title}: ${s.title}` }); return; }
    const o = e.target.closest('[data-open]');
    if (o) { const x = JSON.parse(o.dataset.open); const r = [{ book: x.b, start: [x.c, x.v], end: [x.c, x.v] }]; openPanel(r, { title: fmtRanges(r), subtitle: `${t.title}`, writer: x.a }); return; }
    const g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); view.querySelector(`#step-${g.dataset.goto}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  });
  if (focus >= 0) requestAnimationFrame(() => view.querySelector(`#step-${focus}`)?.scrollIntoView({ block: 'center' }));
}

/** For Today: the threads today's readings belong to */
export function storyForReadings(readings) {
  const seen = new Map();
  for (const r of readings) for (const { thread, step } of threadsFor(r.ranges)) if (!seen.has(thread.id)) seen.set(thread.id, { thread, step, label: r.label });
  if (!seen.size) return '';
  return `<section class="story-today"><h2 class="subhead">Today’s readings in the story of salvation</h2>
    <div class="st-list">${[...seen.values()].map(({ thread, step, label }) => `<a class="thread-card small" href="#/story/${thread.id}?step=${step}"><span class="tc-title">↝ ${esc(thread.title)}</span><span class="tc-sum">The ${esc(label.toLowerCase())} is step ${step + 1} of ${thread.steps.length}: ${esc(thread.steps[step][1])}</span></a>`).join('')}</div></section>`;
}

export { refString };
