// Writers: an index of every Father, Doctor, Pope, saint and commentator, and a page per writer.
import { authors } from './data.js';
import { docsMeta, STRIDE } from './search-engine.js';
import { renderResults } from './results.js';
import { badges, yearLabel, DEFAULT_TRADITIONS } from './commentary.js';
import { esc, store } from './util.js';

const GROUPS = [
  ['Popes', (a) => a.roles.includes('pope')],
  ['Doctors of the Church', (a) => a.roles.includes('doctor')],
  ['Councils, liturgies & early documents', (a) => a.tradition === 'catholic' && ['council', 'liturgy', 'document', 'compilation'].includes(a.kind)],
  ['Church Fathers & early writers', (a) => a.tradition === 'catholic' && a.kind === 'person' && a.year != null && a.year <= 750],
  ['Saints & blesseds', (a) => a.roles.includes('saint') || a.roles.includes('blessed')],
  ['Commentators & other Catholic writers', (a) => a.tradition === 'catholic' && a.kind === 'person'],
  ['Pseudonymous writings', (a) => a.kind === 'pseudonymous'],
  ['Scripture', (a) => a.tradition === 'scripture'],
  ['Outside the Catholic tradition', () => true],
];

export async function renderAuthors(view) {
  view.classList.add('wide');
  const A = await authors();
  const list = Object.values(A).filter((a) => a.count > 0);
  const placed = new Set();
  const others = store('cc.others') === '1';
  const sections = GROUPS.map(([title, test]) => {
    const items = list.filter((a) => !placed.has(a.id) && test(a)).sort((x, y) => (x.year ?? 9999) - (y.year ?? 9999) || x.name.localeCompare(y.name));
    items.forEach((a) => placed.add(a.id));
    return [title, items];
  }).filter(([title, items]) => items.length && (others || title !== 'Outside the Catholic tradition'));
  view.innerHTML = `
    <h1 class="page-title">Writers</h1>
    <p class="hint">${list.length} Fathers, Doctors, Popes, saints and commentators. Choose one to read everything of theirs on this site, in the order of the Bible.</p>
    ${sections.map(([title, items]) => `<section class="book-section"><h2>${esc(title)} <span class="muted">(${items.length})</span></h2>
      <div class="writer-grid">${items.map((a) => `<a href="#/author/${a.id}"><span class="w-name">${esc(a.name)}</span><span class="w-meta">${esc(yearLabel(a))}${yearLabel(a) ? ' · ' : ''}${a.count.toLocaleString()} ${a.count === 1 ? 'passage' : 'passages'}</span></a>`).join('')}</div></section>`).join('')}
    ${others ? '' : '<p class="hint">Writers outside the Catholic tradition are hidden; turn on “Include writers outside the Catholic tradition” in any commentary panel to list them.</p>'}`;
}

export async function renderAuthor(view, id) {
  view.classList.add('wide');
  const [A, meta] = await Promise.all([authors(), docsMeta()]);
  const a = A[id];
  if (!a) { view.innerHTML = '<div class="error">Unknown writer. <a href="#/authors">See all writers</a>.</div>'; return; }
  const idx = meta.authors.indexOf(id);
  const scores = new Map();
  for (let d = 0; d < meta.n; d++) if (meta.docs[d * STRIDE] === idx) scores.set(d, 1);
  view.innerHTML = `
    <div class="crumbs"><a href="#/authors">Writers</a></div>
    <h1 class="page-title">${esc(a.name)}</h1>
    <div class="author-intro">${esc(yearLabel(a))}${badges(a)}${a.wiki ? ` <a href="${esc(a.wiki)}" target="_blank" rel="noopener" class="small">About ${esc(a.folder || a.name)} ↗</a>` : ''}${a.id === 'thomas-aquinas' ? ' · <a href="#/summa" class="small">Read the <em>Summa Theologica</em></a>' : ''}</div>
    ${!DEFAULT_TRADITIONS.has(a.tradition) ? '<p class="note">This writer is outside the Catholic tradition and is shown for reference.</p>' : ''}
    <p class="hint">${scores.size.toLocaleString()} passages on Scripture, in the order of the Bible.</p>
    <div id="a-results"></div>`;
  await renderResults(view.querySelector('#a-results'), scores, [], { emptyHtml: '<p class="empty">No passages.</p>', others: true, orderLabel: 'in Bible order', hideAuthor: true, highlight: false });
}
