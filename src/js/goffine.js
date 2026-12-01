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
    if (/^(Prayer|Aspiration|Petition|Explanation|Meditation|Instruction|Practice)[.:]?$/.test(p)) return `<h4>${esc(p.replace(/[.:]$/, ''))}</h4>`;
    if (/^[A-Z][A-Z ,.'’"-]{10,}\.?$/.test(p)) return `<h4>${esc(TITLE(p))}</h4>`;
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
