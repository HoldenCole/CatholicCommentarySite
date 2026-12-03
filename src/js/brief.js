// A one-page brief to print: choose a day on the calendar (either form), then pick which readings, Catechism
// paragraphs, commentary, saints, the Matins homily and your saved excerpts to include; add a title and notes.
// #/brief?form=of&date=YYYY-MM-DD. Choices and notes are kept per day in this browser.
import { liturgyMonth, liturgyRange, versesFor, getJSON } from './data.js';
import { verseHtml, orderedKeys, readingInfo } from './today.js';
import { best } from './sunday.js';
import { cccForDay } from './ccc-sunday.js';
import { goffineFor, goffineHtml } from './goffine.js';
import { trentFor } from './trent.js';
import { guerangerFor, preview as guPreview } from './gueranger.js';
import { excerpt, excerptOf } from './excerpt.js';
import { load as loadStudy } from './study.js';
import { setPref } from './prefs.js';
import { esc, store, isoDate, addDays, longDate, paragraphs, formOf, validDate, prepNav } from './util.js';

const saintFile = (id) => `saints/s/${id.replace(/[^a-z0-9_-]/gi, '_')}.json`;
const memo = (form, date) => `cc.brief.${form}.${date}`;
const PREFS = 'cc.brief.prefs';

async function dayData(form, date) {
  const month = await liturgyMonth(form, date.slice(0, 7));
  const d = month.days[date];
  if (!d) return null;
  const out = { title: '', sub: '', readings: [], saints: [], matins: null, ccc: null };
  if (form === 'of') {
    const main = d.celebrations[0];
    out.title = main.name;
    out.sub = [main.cycle?.replace(/^YEAR /, 'Year ')].filter(Boolean).join(' · ');
    for (const k of orderedKeys(d.readings || {})) {
      if (k === 'gospel_acclamation') continue;
      const a = d.readings[k].alternatives[0];
      out.readings.push({ id: k, label: readingInfo(k)[0], cite: a.text, ranges: a.ranges });
    }
    out.ccc = await cccForDay(d.celebrations, date).catch(() => null);
    const day = await getJSON(`saints/of/${date.slice(5)}.json`).catch(() => []);
    const universal = day.filter(([, gr]) => gr).map(([id]) => id);
    out.saintIds = (universal.length ? universal : day.slice(0, 1).map(([id]) => id)).slice(0, 4);
  } else {
    const m = d[0];
    out.title = m.title;
    for (const s of m.sections.filter((x) => /^(Lectio|Evangelium)/.test(x.id) && x.citation)) {
      const a = s.citation.alternatives[0];
      out.readings.push({ id: s.id, label: s.label, cite: s.citation.text, ranges: a.ranges });
    }
    out.saintIds = (m.saints || []).slice(0, 4);
    if (m.homily) out.matins = await getJSON(`breviary/${m.homily}.json`).catch(() => null);
    out.gueranger = await Promise.all((await guerangerFor(date, m.title).catch(() => [])).map(async (c) => ({ ...c, text: guPreview((await getJSON(`gueranger/${c.id}.json`)).paras) })));
    out.goffine = await goffineFor(out.readings.map((r) => ({ kind: r.id.startsWith('Evangelium') ? 'Gospel' : 'Epistle', ranges: r.ranges }))).catch(() => []);
  }
  out.trent = await Promise.all((await trentFor({ form, date, title: out.title, readings: out.readings }).catch(() => [])).map((r) => getJSON(`trent/${r[0]}.json`).catch(() => null))).then((l) => l.filter(Boolean));
  out.saints = (await Promise.all(out.saintIds.map((id) => getJSON(saintFile(id)).catch(() => null)))).filter(Boolean);
  return out;
}

