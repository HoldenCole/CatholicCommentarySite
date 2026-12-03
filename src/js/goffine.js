// Goffine's Devout Instructions (1896 English ed.): his instruction on the day's Epistle and Gospel, for the 1962 Missal.
import { getJSON } from './data.js';
import { esc } from './util.js';

const near = (a, b) => a.book === b.book && a.start[0] === b.start[0] && Math.abs(a.start[1] - b.start[1]) <= 2;

/** readings: [{ kind: 'Epistle' | 'Gospel', ranges }] → matching sections [{ section, kind }] */
export async function goffineFor(readings) {
  let ix;
  try { ix = (await getJSON('goffine/index.json')).sections; } catch { return []; }
  const out = [];
  for (const r of readings) {
    const first = r.ranges[0];
    if (!first) continue;
    const want = r.kind === 'Gospel' ? ['Gospel'] : ['Epistle', 'Lesson', 'Prophecy'];
    const hit = ix.find((s) => want.includes(s.kind) && near(s.ranges[0], first));
    if (hit && !out.some((o) => o.id === hit.id)) out.push(hit);
  }
  return Promise.all(out.map((s) => getJSON(`goffine/${s.id}.json`)));
}

const TITLE = (s) => s.toLowerCase().replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\.$/, '');

/** Goffine's text: his questions in bold, his headings and prayers set apart */
export function goffineHtml(text) {
  return text.split(/\n\n+/).map((p) => {
    if (/^(Prayer|Aspiration|Petition|Explanation|Meditation|Instruction|Practice)[.:]?$/.test(p)) return `<h3>${esc(p.replace(/[.:]$/, ''))}</h3>`;
    if (/^[A-Z][A-Z ,.'’"-]{10,}\.?$/.test(p)) return `<h3>${esc(TITLE(p))}</h3>`;
    if (/\?["”]?$/.test(p) && p.length < 220) return `<p class="g-q">${esc(p.replace(/^["“]/, ''))}</p>`;
    return `<p>${esc(p)}</p>`;
  }).join('');
}

/** A section with Goffine's instructions on the given readings ('' if he has none for them) */
export async function goffineSection(readings) {
  const found = await goffineFor(readings);
  if (!found.length) return '';
  return `<section class="goffine">
    <h2 class="subhead">Goffine’s <em>Devout Instructions</em></h2>
    ${found.map((x) => `<details class="collapsible goffine-part"${found.length === 1 ? ' open' : ''}>
      <summary>On the ${esc(x.kind.toLowerCase())} <span class="muted small">${esc(x.ref)} · ${esc(x.day)}</span></summary>
      <div class="goffine-text">${goffineHtml(x.instruction)}</div>
    </details>`).join('')}
    <p class="muted small">Fr. Leonard Goffine, O.Praem. (d. 1719), <em>Devout Instructions on the Epistles and Gospels for the Sundays and Holydays</em> (New York: Benziger, 1896), public domain. <a href="https://archive.org/details/goffinesdevoutin00goffuoft" target="_blank" rel="noopener">Scan ↗</a></p>
  </section>`;
}

/** The book: its contents (#/goffine) and a day's instruction with the reading it explains (#/goffine/<id>) */
export async function renderGoffine(view, id) {
  view.classList.add('wide');
  const ix = (await getJSON('goffine/index.json')).sections;
  const credit = '<p class="muted small">Fr. Leonard Goffine, O.Praem. (d. 1719), <em>Devout Instructions on the Epistles and Gospels for the Sundays and Holydays</em> (New York: Benziger, 1896), public domain. <a href="https://archive.org/details/goffinesdevoutin00goffuoft" target="_blank" rel="noopener">Scan ↗</a></p>';
  if (!id) {
    const days = [];
    for (const s of ix) { const d = days[days.length - 1]; if (d && d.day === s.day) d.parts.push(s); else days.push({ day: s.day, parts: [s] }); }
    view.innerHTML = `<div class="gu-page">
      <div class="crumbs"><a href="#/library">Library</a> ›</div>
      <h1 class="page-title">Goffine’s Devout Instructions</h1>
      <p class="lede">A Premonstratensian priest’s plain instructions on the Epistle and Gospel of every Sunday and holy day of the traditional Missal, in questions and answers, with prayers. They are also shown with the 1962 Mass on <a href="#/today?form=ef">Today</a>.</p>
      <input class="toc-filter" type="search" placeholder="Find a Sunday or feast…" aria-label="Find a Sunday or feast" data-filter>
      <ul class="toc-list cols" data-toc>${days.map((d) => `<li data-day="${esc(d.day.toLowerCase())}">${esc(d.day)}: ${d.parts.map((s) => `<a href="#/goffine/${s.id}">${esc(s.kind)}</a>`).join(' · ')}</li>`).join('')}</ul>
      ${credit}</div>`;
    view.querySelector('[data-filter]').addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      view.querySelectorAll('[data-day]').forEach((li) => { li.hidden = q && !li.dataset.day.includes(q); });
    });
    return;
  }
  let x;
  try { x = await getJSON(`goffine/${+id}.json`); } catch { view.innerHTML = '<h1 class="page-title">Not found</h1><p class="error">There is nothing at this address. <a href="#/goffine">See the contents</a>.</p>'; return; }
  const i = ix.findIndex((s) => s.id === x.id);
  const nav = (s, label) => (s ? `<a class="btn" href="#/goffine/${s.id}">${label}</a>` : '<span></span>');
  const r = x.ranges?.[0];
  view.innerHTML = `<div class="gu-page">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/goffine">Goffine’s Devout Instructions</a> ›</div>
    <h1 class="page-title">${esc(x.day)}</h1>
    <p class="muted">On the ${esc(x.kind.toLowerCase())}, ${r ? `<a href="#/bible/${r.book}/${r.start[0]}?v=${r.start[1]}-${r.end[0] === r.start[0] ? r.end[1] : r.start[1]}">${esc(x.ref)}</a>` : esc(x.ref)}</p>
    ${x.text ? `<details class="collapsible"><summary>The ${esc(x.kind.toLowerCase())} as Goffine gives it</summary><div class="goffine-text"><p>${esc(x.text)}</p></div></details>` : ''}
    <div class="goffine-text">${goffineHtml(x.instruction)}</div>
    <div class="chapter-nav">${nav(ix[i - 1], '‹ Previous')}${nav(ix[i + 1], 'Next ›')}</div>
    ${credit}</div>`;
}
