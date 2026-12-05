// Today's Mass: Ordinary Form (current calendar, USA) or 1962 Missal.
import { cccSection } from './ccc-sunday.js';
import { markWords } from './words.js';
import { goffineSection } from './goffine.js';
import { guerangerSection } from './gueranger.js';
import { renderDeeper } from './deeper.js';
import { seasonOf } from './imitation.js';
import { journeyLine } from './journeys.js';
import { liturgyMonth, liturgyRange, versesFor, getJSON, authors } from './data.js';
import { paragraphs } from './util.js';
import { openPanel, commentaryCount } from './commentary.js';
import { esc, store, isoDate, addDays, longDate, formOf, validDate } from './util.js';
import { fmtRanges, refString } from './format.js';
import { vulgPsalmLabel, toCanonical } from '../lib/versification.js';
import { BIBLE_SCHEME } from './data.js';
import { renderSaints } from './saints.js';
import { decorateDay, dateStrip } from './today-designs.js';
import { design } from './designs.js';
import { storyForReadings } from './story.js';
import { trentSection } from './trent.js';
import { matinsLabel, matinsMeta } from './matins.js';
import { mode, modeKind, setPref } from './prefs.js';

// a reference breaks only between its parts ("Isaiah 35:1-6a, 10"), never inside "Isaiah 35:1-6a"
const refHtml = (t) => String(t || '').split(/(?<=[;,])\s+/).map((x) => `<span class="nw">${esc(x)}</span>`).join(' ');

const ORDINAL = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth'];
const NUM = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9 };
/** Label and liturgical order for a reading key (first_reading, responsorial_psalm_3, epistle, palm_gospel …). */
export function readingInfo(k) {
  let m;
  if (k === 'palm_gospel') return ['Gospel at the Procession with Palms', 0];
  if ((m = k.match(/^(\w+)_reading$/)) && NUM[m[1]]) return [`${ORDINAL[NUM[m[1]]]} Reading`, NUM[m[1]] * 2 - 1];
  if (k === 'responsorial_psalm') return ['Responsorial Psalm', 2];
  if ((m = k.match(/^responsorial_psalm_(\d+)$/))) return ['Responsorial Psalm', +m[1] * 2];
  if (k === 'epistle') return ['Epistle', 40];
  if (k === 'responsorial_psalm_epistle') return ['Responsorial Psalm', 41];
  if (k === 'gospel_acclamation') return ['Gospel Acclamation', 90];
  if (k === 'gospel') return ['Gospel', 99];
  return [k.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()), 50];
}
export const orderedKeys = (r) => Object.keys(r).sort((a, b) => readingInfo(a)[1] - readingInfo(b)[1]);
const GRADES = ['Weekday', 'Commemoration', 'Optional Memorial', 'Memorial', 'Feast', 'Feast of the Lord', 'Solemnity', 'Solemnity'];
// the calendar ranks a Sunday with the solemnities (grade 7); it is called a Sunday
const gradeName = (c, date) => (c.grade === 7 && /Sunday/.test(c.name || '') && new Date(`${date}T12:00:00`).getDay() === 0 && !/Easter Sunday|Palm Sunday|Pentecost/.test(c.name) ? 'Sunday' : GRADES[c.grade] || '');
const OF_COLORS = { purple: 'var(--lc-purple)', violet: 'var(--lc-purple)', white: 'var(--lc-white)', red: 'var(--lc-red)', green: 'var(--lc-green)', rose: 'var(--lc-rose)', pink: 'var(--lc-rose)', black: 'var(--lc-black)', gold: 'var(--lc-gold)' };
const EF_COLORS = { v: 'purple', w: 'white', r: 'red', g: 'green', b: 'black', p: 'rose' };
const EF_RANK = { 1: 'I class', 2: 'II class', 3: 'III class', 4: 'IV class' };
const EF_SCRIPTURE = /^(Lectio|Evangelium)/;

