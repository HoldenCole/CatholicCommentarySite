// "What would you like to study?": the prompt at the top of My Study, its recommendations, and the
// study paths (a few passages in order, each with a word on why it is there and where to go deeper).
import { PATHS, PATH_BY_ID } from '../lib/paths.js';
import { TOPICS } from '../lib/topics.js';
import { WORDS } from '../lib/words.js';
import { BOOK_BY_ID, findBook } from '../lib/books.js';
import { parseReference } from '../lib/reference.js';
import { versesFor } from './data.js';
import { verseHtml } from './today.js';
import { openPanel } from './commentary.js';
import { fmtRanges } from './format.js';
import { esc, store } from './util.js';
import { struggleHtml, journeyPreview, journeyCard, matchJourneys, journeyLine } from './journeys.js';

const KEY = 'cc.paths';
const progress = () => { try { return JSON.parse(store(KEY) || '{}'); } catch { return {}; } };
const saveProgress = (p) => store(KEY, JSON.stringify(p));
const doneOf = (id) => progress()[id]?.done || [];
const ranges = (ref) => parseReference(ref, { psalmScheme: null });
const IM = (id) => { const [b, c] = id.split('-'); return { href: `#/imitation/${b}/${c}`, label: `The Imitation, Book ${b}, Chapter ${c}` }; };
const wordOf = (id) => WORDS.find((w) => w.id === id);
const topicOf = (id) => TOPICS.find((t) => t.id === id);

/** The path someone is part-way through, most recent first */
function inProgress() {
  const p = progress();
  return Object.entries(p)
    .filter(([id, x]) => PATH_BY_ID[id] && x.done?.length && x.done.length < PATH_BY_ID[id].steps.length)
    .sort((a, b) => (b[1].at || 0) - (a[1].at || 0))
    .map(([id]) => PATH_BY_ID[id]);
}

// ------------------------------------------------------------ the prompt on My Study
/** What is in progress (a journey, a path): at the top of My Study */
export function studyContinueHtml() {
  const going = inProgress();
  const html = `    ${journeyLine()}
    ${going.length ? `<div class="st-continue">${going.slice(0, 2).map((p) => { const n = doneOf(p.id).length; return `<a href="#/path/${p.id}">Continue <b>${esc(p.title)}</b> <span class="muted">· ${n} of ${p.steps.length} read</span> ›</a>`; }).join('')}</div>` : ''}`;
  return html.trim() ? `<section class="st-start st-going">${html}</section>` : '';
}

export function studyStartHtml() {
  return `<section class="st-start">
    <h2 class="st-q">What would you like to study?</h2>
    <p class="muted">Choose something below and you’ll get a short path through Scripture with the Church’s voices, or name a book, a passage or a question of your own.</p>
    <div class="st-chips" role="group" aria-label="Study paths">${PATHS.map((p) => `<button class="chip" data-st-path="${p.id}">${esc(p.short)}</button>`).join('')}</div>
    <form class="st-ask" data-st-ask><input type="search" placeholder="e.g. the Psalms, forgiveness, Romans 8, the Eucharist" aria-label="What would you like to study?" data-st-q><button class="btn primary">Suggest</button></form>
    <div class="st-recs" data-st-recs aria-live="polite"></div>
    ${struggleHtml()}
    <div class="st-recs" data-st-jrecs aria-live="polite"></div>
  </section>`;
}

function pathCard(p) {
  const n = doneOf(p.id).length;
  return `<a class="st-path" href="#/path/${p.id}"><span class="st-path-title">${esc(p.title)}</span><span class="st-path-blurb">${esc(p.blurb)}</span><span class="st-path-meta">${p.steps.length} passages${n ? ` · ${n} read` : ''}</span></a>`;
}

const words = (s) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
const STOP = new Set(['the', 'and', 'about', 'what', 'how', 'why', 'learn', 'study', 'want', 'more', 'for', 'with', 'into', 'from', 'that', 'this', 'does', 'mean', 'church', 'bible', 'scripture']);

