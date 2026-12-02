// Sunday preparation: next Sunday's readings with the best few homilies and commentaries on each.
import { cccSection } from './ccc-sunday.js';
import { goffineSection } from './goffine.js';
import { guerangerSection } from './gueranger.js';
import { passageGrams, entryQuality } from './quality.js';
import { liturgyMonth, liturgyRange, versesFor, passageVerses, commentaryFor, authors, getJSON } from './data.js';
import { openPanel, authorHead, entryHtml, DEFAULT_TRADITIONS } from './commentary.js';
import { excerpt, keywordMatcher , isLong } from './excerpt.js';
import { verseHtml } from './today.js';
import { fmtRanges } from './format.js';
import { TOPICS } from '../lib/topics.js';
import { parseReference, rangesOverlap } from '../lib/reference.js';
import { esc, store, isoDate, addDays, longDate, paragraphs } from './util.js';
import { trentSection } from './trent.js';

const OF_KEYS = [['first_reading', 'First Reading'], ['responsorial_psalm', 'Responsorial Psalm'], ['second_reading', 'Second Reading'], ['gospel', 'Gospel']];

export function nextSunday(from = isoDate(new Date())) {
  const d = new Date(`${from}T12:00:00`);
  const add = (7 - d.getDay()) % 7;
  return addDays(from, add);
}

/** Pick the best few excerpts for a reading: homilies and Doctors first, focused passages over long ones. */
/** prefer: writers to bring forward (the saint of the day, when they wrote on this passage) */
export async function best(ranges, n = 3, { prefer = [] } = {}) {
  const [A, entries, verses] = await Promise.all([authors(), commentaryFor(ranges), Promise.all(ranges.map(passageVerses))]);
  const span = (e) => (e.e[0] - e.s[0]) * 200 + (e.e[1] - e.s[1]);
  const grams = passageGrams(verses.flat().map((v) => v.text));
  const score = (e) => {
    const a = A[e.a];
    let s = 0;
    if (e.b) s += 100; // read at Matins
    if (prefer.includes(e.a) && e.q.length >= 300) s += 50; // the saint of the day on the day's Gospel
    if (e.k === 'homily') s += 4;
    if (e.k === 'papal') s += 2;
    if (a.roles.includes('doctor')) s += 3;
    if (a.roles.includes('pope')) s += 2;
    if (a.roles.includes('saint')) s += 1;
    if (span(e) <= 6) s += 2;
    if (e.q.length < 300) s -= 3;
    if (e.q.length > 6000) s -= 2;
    return s + entryQuality(e.q, grams); // more than a restatement, less than a dispute
  };
  const pool = entries.filter((e) => A[e.a] && DEFAULT_TRADITIONS.has(A[e.a].tradition) && A[e.a].tradition !== 'scripture');
  pool.sort((x, y) => score(y) - score(x));
  const picked = [];
  const seen = new Set();
  for (const e of pool) {
    if (seen.has(e.a)) continue;
    seen.add(e.a);
    picked.push(e);
    if (picked.length >= n) break;
  }
  return { A, picked, total: pool.length, match: keywordMatcher(verses.flat().map((v) => v.text)) };
}

async function readingSection(label, cite, ranges, opts = {}) {
  const el = document.createElement('section');
  el.className = 'prep-reading';
  const verses = (await versesFor(ranges));
  el.innerHTML = `<div class="reading-head"><div><div class="reading-label">${esc(label)}</div><div class="reading-cite">${esc(cite)}</div></div>
      <button class="comm-btn" data-all>All commentary</button></div>
    <details class="prep-text"><summary>Read the passage (Douay-Rheims)</summary><div class="scripture">${verseHtml(verses, ranges[0]?.book)}</div></details>
    <div class="prep-picks"><div class="loading">Choosing the best commentary…</div></div>`;
  el.querySelector('[data-all]').onclick = () => openPanel(ranges, { title: fmtRanges(ranges), subtitle: label });
  best(ranges, opts.n || 3).then(({ A, picked, total, match }) => {
    const box = el.querySelector('.prep-picks');
    box.innerHTML = picked.length
      ? `${picked.map((e, i) => `<section class="author">${authorHead(A[e.a])}${entryHtml(e, A[e.a], i, excerpt(e.q, { match, long: isLong(e) }), { book: ranges[0].book })}</section>`).join('')}
         <p class="muted small">${total > picked.length ? `${total - picked.length} more in <button class="more" data-all2>All commentary</button>` : ''}</p>`
      : '<p class="muted">No commentary collected for this reading yet.</p>';
    box.querySelector('[data-all2]')?.addEventListener('click', () => openPanel(ranges, { title: fmtRanges(ranges), subtitle: label }));
    box.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-full]');
      if (!b) return;
      const e = picked[+b.dataset.full];
      b.previousElementSibling.innerHTML = excerpt(e.q, { match, long: isLong(e) }).full();
      b.previousElementSibling.classList.remove('focused');
      b.remove();
    });
  });
  return el;
}