const colorDot = (c) => `<span class="color-dot" style="background:${OF_COLORS[c] || 'var(--line)'}"></span>`;

export async function renderToday(view, params) {
  // a shared link's ?form= shows that calendar without changing the reader's own setting
  const form = formOf(params);
  const asked = params.get('date');
  const date = validDate(asked) ? asked : isoDate(new Date());
  const go = (p) => {
    const q = new URLSearchParams({ form, date, ...p });
    location.hash = `#/today?${q}`;
  };

  view.innerHTML = `
    <div class="toolbar">
      <div class="segmented" role="group" aria-label="Form of the Mass">
        <button data-form="of" aria-pressed="${form === 'of'}"><span class="lbl-long">Current calendar</span><span class="lbl-short">Current</span></button>
        <button data-form="ef" aria-pressed="${form === 'ef'}"><span class="lbl-long">1962 Missal</span><span class="lbl-short">1962</span></button>
      </div>
      <div class="datenav">
        <button class="btn icon" data-day="-1" aria-label="Previous day">‹</button>
        <input type="date" value="${date}" aria-label="Date">
        <button class="btn icon" data-day="1" aria-label="Next day">›</button>
        ${date !== isoDate(new Date()) ? '<button class="btn" data-today>Today</button>' : ''}
      </div>
    </div>
    ${design() === 'c' ? dateStrip(date, form, isoDate(new Date())) : ''}
    <div id="day"><div class="loading">Loading the readings…</div></div>`;
  if (design() === 'c') { view.classList.add('wide'); requestAnimationFrame(() => { const st = view.querySelector('.datestrip'); const on = st?.querySelector('.on'); if (on) st.scrollLeft = on.offsetLeft - st.clientWidth / 2 + on.offsetWidth / 2; }); }

  view.querySelector('.segmented').onclick = (e) => { const b = e.target.closest('button'); if (b) { setPref('form', b.dataset.form); go({ form: b.dataset.form }); } };
  view.querySelector('.datenav').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.day) go({ date: addDays(date, +b.dataset.day) });
    if (b.hasAttribute('data-today')) go({ date: isoDate(new Date()) });
  };
  view.querySelector('input[type=date]').onchange = (e) => e.target.value && go({ date: e.target.value });

  const day = view.querySelector('#day');
  const range = await liturgyRange().catch(() => null);
  const r = range?.[form];
  if (r && (date < r.min || date > r.max)) {
    day.innerHTML = `<h1 class="page-title">No readings for this day</h1><p class="error">Readings for ${esc(longDate(date))} aren’t available. The site covers ${esc(longDate(r.min))} to ${esc(longDate(r.max))}; later years are added automatically as they come within three years. <a href="#/today?form=${form}">Go to today</a>.</p>`;
    return;
  }
  try {
    const month = await liturgyMonth(form, date.slice(0, 7));
    const d = month.days[date];
    if (!d) throw new Error('No data for this date');
    if (form === 'of') await renderOF(day, date, d);
    else await renderEF(day, date, d);
  } catch (err) {
    day.innerHTML = `<h1 class="page-title">Readings not loaded</h1><p class="error">${navigator.onLine ? `Could not load the readings: ${esc(err.message)}` : 'You’re offline, and the readings for this day haven’t been saved on this device yet.'}</p>`;
  }
}

