// My daily reading (#/daily?date=): a page each reader composes from the day's Gospel and readings, the Fathers,
// a homily, the Imitation of Christ, the saint and the Martyrology, a psalm, Proverbs, a teaching, the Catechism,
// Guéranger and Goffine (1962), and a journal; with a guided way to pray with the Gospel (lectio divina).
// Choices are kept in this browser (cc.daily); the journal per day (cc.daily.note.<date>).
import { liturgyMonth, liturgyRange, versesFor, passageVerses, getJSON, commentaryFor, authors } from './data.js';
import { verseHtml, orderedKeys, readingInfo } from './today.js';
import { best } from './sunday.js';
import { openPanel } from './commentary.js';
import { excerptOf, keywordMatcher } from './excerpt.js';
import { chapterForReadings, seasonOf, seasonLabel } from './imitation.js';
import { journeyLine } from './journeys.js';
import { cccSection } from './ccc-sunday.js';
import { guerangerFor, preview as guPreview } from './gueranger.js';
import { goffineFor, goffineHtml } from './goffine.js';
import { trentFor } from './trent.js';
import { mysteryForDay } from './rosary.js';
import { parseReference as pr } from '../lib/reference.js';
import { TOPICS } from '../lib/topics.js';
import { parseReference } from '../lib/reference.js';
import { fmtRanges, refString } from './format.js';
import { esc, store, isoDate, addDays, longDate, paragraphs, validDate } from './util.js';
import { matinsMeta } from './matins.js';
import { pref } from './prefs.js';

const SECTIONS = [
  ['gospel', 'Today’s Gospel', 'The Gospel of the day’s Mass'],
  ['readings', 'The other readings', 'First reading, psalm and second reading (or the Epistle)'],
  ['father', 'A Father on the Gospel', 'The best homily or commentary on today’s Gospel'],
  ['more', 'More voices on the Gospel', 'Two more writers on it: Doctors, Popes, mystics'],
  ['matins', 'The homily at Matins', '1962 calendar: the Father read at Matins'],
  ['imitation', 'The Imitation of Christ', 'A chapter a day, the whole book about three times a year'],
  ['saint', 'The saint of the day', 'Life and their own words'],
  ['martyrology', 'The Roman Martyrology', 'The saints remembered today'],
  ['psalm', 'A psalm', 'The Psalter in order, a psalm a day'],
  ['proverbs', 'A chapter of Proverbs', 'The chapter for the day of the month'],
  ['teaching', 'A teaching', 'One of the Church’s teachings, in turn'],
  ['catechism', 'The Catechism on the readings', 'Sundays and holy days (current calendar)'],
  ['gueranger', 'Dom Guéranger', '1962 calendar: The Liturgical Year for today'],
  ['goffine', 'Goffine on the Gospel', '1962 calendar: Devout Instructions'],
  ['rosary', 'A mystery of the Rosary', 'One of the day’s mysteries, with its Scripture, to ponder'],
  ['trent', 'The Catechism of Trent', 'Sundays and holydays: the Roman Catechism’s instruction'],
  ['journal', 'My journal', 'Your notes for today, kept in this browser'],
];
const DEFAULT = { order: ['gospel', 'father', 'imitation', 'saint', 'psalm', 'journal', 'readings', 'more', 'matins', 'martyrology', 'proverbs', 'teaching', 'catechism', 'gueranger', 'goffine', 'trent', 'rosary'], on: ['gospel', 'father', 'imitation', 'saint', 'journal'] };
const prefs = () => {
  let p;
  try { p = { ...DEFAULT, ...JSON.parse(store('cc.daily') || '{}') }; } catch { p = { ...DEFAULT }; }
  if (!Array.isArray(p.order)) p.order = DEFAULT.order;
  if (!Array.isArray(p.on)) p.on = DEFAULT.on;
  // sections added since the order was saved go at the end, so they can be found and turned on
  p.order = [...p.order.filter((k) => DEFAULT.order.includes(k)), ...DEFAULT.order.filter((k) => !p.order.includes(k))];
  return p;
};
const savePrefs = (p) => store('cc.daily', JSON.stringify(p));
const dayOfYear = (iso) => { const d = new Date(`${iso}T12:00:00`); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); };
const saintFile = (id) => `saints/s/${id.replace(/[^a-z0-9_-]/gi, '_')}.json`;

