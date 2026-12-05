// Homily preparation (#/workbench?form=of&date=YYYY-MM-DD), for any day: Sunday, feast or weekday, in either form.
// Today's page is for reading and praying the readings; this page is for writing about them. On the left, what a
// preacher looks for: how the readings connect, short lines worth quoting, and what the Church teaches on them.
// On the right, the outline: headings, quotations (with their citations) and notes, printed or copied as a handout.
// "+ Homily" on any excerpt anywhere on the site adds it to the homily being prepared. Kept in this browser, one
// outline per day.
import { liturgyMonth, liturgyRange, versesFor, commentaryFor, crossRefs, authors, getJSON } from './data.js';
import { openPanel } from './commentary.js';
import { best, nextSunday } from './sunday.js';
import { trentFor } from './trent.js';
import { cccForDay } from './ccc-sunday.js';
import { cccPages } from './teachings.js';
import { citation, citePlain } from './cite.js';
import { fmtRanges } from './format.js';
import { sentenceScore } from './quality.js';
import { tokenize } from '../lib/search-text.js';
import { TOPICS } from '../lib/topics.js';
import { parseReference, rangesOverlap } from '../lib/reference.js';
import { setPref } from './prefs.js';
import { matinsLabel } from './matins.js';
import { esc, store, isoDate, addDays, longDate, cleanOutline, prepNav, validDate } from './util.js';

const KEY = (form, date) => `cc.wb.${form}.${date}`;
const load = (form, date) => { try { return cleanOutline(JSON.parse(store(KEY(form, date)) || 'null')); } catch { return { title: '', blocks: [] }; } };
const save = (form, date, d) => store(KEY(form, date), JSON.stringify({ ...d, updated: Date.now() }));
const today = () => isoDate(new Date());
/** The homily being prepared: the one last opened, unless its day is past */
const current = () => {
  const [form, date] = (store('cc.wb.current') || '').split('|');
  const f = form || store('cc.form') || 'of';
  return { form: f === 'ef' ? 'ef' : 'of', date: validDate(date) && date >= today() ? date : today() };
};
const TEMPLATE = ['Opening', 'The Word of God', 'What the Fathers saw in it', 'What the Church teaches', 'For our lives', 'Closing'];
// where "+ Add" puts each kind of thing, when the outline has a heading for it
const PLACE = { reading: /word of god|reading|scripture|gospel/i, father: /father|saint|tradition/i, teaching: /church|teach|catechism|doctrine/i };
const taste = (q, n = 220) => { const t = q.replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t; };

/**
 * Put a block in the outline: under the heading the preacher chose (doc.at), else under the heading for its
 * kind, else at the end. Returns the heading it went under, if any.
 */
function place(doc, block, role) {
  const heads = doc.blocks.map((b, i) => [b, i]).filter(([b]) => b.type === 'head');
  let h = heads.find(([b]) => doc.at && b.text === doc.at) || (role && heads.find(([b]) => PLACE[role]?.test(b.text)));
  if (!h) { doc.blocks.push(block); return null; }
  const next = doc.blocks.findIndex((b, i) => i > h[1] && b.type === 'head');
  doc.blocks.splice(next < 0 ? doc.blocks.length : next, 0, block);
  return h[0].text;
}

/** The day a "+ Homily" belongs to: the day on screen (Today, My daily reading, Homily preparation, a brief),
 *  else the homily last worked on */
function contextDay() {
  const [route, query = ''] = (location.hash || '#/today').replace(/^#\/?/, '').split('?');
  const p = new URLSearchParams(query);
  if (/^(today|daily|workbench|brief|)$/.test(route.split('/')[0])) {
    const f = p.get('form') || store('cc.form') || 'of';
    return { form: f === 'ef' ? 'ef' : 'of', date: validDate(p.get('date')) ? p.get('date') : today() };
  }
  return current();
}

/** Add a quotation to the homily being prepared (from the commentary panel anywhere on the site) */
export function addToHomily(q) {
  const { form, date } = contextDay();
  const d = load(form, date);
  const under = place(d, { type: 'quote', text: q.text, who: q.who, cite: q.cite, ref: q.ref || '' }, 'father');
  save(form, date, d);
  toast(`Added to your homily for ${esc(longDate(date))}${under ? `, under “${esc(under)}”` : ''}. <a href="#/workbench?form=${form}&date=${date}">Open it</a>`);
}

function toast(html) {
  document.querySelector('.wb-toast')?.remove();
  const t = document.createElement('div');
  t.className = 'wb-toast no-print';
  t.setAttribute('role', 'status');
  t.innerHTML = html;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 6000);
  addEventListener('hashchange', () => setTimeout(() => t.remove(), 1500), { once: true }); // not carried from page to page
}