// ------------------------------------------------------------------ Ordinary Form
async function renderOF(el, date, d) {
  const main = d.celebrations[0];
  const others = d.celebrations.slice(1).filter((c) => !c.vigil);
  const vigil = d.celebrations.find((c) => c.vigil);
  const proper = d.celebrations.filter((c) => c.masses.length && (c.grade >= 2 || c.masses.length > 1));
  el.innerHTML = `
    <div class="day-head">
      <div class="day-date">${esc(longDate(date))}</div>
      <h1 class="day-title">${esc(main.name)}</h1>
      <div class="day-meta">
        <span class="meta-pill">${(main.color || []).map(colorDot).join('')}${esc(titleCase((main.color || [])[0] || ''))}</span>
        <span class="meta-pill">${esc(gradeName(main, date))}</span>
        ${main.season ? `<span class="meta-pill">${esc(titleCase(main.season))}</span>` : ''}
        ${main.cycle ? `<span class="meta-pill">${esc(cycleLabel(main.cycle))}</span>` : ''}
      </div>
      <div class="day-links"><a class="prep-link" href="#/daily?form=of&date=${esc(date)}">☼ My daily reading</a><a class="prep-link" href="#/workbench?form=of&date=${esc(date)}">✎ Prepare a homily</a><a class="prep-link" href="#/brief?form=of&date=${esc(date)}">⎙ Print a brief</a><button class="prep-link linklike" data-jump-to="#saints" hidden>✦ Saint of the day</button><a class="prep-link" href="#/rosary">✣ Today’s Rosary</a></div>
      ${journeyLine()}
      ${vigil ? `<div class="also">This evening: <a href="#/today?form=of&date=${esc(addDays(date, 1))}">${esc(vigil.name.replace(/ Vigil Mass$/, ''))} (Vigil Mass) →</a></div>` : ''}
      ${others.length ? `<div class="also">Also: ${others.map((c) => `${esc(c.name)} <span class="muted small">(${esc(GRADES[c.grade] || '')})</span>`).join('; ')}</div>` : ''}
    </div>
    <p class="note">Shown in the Douay-Rheims; Mass in the US uses the NABRE, so the wording differs but the passages are the same.${d.engine ? ' No published reading list covers this day yet, so these citations were worked out from the Lectionary; where it offers a choice, your parish may use the other option.' : ''} ${d.usccb ? `<a href="${esc(d.usccb)}" target="_blank" rel="noopener">USCCB readings ↗</a>` : ''}</p>
    <div id="readings"></div>
    <div id="ccc-day"></div>
    <div id="trent-day"></div>
    <div id="deeper"></div>
    <div id="story-day"></div>
    ${proper.length ? '<div id="proper"></div>' : ''}
    <section id="saints" class="saints" hidden></section>`;
  renderSaints(el.querySelector('#saints'), date);
  showSaintJump(el);
  cccSection(d.celebrations, { date }).then((html) => { const box = el.querySelector('#ccc-day'); if (box) box.innerHTML = html; });
  otherForm(el, 'ef', date);
  if (d.readings) trentSection({ form: 'of', date, title: main.name, readings: Object.values(d.readings).map((c) => ({ ranges: c.alternatives[0].ranges })) }).then((html) => { const box = el.querySelector('#trent-day'); if (box) box.innerHTML = html; });

  const box = el.querySelector('#readings');
  if (d.readings) {
    for (const k of orderedKeys(d.readings)) box.append(await readingCard(readingInfo(k)[0], d.readings[k]));
  }
  if (d.readings) {
    const rs = orderedKeys(d.readings).filter((k) => !/acclamation|palm/.test(k)).map((k) => ({ label: readingInfo(k)[0], ranges: d.readings[k].alternatives[0].ranges }));
    const g = rs.findIndex((r) => /Gospel/.test(r.label));
    if (g >= 0) renderDeeper(el.querySelector('#deeper'), [...rs.filter((_, i) => i !== g), rs[g]], date, seasonOf({ ofSeason: main.season, title: main.name })).catch(() => {});
    el.querySelector('#story-day').innerHTML = storyForReadings(rs.filter((r) => !/Psalm/.test(r.label)));
  }
  {
    const gk = d.readings && (d.readings.gospel ? 'gospel' : orderedKeys(d.readings).find((k) => /gospel/.test(k) && !/palm|acclamation/.test(k)));
    decorateDay(el, { form: 'of', date, title: main.name, color: (main.color || [])[0], gospel: gk ? { ranges: d.readings[gk].alternatives[0].ranges } : null });
  }
  if (proper.length) {
    const wrap = el.querySelector('#proper');
    for (const c of proper) {
      for (const m of c.masses) {
        const det = document.createElement('details');
        det.className = 'collapsible';
        const name = `${c.name}${m.label ? ` — ${m.label}` : ''}`;
        det.innerHTML = `<summary>Readings for ${esc(name)}</summary>`;
        det.addEventListener('toggle', async () => {
          if (!det.open || det.dataset.loaded) return;
          det.dataset.loaded = '1';
          for (const k of orderedKeys(m.readings)) det.append(await readingCard(readingInfo(k)[0], m.readings[k]));
        });
        wrap.append(det);
      }
    }
  }
}