/** Recommendations for what someone typed */
function recommend(q) {
  const out = [];
  const t = q.trim();
  if (!t) return '';
  const rs = ranges(t);
  const book = !rs.length ? findBook(t.replace(/^(the\s+)?(book\s+of\s+)?(the\s+)?/i, '')) : null;
  if (rs.length) {
    const r = rs[0];
    out.push(`<div class="st-rec"><h3>${esc(fmtRanges(rs))}</h3><p><a class="btn primary" href="#/passage/${encodeURIComponent(t)}?ps=modern">Study this passage</a> <a class="btn" href="#/bible/${r.book}/${r.start[0]}?v=${r.start[1]}">Read it in context</a></p><p class="muted small">The passage with a few chosen voices from the Fathers and saints beside it.</p></div>`);
  } else if (book) {
    const name = BOOK_BY_ID[book].name;
    out.push(`<div class="st-rec"><h3>${esc(name)}</h3><p><a class="btn primary" href="#/bible/${book}/1">Begin ${esc(name)}</a> <a class="btn" href="#/story">Its place in the story</a></p><p class="muted small">Tap any verse as you read for what the Church’s writers say on it.</p></div>`);
  }
  const ws = words(t);
  // whole words, or their beginnings ("worry" finds "worrying", "lot" does not find "sloth")
  const res = ws.map((w) => new RegExp(`\\b${w.replace(/[^a-z0-9]/g, '')}`, 'i'));
  const hit = (t) => res.reduce((n, r) => n + (r.test(t) ? 1 : 0), 0);
  const paths = PATHS.map((p) => [p, hit(`${p.title} ${p.keys} ${p.blurb}`) * 2 + hit(p.steps.map((s) => `${s.title} ${s.note}`).join(' '))]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).filter(([, n], i, a) => n >= a[0][1] / 2 + (i ? 1 : 0)).slice(0, 2);
  const topics = TOPICS.map((x) => [x, hit(`${x.title} ${x.aliases.join(' ')}`) * 2 + hit(x.summary || '')]).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const wds = WORDS.map((w) => [w, hit(`${w.tr} ${w.sense}`) * 2 + hit(w.note || '')]).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const jns = matchJourneys(ws);
  if (jns.length) out.push(`<div class="st-rec"><h3>Help with a struggle</h3><div class="st-paths">${jns.map(journeyCard).join('')}</div></div>`);
  if (paths.length) out.push(`<div class="st-rec"><h3>A path to follow</h3><div class="st-paths">${paths.map(([p]) => pathCard(p)).join('')}</div></div>`);
  if (topics.length) out.push(`<div class="st-rec"><h3>What the Church teaches</h3><ul class="st-list">${topics.map(([x]) => `<li><a href="#/topic/${x.id}">${esc(x.title)}</a>${x.summary ? ` <span class="muted small">${esc(x.summary.slice(0, 110))}${x.summary.length > 110 ? '…' : ''}</span>` : ''}</li>`).join('')}</ul></div>`);
  if (wds.length) out.push(`<div class="st-rec"><h3>Words to know</h3><ul class="st-list">${wds.map(([w]) => `<li><a href="#/word/${w.id}"><span lang="${w.lang === 'Greek' ? 'grc' : w.lang === 'Hebrew' ? 'he' : 'la'}">${esc(w.word)}</span> ${esc(w.tr)}</a> <span class="muted small">${esc(w.sense)}</span></li>`).join('')}</ul></div>`);
  if (!out.length) out.push(`<div class="st-rec"><p>Nothing here matches “${esc(t)}” closely yet. Try one of the paths above, or <a href="#/search?q=${encodeURIComponent(t)}">search the teachings and writings</a>.</p></div>`);
  else out.push(`<p class="muted small"><a href="#/search?q=${encodeURIComponent(t)}">Search everything for “${esc(t)}”</a></p>`);
  return out.join('');
}

export function wireStudyStart(root) {
  const recs = root.querySelector('[data-st-recs]');
  if (!recs) return;
  root.querySelector('.st-struggle')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-st-journey]');
    if (!b) return;
    root.querySelectorAll('[data-st-journey]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    root.querySelector('[data-st-jrecs]').innerHTML = journeyPreview(b.dataset.stJourney);
  });
  root.querySelector('.st-chips')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-st-path]');
    if (!b) return;
    root.querySelectorAll('[data-st-path]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const p = PATH_BY_ID[b.dataset.stPath];
    recs.innerHTML = `<div class="st-rec">${pathCard(p)}<ol class="st-steps-preview">${p.steps.map((s) => `<li>${esc(s.title)} <span class="muted small">${esc(fmtRanges(ranges(s.ref)))}</span></li>`).join('')}</ol><p><a class="btn primary" href="#/path/${p.id}">${doneOf(p.id).length ? 'Continue' : 'Begin'}</a></p></div>`;
  });
  root.querySelector('[data-st-ask]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    root.querySelectorAll('[data-st-path]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    recs.innerHTML = recommend(root.querySelector('[data-st-q]').value);
  });
}

