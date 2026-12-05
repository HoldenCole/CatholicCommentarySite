// The Catechism of the Council of Trent for each Sunday and holyday (Callan & McHugh's Parochial Course, 1921–22):
// a day's instruction(s) for the 1962 Mass, the matching Sundays of the current calendar, and a reader (#/trent).
import { getJSON } from './data.js';
import { tKey } from '../lib/trent-keys.js';
import { gKey } from '../lib/gueranger-keys.js';
import { rangesOverlap } from '../lib/reference.js';
import { fmtRanges } from './format.js';
import { esc } from './util.js';

const index = () => getJSON('trent/index.json');
const CREDIT = '<p class="muted small">The Catechism of the Council of Trent (1566), revised English version, arranged for the Sundays by C. J. Callan and J. A. McHugh, O.P., <em>A Parochial Course of Doctrinal Instructions</em> (New York: Wagner, 1921–22), public domain. <a href="https://archive.org/details/parochialcourseo01calliala" target="_blank" rel="noopener">Scan ↗</a></p>';
const CYCLE = { 1: 'First cycle', 3: 'Second cycle', 4: 'After Pentecost' };

/** The current calendar's Sundays that answer to a day of the traditional year (Advent, Lent and Eastertide count alike, but the Easter Sundays one apart) */
function ofKey(name) {
  const k = gKey(name || '');
  if (!k) return null;
  const m = k.match(/^sun:easter:(\d+)$/);
  if (m) return +m[1] === 2 ? 'feast:low-sunday' : `sun:easter:${+m[1] - 1}`;
  if (/^sun:(advent|lent):\d$|^feast:(christmas|epiphany|palm-sunday|easter|ascension|pentecost|trinity|corpus-christi)$|^\d\d-\d\d$/.test(k)) return k;
  return null;
}

/**
 * Instructions for a day: form 'ef' with the Missal's title, or 'of' with the day's celebration name and readings.
 * Returns index rows [id, key, day, subject, vol, ref].
 */
export async function trentFor({ form, date, title, readings = [] }) {
  let ix;
  try { ix = (await index()).days; } catch { return []; }
  const keys = new Set();
  if (form === 'ef') { const k = tKey(title || ''); if (k) keys.add(k); }
  else { const k = ofKey(title); if (k) keys.add(k); }
  keys.add(date.slice(5)); // holydays by date (Dec 8, Aug 15, Nov 1…)
  const onReadings = (d) => d[5]?.length && readings.some((r) => r.ranges.some((x) => d[5].some((y) => rangesOverlap(x, y))));
  // the current calendar: an instruction set for the same Sunday of the traditional year is on that year's
  // Gospel, often not this one: marked so (trad), and listed after any whose text is among the day's readings
  const found = ix.filter((d) => keys.has(d[1])).map((d) => (form === 'of' && d[5]?.length && !onReadings(d) ? Object.assign([...d], { trad: true }) : d));
  if (form === 'of') for (const d of ix) if (!found.some((x) => x[0] === d[0]) && onReadings(d)) found.push(d);
  return found.sort((a, b) => !!a.trad - !!b.trad);
}

const para = (p) => (p.startsWith('## ') ? `<h4>${esc(p.slice(3).toLowerCase().replace(/(^|\s)\w/g, (m) => m.toUpperCase()))}</h4>` : `<p>${esc(p)}</p>`);

export function trentHtml(d, { open = false } = {}) {
  return `<details class="collapsible trent-part"${open ? ' open' : ''}>
    <summary>${esc(d.subject || d.day)} <span class="muted small">${esc(d.day)} · ${esc(d.part || 'Catechism')} · ${esc(CYCLE[d.vol] || '')}</span></summary>
    ${d.trad ? `<p class="hint">Written for this Sunday in the traditional calendar, whose Gospel is ${esc(fmtRanges(d.on))}; the current calendar reads a different Gospel today, but the instruction’s subject still fits the season.</p>` : ''}
    ${d.text ? `<p class="trent-textline">${esc(d.text)}</p>` : ''}
    ${d.analysis?.length ? `<details class="trent-outline"><summary>Outline for an instruction</summary>${d.analysis.map(para).join('')}</details>` : ''}
    <div class="trent-cat">${d.catechism.map(para).join('')}</div>
    <p class="small"><a href="#/trent/${d.id}">Open on its own page</a></p>
  </details>`;
}