const titleCase = (s) => s.toLowerCase().replace(/(^|\s|_)\w/g, (m) => m.toUpperCase()).replace(/_/g, ' ');
const cycleLabel = (c) => (/^YEAR [ABC]$/.test(c) ? `Sunday cycle ${c.slice(-1)}` : /^YEAR I+$/.test(c) ? `Weekday cycle ${c.slice(5)}` : c);

/** A reading card: citation, Douay text, commentary button. Supports "or" alternatives. */
async function readingCard(label, citation) {
  const card = document.createElement('section');
  card.className = 'reading';
  let alt = 0;
  async function draw() {
    const a = citation.alternatives[alt];
    const verses = (await versesFor(a.ranges));
    const cite = fmtRanges(a.ranges);
    card.innerHTML = `
      <div class="reading-head">
        <div><div class="reading-label">${esc(label)}</div>
        <div class="reading-cite"><a href="#/passage/${encodeURIComponent(refString(a.ranges))}?ps=modern" title="Study this passage">${refHtml(a.text)}</a></div></div>
        <button class="comm-btn" data-comm>Commentary <span class="count">…</span></button>
      </div>
      ${citation.alternatives.length > 1 ? `<div class="alt-cite">or ${citation.alternatives.map((x, i) => i === alt ? '' : `<button class="more" data-alt="${i}">${esc(x.text)}</button>`).filter(Boolean).join(', ')}</div>` : ''}
      <div class="scripture">${verseHtml(verses, a.ranges[0]?.book)}</div>
      ${/gospel/i.test(label) ? '' : '<button class="linklike r-unfold" data-unfold>Read the whole reading</button>'}`;
    // on a phone the readings before the Gospel open on their first lines; the Gospel is read whole
    if (!/gospel/i.test(label) && !opened) {
      card.classList.add('r-folded');
      // a short reading has nothing to hide: no fade, no button
      requestAnimationFrame(() => { const sc = card.querySelector('.scripture'); if (sc && sc.scrollHeight <= sc.clientHeight + 4) card.classList.remove('r-folded'); });
    }
    card.querySelector('[data-comm]').onclick = () => openPanel(a.ranges, { title: cite, subtitle: label });
    commentaryCount(a.ranges).then((n) => { const c = card.querySelector('.count'); if (c) c.textContent = n ? n : '—'; });
  }
  let opened = false;
  card.onclick = (e) => {
    if (e.target.closest('[data-unfold]')) { opened = true; card.classList.remove('r-folded'); return; }
    const b = e.target.closest('[data-alt]'); if (b) { alt = +b.dataset.alt; draw(); }
  };
  await draw();
  return card;
}

export function verseHtml(verses, book) {
  if (!verses.length) return '<p class="muted">Text not available.</p>';
  let html = '';
  let lastC = null;
  for (const v of verses) {
    if (v.c !== lastC) {
      if (lastC !== null) html += '</p>';
      // Psalms get a small heading with both numbers ("Psalm 117 (118)") instead of a long inline label
      if (book === 'PSA') html += `<div class="ps-head">Psalm ${v.c}${vulgPsalmLabel(v.c) !== String(v.c) ? ` <span>(${vulgPsalmLabel(v.c)} in modern Bibles)</span>` : ''}</div>`;
      html += '<p>';
    }
    const label = lastC !== v.c && book !== 'PSA' ? `${v.c}:${v.v}` : v.v;
    // each verse can be tapped for what the saints say on it (initVerseTaps)
    html += `<span class="tv" data-b="${book}" data-c="${v.c}" data-v="${v.v}"><span class="vn">${esc(label)}</span>${markWords(esc(v.text), book, v.c, v.v)}</span> `;
    lastC = v.c;
  }
  return `${html}</p>`;
}

