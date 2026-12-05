// Saints of the day: profile, their own words, links to their writings, and the Roman Martyrology.
import { getJSON } from './data.js';
import { esc } from './util.js';

const file = (id) => `saints/s/${id.replace(/[^a-z0-9_-]/gi, '_')}.json`;
// "c. 250–304"; with one year only, "d. 304" or "b. 1891" (never "?–304")
const life = (s) => (s.born && s.died ? `${s.born}–${s.died}` : s.died ? `d. ${s.died}` : s.born ? `b. ${s.born}` : '');

function dayIndex(iso) {
  const d = new Date(`${iso}T12:00:00`);
  return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
}

function saintCard(s, iso) {
  const q = s.quotes.length ? s.quotes[dayIndex(iso) % s.quotes.length] : null;
  return `<article class="saint">
    <div class="saint-head"><h3>${esc(s.name)}</h3><span class="muted small">${esc([s.type, life(s), s.region].filter(Boolean).join(' · '))}</span></div>
    <p class="saint-bio">${esc(s.bio)}</p>
    ${s.patron?.length ? `<p class="saint-patron"><span class="muted">Patron of</span> ${esc(s.patron.slice(0, 6).join(', '))}</p>` : ''}
    ${q ? `<blockquote class="saint-quote">“${esc(q.t)}”<cite>${esc([q.w, q.l].filter(Boolean).join(', '))}${q.tr ? ` · tr. ${esc(q.tr)}${q.y ? `, ${esc(q.y)}` : ''}` : ''}</cite></blockquote>` : ''}
    <div class="saint-links">
      ${s.author ? `<a class="btn" href="#/author/${esc(s.author)}">Read ${esc(s.name.replace(/^(St\.?|Bl\.?|Pope) /, ''))} on Scripture</a>` : ''}
      ${s.quotes.length > 1 ? `<details class="saint-more"><summary>More of ${s.quotes.length > 2 ? 'their' : 'their'} words (${s.quotes.length})</summary>${s.quotes.map((x) => `<blockquote class="saint-quote">“${esc(x.t)}”<cite>${esc([x.w, x.l].filter(Boolean).join(', '))}</cite></blockquote>`).join('')}</details>` : ''}
      ${s.link ? `<a class="small" href="${esc(s.link)}" target="_blank" rel="noopener">Learn more ↗</a>` : ''}
    </div>
  </article>`;
}

/** Render the saints section for a date. ids: saints to feature (1962 matches) or null for the calendar day. */
export async function renderSaints(el, iso, ids = null) {
  const mmdd = iso.slice(5);
  let featured = ids;
  let others = [];
  if (!featured) {
    // [[id, onGeneralCalendar], …] – saints of the General Roman Calendar get a full card
    const day = await getJSON(`saints/of/${mmdd}.json`).catch(() => []);
    const universal = day.filter(([, gr]) => gr).map(([id]) => id);
    featured = (universal.length ? universal : day.slice(0, 1).map(([id]) => id)).slice(0, 3);
    others = day.map(([id]) => id).filter((id) => !featured.includes(id));
  }
  const [saints, extra, mart] = await Promise.all([
    Promise.all(featured.map((id) => getJSON(file(id)).catch(() => null))),
    Promise.all(others.slice(0, 6).map((id) => getJSON(file(id)).catch(() => null))),
    getJSON(`saints/mart/${mmdd}.json`).catch(() => []),
  ]);
  const shown = saints.filter(Boolean);
  if (!shown.length && !mart.length) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `
    <h2 class="subhead">${shown.length > 1 ? 'Saints' : 'Saint'} of the day</h2>
    ${shown.map((s) => saintCard(s, iso)).join('')}
    ${extra.filter(Boolean).length ? `<p class="also">Also remembered today: ${extra.filter(Boolean).map((s) => esc(s.name)).join(', ')}</p>` : ''}
    ${mart.length ? `<details class="martyrology"><summary>From the Roman Martyrology</summary>${mart.map((m) => `<p>${esc(m)}</p>`).join('')}<p class="muted small">Roman Martyrology, English translation of 1908 (via Divinum Officium).</p></details>` : ''}
    <p class="muted small">Saint profiles from <a href="https://github.com/faustogq/seventy-three" target="_blank" rel="noopener">Seventy-Three</a> (CC BY 4.0); quotations from public-domain translations.</p>`;
}