/** A section for Today, Sunday preparation and the daily page ('' when the Course has nothing for the day) */
export async function trentSection(args) {
  const found = await trentFor(args);
  if (!found.length) return '';
  const full = (await Promise.all(found.map((d) => getJSON(`trent/${d[0]}.json`).then((x) => ({ ...x, trad: d.trad, on: d[5] })).catch(() => null)))).filter(Boolean);
  if (!full.length) return '';
  return `<section class="trent">
    <h2 class="subhead">The Catechism of the Council of Trent</h2>
    <p class="hint">What the Roman Catechism, written for parish priests, sets for ${args.form === 'ef' ? 'this day' : 'this Sunday’s readings'}.</p>
    ${full.map((d, i) => trentHtml(d, { open: !!args.open && i === 0 })).join('')}
    ${CREDIT}
  </section>`;
}

/** #/trent: the contents, by season; #/trent/<id>: one instruction */
export async function renderTrent(view, id) {
  view.classList.add('wide');
  const ix = (await index()).days;
  if (!id) {
    const seasons = [['Advent and Christmas', /advent|christmas|circumcision|holy-name|12-08/], ['Epiphany to Lent', /epiphany|septuagesima|sexagesima|quinquagesima/], ['Lent and Passiontide', /lent|palm/], ['Easter to Pentecost', /easter|low-sunday|ascension/], ['After Pentecost', /pentecost|trinity|08-15|11-01/]];
    const placed = new Set();
    view.innerHTML = `<div class="gu-page">
      <div class="crumbs"><a href="#/library">Library</a> ›</div>
      <h1 class="page-title">The Catechism of the Council of Trent</h1>
      <p class="lede">The Roman Catechism, issued by order of St. Pius V in 1566 for parish priests, arranged for every Sunday and holyday of the traditional year: a subject, a text of Scripture, an outline for the instruction, and the Catechism’s own teaching. It is also shown with each 1962 Mass on <a href="#/today?form=ef">Today</a>.</p>
      <input class="toc-filter" type="search" placeholder="Find a Sunday or a subject…" aria-label="Find a Sunday or a subject" data-filter>
      ${seasons.map(([name, re]) => {
        const rows = ix.filter((d) => !placed.has(d[0]) && re.test(d[1] || ''));
        rows.forEach((d) => placed.add(d[0]));
        return rows.length ? `<h2 class="subhead">${esc(name)}</h2><ul class="toc-list trent-toc">${rows.map((d) => `<li data-q="${esc(`${d[2]} ${d[3]}`.toLowerCase())}"><a href="#/trent/${d[0]}">${esc(d[3] || d[2])}</a> <span class="muted small">${esc(d[2])} · ${esc(CYCLE[d[4]] || '')}</span></li>`).join('')}</ul>` : '';
      }).join('')}
      ${CREDIT}</div>`;
    view.querySelector('[data-filter]').addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      view.querySelectorAll('[data-q]').forEach((li) => { li.hidden = q && !li.dataset.q.includes(q); });
    });
    return;
  }
  let d;
  try { d = await getJSON(`trent/${+id}.json`); } catch { view.innerHTML = '<h1 class="page-title">Not found</h1><p class="error">There is nothing at this address. <a href="#/trent">See the contents</a>.</p>'; return; }
  const i = ix.findIndex((x) => x[0] === d.id);
  const nav = (x, label) => (x ? `<a class="btn" href="#/trent/${x[0]}">${label}</a>` : '<span></span>');
  view.innerHTML = `<div class="gu-page">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/trent">The Catechism of the Council of Trent</a> ›</div>
    <h1 class="page-title">${esc(d.subject || d.day)}</h1>
    <p class="muted">${esc(d.day)} · ${esc(d.part || '')} · ${esc(CYCLE[d.vol] || '')}${d.ref?.length ? ` · <a href="#/passage/${encodeURIComponent(fmtRanges(d.ref))}?ps=modern">${esc(fmtRanges(d.ref))}</a>` : ''}</p>
    ${d.text ? `<blockquote class="trent-textline">${esc(d.text)}</blockquote>` : ''}
    ${d.analysis?.length ? `<details class="collapsible trent-outline"><summary>Outline for an instruction</summary>${d.analysis.map(para).join('')}</details>` : ''}
    <div class="trent-cat">${d.catechism.map(para).join('')}</div>
    <div class="chapter-nav">${nav(ix[i - 1], '‹ Previous')}${nav(ix[i + 1], 'Next ›')}</div>
    ${CREDIT}</div>`;
}