/** Priest mode, both forms: the same day in the other calendar, one tap away */
async function otherForm(el, other, date) {
  if (mode() !== 'priest' || modeKind() !== 'both') return;
  const month = await liturgyMonth(other, date.slice(0, 7)).catch(() => null);
  const d = month?.days?.[date];
  const title = other === 'ef' ? d?.[0]?.title : d?.celebrations?.[0]?.name;
  if (!title) return;
  const head = el.querySelector('.day-head');
  if (!head || head.querySelector('.other-form')) return;
  head.insertAdjacentHTML('beforeend', `<p class="other-form">${other === 'ef' ? 'In the 1962 Missal' : 'In the current calendar'}: <a href="#/today?form=${other}&date=${date}">${esc(title)} →</a></p>`);
}

// ------------------------------------------------------------------ 1962 Missal
async function renderEF(el, date, masses, sel = 0) {
  const m = masses[sel];
  const latin = store('cc.latin') === '1';
  el.innerHTML = `
    <div class="day-head">
      <div class="day-date">${esc(longDate(date))}</div>
      <h1 class="day-title">${esc(m.title)}</h1>
      <div class="day-meta">
        <span class="meta-pill">${(m.colors || []).map((c) => colorDot(EF_COLORS[c] || c)).join('')}${esc(titleCase(EF_COLORS[(m.colors || [])[0]] || ''))}</span>
        <span class="meta-pill">${esc(EF_RANK[m.rank] || '')}</span>
      </div>
      ${m.commemorations?.length ? `<div class="also">Commemoration: ${esc(m.commemorations.join('; '))}</div>` : ''}
      <div class="day-links"><a class="prep-link" href="#/daily?form=ef&date=${esc(date)}">☼ My daily reading</a><a class="prep-link" href="#/workbench?form=ef&date=${esc(date)}">✎ Prepare a homily</a><a class="prep-link" href="#/brief?form=ef&date=${esc(date)}">⎙ Print a brief</a><button class="prep-link linklike" data-jump-to="#saints" hidden>✦ Saint of the day</button><a class="prep-link" href="#/rosary">✣ Today’s Rosary</a></div>
      ${journeyLine()}
      <nav class="day-jumps" aria-label="On this page">${EF_JUMPS.map(([sel, name]) => `<a href="#" data-jump="${sel}" hidden>${name}</a>`).join('')}</nav>
    </div>
    ${masses.length > 1 ? `<div class="tabs" role="tablist">${masses.map((x, i) => `<button role="tab" data-mass="${i}" aria-selected="${i === sel}">${esc(x.title)}</button>`).join('')}</div>` : ''}
    <div class="toolbar" style="margin-bottom:8px"><p class="note" style="margin:0">Propers of the Mass from the 1962 Missale Romanum.</p>
      <div class="segmented" role="group" aria-label="Language"><button data-lang="en" aria-pressed="${!latin}">English</button><button data-lang="both" aria-pressed="${latin}">Latin + English</button></div></div>
    <div id="propers" class="${latin ? 'show-latin' : ''}"></div>
    <div id="gueranger"></div>
    <div id="deeper"></div>
    <div id="story-day"></div>
    <section id="saints" class="saints" hidden></section>`;
  {
    const rs = (m.sections || []).filter((x) => /^(Lectio|Evangelium)/.test(x.id) && x.citation).map((x) => ({ label: x.label, ranges: x.citation.alternatives[0].ranges }));
    if (rs.some((r) => /Gospel|Evangel/i.test(r.label))) renderDeeper(el.querySelector('#deeper'), rs, date, seasonOf({ efId: m.id, title: m.title })).catch(() => {});
    el.querySelector('#story-day').innerHTML = storyForReadings(rs);
  }
  guerangerSection(date, m.title).then((html) => { const g = el.querySelector('#gueranger'); if (g) g.innerHTML = html; });
  const goffineP = goffineSection((m.sections || []).filter((x) => /^(Lectio|Evangelium)/.test(x.id) && x.citation).map((x) => ({ kind: x.id.startsWith('Evangelium') ? 'Gospel' : 'Epistle', ranges: x.citation.alternatives[0].ranges })))
  if (m.saints?.length) { renderSaints(el.querySelector('#saints'), date, m.saints); showSaintJump(el); }

  const box = el.querySelector('#propers');
  for (const s of m.sections) {
    const isScripture = EF_SCRIPTURE.test(s.id);
    const card = document.createElement('section');
    card.className = `proper ${isScripture ? 'major' : ''}`;
    if (s.id.startsWith('Evangelium')) card.dataset.gospel = '';
    card.innerHTML = `
      <div class="reading-head"><div><div class="reading-label">${esc(s.label)}</div>
        ${s.citation ? `<div class="reading-cite" style="${isScripture ? '' : 'font-size:1.05rem'}"><a href="#/passage/${encodeURIComponent(refString(s.citation.alternatives[0].ranges))}?ps=modern">${refHtml(s.citation.text)}</a></div>` : ''}</div>
        ${s.citation ? '<button class="comm-btn" data-comm>Commentary <span class="count">…</span></button>' : ''}</div>
      <div class="proper-cols">
        <div class="proper-text en">${efText(s.en, s.citation?.text)}</div>
        <div class="proper-text la">${efText(s.la, s.citation?.text)}</div>
      </div>`;
    if (s.citation) {
      const ranges = s.citation.alternatives[0].ranges;
      card.querySelector('[data-comm]').onclick = () => openPanel(ranges, { title: fmtRanges(ranges), subtitle: s.label });
      commentaryCount(ranges).then((n) => { card.querySelector('.count').textContent = n ? n : '—'; });
    }
    box.append(card);
    if (s.id.startsWith('Evangelium') && m.homily) box.append(await matinsHomily(m.homily, m.homilyFrom));
    if (s.id.startsWith('Evangelium') && !box.querySelector('#goffine')) { const g = document.createElement('div'); g.id = 'goffine'; box.append(g); }
  }
  // the jump links to what the long propers push far down the page, each shown once its section is there
  const jumps = () => el.querySelectorAll('[data-jump]').forEach((a) => { const t = el.querySelector(a.dataset.jump); const h = !t || !t.textContent.trim() || t.hidden; if (a.hidden !== h) a.hidden = h; });
  el.querySelector('.day-jumps').onclick = (e) => { const a = e.target.closest('[data-jump]'); if (!a) return; e.preventDefault(); el.querySelector(a.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  jumps();
  // the sections arrive one by one; only page content is watched (the links' own hidden flag is not)
  let pend = 0;
  const watch = new MutationObserver(() => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; jumps(); }); });
  watch.observe(el, { childList: true, subtree: true });
  setTimeout(() => watch.disconnect(), 15000);
  goffineP.then((html) => { const g = el.querySelector('#goffine'); if (g) g.innerHTML = html; });
  otherForm(el, 'of', date);
  trentSection({ form: 'ef', date, title: m.title }).then((html) => { const g = el.querySelector('#goffine'); if (g && html && !el.querySelector('#trent-day')) g.insertAdjacentHTML('afterend', `<div id="trent-day">${html}</div>`); });
  {
    const gs = (m.sections || []).find((x) => /^Evangelium/.test(x.id) && x.citation);
    decorateDay(el, { form: 'ef', date, title: m.title, color: EF_COLORS[(m.colors || [])[0]] || (m.colors || [])[0], gospel: gs ? { ranges: gs.citation.alternatives[0].ranges } : null });
  }
  el.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => {
    const on = b.dataset.lang === 'both';
    store('cc.latin', on ? '1' : '0');
    box.classList.toggle('show-latin', on);
    el.querySelectorAll('[data-lang]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }; });
  el.querySelector('.tabs')?.addEventListener('click', (e) => { const b = e.target.closest('[data-mass]'); if (b) renderEF(el, date, masses, +b.dataset.mass); });
}

function efText(s, cite) {
  let t = String(s || '').trim();
  // the citation is already shown in the heading – drop its first repetition in the text
  if (cite) {
    const lines = t.split('\n');
    const i = lines.findIndex((l) => /^\*[^*]+\*$/.test(l.trim()));
    if (i >= 0 && i < 3) lines.splice(i, 1);
    t = lines.join('\n').trim();
  }
  return esc(t)
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/\n{3,}/g, '\n\n');
}