// ------------------------------------------------------------ a path
export async function renderPath(view, id) {
  if (!id) { // the list of them
    view.innerHTML = `<div class="path-page"><div class="crumbs"><a href="#/library">Library</a> › Study paths</div>
      <h1 class="page-title">Study paths</h1>
      <p class="path-blurb">A few passages in order on one subject, each with a word on why it is there, the Church’s voices on it, and where to go deeper.</p>
      <div class="st-paths">${PATHS.map(pathCard).join('')}</div></div>`;
    return;
  }
  const p = PATH_BY_ID[id];
  if (!p) { view.innerHTML = '<h1 class="page-title">Study path not found</h1><p class="error">There is nothing at this address. <a href="#/path">See them all</a>.</p>'; return; }
  const done = new Set(doneOf(id));
  const next = p.steps.findIndex((_, i) => !done.has(i));
  view.innerHTML = `<div class="path-page">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/path">Study paths</a></div>
    <h1 class="page-title">${esc(p.title)}</h1>
    <p class="path-blurb">${esc(p.blurb)}</p>
    <p class="muted small path-how">Read each passage slowly. “What the Church says” opens a few chosen voices on it; mark it read when you are done, and the path will open where you left off.</p>
    <p class="path-bar" aria-label="Progress"><span style="width:${Math.round((done.size / p.steps.length) * 100)}%"></span></p>
    <ol class="path-steps">${p.steps.map((s, i) => {
      const w = s.word && wordOf(s.word), t = s.topic && topicOf(s.topic), im = s.im && IM(s.im);
      return `<li class="path-step${done.has(i) ? ' is-done' : ''}" data-i="${i}">
        <details ${i === (next < 0 ? -1 : next) ? 'open' : ''}>
          <summary><span class="ps-n">${i + 1}</span><span class="ps-t">${esc(s.title)}</span><span class="ps-ref">${esc(fmtRanges(ranges(s.ref)))}</span>${done.has(i) ? '<span class="ps-done">✓</span>' : ''}</summary>
          <p class="ps-note">${esc(s.note)}</p>
          <div class="scripture ps-text" data-text="${i}"><div class="loading">Loading…</div></div>
          <div class="ps-go">
            <button class="btn" data-voices="${i}">What the Church says</button>
            ${w ? `<a class="btn" href="#/word/${w.id}">The word: ${esc(w.tr)}</a>` : ''}
            ${t ? `<a class="btn" href="#/topic/${t.id}">${esc(t.title)}</a>` : ''}
            ${im ? `<a class="btn" href="${im.href}">${esc(im.label)}</a>` : ''}
          </div>
          <p><button class="btn ${done.has(i) ? '' : 'primary'}" data-done="${i}">${done.has(i) ? 'Mark as not read' : 'Mark as read'}</button></p>
        </details></li>`;
    }).join('')}</ol>
    <p class="path-others"><span class="muted">Other paths:</span> ${PATHS.filter((x) => x.id !== id).map((x) => `<a href="#/path/${x.id}">${esc(x.title)}</a>`).join(' · ')}</p>
  </div>`;
  const fill = async (det) => {
    const box = det.querySelector('[data-text]');
    if (!box || box.dataset.loaded) return;
    box.dataset.loaded = '1';
    const s = p.steps[+box.dataset.text];
    const rs = ranges(s.ref);
    try { box.innerHTML = verseHtml(await versesFor(rs), rs[0]?.book); }
    catch {
      box.innerHTML = '<p class="error">This passage could not be loaded. Check your connection, then close and open it again.</p>';
      delete box.dataset.loaded;
    }
  };
  view.querySelectorAll('.path-step details').forEach((d) => { if (d.open) fill(d); d.addEventListener('toggle', () => d.open && fill(d)); });
  view.querySelector('.path-steps').addEventListener('click', (e) => {
    const v = e.target.closest('[data-voices]');
    if (v) { const s = p.steps[+v.dataset.voices]; openPanel(ranges(s.ref), { title: fmtRanges(ranges(s.ref)), subtitle: p.title, view: 'chosen' }); return; }
    const d = e.target.closest('[data-done]');
    if (d) {
      const i = +d.dataset.done;
      const all = progress();
      const set = new Set(all[id]?.done || []);
      if (set.has(i)) set.delete(i); else set.add(i);
      all[id] = { done: [...set].sort((a, b) => a - b), at: Date.now() };
      saveProgress(all);
      renderPath(view, id).then(() => view.querySelector(`.path-step[data-i="${set.has(i) ? i + 1 : i}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    }
  });
}