async function dayData(form, date) {
  const month = await liturgyMonth(form, date.slice(0, 7));
  const d = month.days[date];
  if (!d) return null;
  const out = { title: '', readings: [], saints: [], matins: null, celebrations: null, efTitle: null, efReadings: [] };
  if (form === 'of') {
    out.title = d.celebrations[0].name;
    out.celebrations = d.celebrations;
    out.season = seasonOf({ ofSeason: d.celebrations[0].season, title: out.title });
    for (const k of orderedKeys(d.readings || {})) {
      if (/acclamation|palm/.test(k)) continue;
      const a = d.readings[k].alternatives[0];
      out.readings.push({ label: readingInfo(k)[0], cite: a.text, ranges: a.ranges, gospel: k === 'gospel' });
    }
    const day = await getJSON(`saints/of/${date.slice(5)}.json`).catch(() => []);
    const universal = day.filter(([, gr]) => gr).map(([id]) => id);
    out.saintIds = (universal.length ? universal : day.slice(0, 1).map(([id]) => id)).slice(0, 2);
  } else {
    const m = d[0];
    out.title = out.efTitle = m.title;
    out.season = seasonOf({ efId: m.id, title: m.title });
    // a saint's day in the 1962 calendar carries no season of its own: take it from the same date
    if (out.season === 'ordinary' && !/^tempora:Pent/.test(m.id || '')) {
      const of = (await liturgyMonth('of', date.slice(0, 7)).catch(() => null))?.days?.[date]?.celebrations?.[0];
      if (of) out.season = seasonOf({ ofSeason: of.season, title: m.title });
    }
    for (const s of m.sections.filter((x) => /^(Lectio|Evangelium)/.test(x.id) && x.citation)) {
      const a = s.citation.alternatives[0];
      out.readings.push({ label: s.label, cite: s.citation.text, ranges: a.ranges, gospel: s.id.startsWith('Evangelium') });
    }
    out.saintIds = (m.saints || []).slice(0, 2);
    out.homily = m.homily;
    out.homilyFrom = m.homilyFrom;
  }
  return out;
}

/** The Imitation chapter for a day, as My daily reading chooses it (the Imitation page shows the same one) */
export async function imitationFor(form, date) {
  const day = await dayData(form, date);
  if (!day) return null;
  const g = day.readings.find((r) => r.gospel);
  return chapterForReadings({ date, gospel: g?.ranges, season: day.season });
}