/** The Father's homily read at Matins in the Roman Breviary for this day. */
// the sections of the 1962 page a reader may want to jump to
const EF_JUMPS = [['.proper.major[data-gospel]', 'Gospel'], ['.matins', 'Matins'], ['#goffine', 'Goffine'], ['#gueranger', 'Guéranger'], ['#saints', 'Saints']];

async function matinsHomily(id, from) {
  const card = document.createElement('section');
  card.className = 'proper major matins';
  try {
    const [h, A] = await Promise.all([getJSON(`breviary/${id}.json`), authors()]);
    const name = (h.author && A[h.author]?.name) || h.preacherName;
    const paras = h.text.split(/\n\s*\n/);
    card.innerHTML = `
      <div class="reading-head"><div><div class="reading-label">${matinsLabel(h)}</div>
        <div class="reading-cite">${esc(name)}</div>
        <div class="matins-meta">${matinsMeta(h, from)}</div></div></div>
      <div class="proper-text matins-text">${paragraphs(paras[0])}</div>
      ${paras.length > 1 ? `<div class="proper-text matins-text" hidden>${paragraphs(paras.slice(1).join('\n\n'))}</div><button class="more" data-more-homily>Continue reading</button>` : ''}`;
    card.querySelector('[data-more-homily]')?.addEventListener('click', (e) => { e.target.previousElementSibling.hidden = false; e.target.remove(); });
  } catch {
    card.hidden = true;
  }
  return card;
}

