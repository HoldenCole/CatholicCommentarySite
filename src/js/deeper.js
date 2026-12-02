// "Go deeper": what the Fathers, Doctors, St. Thomas, the Popes, the mystics, the Imitation of Christ and the
// commentators say on today's readings, at a glance, each opening the commentary already filtered.
import { authors, commentaryFor } from './data.js';
import { openPanel, whoMatch, DEFAULT_TRADITIONS } from './commentary.js';
import { chapterForDay, chapterForGospel } from './imitation.js';
import { TOPICS } from '../lib/topics.js';
import { parseReference, rangesOverlap } from '../lib/reference.js';
import { fmtRanges } from './format.js';
import { esc } from './util.js';

const GROUPS = [
  { id: 'fathers', title: 'The Fathers of the Church', test: (e, a) => whoMatch.fathers(a), open: { who: 'fathers' } },
  { id: 'doctors', title: 'Doctors of the Church', test: (e, a) => whoMatch.doctors(a), open: { who: 'doctors' } },
  { id: 'thomas', title: 'St. Thomas Aquinas', sub: 'Summa Theologica and his commentaries', test: (e) => e.a === 'thomas-aquinas', open: { writer: 'thomas-aquinas' } },
  { id: 'popes', title: 'The Popes', test: (e, a) => whoMatch.popes(a), open: { who: 'popes' } },
  { id: 'mystics', title: 'The mystics', sub: 'St. John of the Cross, St. Teresa, St. Francis de Sales…', test: (e, a) => whoMatch.mystics(a) && e.a !== 'thomas-a-kempis', open: { who: 'mystics' } },
  { id: 'imitation', title: 'The Imitation of Christ', test: (e) => e.a === 'thomas-a-kempis', open: { writer: 'thomas-a-kempis' } },
  { id: 'saints', title: 'The saints', test: (e, a) => whoMatch.saints(a) && !whoMatch.fathers(a) && !whoMatch.doctors(a) && !whoMatch.popes(a), open: { who: 'saints' } },
  { id: 'douay', title: 'Haydock & Challoner', sub: 'notes to the Douay-Rheims', test: (e, a) => whoMatch.douay(a), open: { who: 'douay' } },
];

/** A short, clean taste of an entry: its first sentences up to ~230 characters */
function taste(q) {
  const t = q.replace(/\s+/g, ' ').trim();
  if (t.length <= 240) return t;
  const cut = t.slice(0, 240);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return end > 120 ? cut.slice(0, end + 1) : `${cut.replace(/\s+\S*$/, '')}…`;
}

/**
 * readings: [{ label, ranges }] (the Gospel last). Renders into el.
 */
export async function renderDeeper(el, readings, date) {
  if (!readings.length) return;
  const A = await authors();
  const gospel = readings[readings.length - 1];
  const span = (s, e) => (e[0] - s[0]) * 30 + Math.min(e[1], 40) - Math.min(s[1], 40) + 1;
  const sel = gospel.ranges.reduce((n, r) => n + span(r.start, r.end), 0);
  const broad = (e) => span(e.s, e.e) > Math.max(20, sel * 4 + 5);
  const all = (await commentaryFor(gospel.ranges)).filter((e) => A[e.a] && DEFAULT_TRADITIONS.has(A[e.a].tradition) && A[e.a].tradition !== 'scripture');
  const cards = [];
  const usedWriters = new Set();
  for (const g of GROUPS) {
    const list = all.filter((e) => g.test(e, A[e.a]));
    if (!list.length) continue;
    // feature something substantial but not too long, a homily first, and a writer no other card has shown
    const ranked = [...list].sort((x, y) => broad(x) - broad(y) || (y.b ? 3 : 0) + (y.k === 'homily' ? 1 : 0) + (g.id === 'popes' && y.k === 'papal' ? 2 : 0) - ((x.b ? 3 : 0) + (x.k === 'homily' ? 1 : 0) + (g.id === 'popes' && x.k === 'papal' ? 2 : 0)) || Math.abs(x.q.length - 700) - Math.abs(y.q.length - 700));
    const pick = ranked.find((e) => !usedWriters.has(e.a)) || ranked[0];
    usedWriters.add(pick.a);
    cards.push(`<article class="dp-card">
      <div class="dp-head"><span class="dp-title">${esc(g.title)}</span><span class="dp-count">${list.length}</span></div>
      ${g.sub ? `<div class="muted small">${esc(g.sub)}</div>` : ''}
      <blockquote class="dp-quote">${esc(taste(pick.q))}<cite>${esc(A[pick.a].name)}${pick.t ? `, ${esc(pick.t.replace(/\s*\(.*$/, '').replace(/\s+[—–-]\s+read at Matins.*$/i, '').slice(0, 70))}` : ''}</cite></blockquote>
      <button class="btn" data-open="${g.id}">Read ${list.length === 1 ? 'it' : `all ${list.length}`}</button>
    </article>`);
  }
  // the Imitation's chapter for the day, when it says nothing on this Gospel
  let today = null;
  if (!all.some((e) => e.a === 'thomas-a-kempis')) today = (await chapterForGospel(gospel.ranges).catch(() => null)) || await chapterForDay(date).catch(() => null);
  const topics = TOPICS.filter((t) => t.scripture.some((ref) => parseReference(ref).some((r) => gospel.ranges.some((g) => rangesOverlap(r, g)))));
  const others = await Promise.all(readings.slice(0, -1).map(async (r) => [r, (await commentaryFor(r.ranges)).filter((e) => A[e.a] && DEFAULT_TRADITIONS.has(A[e.a].tradition)).length]));

  el.innerHTML = `<section class="deeper">
    <h2 class="subhead">Go deeper into today’s Gospel <span class="muted small">${esc(fmtRanges(gospel.ranges))}</span></h2>
    <p class="hint">What the Church’s writers say on it. Each opens the commentary on this Gospel, filtered.</p>
    <div class="dp-grid">${cards.join('')}
      ${today ? `<a class="dp-card dp-link" href="#/imitation/${today.book}/${today.chapter}"><div class="dp-head"><span class="dp-title">The Imitation of Christ</span></div><div class="muted small">${today.echo ? 'Echoing today’s Gospel' : 'Today’s chapter'}</div><p class="dp-quote">Book ${today.book}, Chapter ${today.chapter}: ${esc(today.title)}</p><span class="btn">Read the chapter</span></a>` : ''}
    </div>
    ${topics.length ? `<p class="dp-more"><span class="muted">Teachings in this Gospel:</span> ${topics.map((t) => `<a href="#/topic/${t.id}">${esc(t.title)}</a>`).join(' · ')}</p>` : ''}
    ${others.some(([, n]) => n) ? `<p class="dp-more"><span class="muted">On the other readings:</span> ${others.filter(([, n]) => n).map(([r, n], i) => `<button class="linklike" data-other="${i}">${esc(r.label)} (${n})</button>`).join(' · ')}</p>` : ''}
  </section>`;
  el.querySelector('.deeper').addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (b) { const g = GROUPS.find((x) => x.id === b.dataset.open); openPanel(gospel.ranges, { title: fmtRanges(gospel.ranges), subtitle: `${g.title} on today’s Gospel`, ...g.open }); return; }
    const o = e.target.closest('[data-other]');
    if (o) { const r = readings[+o.dataset.other]; openPanel(r.ranges, { title: fmtRanges(r.ranges), subtitle: r.label }); }
  });
}
