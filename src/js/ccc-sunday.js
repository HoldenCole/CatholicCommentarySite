// The Catechism paragraphs the Homiletic Directory (2014, Appendix I) links to each Sunday and holy day.
import { getJSON } from './data.js';
import { cccPages } from './teachings.js';
import { esc } from './util.js';

const isVigil = (c) => c.vigil || /_vigil$/.test(c.key);

/** Themes for a day's celebrations (current calendar): [[ranges, theme], …] or null */
export async function cccForDay(celebrations) {
  let data;
  try { data = (await getJSON('liturgy/ccc-sundays.json')).days; } catch { return null; }
  for (const c of celebrations.filter((x) => !isVigil(x))) {
    const cyc = (c.cycle || '').match(/YEAR ([ABC])$/)?.[1];
    const list = data[`${c.key}|${cyc}`] || data[`${c.key}|*`];
    if (list) return { name: c.name, list };
  }
  return null;
}

const label = ([a, b]) => (a === b ? `${a}` : `${a}–${b}`);

/** A section listing the themes with links to the Catechism on vatican.va */
export async function cccSection(celebrations, { title = 'The Catechism on these readings' } = {}) {
  const found = await cccForDay(celebrations);
  if (!found) return '';
  const links = async (ranges) => (await Promise.all(ranges.map(async (r) => {
    const page = (await cccPages(r[0], r[1]))[0];
    return page ? `<a href="${esc(page.url)}" target="_blank" rel="noopener">${label(r)}</a>` : label(r);
  }))).join(', ');
  const items = await Promise.all(found.list.map(async ([ranges, theme]) => `<li><span class="ccc-theme">${esc(theme)}</span> <span class="ccc-nums">CCC ${await links(ranges)}</span></li>`));
  return `<section class="ccc-sunday">
    <h2 class="subhead">${esc(title)}</h2>
    <ul class="ccc-themes">${items.join('')}</ul>
    <p class="muted small">The paragraphs the <a href="https://www.vatican.va/roman_curia/congregations/ccdds/documents/rc_con_ccdds_doc_20140629_direttorio-omiletico_en.html" target="_blank" rel="noopener">Homiletic Directory</a> (2014) links to these readings. Numbers open the Catechism on vatican.va.</p>
  </section>`;
}
