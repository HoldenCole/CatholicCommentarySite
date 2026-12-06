// Journeys for a struggle (pride, envy, anger, purity…): each step a passage of Scripture, a saint's
// writing on that passage, a chapter of the Imitation, and one thing to try today. Progress is kept
// in this browser only; it is never sent anywhere.
import { JOURNEYS, JOURNEY_BY_ID } from '../lib/journeys.js';
import { parseReference } from '../lib/reference.js';
import { versesFor, commentaryFor, authors, getJSON } from './data.js';
import { verseHtml } from './today.js';
import { excerptOf, keywordMatcher } from './excerpt.js';
import { openPanel } from './commentary.js';
import { fmtRanges } from './format.js';
import { esc, store } from './util.js';

const KEY = 'cc.journeys';
const read = () => { try { return JSON.parse(store(KEY) || '{}'); } catch { return {}; } };
const write = (p) => store(KEY, JSON.stringify(p));
const ranges = (ref) => parseReference(ref, { psalmScheme: null });
const doneOf = (id) => read()[id]?.done || [];

/** The journey under way (most recently touched), with its next step, or null */
export function currentJourney() {
  const p = read();
  const [id] = Object.entries(p).filter(([k, x]) => JOURNEY_BY_ID[k] && !x.stopped && (x.done?.length || 0) < JOURNEY_BY_ID[k].steps.length)
    .sort((a, b) => (b[1].at || 0) - (a[1].at || 0))[0] || [];
  if (!id) return null;
  const j = JOURNEY_BY_ID[id];
  const done = new Set(p[id].done || []);
  const i = j.steps.findIndex((_, k) => !done.has(k));
  return { j, i, step: j.steps[i], n: done.size };
}

/** One line for Today and Daily: the next step of the journey under way */
export function journeyLine() {
  const c = currentJourney();
  if (!c) return '';
  return `<a class="jn-line no-print" href="#/journey/${c.j.id}">✠ <span>${esc(c.j.title)}</span> · step ${c.i + 1} of ${c.j.steps.length}: <i>${esc(c.step.title)}</i> ›</a>`;
}

/** The chips and preview on My Study */
export function struggleHtml() {
  return `<div class="st-struggle">
    <h3 class="st-q2">Help with a struggle</h3>
    <p class="muted small">A week or so with Scripture, the saints and the Imitation of Christ on one fault and the virtue that answers it. What you choose here stays on this device.</p>
    <div class="st-chips" role="group" aria-label="Struggles">${JOURNEYS.map((j) => `<button class="chip" data-st-journey="${j.id}">${esc(j.vice)}</button>`).join('')}</div>
  </div>`;
}

export function journeyCard(j) {
  const n = doneOf(j.id).length;
  return `<a class="st-path" href="#/journey/${j.id}"><span class="st-path-title">${esc(j.title)}</span><span class="st-path-blurb">${esc(j.blurb)}</span><span class="st-path-meta">${j.steps.length} days${n ? ` · ${n} done` : ''}</span></a>`;
}

export function journeyPreview(id) {
  const j = JOURNEY_BY_ID[id];
  return `<div class="st-rec">${journeyCard(j)}<ol class="st-steps-preview">${j.steps.map((s) => `<li>${esc(s.title)} <span class="muted small">${esc(fmtRanges(ranges(s.ref)))}</span></li>`).join('')}</ol><p><a class="btn primary" href="#/journey/${j.id}">${doneOf(id).length ? 'Continue' : 'Begin'}</a></p></div>`;
}

/** Journeys that match what someone typed */
export function matchJourneys(words) {
  // whole words, or their beginnings ("worry" finds "worrying", "lot" does not find "sloth")
  const res = words.map((w) => new RegExp(`\\b${w.replace(/[^a-z0-9]/g, '')}`, 'i'));
  const hit = (t) => res.reduce((n, r) => n + (r.test(t) ? 1 : 0), 0);
  return JOURNEYS.map((j) => [j, hit(`${j.vice} ${j.virtue} ${j.keys}`) * 2 + hit(j.blurb)]).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([j]) => j);
}