export async function renderBrief(view, params) {
  view.classList.add('wide');
  let prefs; try { prefs = JSON.parse(store(PREFS) || '{}'); } catch { prefs = {}; }
  if (!prefs || typeof prefs !== 'object') prefs = {};
  const form = formOf(params);
  const date = validDate(params.get('date')) ? params.get('date') : isoDate(new Date());
  const go = (p) => { location.hash = `#/brief?${new URLSearchParams({ form, date, ...p })}`; };
  view.innerHTML = `
    ${prepNav('brief', form, date)}
    <h1 class="page-title no-print">Print a brief</h1>
    <p class="hint no-print">Choose a day, tick what you want, add your own notes, then print. The page shown beside them (below, on a phone) is what prints.</p>
    <div class="toolbar no-print">
      <div class="segmented" role="group" aria-label="Form of the Mass">
        <button data-form="of" aria-pressed="${form === 'of'}">Current calendar</button>
        <button data-form="ef" aria-pressed="${form === 'ef'}">1962 Missal</button>
      </div>
      <div class="datenav"><button class="btn icon" data-day="-1" aria-label="Previous day">‹</button>
        <input type="date" id="b-date" value="${esc(date)}" aria-label="Day">
        <button class="btn icon" data-day="1" aria-label="Next day">›</button>
        <button class="btn" data-sunday>Next Sunday</button></div>
      <button class="btn primary" data-print>⎙ Print</button>
    </div>
    <div class="brief-layout">
      <aside class="brief-choose no-print" id="b-choose"><div class="loading">Loading the day…</div></aside>
      <div class="brief-sheet-wrap"><article class="brief-sheet" id="b-sheet"></article><p class="muted small no-print" id="b-pages"></p></div>
    </div>`;
  view.querySelector('.segmented').onclick = (e) => { const b = e.target.closest('button'); if (b) { setPref('form', b.dataset.form); go({ form: b.dataset.form }); } };
  view.querySelector('.datenav').onclick = (e) => {
    const b = e.target.closest('[data-day]');
    if (b) go({ date: addDays(date, +b.dataset.day) });
    if (e.target.closest('[data-sunday]')) { const d = new Date(`${date}T12:00:00`); go({ date: addDays(date, (7 - d.getDay()) % 7 || 7) }); }
  };
  view.querySelector('#b-date').onchange = (e) => { if (e.target.value) go({ date: e.target.value }); };
  view.querySelector('[data-print]').onclick = () => window.print();

  const choose = view.querySelector('#b-choose'), sheet = view.querySelector('#b-sheet');
  const range = await liturgyRange().catch(() => null);
  if (range?.[form] && (date < range[form].min || date > range[form].max)) { choose.innerHTML = '<div class="error">Readings for that day are not available.</div>'; return; }
  const day = await dayData(form, date).catch(() => null);
  if (!day) { choose.innerHTML = '<div class="error">No readings found for that day.</div>'; return; }

  // commentary candidates per reading (the Sunday-preparation picks: homilies, Doctors and Popes first)
  const picks = await Promise.all(day.readings.map((r) => best(r.ranges, /psalm/i.test(r.label) ? 3 : 6).catch(() => ({ picked: [], A: {} }))));
  const A = picks.find((p) => p.A && Object.keys(p.A).length)?.A || {};
  const candidates = new Map(); // id -> { entry, reading }
  day.readings.forEach((r, i) => picks[i].picked.forEach((e, j) => candidates.set(`c:${r.id}:${j}`, { e, r, match: picks[i].match })));
  const saved = loadStudy().excerpts.slice(0, 30);

  // choices: remembered per day, else sensible defaults
  let stored; try { stored = JSON.parse(store(memo(form, date)) || 'null'); } catch { stored = null; }
  const defaults = new Set([
    ...day.readings.map((r) => `r:${r.id}`), 'ccc',
    ...day.readings.filter((r) => !/psalm/i.test(r.label)).slice(-1).map((r) => `c:${r.id}:0`), // the Gospel's best commentary
    ...day.saints.slice(0, 1).map((s) => `s:${s.id}`),
  ]);
  const state = {
    on: new Set(stored?.on || defaults),
    title: stored?.title || '',
    notes: stored?.notes || '',
    text: prefs.text || 'gospel', // full | gospel (the Gospel in full, the others cited) | cite
    length: prefs.length || 'short', // short | full
  };
  const persist = () => {
    store(memo(form, date), JSON.stringify({ on: [...state.on], title: state.title, notes: state.notes }));
    store(PREFS, JSON.stringify({ text: state.text, length: state.length }));
  };
  const box = (id, label, sub = '') => `<label class="b-opt"><input type="checkbox" data-id="${esc(id)}" ${state.on.has(id) ? 'checked' : ''}> <span>${label}${sub ? ` <span class="muted small">${sub}</span>` : ''}</span></label>`;
  const firstWords = (t, n = 9) => esc(t.replace(/\s+/g, ' ').split(' ').slice(0, n).join(' ')) + '…';

  choose.innerHTML = `
    <div class="b-group"><h2>Title &amp; notes</h2>
      <input type="text" id="b-title" placeholder="Title (optional), e.g. homily title" value="${esc(state.title)}">
      <textarea id="b-notes" rows="5" placeholder="Your outline or notes. They print at the end of the page.">${esc(state.notes)}</textarea></div>
    <div class="b-group"><h2>Readings</h2>
      ${day.readings.map((r) => box(`r:${r.id}`, esc(r.label), esc(r.cite))).join('')}
      <div class="b-seg" role="group" aria-label="Reading text"><button data-text="gospel" aria-pressed="${state.text === 'gospel'}">Gospel in full</button><button data-text="full" aria-pressed="${state.text === 'full'}">All in full</button><button data-text="cite" aria-pressed="${state.text === 'cite'}">Citations only</button></div></div>
    ${day.ccc ? `<div class="b-group"><h2>Catechism</h2>${box('ccc', 'Catechism paragraphs for these readings', `${day.ccc.list.length} themes`)}</div>` : ''}
    <div class="b-group"><h2>Fathers, Doctors &amp; Popes</h2>
      ${day.readings.map((r, i) => (picks[i].picked.length ? `<div class="b-sub">${esc(r.label)}</div>${picks[i].picked.map((e, j) => box(`c:${r.id}:${j}`, `${esc(A[e.a]?.name || '')}`, firstWords(e.q))).join('')}` : '')).join('')}
      <div class="b-seg" role="group" aria-label="Excerpt length"><button data-length="short" aria-pressed="${state.length === 'short'}">Key passage</button><button data-length="full" aria-pressed="${state.length === 'full'}">Whole excerpt</button></div></div>
    ${day.gueranger?.length ? `<div class="b-group"><h2>Guéranger, The Liturgical Year</h2>${day.gueranger.map((c) => box(`gu:${c.id}`, esc(c.title), 'opening paragraph')).join('')}</div>` : ''}
    ${day.goffine?.length ? `<div class="b-group"><h2>Goffine’s Devout Instructions</h2>${day.goffine.map((x) => box(`g:${x.id}`, `On the ${esc(x.kind.toLowerCase())}`, esc(x.ref))).join('')}</div>` : ''}
    ${day.trent?.length ? `<div class="b-group"><h2>The Catechism of Trent</h2>${day.trent.map((x) => box(`t:${x.id}`, esc(x.subject), 'the text and the outline')).join('')}</div>` : ''}
    ${day.matins ? `<div class="b-group"><h2>${day.matins.kind === 'reading' ? 'From the Fathers at Matins' : 'Homily at Matins'}</h2>${box('matins', esc(day.matins.preacherName || 'Homily'), esc(day.matins.work || ''))}</div>` : ''}
    ${day.saints.length ? `<div class="b-group"><h2>Saints of the day</h2>${day.saints.map((s) => box(`s:${s.id}`, esc(s.name), s.quotes.length ? 'life and their own words' : 'life')).join('')}</div>` : ''}
    ${saved.length ? `<div class="b-group"><h2>My saved excerpts</h2>${saved.map((x) => box(`x:${x.key}`, esc(x.author), firstWords(x.text, 7))).join('')}</div>` : ''}`;

  function excerptHtml(e, match) {
    const ex = excerptOf(e, { match });
    return state.length === 'full' && ex.full ? ex.full() : ex.html;
  }

  async function draw() {
    const parts = [];
    parts.push(`<header class="bs-head"><div class="bs-date">${esc(longDate(date))} · ${form === 'of' ? 'Current calendar' : '1962 Missal'}</div>
      <h1 role="heading" aria-level="2">${esc(state.title || day.title)}</h1>${state.title ? `<div class="bs-sub">${esc(day.title)}${day.sub ? ` · ${esc(day.sub)}` : ''}</div>` : day.sub ? `<div class="bs-sub">${esc(day.sub)}</div>` : ''}</header>`);
    const readings = day.readings.filter((r) => state.on.has(`r:${r.id}`));
    if (readings.length) {
      const inFull = (r) => state.text === 'full' || (state.text === 'gospel' && /gospel|evangel/i.test(`${r.id} ${r.label}`) && !/palm/i.test(r.id));
      const cited = readings.filter((r) => !inFull(r));
      if (cited.length) parts.push(`<section class="bs-sec"><h2>Readings</h2><ul class="bs-cites">${cited.map((r) => `<li><b>${esc(r.label)}:</b> ${esc(r.cite)}</li>`).join('')}</ul></section>`);
      {
        for (const r of readings.filter(inFull)) {
          const verses = (await versesFor(r.ranges));
          parts.push(`<section class="bs-sec bs-reading"><h2>${esc(r.label)} <span>${esc(r.cite)}</span></h2><div class="bs-text">${verseHtml(verses, r.ranges[0]?.book)}</div></section>`);
        }
      }
    }
    if (day.ccc && state.on.has('ccc')) {
      parts.push(`<section class="bs-sec"><h2>Catechism</h2><ul class="bs-ccc">${day.ccc.list.map(([rs, theme]) => `<li>${esc(theme)} <span>CCC ${rs.map(([a, b]) => (a === b ? a : `${a}–${b}`)).join(', ')}</span></li>`).join('')}</ul></section>`);
    }
    const chosen = [...candidates].filter(([id]) => state.on.has(id));
    const savedOn = saved.filter((x) => state.on.has(`x:${x.key}`));
    if (chosen.length || savedOn.length) {
      parts.push(`<section class="bs-sec"><h2>From the Fathers, Doctors &amp; Popes</h2>${chosen.map(([, { e, r, match }]) => `<blockquote class="bs-quote">${excerptHtml(e, match)}<cite>— ${esc(A[e.a]?.name || '')}${e.t ? `, ${esc(e.t.replace(/\s+[—–-]\s+read at Matins.*$/i, '').replace(/\s*↗$/, ''))}` : ''} <span>(on ${esc(r.label.toLowerCase())})</span></cite></blockquote>`).join('')}
        ${savedOn.map((x) => `<blockquote class="bs-quote">${paragraphs(x.text)}<cite>— ${esc(x.author)}${x.source ? `, ${esc(x.source)}` : ''}${x.on ? ` <span>(on ${esc(x.on)})</span>` : ''}</cite></blockquote>`).join('')}</section>`);
    }
    if (day.matins && state.on.has('matins')) {
      const h = day.matins;
      const text = state.length === 'full' ? paragraphs(h.text) : excerpt(h.text, {}).html;
      parts.push(`<section class="bs-sec"><h2>${h.kind === 'reading' ? 'From the Fathers at Matins' : 'Homily at Matins'}</h2><blockquote class="bs-quote">${text}<cite>— ${esc(h.preacherName || '')}${h.work ? `, ${esc(h.work)}` : ''} (Roman Breviary)</cite></blockquote></section>`);
    }
    for (const c of (day.gueranger || []).filter((g) => state.on.has(`gu:${g.id}`))) {
      parts.push(`<section class="bs-sec"><h2>Guéranger <span>${esc(c.title)}</span></h2><p>${esc(c.text)}</p></section>`);
    }
    for (const x of (day.trent || []).filter((t) => state.on.has(`t:${t.id}`))) {
      parts.push(`<section class="bs-sec bs-trent"><h2>The Catechism of Trent: ${esc(x.subject)} <span>${esc(x.part || '')}</span></h2>${x.text ? `<p><em>${esc(x.text)}</em></p>` : ''}${x.analysis.filter((p) => !p.startsWith('## ')).map((p) => `<p>${esc(p)}</p>`).join('')}</section>`);
    }
    for (const x of (day.goffine || []).filter((g) => state.on.has(`g:${g.id}`))) {
      parts.push(`<section class="bs-sec bs-goffine"><h2>Goffine on the ${esc(x.kind.toLowerCase())} <span>${esc(x.ref)}</span></h2>${goffineHtml(x.instruction)}</section>`);
    }
    const saints = day.saints.filter((s) => state.on.has(`s:${s.id}`));
    if (saints.length) {
      parts.push(`<section class="bs-sec"><h2>Saints of the day</h2>${saints.map((s) => {
        const q = s.quotes[0];
        return `<div class="bs-saint"><b>${esc(s.name)}</b> ${esc(s.bio)}${q ? `<blockquote class="bs-quote">“${esc(q.t)}”<cite>— ${esc([q.w, q.l].filter(Boolean).join(', '))}</cite></blockquote>` : ''}</div>`;
      }).join('')}</section>`);
    }
    if (state.notes.trim()) parts.push(`<section class="bs-sec bs-notes"><h2>Notes</h2>${paragraphs(state.notes)}</section>`);
    parts.push('<footer class="bs-foot">Glossa · Scripture with the Church. Scripture: Douay-Rheims (Challoner).</footer>');
    sheet.innerHTML = parts.join('');
    // a rough page count at US Letter (10 in of usable height at 96 px/in, scaled to the sheet's width)
    const perPage = sheet.clientWidth * (10 / 7.5);
    const pages = sheet.scrollHeight / perPage;
    view.querySelector('#b-pages').textContent = pages <= 1.02 ? 'Fits on one page.' : `About ${Math.ceil(pages * 10) / 10} pages — untick something or choose “Citations only” / “Key passage” to fit on one.`;
  }

  choose.addEventListener('change', (e) => {
    const id = e.target.dataset?.id;
    if (!id) return;
    if (e.target.checked) state.on.add(id); else state.on.delete(id);
    persist(); draw();
  });
  choose.addEventListener('click', (e) => {
    const b = e.target.closest('[data-text], [data-length]');
    if (!b) return;
    if (b.dataset.text) state.text = b.dataset.text;
    if (b.dataset.length) state.length = b.dataset.length;
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    persist(); draw();
  });
  let t;
  choose.querySelector('#b-title').addEventListener('input', (e) => { state.title = e.target.value; persist(); clearTimeout(t); t = setTimeout(draw, 250); });
  choose.querySelector('#b-notes').addEventListener('input', (e) => { state.notes = e.target.value; persist(); clearTimeout(t); t = setTimeout(draw, 400); });
  await draw();
}
