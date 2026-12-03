// "Go deeper": what the Fathers, Doctors, St. Thomas, the Popes, the mystics, the Imitation of Christ and the
// commentators say on today's readings, at a glance, each opening the commentary already filtered.
import { authors, commentaryFor, versesFor } from './data.js';
import { passageGrams, entryQuality, taste } from './quality.js';
import { openPanel, whoMatch, DEFAULT_TRADITIONS } from './commentary.js';
import { chapterForReadings, seasonLabel } from './imitation.js';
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

/**
 * readings: [{ label, ranges }] (the Gospel last). Renders into el.
 */
export async function renderDeeper(el, readings, date, season = 'ordinary') {
  if (!readings.length) return;
  const A = await authors();
  const gospel = readings[readings.length - 1];
  const span = (s, e) => (e[0] - s[0]) * 30 + Math.min(e[1], 40) - Math.min(s[1], 40) + 1;
  const sel = gospel.ranges.reduce((n, r) => n + span(r.start, r.end), 0);
  const broad = (e) => span(e.s, e.e) > Math.max(20, sel * 4 + 5);
  const grams = passageGrams((await versesFor(gospel.ranges)).map((v) => v.text));
  const all = (await commentaryFor(gospel.ranges)).filter((e) => A[e.a] && DEFAULT_TRADITIONS.has(A[e.a].tradition) && A[e.a].tradition !== 'scripture');
  const cards = [];
  const usedWriters = new Set();
  for (const g of GROUPS) {
    const list = all.filter((e) => g.test(e, A[e.a]));
    if (!list.length) continue;
    // feature something substantial but not too long, a homily first, that does more than restate the
    // Gospel or argue with heretics, and a writer no other card has shown
    const worth = (e) => (e.b ? 3 : 0) + (e.k === 'homily' ? 1 : 0) + (g.id === 'popes' && e.k === 'papal' ? 2 : 0)
      + entryQuality(e.q, grams) - Math.abs(e.q.length - 700) / 1500;
    const ranked = [...list].sort((x, y) => broad(x) - broad(y) || worth(y) - worth(x));
    const pick = ranked.find((e) => !usedWriters.has(e.a)) || ranked[0];
    usedWriters.add(pick.a);
    cards.push(`<article class="dp-card">
      <div class="dp-head"><span class="dp-title">${esc(g.title)}</span><span class="dp-count">${list.length}</span></div>
      ${g.sub ? `<div class="muted small">${esc(g.sub)}</div>` : ''}
      <blockquote class="dp-quote${pick.m ? ' dp-sum' : ''}">${pick.m ? `<span class="sum-tag">In summary</span> ${esc(pick.q || 'This paragraph cites the Gospel.')}` : esc(taste(pick.q, grams))}<cite>${esc(A[pick.a].name)}${pick.t ? `, ${esc(pick.t.replace(/\s*\(.*$/, '').replace(/\s+[—–-]\s+read at Matins.*$/i, '').slice(0, 70))}` : ''}</cite></blockquote>
      <button class="btn" data-open="${g.id}">Read ${list.length === 1 ? 'it' : `<span class="n-word">more</span><span class="n-all">all ${list.length}</span>`}</button>
    </article>`);
  }
  // the Imitation's chapter for the day, when it says nothing on this Gospel
  let today = null;
  if (!all.some((e) => e.a === 'thomas-a-kempis')) today = await chapterForReadings({ date, gospel: gospel.ranges, season }).catch(() => null);
  const topics = TOPICS.filter((t) => t.scripture.some((ref) => parseReference(ref).some((r) => gospel.ranges.some((g) => rangesOverlap(r, g)))));
  const others = await Promise.all(readings.slice(0, -1).map(async (r) => [r, (await commentaryFor(r.ranges)).filter((e) => A[e.a] && DEFAULT_TRADITIONS.has(A[e.a].tradition)).length]));

  const nCards = cards.length + (today ? 1 : 0);
  el.innerHTML = `<section class="deeper${nCards > 1 ? ' dp-folded' : ''}">
    <h2 class="subhead">Go deeper into today’s Gospel <span class="muted small">${esc(fmtRanges(gospel.ranges))}</span></h2>
    <p class="hint">What the Church’s writers say on it. Each opens the commentary on this Gospel, filtered.</p>
    <div class="dp-grid">${cards.join('')}
      ${today ? `<a class="dp-card dp-link" href="#/imitation/${today.book}/${today.chapter}"><div class="dp-head"><span class="dp-title">The Imitation of Christ</span></div><div class="muted small">${today.why === 'echo' ? 'Echoing today’s Gospel' : today.why === 'season' ? `Chosen ${seasonLabel(today.season)}` : 'Today’s chapter'}</div><p class="dp-quote">Book ${today.book}, Chapter ${today.chapter}: ${esc(today.title)}</p><span class="btn">Read the chapter</span></a>` : ''}
    </div>
    ${nCards > 1 ? `<button class="btn dp-unfold" data-unfold>More voices on this Gospel</button>` : ''}
    ${topics.length ? `<p class="dp-more"><span class="muted">Teachings in this Gospel:</span> ${topics.map((t) => `<a href="#/topic/${t.id}">${esc(t.title)}</a>`).join(' · ')}</p>` : ''}
    ${others.some(([, n]) => n) ? `<p class="dp-more"><span class="muted">On the other readings:</span> ${others.filter(([, n]) => n).map(([r, n], i) => `<button class="linklike" data-other="${i}">${esc(r.label)}<span class="n-all"> (${n})</span></button>`).join(' · ')}</p>` : ''}
  </section>`;
  el.querySelector('.deeper').addEventListener('click', (e) => {
    if (e.target.closest('[data-unfold]')) { e.target.closest('.deeper').classList.remove('dp-folded'); e.target.closest('[data-unfold]').remove(); return; }
    const b = e.target.closest('[data-open]');
    if (b) { const g = GROUPS.find((x) => x.id === b.dataset.open); openPanel(gospel.ranges, { title: fmtRanges(gospel.ranges), subtitle: `${g.title} on today’s Gospel`, ...g.open }); return; }
    const o = e.target.closest('[data-other]');
    if (o) { const r = readings[+o.dataset.other]; openPanel(r.ranges, { title: fmtRanges(r.ranges), subtitle: r.label }); }
  });
}