// ------------------------------------------------------------ the journey page
export async function renderJourney(view, id) {
  if (!id) { // the list of them
    view.innerHTML = `<div class="path-page"><div class="crumbs"><a href="#/library">Library</a> › Help with a struggle</div>
      <h1 class="page-title">Help with a struggle</h1>
      <p class="path-blurb">A week or so with Scripture, the saints and the Imitation of Christ on one fault and the virtue that answers it: a passage, a saint’s words on it, a chapter of the Imitation, and one small thing to try each day.</p>
      <p class="muted small">What you choose and how far you go stays in this browser.</p>
      <div class="st-paths">${JOURNEYS.map(journeyCard).join('')}</div></div>`;
    return;
  }
  const j = JOURNEY_BY_ID[id];
  if (!j) { view.innerHTML = '<h1 class="page-title">Journey not found</h1><p class="error">There is nothing at this address. <a href="#/journey">See them all</a>.</p>'; return; }
  const p = read();
  const done = new Set(p[id]?.done || []);
  const next = j.steps.findIndex((_, i) => !done.has(i));
  view.innerHTML = `<div class="path-page jn-page">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/journey">Help with a struggle</a></div>
    <h1 class="page-title">${esc(j.title)}</h1>
    <p class="path-blurb">${esc(j.blurb)}</p>
    <p class="muted small path-how">One step a day is enough. Read the Scripture slowly, then what the saint says on it, then the Imitation. End with the one thing to try. Kept only in this browser.</p>
    <p class="path-bar" aria-label="Progress"><span style="width:${Math.round((done.size / j.steps.length) * 100)}%"></span></p>
    ${next < 0 ? `<div class="jn-end"><p>You have walked the whole way. The struggle may not be over, and that is no failure: the saints began again every morning.</p><p><button class="btn" data-restart>Begin again</button></p></div>` : ''}
    <ol class="path-steps">${j.steps.map((s, i) => `<li class="path-step${done.has(i) ? ' is-done' : ''}" data-i="${i}">
        <details ${i === next ? 'open' : ''}>
          <summary><span class="ps-n">${i + 1}</span><span class="ps-t">${esc(s.title)}</span><span class="ps-ref">${esc(fmtRanges(ranges(s.ref)))}</span>${done.has(i) ? '<span class="ps-done">✓</span>' : ''}</summary>
          <div class="jn-body" data-body="${i}"><div class="loading">Loading…</div></div>
        </details></li>`).join('')}</ol>
    <p class="path-others"><span class="muted">Other struggles:</span> ${JOURNEYS.filter((x) => x.id !== id).map((x) => `<a href="#/journey/${x.id}">${esc(x.vice)}</a>`).join(' · ')}
      ${p[id] && !p[id].stopped && next >= 0 ? ' · <button class="linklike" data-stop>Set this journey aside</button>' : ''}</p>
  </div>`;

  const A = await authors();
  const fill = async (det) => {
    const box = det.querySelector('[data-body]');
    if (!box || box.dataset.loaded) return;
    box.dataset.loaded = '1';
    const i = +box.dataset.body, s = j.steps[i];
    const rs = ranges(s.ref);
    let verses, entries, ch;
    try { [verses, entries, ch] = await Promise.all([versesFor(rs), commentaryFor(rs), getJSON(`imitation/${s.im}.json`).catch(() => null)]); }
    catch {
      // (offline, or the connection dropped: say so, and try again when the step is next opened)
      box.innerHTML = '<p class="error">This step could not be loaded. Check your connection, then close and open it again.</p>';
      delete box.dataset.loaded;
      return;
    }
    // the writing is named by its author and opening words (entry numbers change whenever the commentary is rebuilt)
    const flat = (q) => q.replace(/\s+/g, ' ').trim();
    const e = (s.wa && entries.find((x) => x.a === s.wa && flat(x.q).startsWith(s.wq)))
      || (s.wq && entries.find((x) => flat(x.q).startsWith(s.wq)))
      || entries.find((x) => x.i === s.w);
    const match = keywordMatcher(verses.map((v) => v.text));
    const ex = e ? excerptOf(e, { match, long: true, skipQuoted: true }) : null;
    const [b, c] = s.im.split('-');
    box.innerHTML = `
      <p class="ps-note">${esc(s.note)}</p>
      <h3 class="jn-h">Scripture</h3>
      <div class="scripture ps-text">${verseHtml(verses, rs[0]?.book)}</div>
      ${e ? `<h3 class="jn-h">${esc(A[e.a]?.name || '')}</h3>
      <div class="quote jn-quote${ex.focused ? ' focused' : ''}">${ex.html}</div>
      ${ex.focused ? '<button class="more more-btn" data-whole>Continue reading ↓</button>' : ''}
      <div class="d-cite">${e.t ? esc(e.t.replace(/\s+[—–-]\s+read at Matins.*$/i, '')) : ''}${e.u ? ` · <a href="${esc(e.u)}" target="_blank" rel="noopener">source ↗</a>` : ''}</div>` : ''}
      ${ch ? `<h3 class="jn-h">The Imitation of Christ <span class="muted small">Book ${b}, Chapter ${c}</span></h3>
      <p class="jn-im-title">${esc(ch.title)}</p>
      <div class="jn-im">${ch.paras.slice(0, 2).map((x) => `<p>${esc(x)}</p>`).join('')}</div>
      <a class="small" href="#/imitation/${b}/${c}">Read the whole chapter ›</a>` : ''}
      <div class="jn-try"><span class="jn-try-h">Today, try</span> ${esc(s.try)}</div>
      <div class="ps-go"><button class="btn" data-voices="${i}">More from the saints on this passage</button></div>
      <p><button class="btn ${done.has(i) ? '' : 'primary'}" data-done="${i}">${done.has(i) ? 'Mark as not done' : 'Done for today'}</button></p>`;
    box.querySelector('[data-whole]')?.addEventListener('click', (ev) => {
      const q = box.querySelector('.jn-quote');
      q.innerHTML = ex.full(); q.classList.remove('focused'); ev.target.remove();
    });
  };
  view.querySelectorAll('.path-step details').forEach((d) => { if (d.open) fill(d); d.addEventListener('toggle', () => d.open && fill(d)); });
  view.querySelector('.jn-page').addEventListener('click', (ev) => {
    const v = ev.target.closest('[data-voices]');
    if (v) { const s = j.steps[+v.dataset.voices]; openPanel(ranges(s.ref), { title: fmtRanges(ranges(s.ref)), subtitle: j.title, view: 'chosen' }); return; }
    const all = read();
    if (ev.target.closest('[data-restart]')) { all[id] = { done: [], at: Date.now() }; write(all); renderJourney(view, id); return; }
    if (ev.target.closest('[data-stop]')) { all[id] = { ...(all[id] || {}), stopped: true }; write(all); renderJourney(view, id); return; }
    const d = ev.target.closest('[data-done]');
    if (!d) return;
    const i = +d.dataset.done;
    const set = new Set(all[id]?.done || []);
    if (set.has(i)) set.delete(i); else set.add(i);
    all[id] = { done: [...set].sort((a, b) => a - b), at: Date.now() };
    write(all);
    renderJourney(view, id).then(() => view.querySelector(`.path-step[data-i="${i}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  });
}