/** Tapping a verse in any reading (Today, My daily reading, a passage, a path…) opens the saints on that verse,
 *  as it does in the Bible. A tap that ends a text selection, or lands on a link or a marked word, is left alone. */
export function initVerseTaps() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('.tv[data-b]');
    if (!el || e.target.closest('a, button, .kw, input, textarea')) return;
    if (String(getSelection?.() || '').trim()) return;
    const book = el.dataset.b, c = +el.dataset.c, v = +el.dataset.v;
    const [cc, cv] = toCanonical(BIBLE_SCHEME, book, c, v);
    document.querySelectorAll('.tv.sel').forEach((x) => x.classList.remove('sel'));
    el.classList.add('sel');
    const ranges = [{ book, start: [cc, cv], end: [cc, cv] }];
    openPanel(ranges, { title: fmtRanges(ranges) });
  });
}

// "Saint of the day" near the top jumps down to it (shown once the saints are there)
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-jump-to]');
  if (!b) return;
  document.querySelector(b.dataset.jumpTo)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
});

/** The jump appears when the saints' section has something in it */
function showSaintJump(el) {
  const sec = el.querySelector('#saints'), jump = el.querySelector('[data-jump-to="#saints"]');
  if (!sec || !jump) return;
  const check = () => { jump.hidden = sec.hidden || !sec.textContent.trim(); };
  new MutationObserver(check).observe(sec, { attributes: true, childList: true, subtree: true });
  check();
}