async function dayFor(form, date) {
  const month = await liturgyMonth(form, date.slice(0, 7));
  const d = month.days[date];
  if (!d) return null;
  if (form === 'of') {
    const KEYS = [['first_reading', 'First Reading'], ['responsorial_psalm', 'Responsorial Psalm'], ['second_reading', 'Second Reading'], ['gospel', 'Gospel']];
    const main = d.celebrations[0];
    return {
      title: main.name, celebrations: d.celebrations, sunday: new Date(`${date}T12:00:00`).getDay() === 0 || main.grade >= 6,
      readings: KEYS.filter(([k]) => d.readings?.[k]).map(([k, label]) => ({ label, cite: d.readings[k].alternatives[0].text, ranges: d.readings[k].alternatives[0].ranges, gospel: k === 'gospel', psalm: k === 'responsorial_psalm' })),
    };
  }
  const m = d[0];
  return {
    title: m.title, homily: m.homily, homilyFrom: m.homilyFrom, sunday: new Date(`${date}T12:00:00`).getDay() === 0,
    readings: (m.sections || []).filter((x) => /^(Lectio|Evangelium)/.test(x.id) && x.citation).map((x) => ({ label: x.label, cite: x.citation.text, ranges: x.citation.alternatives[0].ranges, gospel: x.id.startsWith('Evangelium') })),
  };
}

/** The sentence or two of a passage most worth quoting: about the readings, saying something of its own (not the
 * verse quoted back, nor a chain of proof texts), short enough to say aloud */
function quotable(q, match) {
  const sents = q.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["'’”)\]]*\s*|[^.!?]+$/g) || [q];
  let bestI = 0, bestS = -1e9;
  sents.slice(0, 40).forEach((s, i) => {
    let hits = 0;
    for (const w of s.split(/\s+/)) if (match(w)) hits++;
    const len = s.length;
    const sc = Math.min(hits, 5) + sentenceScore(s, match.grams) * 2 - (len < 50 ? 6 : 0) - (len > 320 ? (len - 320) / 40 : 0)
      - (/^\s*[,;:)\]a-z]|^\s*(and|but|for|therefore|so)\b/i.test(s) ? 2 : 0) - i * 0.05;
    if (sc > bestS) { bestS = sc; bestI = i; }
  });
  let out = sents[bestI].trim();
  if (out.length < 110 && sents[bestI + 1]) out += ` ${sents[bestI + 1].trim()}`;
  out = out.replace(/^[\s,;:.)\]]+/, '');
  if (/^["“]/.test(out) && /["”]$/.test(out)) out = out.slice(1, -1);
  return taste(out, 420);
}

/** Words the Gospel shares with the other readings: the thread the Lectionary chose them by */
function sharedWords(readings) {
  const g = readings.find((r) => r.gospel);
  if (!g?.text) return [];
  const counts = (t) => { const m = new Map(); for (const w of tokenize(t)) if (w.length >= 4) m.set(w, (m.get(w) || 0) + 1); return m; };
  const gw = counts(g.text);
  const COMMON = new Set(`lord god came come cometh went shall said saying saith made make maketh great day days man men people thing know
    knew like upon every behold among also give gave given take took taken see saw seen many hand hands name house shew shewed done
    called call according together another written rise risen shalt hast wilt didst dost thine doeth spake spoken answered answering
    word words time times place sent send unto therefore before after again away whole first last even yet would could should might
    being there their another heard hear begin began brought bring forth went going speak spoke tell told year
    things little much able`.split(/\s+/));
  const out = [];
  for (const r of readings) {
    if (r === g || !r.text) continue;
    const rw = counts(r.text);
    for (const [w, n] of gw) if (rw.has(w) && !COMMON.has(w)) out.push({ w, n: n + rw.get(w), in: r.label });
  }
  const merged = new Map();
  for (const x of out) { const p = merged.get(x.w); if (p) { p.n += x.n; p.in.push(x.in); } else merged.set(x.w, { ...x, in: [x.in] }); }
  return [...merged.values()].sort((a, b) => b.in.length - a.in.length || b.n - a.n).slice(0, 8);
}