export async function renderSunday(view, params) {
  const form = params.get('form') || store('cc.form') || 'of';
  const date = params.get('date') || nextSunday();
  const go = (p) => { location.hash = `#/sunday?${new URLSearchParams({ form, date, ...p })}`; };
  view.innerHTML = `
    <div class="toolbar">
      <div class="segmented" role="group" aria-label="Form of the Mass">
        <button data-form="of" aria-pressed="${form === 'of'}">Current calendar</button>
        <button data-form="ef" aria-pressed="${form === 'ef'}">1962 Missal</button>
      </div>
      <div class="datenav"><button class="btn icon" data-week="-7" aria-label="Previous Sunday">‹</button><span class="prep-date">${esc(longDate(date))}</span><button class="btn icon" data-week="7" aria-label="Next Sunday">›</button></div>
    </div>
    <div id="prep"><div class="loading">Loading Sunday’s readings…</div></div>`;
  view.querySelector('.segmented').onclick = (e) => { const b = e.target.closest('button'); if (b) { store('cc.form', b.dataset.form); go({ form: b.dataset.form }); } };
  view.querySelector('.datenav').onclick = (e) => { const b = e.target.closest('[data-week]'); if (b) go({ date: addDays(date, +b.dataset.week) }); };

  const box = view.querySelector('#prep');
  const range = await liturgyRange().catch(() => null);
  if (range?.[form] && (date < range[form].min || date > range[form].max)) { box.innerHTML = '<div class="error">Readings for that Sunday are not loaded yet.</div>'; return; }
  const month = await liturgyMonth(form, date.slice(0, 7));
  const d = month.days[date];
  if (!d) { box.innerHTML = '<div class="error">No readings found for that day.</div>'; return; }

  const sections = [];
  let title, gospelRanges = [];
  if (form === 'of') {
    title = d.celebrations[0].name;
    for (const [k, label] of OF_KEYS) {
      const c = d.readings?.[k];
      if (!c) continue;
      const a = c.alternatives[0];
      if (k === 'gospel') gospelRanges = a.ranges;
      sections.push(readingSection(label, a.text, a.ranges, { n: k === 'responsorial_psalm' ? 2 : 3 }));
    }
  } else {
    const m = d[0];
    title = m.title;
    for (const s of m.sections.filter((x) => /^(Lectio|Evangelium)/.test(x.id) && x.citation)) {
      const a = s.citation.alternatives[0];
      if (s.id.startsWith('Evangelium')) gospelRanges = a.ranges;
      sections.push(readingSection(s.label, s.citation.text, a.ranges));
    }
  }
  const topics = TOPICS.filter((t) => t.scripture.some((ref) => parseReference(ref).some((r) => gospelRanges.some((g) => rangesOverlap(r, g)))));
  box.innerHTML = `
    <div class="day-head"><div class="day-date">Preparing for Sunday</div><h1 class="day-title">${esc(title)}</h1>
      <p class="hint">The readings with the best homilies and commentaries on each — homilies, Doctors and Popes first. Use “All commentary” for everything.</p>
      <a class="prep-link" href="#/workbench?form=${esc(form)}&date=${esc(date)}">✎ Open the homily workbench</a> <a class="prep-link" href="#/brief?form=${esc(form)}&date=${esc(date)}">⎙ Print a one-page brief for this Sunday</a></div>
    <div id="prep-matins"></div>
    <div id="prep-readings"></div>
    <div id="prep-ccc"></div>
    <div id="prep-trent"></div>
    <div id="prep-gueranger"></div>
    ${topics.length ? `<h2 class="subhead">Teachings in this Gospel</h2><div class="topic-grid">${topics.map((t) => `<a class="topic-card" href="#/topic/${t.id}"><span class="topic-title">${esc(t.title)}</span><span class="topic-sum">${esc(t.summary)}</span></a>`).join('')}</div>` : ''}`;
  if (form === 'ef' && d[0].homily) {
    const h = await getJSON(`breviary/${d[0].homily}.json`).catch(() => null);
    const A = await authors();
    if (h) view.querySelector('#prep-matins').innerHTML = `<section class="proper major matins"><div class="reading-label">Homily at Matins</div><div class="reading-cite">${esc((h.author && A[h.author]?.name) || h.preacherName)}</div><div class="matins-meta">${esc(h.work || '')}${h.work ? ' · ' : ''}on ${esc(h.gospel)} · Roman Breviary</div><div class="proper-text matins-text">${paragraphs(h.text)}</div></section>`;
  }
  if (form === 'of') cccSection(d.celebrations).then((html) => { const el = view.querySelector('#prep-ccc'); if (el) el.innerHTML = html; });
  if (form === 'ef') guerangerSection(date, d[0].title).then((html) => { const el = view.querySelector('#prep-gueranger'); if (el) el.innerHTML = html; });
  if (form === 'ef') { const m = d[0]; goffineSection((m.sections || []).filter((x) => /^(Lectio|Evangelium)/.test(x.id) && x.citation).map((x) => ({ kind: x.id.startsWith('Evangelium') ? 'Gospel' : 'Epistle', ranges: x.citation.alternatives[0].ranges }))).then((html) => { const el = view.querySelector('#prep-ccc'); if (el) el.innerHTML = html; }); }
  {
    const readings = form === 'of' ? OF_KEYS.filter(([k]) => d.readings?.[k]).map(([k]) => ({ ranges: d.readings[k].alternatives[0].ranges })) : [];
    trentSection({ form, date, title, readings, open: true }).then((html) => { const el = view.querySelector('#prep-trent'); if (el) el.innerHTML = html; });
  }
  const list = view.querySelector('#prep-readings');
  for (const s of await Promise.all(sections)) list.append(s);
}