export async function renderDaily(view, params) {
  view.classList.add('wide');
  const p = prefs();
  const asked = params.get('date');
  const date = validDate(asked) ? asked : isoDate(new Date());
  let saved = null;
  try { saved = JSON.parse(store('cc.daily') || '{}').form; } catch { /* default */ }
  // the daily page's own choice, else the site-wide "Form of the Mass" setting
  const form = (params.get('form') || saved || pref('form')) === 'ef' ? 'ef' : 'of';
  const go = (q) => { location.hash = `#/daily?${new URLSearchParams({ date, form, ...q })}`; };
  view.innerHTML = `
    <div class="daily-head">
      <div><div class="day-date">${esc(longDate(date))}</div><h1 class="page-title">My daily reading</h1></div>
      <div class="daily-tools">
        <div class="segmented" role="group" aria-label="Calendar"><button data-form="of" aria-pressed="${form === 'of'}">Current calendar</button><button data-form="ef" aria-pressed="${form === 'ef'}">1962 Missal</button></div>
        <div class="datenav"><button class="btn icon" data-day="-1" aria-label="Previous day">‹</button><button class="btn" data-today>Today</button><button class="btn icon" data-day="1" aria-label="Next day">›</button></div>
        <button class="btn" data-customize aria-expanded="false">⚙ Customize</button>
        <a class="btn" href="#/email">✉ Get it by email</a>
        <button class="btn primary" data-pray>✠ Pray with the Gospel</button>
      </div>
    </div>
    <div id="d-custom" class="daily-custom" hidden></div>
    <div id="d-pray" class="lectio" hidden></div>
    <div id="d-body"><div class="loading">Gathering today’s reading…</div></div>`;
  view.querySelector('.segmented').onclick = (e) => { const b = e.target.closest('[data-form]'); if (b) { savePrefs({ ...p, form: b.dataset.form }); go({ form: b.dataset.form }); } };
  view.querySelector('.datenav').onclick = (e) => {
    const b = e.target.closest('[data-day]'); if (b) go({ date: addDays(date, +b.dataset.day) });
    if (e.target.closest('[data-today]')) go({ date: isoDate(new Date()) });
  };

  const range = await liturgyRange().catch(() => null);
  const body = view.querySelector('#d-body');
  if (range?.[form] && (date < range[form].min || date > range[form].max)) { body.innerHTML = '<div class="error">That day is not available.</div>'; return; }
  const day = await dayData(form, date).catch(() => null);
  if (!day) { body.innerHTML = '<div class="error">No readings found for that day.</div>'; return; }
  const gospel = day.readings.find((r) => r.gospel);

  // --- customize
  const custom = view.querySelector('#d-custom');
  const drawCustom = () => {
    const pr = prefs();
    custom.innerHTML = `<p class="hint">Choose what your daily reading includes and the order. Saved in this browser.</p>
      <ol class="custom-list">${pr.order.map((id, i) => { const s = SECTIONS.find((x) => x[0] === id); return s ? `<li><label><input type="checkbox" data-sec="${id}" ${pr.on.includes(id) ? 'checked' : ''}> <b>${esc(s[1])}</b> <span class="muted small">${esc(s[2])}</span></label>
        <span class="custom-move"><button class="btn icon" data-up="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button><button class="btn icon" data-down="${i}" aria-label="Move down" ${i < pr.order.length - 1 ? '' : 'disabled'}>↓</button></span></li>` : ''; }).join('')}</ol>
      <p><button class="btn" data-reset>Back to the default</button></p>`;
  };
  view.querySelector('[data-customize]').onclick = (e) => { custom.hidden = !custom.hidden; e.currentTarget.setAttribute('aria-expanded', String(!custom.hidden)); if (!custom.hidden) drawCustom(); };
  custom.addEventListener('change', (e) => {
    const id = e.target.dataset?.sec; if (!id) return;
    const pr = prefs(); pr.on = e.target.checked ? [...new Set([...pr.on, id])] : pr.on.filter((x) => x !== id); savePrefs(pr); draw();
  });
  custom.addEventListener('click', (e) => {
    const pr = prefs();
    const up = e.target.closest('[data-up]'), down = e.target.closest('[data-down]');
    if (up || down) { const i = +(up ? up.dataset.up : down.dataset.down), j = up ? i - 1 : i + 1; [pr.order[i], pr.order[j]] = [pr.order[j], pr.order[i]]; savePrefs(pr); drawCustom(); draw(); }
    if (e.target.closest('[data-reset]')) { savePrefs({ ...DEFAULT, form: pr.form }); drawCustom(); draw(); }
  });

  // --- the sections
  const A = await authors();
  // the saints of the day who wrote: if one wrote on this Gospel, they are read first, on their feast
  const feastWriters = (await Promise.all(day.saintIds.map((id) => getJSON(saintFile(id)).catch(() => null)))).map((x) => x?.author).filter(Boolean);
  const fatherPicks = gospel ? await best(gospel.ranges, 6, { prefer: feastWriters }).catch(() => ({ picked: [] })) : { picked: [] };
  const block = (id, title, inner, foot = '') => `<section class="d-sec" data-sec="${id}"><h2 class="d-title">${title}</h2>${inner}${foot ? `<div class="d-foot">${foot}</div>` : ''}</section>`;
  const textOf = async (r) => verseHtml((await versesFor(r.ranges)), r.ranges[0]?.book);
  const quote = (e, match) => {
    const ex = excerptOf(e, { match, long: e.k === 'homily' || !!e.b, skipQuoted: true }); // the Gospel is just above
    return `<div class="quote${ex.focused ? ' focused' : ''}">${ex.html}</div>${ex.focused ? `<button class="more more-btn" data-whole="${esc(e.a)}">Continue reading ↓</button>` : ''}
      <div class="d-cite">${esc(A[e.a]?.name || '')}${e.t ? `, ${esc(e.t.replace(/\s+[—–-]\s+read at Matins.*$/i, ''))}` : ''}</div>`;
  };
  const RENDER = {
    gospel: async () => gospel && block('gospel', `Today’s Gospel <span class="muted small">${esc(gospel.cite)}</span>`, `<div class="scripture d-text">${await textOf(gospel)}</div>`, `<button class="linklike" data-comm="gospel">All the commentary on this Gospel</button>`),
    readings: async () => {
      const rs = day.readings.filter((r) => !r.gospel);
      if (!rs.length) return '';
      const parts = await Promise.all(rs.map(async (r) => `<h3 class="d-sub">${esc(r.label)} <span class="muted small">${esc(r.cite)}</span></h3><div class="scripture d-text">${await textOf(r)}</div>`));
      return block('readings', 'The other readings', parts.join(''));
    },
    father: async () => {
      const e = fatherPicks.picked[0];
      return e && block('father', `${esc(A[e.a]?.name || 'A Father')} on the Gospel${feastWriters.includes(e.a) ? ' <span class="muted small">on their feast day</span>' : ''}`, quote(e, fatherPicks.match));
    },
    more: async () => {
      const es = fatherPicks.picked.slice(1, 3);
      return es.length ? block('more', 'More voices on the Gospel', es.map((e) => `<div class="d-voice"><h3 class="d-sub">${esc(A[e.a]?.name || '')}</h3>${quote(e, fatherPicks.match)}</div>`).join('')) : '';
    },
    matins: async () => {
      if (form !== 'ef' || !day.homily) return '';
      const h = await getJSON(`breviary/${day.homily}.json`).catch(() => null);
      return h && block('matins', `${h.kind === 'reading' ? 'From the Fathers at Matins' : 'The homily at Matins'} <span class="muted small">${esc(h.preacherName || '')}</span>`, `<div class="d-text">${paragraphs(h.text)}</div>`, matinsMeta(h, day.homilyFrom));
    },
    imitation: async () => {
      // a chapter chosen for the day: echoing its Gospel, suiting the season or feast
      const g = day.readings.find((r) => r.gospel);
      const t = await chapterForReadings({ date, gospel: g?.ranges, season: day.season }).catch(() => null);
      if (!t) return '';
      const echo = t.why === 'echo';
      const ch = await getJSON(`imitation/${t.book}-${t.chapter}.json`).catch(() => null);
      return ch && block('imitation', `The Imitation of Christ <span class="muted small">Book ${t.book}, Chapter ${t.chapter}${echo ? ' · echoing today’s Gospel' : t.why === 'season' ? ` · ${seasonLabel(t.season)}` : ''}</span>`, `<h3 class="d-sub">${esc(ch.title)}</h3><div class="d-text">${ch.paras.map((x) => `<p>${esc(x)}</p>`).join('')}</div>`,
        `${ch.refs.length ? `Scripture in this chapter: ${ch.refs.map(([b, s, e]) => { const r = [{ book: b, start: s, end: e }]; return `<a href="#/passage/${encodeURIComponent(refString(r))}">${esc(fmtRanges(r))}</a>`; }).join(' · ')} · ` : ''}<a href="#/imitation/${t.book}/${t.chapter}">Open the chapter</a>`);
    },
    saint: async () => {
      const ss = (await Promise.all(day.saintIds.map((id) => getJSON(saintFile(id)).catch(() => null)))).filter(Boolean);
      if (!ss.length) return '';
      return block('saint', ss.length > 1 ? 'The saints of the day' : 'The saint of the day', ss.map((s) => {
        const q = s.quotes.length ? s.quotes[dayOfYear(date) % s.quotes.length] : null;
        return `<div class="d-voice"><h3 class="d-sub">${esc(s.name)}</h3><p>${esc(s.bio)}</p>${q ? `<blockquote class="saint-quote">“${esc(q.t)}”<cite>${esc([q.w, q.l].filter(Boolean).join(', '))}</cite></blockquote>` : ''}${s.author ? `<a class="small" href="#/author/${esc(s.author)}">Their writings on Scripture</a>` : ''}</div>`;
      }).join(''));
    },
    martyrology: async () => {
      const m = await getJSON(`saints/mart/${date.slice(5)}.json`).catch(() => []);
      return m.length ? block('martyrology', 'The Roman Martyrology', `<div class="d-text">${m.map((x) => `<p>${esc(x)}</p>`).join('')}</div>`, 'English translation of 1908.') : '';
    },
    psalm: async () => {
      const n = ((dayOfYear(date) - 1) % 150) + 1;
      const r = parseReference(`Psalm ${n}`)[0];
      return block('psalm', `A psalm <span class="muted small">Psalm ${n} · day ${((dayOfYear(date) - 1) % 150) + 1} of 150</span>`, `<div class="scripture d-text">${verseHtml(await passageVerses(r), 'PSA')}</div>`, `<button class="linklike" data-psalm="${n}">The Fathers on this psalm</button>`);
    },
    proverbs: async () => {
      const n = Math.min(+date.slice(8), 31);
      const r = parseReference(`Proverbs ${n}`)[0];
      return block('proverbs', `Proverbs <span class="muted small">chapter ${n}</span>`, `<div class="scripture d-text">${verseHtml(await passageVerses(r), 'PRO')}</div>`);
    },
    teaching: async () => {
      const t = TOPICS[dayOfYear(date) % TOPICS.length];
      return block('teaching', `A teaching: ${esc(t.title)}`, `<p class="d-text">${esc(t.summary)}</p>`, `<a href="#/topic/${t.id}">The Scripture, the Catechism and the Fathers on it</a>`);
    },
    catechism: async () => (form === 'of' && day.celebrations ? (await cccSection(day.celebrations, { title: 'The Catechism on the readings', date })).replace('<section class="ccc-sunday">', '<section class="d-sec ccc-sunday" data-sec="catechism">') : ''),
    gueranger: async () => {
      if (form !== 'ef') return '';
      const cs = await guerangerFor(date, day.efTitle).catch(() => []);
      if (!cs.length) return '';
      const parts = await Promise.all(cs.map(async (c) => { const ch = await getJSON(`gueranger/${c.id}.json`).catch(() => null); return ch ? `<h3 class="d-sub">${esc(c.title)}</h3><p class="d-text">${esc(guPreview(ch.paras))}</p><a class="small" href="#/gueranger/${c.id}">Read the whole chapter</a>` : ''; }));
      return block('gueranger', 'Dom Guéranger, The Liturgical Year', parts.join(''));
    },
    goffine: async () => {
      if (form !== 'ef') return '';
      const g = (await goffineFor(day.readings.map((r) => ({ kind: r.gospel ? 'Gospel' : 'Epistle', ranges: r.ranges }))).catch(() => [])).find((x) => x.kind === 'Gospel');
      return g ? block('goffine', `Goffine on the Gospel <span class="muted small">${esc(g.ref)}</span>`, `<div class="goffine-text">${goffineHtml(g.instruction)}</div>`) : '';
    },
    rosary: async () => {
      const m = mysteryForDay(date);
      const r = pr(m.scripture[0]);
      const vs = (await Promise.all(r.map((x) => passageVerses(x)))).flat().map((v) => v.text).join(' ');
      return block('rosary', `A mystery of the Rosary <span class="muted small">${esc(m.title)}</span>`, `<div class="d-text"><p>${esc(vs.length > 700 ? `${vs.slice(0, 700).replace(/\s+\S*$/, '')}…` : vs)}</p></div><p class="ros-ponder">${esc(m.ponder)}</p>`, `<a href="#/rosary/${m.id}">The Scripture behind it and what the saints saw in it</a>`);
    },
    trent: async () => {
      const rows = await trentFor({ form, date, title: form === 'ef' ? day.efTitle : day.title, readings: day.readings }).catch(() => []);
      if (!rows.length) return '';
      const d = await getJSON(`trent/${rows[0][0]}.json`).catch(() => null);
      if (!d) return '';
      const first = d.catechism.filter((p) => !p.startsWith('## ')).slice(0, 2);
      return block('trent', `The Catechism of Trent <span class="muted small">${esc(d.subject)}</span>`, `${d.text ? `<p class="trent-textline">${esc(d.text)}</p>` : ''}<div class="d-text">${first.map((p) => `<p>${esc(p)}</p>`).join('')}</div>`, `<a href="#/trent/${d.id}">Read the whole instruction</a>`);
    },
    journal: async () => block('journal', 'My journal', `<textarea class="d-journal" data-journal rows="5" placeholder="What struck you today? A word to carry, a resolution, a prayer.">${esc(store(`cc.daily.note.${date}`) || '')}</textarea><p class="muted small" data-saved>Saved in this browser as you type.</p>`),
  };

  async function draw() {
    const pr = prefs();
    const ids = pr.order.filter((id) => pr.on.includes(id));
    body.innerHTML = `<div class="d-day muted">${esc(day.title)}</div>${journeyLine()}${ids.map((id) => `<div data-slot="${id}"></div>`).join('')}${ids.length ? '' : '<p class="empty">Nothing chosen. Use Customize.</p>'}`;
    await Promise.all(ids.map(async (id) => {
      const html = await RENDER[id]?.().catch(() => '');
      const slot = body.querySelector(`[data-slot="${id}"]`);
      if (slot) slot.outerHTML = html || '';
    }));
  }
  body.addEventListener('click', (e) => {
    if (e.target.closest('[data-comm]') && gospel) openPanel(gospel.ranges, { title: fmtRanges(gospel.ranges), subtitle: 'Today’s Gospel' });
    const ps = e.target.closest('[data-psalm]');
    if (ps) { const r = parseReference(`Psalm ${ps.dataset.psalm}`); openPanel(r, { title: fmtRanges(r) }); }
    const w = e.target.closest('[data-whole]');
    if (w) {
      const e2 = fatherPicks.picked.find((x) => x.a === w.dataset.whole);
      if (e2) { const q = w.previousElementSibling; q.innerHTML = excerptOf(e2, { match: fatherPicks.match, long: true, skipQuoted: true }).full?.() || q.innerHTML; q.classList.remove('focused'); w.remove(); }
    }
  });
  body.addEventListener('input', (e) => {
    if (!e.target.matches('[data-journal]')) return;
    store(`cc.daily.note.${date}`, e.target.value);
  });
  await draw();

  // --- pray with the Gospel: lectio divina in four steps
  const pray = view.querySelector('#d-pray');
  // What is written is kept as a draft (Back, closing the panel or leaving the page loses nothing) until "Amen".
  const draftKey = `cc.lectio.${date}`;
  let answers = {};
  try { answers = JSON.parse(store(draftKey) || '{}') || {}; } catch { answers = {}; }
  let built = false, timer = null;
  view.querySelector('[data-pray]').onclick = async () => {
    if (!pray.hidden) { pray.hidden = true; return; }
    if (!gospel) return;
    if (built) { pray.hidden = false; pray.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const text = await textOf(gospel);
    const father = fatherPicks.picked.find((e) => !e.m); // a quotation to ponder, not a summary
    const val = (k) => esc(answers[k] || '');
    const steps = [
      ['Read', 'Lectio', () => `<p class="hint">Read the Gospel slowly, aloud if you can. Notice the word or phrase that stays with you.</p><div class="scripture d-text">${text}</div><label class="lectio-l">The word that stays with me<input class="lectio-in" data-a="word" value="${val('word')}" placeholder="A word or phrase…"></label>`],
      ['Reflect', 'Meditatio', () => `<p class="hint">Turn that word over in your heart. What is the Lord saying to you through it? Let the Church’s voice help you.</p>${answers.word ? `<p class="lectio-word">“${val('word')}”</p>` : ''}${father ? `<blockquote class="bs-quote">${esc((father.q.match(/[^.!?]+[.!?]+/g) || [father.q]).slice(0, 3).join(' ').slice(0, 600))}<cite>— ${esc(A[father.a]?.name || '')}</cite></blockquote>` : ''}<label class="lectio-l">What I hear (optional)<textarea class="d-journal" data-a="ponder" rows="3" placeholder="…">${val('ponder')}</textarea></label>`],
      ['Pray', 'Oratio', () => `<p class="hint">Speak to God about what you have heard: thanksgiving, sorrow, a request, a promise.</p><textarea class="d-journal" data-a="prayer" rows="4" placeholder="Lord…" aria-label="My prayer">${val('prayer')}</textarea>`],
      ['Rest', 'Contemplatio', () => `<p class="hint">Now be still. Rest in God’s presence without words, as long as you can.</p>
        <div class="lectio-timer"><label>Silence for <select data-mins>${[3, 5, 10, 15, 20, 30].map((m) => `<option value="${m}"${m === (+store('cc.lectio.mins') || 5) ? ' selected' : ''}>${m} minutes</option>`).join('')}</select></label>
        <button class="btn" data-timer>Begin</button> <button class="btn" data-pause hidden>Pause</button> <span class="lectio-left" data-left aria-live="polite"></span></div>`],
    ];
    let i = 0;
    const show = () => {
      const [en, lat, html] = steps[i];
      pray.innerHTML = `<div class="lectio-steps">${steps.map(([l, la], k) => `<span class="${k === i ? 'on' : ''}" title="${la}">${l}</span>`).join('')}</div>
        <h2 class="d-title">${en} <span class="muted small">${lat}</span></h2>${html()}
        <div class="lectio-nav">${i ? '<button class="btn" data-prev>‹ Back</button>' : '<span></span>'}${i < steps.length - 1 ? '<button class="btn primary" data-next>Next ›</button>' : '<button class="btn primary" data-done>Amen: save to my journal</button>'}</div>
        <p class="lectio-saved muted small" hidden></p>`;
    };
    pray.addEventListener('input', (e) => {
      const k = e.target.dataset.a;
      if (!k) return;
      answers[k] = e.target.value;
      store(draftKey, JSON.stringify(answers));
    });
    // Silence: counted against the clock (a locked screen or a background tab does not slow it), the screen kept
    // awake where the browser allows, and a soft bell at the end.
    const stopTimer = () => { if (timer) { clearInterval(timer.tick); timer.lock?.release?.().catch(() => {}); timer = null; } };
    const bell = () => {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [0, 1.6].forEach((at) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = 528;
          g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
          g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + at + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 3);
          o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + 3.1);
        });
      } catch { /* no sound available */ }
    };
    const fmt = (ms) => { const s2 = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s2 / 60)}:${String(s2 % 60).padStart(2, '0')}`; };
    const runTimer = async (ms) => {
      const out = pray.querySelector('[data-left]');
      timer = { end: Date.now() + ms, left: ms };
      addEventListener('hashchange', stopTimer, { once: true });
      try { timer.lock = await navigator.wakeLock?.request('screen'); } catch { /* not allowed: fine */ }
      const t = timer;
      t.tick = setInterval(() => {
        const left = t.end - Date.now();
        if (out?.isConnected) out.textContent = fmt(left);
        if (left <= 0) { stopTimer(); if (out?.isConnected) out.textContent = 'Amen.'; const p = pray.querySelector('[data-pause]'); if (p) p.hidden = true; const b = pray.querySelector('[data-timer]'); if (b) { b.disabled = false; b.textContent = 'Again'; } bell(); }
      }, 250);
    };
    pray.onclick = async (e) => {
      // each step begins at the top of the panel, which a long step (the Gospel) may have scrolled away
      const top = () => { if (pray.getBoundingClientRect().top < 60) pray.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
      if (e.target.closest('[data-next]')) { stopTimer(); i++; show(); top(); }
      if (e.target.closest('[data-prev]')) { stopTimer(); i--; show(); top(); }
      if (e.target.closest('[data-timer]')) {
        const mins = +pray.querySelector('[data-mins]').value || 5;
        store('cc.lectio.mins', String(mins));
        stopTimer();
        e.target.closest('[data-timer]').disabled = true;
        const p = pray.querySelector('[data-pause]'); p.hidden = false; p.textContent = 'Pause';
        runTimer(mins * 60000);
      }
      const pb = e.target.closest('[data-pause]');
      if (pb) {
        if (timer) { const left = timer.end - Date.now(); stopTimer(); pb.textContent = 'Continue'; pb.dataset.left = left; }
        else { pb.textContent = 'Pause'; runTimer(+pb.dataset.left || 0); }
      }
      if (e.target.closest('[data-done]')) {
        stopTimer();
        const msg = pray.querySelector('.lectio-saved');
        const parts = [answers.word && `Word: ${answers.word}`, answers.ponder && `I hear: ${answers.ponder}`, answers.prayer && `Prayer: ${answers.prayer}`].filter(Boolean);
        if (!parts.length) { msg.hidden = false; msg.textContent = 'Amen. Nothing was written, so nothing was added to your journal.'; return; }
        const note = [store(`cc.daily.note.${date}`) || '', `— Lectio on ${gospel.cite}\n${parts.join('\n')}`].filter(Boolean).join('\n\n');
        store(`cc.daily.note.${date}`, note);
        store(draftKey, '');
        answers = {};
        const j = body.querySelector('[data-journal]'); if (j) j.value = note;
        msg.hidden = false;
        msg.innerHTML = 'Amen. Saved to today’s journal. <a href="#/study?tab=journal">See my journal</a>';
        pray.querySelector('[data-done]').disabled = true;
      }
    };
    built = true;
    show();
    pray.hidden = false;
    pray.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // "Pray with it" on Today opens straight into the prayer
  if (params.get('pray') === '1') view.querySelector('[data-pray]').click();
}