/** Cross-references from one reading into another */
async function links(readings) {
  const out = [];
  for (const r of readings) {
    const refs = await crossRefs(r.ranges, 60).catch(() => []);
    for (const x of refs) {
      const other = readings.find((o) => o !== r && o.ranges.some((y) => rangesOverlap(x.range, y)));
      if (other && !out.some((o) => o.a === other && o.b === r)) out.push({ a: r, b: other, range: x.range });
    }
  }
  return out.slice(0, 4);
}

export async function renderWorkbench(view, params) {
  view.classList.add('wide');
  const asked = params.get('form');
  const form = asked === 'ef' || asked === 'of' ? asked : current().form;
  // opened without a day (the menu, a quick link): today's homily
  const date = validDate(params.get('date')) ? params.get('date') : today();
  store('cc.wb.current', `${form}|${date}`);
  const go = (p) => { location.hash = `#/workbench?${new URLSearchParams({ form, date, ...p })}`; };
  const range = await liturgyRange().catch(() => null);
  const inRange = !range?.[form] || (date >= range[form].min && date <= range[form].max);
  const day = inRange ? await dayFor(form, date).catch(() => null) : null;
  let doc = load(form, date);
  const put = () => save(form, date, doc);
  const sun = nextSunday();

  view.innerHTML = `<div class="wb" data-here="#/workbench?form=${form}&date=${date}">
    ${prepNav('workbench', form, date)}
    <div class="wb-head">
      <div><h1 class="page-title">Homily preparation</h1>
        <p class="wb-day"><strong>${esc(day?.title || 'No readings for this day')}</strong> · ${esc(longDate(date))}</p></div>
      <div class="wb-nav no-print">
        <div class="segmented" role="group" aria-label="Form"><button data-form="of" aria-pressed="${form === 'of'}">Current</button><button data-form="ef" aria-pressed="${form === 'ef'}">1962</button></div>
        <button class="btn icon" data-step="-1" aria-label="Previous day">‹</button>
        <input type="date" class="wb-date" value="${esc(date)}" aria-label="Day">
        <button class="btn icon" data-step="1" aria-label="Next day">›</button>
        ${date !== today() ? '<button class="btn" data-go-day="today">Today</button>' : ''}
        ${date !== sun ? '<button class="btn" data-go-day="sunday">Next Sunday</button>' : ''}
      </div>
    </div>
    <div class="wb-cols">
      <aside class="wb-src no-print">
        <nav class="wb-jumps" aria-label="On this side"><a href="#wb-readings">Readings</a><a href="#wb-links">How they connect</a><a href="#wb-lines">Lines to quote</a><a href="#wb-church">Church teaching</a><a href="#wb-outline" class="wb-jump-out">My outline ↓</a></nav>
        <section id="wb-readings" class="wb-sec"><h2 class="wb-h2">The readings</h2>
        ${day ? '' : `<p class="error">${inRange ? 'No readings found for this day.' : 'Readings for this day are not loaded yet.'}</p>`}
        ${(day?.readings || []).map((r, i) => `<div class="wb-reading" data-r="${i}">
          <div class="reading-label">${esc(r.label)}</div><div class="wb-cite">${esc(r.cite)}</div>
          <p class="wb-text" data-rtext="${i}">…</p>
          <div class="wb-acts"><button class="linklike" data-add-reading="${i}">+ Add the text</button> · <a href="#/passage/${encodeURIComponent(fmtRanges(r.ranges))}">Read in full</a> · <button class="linklike" data-open="${i}">All commentary</button></div>
        </div>`).join('')}</section>
        <section id="wb-links" class="wb-sec"><h2 class="wb-h2">How they connect</h2><div data-links><span class="muted small">Comparing the readings…</span></div></section>
        <section id="wb-lines" class="wb-sec"><h2 class="wb-h2">Lines to quote</h2><p class="hint">A sentence or two from the best commentary on each reading, short enough to say aloud. “Show more” gives the passage around it.</p><div data-lines></div></section>
        <section id="wb-church" class="wb-sec"><h2 class="wb-h2">What the Church teaches</h2><div data-church><span class="muted small">Looking for the Church’s teaching on these readings…</span></div></section>
      </aside>
      <section class="wb-out" id="wb-outline">
        <input class="wb-title" data-title placeholder="Title of the homily" value="${esc(doc.title)}">
        <p class="muted small no-print" data-at-note></p>
        <ol class="wb-blocks" data-blocks></ol>
        <div class="wb-print" data-print-copy></div>
        <div class="wb-add no-print">
          <button class="btn" data-new="head">+ Heading</button><button class="btn" data-new="note">+ Note</button>
          <span class="wb-spacer"></span>
          <button class="btn" data-copy-all>Copy as text</button><button class="btn" data-wb-print>Print</button><button class="btn ghost" data-clear>Clear</button>
        </div>
        <p class="muted small no-print">Saved in this browser as you work, one outline for each day. For a one-page sheet of the readings and the best commentary, <a href="#/brief?form=${form}&date=${date}">print a brief</a>.</p>
      </section>
    </div></div>`;

  // the jump links scroll within the page (the address keeps the day)
  view.querySelector('.wb-jumps').onclick = (e) => {
    const a = e.target.closest('a[href^="#wb-"]');
    if (!a) return;
    e.preventDefault();
    view.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  const blocksEl = view.querySelector('[data-blocks]');
  // the writer's own line breaks kept: a blank line starts a paragraph, a single one breaks the line
  const paras = (t) => String(t || '').split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
  const printCopy = () => {
    view.querySelector('[data-print-copy]').innerHTML = `${doc.title ? `<h2>${esc(doc.title)}</h2>` : ''}<p class="muted">${esc(day?.title || '')} · ${esc(longDate(date))}</p>${doc.blocks.map((b) => (b.type === 'head' ? `<h3>${esc(b.text)}</h3>` : b.type === 'note' ? paras(b.text) : `<blockquote>${paras(b.text)}<footer>${b.type === 'quote' ? `— ${esc(b.who || '')}` : esc(b.ref)}${b.cite ? `<br><small>${esc(citePlain(b.cite))}</small>` : ''}</footer></blockquote>`)).join('')}`;
  };
  const draw = (flash = -1) => {
    printCopy();
    const heads = doc.blocks.filter((b) => b.type === 'head').map((b) => b.text);
    if (doc.at && !heads.includes(doc.at)) doc.at = '';
    view.querySelector('[data-at-note]').textContent = heads.length ? (doc.at ? `New items go under “${doc.at}”. Tap ◎ on another heading to change.` : 'New items go under the heading that fits them. Tap ◎ on a heading to send everything there.') : '';
    if (!doc.blocks.length) {
      blocksEl.innerHTML = `<li class="wb-empty">Your outline is empty. <button class="linklike" data-template>Start with headings</button> (${TEMPLATE.join(' · ')}), or use “+ Add” on the readings, quotations and teaching.</li>`;
      return;
    }
    blocksEl.innerHTML = doc.blocks.map((b, i) => `<li class="wb-b wb-t-${b.type}${i === flash ? ' wb-flash' : ''}" data-i="${i}">
      ${b.type === 'head' ? `<div class="wb-hrow"><input class="wb-h" data-edit="${i}" value="${esc(b.text)}" aria-label="Heading"><button class="icon-mini wb-at no-print" data-at="${i}" aria-pressed="${doc.at === b.text}" title="Add new items here" aria-label="Add new items under this heading">◎</button></div>` : ''}
      ${b.type === 'note' ? `<textarea class="wb-note" data-edit="${i}" rows="${Math.max(2, Math.ceil((b.text || '').length / 70))}" placeholder="Your words…" aria-label="Note">${esc(b.text)}</textarea>` : ''}
      ${b.type === 'quote' ? `<blockquote><textarea class="wb-q" data-edit="${i}" rows="${Math.min(10, Math.max(3, Math.ceil(b.text.length / 80)))}" aria-label="Quotation (shorten it as you like)">${esc(b.text)}</textarea><footer>— ${esc(b.who || '')}${b.ref ? `, on ${esc(b.ref)}` : ''}</footer>${b.cite ? `<small class="wb-cite-note">${esc(citePlain(b.cite))}</small>` : ''}</blockquote>` : ''}
      ${b.type === 'reading' ? `<blockquote class="wb-scripture"><textarea class="wb-q" data-edit="${i}" rows="${Math.min(8, Math.max(2, Math.ceil(b.text.length / 80)))}">${esc(b.text)}</textarea><footer>${esc(b.ref)}</footer></blockquote>` : ''}
      <span class="wb-ctl no-print"><button class="icon-mini" data-up="${i}" aria-label="Move up">↑</button><button class="icon-mini" data-down="${i}" aria-label="Move down">↓</button><button class="icon-mini" data-del="${i}" aria-label="Remove">✕</button></span>
    </li>`).join('');
  };
  draw();
  if (!day) { view.querySelector('[data-links]').innerHTML = ''; view.querySelector('[data-church]').innerHTML = ''; }
  const readings = day?.readings || [];
  const add = (block, role, btn) => {
    const under = place(doc, block, role);
    put();
    draw(doc.blocks.indexOf(block));
    if (btn) { btn.textContent = '✓ Added'; btn.disabled = true; }
    toast(under ? `Added under “${esc(under)}”.` : 'Added to the outline.');
  };

  // ---- the readings' text, and how they connect
  const A = await authors();
  await Promise.all(readings.map(async (r, i) => {
    r.text = (await versesFor(r.ranges)).map((v) => v.text).join(' ');
    const el = view.querySelector(`[data-rtext="${i}"]`);
    if (el) el.textContent = taste(r.text, 260);
  }));
  if (day) {
    const gospel = readings.find((r) => r.gospel);
    const words = sharedWords(readings);
    const xr = await links(readings);
    const topics = TOPICS.filter((t) => t.scripture.some((ref) => { try { return parseReference(ref).some((x) => readings.some((r) => r.ranges.some((g) => rangesOverlap(x, g)))); } catch { return false; } })).slice(0, 5);
    const parts = [];
    if (words.length) parts.push(`<p><strong>Words the Gospel shares with the other readings:</strong> ${words.map((w) => `<a href="#/search?q=${encodeURIComponent(w.w)}" title="Also in the ${esc(w.in.join(', '))}">${esc(w.w)}</a> <span class="muted small">(${esc(w.in.map((x) => x.replace(/ Reading$| Psalm$/, '')).join(', '))})</span>`).join(' · ')}</p>`);
    if (xr.length) parts.push(`<p><strong>Where one reading points to another:</strong></p><ul class="wb-xr">${xr.map((x) => `<li>${esc(x.a.label)} (${esc(x.a.cite)}) → ${esc(x.b.label)}, <a href="#/passage/${encodeURIComponent(fmtRanges([x.range]))}">${esc(fmtRanges([x.range]))}</a></li>`).join('')}</ul>`);
    if (topics.length) parts.push(`<p><strong>Teachings drawn from these readings:</strong> ${topics.map((t) => `<a href="#/topic/${t.id}">${esc(t.title)}</a>`).join(' · ')}</p>`);
    if (!parts.length) parts.push(`<p class="muted small">No shared words or cross-references found between these readings${gospel ? '' : ' (no Gospel listed)'}.</p>`);
    view.querySelector('[data-links]').innerHTML = parts.join('');
  }

  // ---- lines to quote: the best commentary on each reading, cut to a sentence or two
  const linesEl = view.querySelector('[data-lines]');
  const picks = [];
  for (const [i, r] of readings.entries()) {
    const sec = document.createElement('div');
    sec.className = 'wb-reading';
    sec.innerHTML = `<div class="reading-label">${esc(r.label)} <span class="muted">· ${esc(r.cite)}</span></div><div class="small muted">Finding the best commentary…</div>`;
    linesEl.append(sec);
    best(r.ranges, r.psalm ? 2 : 4).then(({ A: AA, picked, match }) => {
      const list = picked.filter((e) => !e.m && e.k !== 'summa').slice(0, r.psalm ? 2 : 3);
      sec.innerHTML = `<div class="reading-label">${esc(r.label)} <span class="muted">· ${esc(r.cite)}</span></div>${list.length ? list.map((e) => {
        const j = picks.push({ e, a: AA[e.a], r, line: quotable(e.q, match) }) - 1;
        return `<div class="wb-pick"><p data-line="${j}">“${esc(picks[j].line)}”</p><div class="small"><b>${esc(AA[e.a].name)}</b>${e.t ? `, ${esc(e.t.replace(/\s*[—(].*$/, '').slice(0, 60))}` : ''} · <button class="linklike" data-pick="${j}">+ Add</button> · <button class="linklike" data-more="${j}">Show more</button></div></div>`;
      }).join('') : '<p class="muted small">No commentary on this reading yet.</p>'} <button class="linklike small" data-open="${i}">All commentary on it</button>`;
    }).catch(() => { sec.querySelector('.small').textContent = 'Could not load the commentary.'; });
  }

  // ---- what the Church teaches: the Catechism, the Roman Catechism, the popes and St Thomas on these readings
  const church = [];
  const churchEl = view.querySelector('[data-church]');
  const teach = async () => {
    const out = [];
    if (form === 'of' && day) {
      const ccc = await cccForDay(day.celebrations, date).catch(() => null);
      if (ccc) {
        const rows = await Promise.all(ccc.list.map(async ([ranges, theme]) => {
          const ls = await Promise.all(ranges.map(async ([a, b]) => { const p = (await cccPages(a, b).catch(() => []))[0]; const lab = a === b ? `${a}` : `${a}–${b}`; return p ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${lab}</a>` : lab; }));
          const j = church.push({ type: 'note', text: `Catechism of the Catholic Church: ${theme} (§${ranges.map(([a, b]) => (a === b ? a : `${a}–${b}`)).join(', ')})` }) - 1;
          return `<li>${esc(theme)}: ${ls.join(', ')} <button class="linklike small" data-church-add="${j}">+ Add</button></li>`;
        }));
        out.push(`<h3 class="wb-h3">The Catechism</h3><p class="hint">The paragraphs the Holy See’s <em>Homiletic Directory</em> (2014) suggests for ${esc(ccc.name)}.</p><ul class="wb-list">${rows.join('')}</ul>`);
      }
    }
    if (day) {
      const rows = await trentFor({ form, date, title: day.title, readings }).catch(() => []);
      for (const row of rows.slice(0, 1)) {
        const t = await getJSON(`trent/${row[0]}.json`).catch(() => null);
        if (!t?.analysis?.length) continue;
        const paras = t.analysis.filter((p) => !p.startsWith('## '));
        out.push(`<h3 class="wb-h3">The Catechism of Trent: ${esc(t.subject)}</h3>
          ${row.trad ? `<p class="hint">Set for this Sunday in the traditional calendar, on ${esc(fmtRanges(row[5]))}.</p>` : '<p class="hint">The outline the Roman Catechism, written for parish priests, gives for an instruction on this day.</p>'}
          ${paras.slice(0, 6).map((p) => { const j = church.push({ type: 'note', text: p }) - 1; return `<div class="wb-pick"><p>${esc(taste(p, 200))}</p><button class="linklike small" data-church-add="${j}">+ Add as a note</button></div>`; }).join('')}
          <p class="small"><a href="#/trent/${row[0]}">The whole instruction</a></p>`);
      }
      // the popes and the Summa, on any day
      const entries = (await Promise.all(readings.map((r) => commentaryFor(r.ranges).then((es) => es.map((e) => ({ e, r }))).catch(() => []))))
        .flat();
      const seen = new Set();
      // only what is about these verses: a citation of a whole chapter or book ("Romans 15") says little about
      // this Mass, so it is left out; the most focused come first
      const span = (e) => (e.e[0] - e.s[0]) * 30 + Math.min(e.e[1], 40) - Math.min(e.s[1], 40) + 1;
      const focused = ({ e }) => e.s && e.e && span(e) <= 8;
      const papal = entries.filter(focused).filter(({ e }) => e.m && e.q && !seen.has(e.q) && seen.add(e.q)).sort((x, y) => (y.r.gospel - x.r.gospel) || (A[y.e.a]?.year || 0) - (A[x.e.a]?.year || 0)).slice(0, 4);
      if (papal.length) {
        out.push(`<h3 class="wb-h3">The popes</h3><ul class="wb-list">${papal.map(({ e, r }) => {
          const c = citation({ a: A[e.a], t: e.t, k: e.k, u: e.u, on: fmtRanges(r.ranges) });
          const j = church.push({ type: 'quote', text: `In summary: ${e.q}`, who: A[e.a]?.name || '', cite: c.note, ref: fmtRanges(r.ranges) }) - 1;
          return `<li><span class="sum-tag">In summary</span> ${esc(e.q)} <span class="muted small">${esc(A[e.a]?.name || '')}, ${esc(e.t)}</span> ${e.u ? `<a class="small" href="${esc(e.u)}" target="_blank" rel="noopener">vatican.va ↗</a>` : ''} <button class="linklike small" data-church-add="${j}">+ Add</button></li>`;
        }).join('')}</ul>`);
      }
      const summa = entries.filter(focused).filter(({ e, r }) => e.k === 'summa' && !r.psalm && !seen.has(e.t) && seen.add(e.t)).sort((x, y) => (y.r.gospel - x.r.gospel) || span(x.e) - span(y.e)).slice(0, 4);
      if (summa.length) {
        out.push(`<h3 class="wb-h3">St Thomas, <em>Summa Theologica</em></h3><ul class="wb-list">${summa.map(({ e, r }) => {
          const title = e.t.replace(/^Summa Theologica\s*/, '');
          const j = church.push({ type: 'note', text: `St Thomas, Summa Theologica ${title} (on ${fmtRanges(r.ranges)})` }) - 1;
          return `<li><a href="${esc(e.u)}">${esc(title)}</a> <span class="muted small">on ${esc(fmtRanges(r.ranges))}</span> <button class="linklike small" data-church-add="${j}">+ Add</button></li>`;
        }).join('')}</ul>`);
      }
      if (form === 'ef' && day.homily) {
        const h = await getJSON(`breviary/${day.homily}.json`).catch(() => null);
        if (h) {
          const who = (h.author && A[h.author]?.name) || h.preacherName || '';
          const hc = citation({ a: A[h.author] || { name: who }, t: h.work || '', b: true, on: h.gospel || '' });
          const j = church.push({ type: 'quote', text: taste(h.text, 600), who, cite: hc.note, ref: h.gospel || '' }) - 1;
          out.unshift(`<h3 class="wb-h3">${esc(matinsLabel(h))}</h3><p class="wb-text">${esc(taste(h.text, 300))}</p><p class="small"><b>${esc(who)}</b> · <button class="linklike" data-church-add="${j}">+ Add the opening</button> · <a href="#/today?form=ef&date=${date}">Read it in full on the day’s page</a></p>`);
        }
      }
    }
    churchEl.innerHTML = out.join('') || '<p class="muted small">Nothing collected on these readings yet.</p>';
  };
  teach();

  view.querySelector('.wb-date').addEventListener('change', (e) => { if (validDate(e.target.value)) go({ date: e.target.value }); });
  view.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.form) { setPref('form', b.dataset.form); go({ form: b.dataset.form }); return; }
    if (b.dataset.step) { go({ date: addDays(date, +b.dataset.step) }); return; }
    if (b.dataset.goDay) { go({ date: b.dataset.goDay === 'today' ? today() : sun }); return; }
    if (b.dataset.open != null) { const r = readings[+b.dataset.open]; openPanel(r.ranges, { title: fmtRanges(r.ranges), subtitle: r.label }); return; }
    if (b.dataset.more != null) {
      const p = picks[+b.dataset.more];
      const el = view.querySelector(`[data-line="${b.dataset.more}"]`);
      const open = b.textContent === 'Show more';
      el.textContent = open ? taste(p.e.q, 1600) : `“${p.line}”`;
      b.textContent = open ? 'Show less' : 'Show more';
      return;
    }
    if (b.dataset.addReading != null) { const r = readings[+b.dataset.addReading]; add({ type: 'reading', text: r.text || '', ref: `${r.label}: ${r.cite}` }, 'reading', b); return; }
    if (b.dataset.pick != null) {
      const p = picks[+b.dataset.pick];
      const c = citation({ a: p.a, t: p.e.t, k: p.e.k, u: p.e.u, b: !!p.e.b, on: fmtRanges(p.r.ranges) });
      const open = view.querySelector(`[data-more="${b.dataset.pick}"]`)?.textContent === 'Show less';
      add({ type: 'quote', text: open ? p.e.q.replace(/\s+/g, ' ').trim() : p.line, who: p.a.name, cite: c.note, ref: fmtRanges(p.r.ranges) }, 'father', b);
      return;
    }
    if (b.dataset.churchAdd != null) { add({ ...church[+b.dataset.churchAdd] }, 'teaching', b); return; }
    if (b.dataset.at != null) { const t = doc.blocks[+b.dataset.at].text; doc.at = doc.at === t ? '' : t; }
    else if (b.dataset.new) {
      const blk = { type: b.dataset.new, text: '' };
      if (b.dataset.new === 'head') doc.blocks.push(blk); else place(doc, blk, null);
      put(); draw();
      blocksEl.querySelector(`[data-i="${doc.blocks.indexOf(blk)}"] [data-edit]`)?.focus();
      return;
    } else if (b.hasAttribute('data-template')) doc.blocks = TEMPLATE.map((text) => ({ type: 'head', text }));
    else if (b.dataset.up != null) { const i = +b.dataset.up; if (i > 0) [doc.blocks[i - 1], doc.blocks[i]] = [doc.blocks[i], doc.blocks[i - 1]]; }
    else if (b.dataset.down != null) { const i = +b.dataset.down; if (i < doc.blocks.length - 1) [doc.blocks[i + 1], doc.blocks[i]] = [doc.blocks[i], doc.blocks[i + 1]]; }
    else if (b.dataset.del != null) doc.blocks.splice(+b.dataset.del, 1);
    else if (b.hasAttribute('data-clear')) { if (!confirm('Clear this outline?')) return; doc = { title: '', blocks: [] }; view.querySelector('[data-title]').value = ''; }
    else if (b.hasAttribute('data-wb-print')) { window.print(); return; }
    else if (b.hasAttribute('data-copy-all')) {
      // every quotation the same way: the words, the writer and a note number; the full references gathered at the end
      const notes = [];
      const quote = (x) => {
        const c = x.cite ? citePlain(x.cite) : x.ref ? `${x.who}, on ${x.ref}.` : '';
        let n = c ? notes.indexOf(c) + 1 : 0;
        if (c && !n) n = notes.push(c);
        return `“${x.text}” — ${x.who || 'Unknown'}${n ? ` [${n}]` : ''}`;
      };
      const body = doc.blocks.map((x) => (x.type === 'head' ? `\n${x.text.toUpperCase()}` : x.type === 'quote' ? quote(x) : x.type === 'reading' ? `${x.text} (${x.ref})` : x.text));
      const text = [doc.title, `${day?.title || ''} · ${longDate(date)}`, ...body, notes.length ? `\nNOTES\n${notes.map((c, i) => `${i + 1}. ${c}`).join('\n')}` : ''].filter(Boolean).join('\n\n');
      navigator.clipboard?.writeText(text).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy as text'; }, 1500); });
      return;
    } else return;
    put();
    draw();
  });
  view.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches('[data-title]')) { doc.title = t.value; put(); printCopy(); return; }
    if (t.dataset.edit != null) {
      const blk = doc.blocks[+t.dataset.edit];
      if (blk.type === 'head' && doc.at === blk.text) doc.at = t.value;
      blk.text = t.value; put(); printCopy();
    }
  });
}
