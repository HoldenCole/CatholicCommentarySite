// Suggestions under the search box as you type: books of the Bible, writers, teachings and the site's works and tools,
// so what is here can be found without knowing it is here. "/" anywhere puts the cursor in the box.
import { BOOKS } from '../lib/books.js';
import { TOPICS } from '../lib/topics.js';
import { PLACES } from './library.js';
import { authors } from './data.js';
import { DEFAULT_TRADITIONS } from './commentary.js';
import { esc } from './util.js';
import { JOURNEYS } from '../lib/journeys.js';
import { PATHS } from '../lib/paths.js';

export const fold = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

let writers = null;
async function writerList() {
  if (writers) return writers;
  const A = await authors();
  writers = Object.values(A).filter((a) => DEFAULT_TRADITIONS.has(a.tradition) && a.tradition !== 'scripture' && a.count)
    .map((a) => ({ href: `#/author/${a.id}`, name: a.name, sub: `Writer · ${a.count.toLocaleString()} passages`, n: a.count }));
  return writers;
}

/** Score a name against the query: whole start 3, a word's start 2, anywhere 1 */
function score(name, q) {
  const n = fold(name);
  if (n.startsWith(q)) return 3;
  if (n.split(' ').some((w) => w.startsWith(q)) || n.includes(` ${q}`)) return 2;
  return q.length >= 4 && n.includes(q) ? 1 : 0;
}

export async function suggestions(raw) {
  const q = fold(raw);
  if (q.length < 2 || /\d/.test(q)) return [];
  const out = [];
  const add = (kind, list, max) => {
    const hits = list.map((x) => [x, Math.max(...x.keys.map((k) => score(k, q)))]).filter(([, s]) => s).sort((a, b) => b[1] - a[1] || (b[0].n || 0) - (a[0].n || 0)).slice(0, max);
    for (const [x] of hits) if (!out.some((o) => o.href === x.href)) out.push({ ...x, kind });
  };
  add('Book', BOOKS.map((b) => ({ href: `#/bible/${b.id}`, name: b.name, sub: b.drName ? `Douay: ${b.drName}` : 'Bible', keys: [b.name, b.drName || ''].filter(Boolean) })), 3);
  add('Go to', PLACES.map((p) => ({ ...p, keys: [p.name, p.sub] })), 3);
  // a struggle ("envy", "worry") or something to study ("prayer", "the Mass"): the journey or path for it
  add('Journey', JOURNEYS.map((j) => ({ href: `#/journey/${j.id}`, name: j.title, sub: 'Help with a struggle', keys: [j.vice, j.virtue, ...j.keys.split(' ').filter((k) => k.length > 3)] })), 1);
  add('Study path', PATHS.map((x) => ({ href: `#/path/${x.id}`, name: x.title, sub: `${x.steps.length} passages`, keys: [x.title, x.short, ...x.keys.split(' ').filter((k) => k.length > 3)] })), 1);
  add('Teaching', TOPICS.map((t) => ({ href: `#/topic/${t.id}`, name: t.title, sub: 'Teaching', keys: [t.title, ...t.aliases] })), 3);
  add('Writer', (await writerList()).map((w) => ({ ...w, keys: [w.name] })), 4);
  return out.slice(0, 9);
}

export function initSuggest(input, form) {
  const box = document.createElement('div');
  box.className = 'suggest';
  box.setAttribute('role', 'listbox');
  box.hidden = true;
  form.style.position = 'relative';
  form.appendChild(box);
  let items = [], active = -1, seq = 0;
  const close = () => { box.hidden = true; active = -1; input.setAttribute('aria-expanded', 'false'); };
  const paint = () => {
    box.innerHTML = `${items.map((s, i) => `<a role="option" href="${esc(s.href)}" class="sg${i === active ? ' on' : ''}" aria-selected="${i === active}"><span class="sg-kind">${esc(s.kind)}</span><span class="sg-name">${esc(s.name)}</span><span class="sg-sub">${esc(s.sub || '')}</span></a>`).join('')}
      <button type="submit" class="sg sg-all"><span class="sg-kind">Search</span><span class="sg-name">All writings for “${esc(input.value.trim())}”</span></button>`;
    box.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };
  input.setAttribute('aria-autocomplete', 'list');
  input.addEventListener('input', async () => {
    const my = ++seq;
    const list = await suggestions(input.value);
    if (my !== seq) return;
    items = list; active = -1;
    if (items.length) paint(); else close();
  });
  input.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length + 1) % (items.length + 1);
      if (active === items.length) active = -1;
      paint();
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      location.hash = items[active].href;
      close(); input.blur();
    } else if (e.key === 'Escape') close();
  });
  box.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus so the click lands
  box.addEventListener('click', (e) => { if (e.target.closest('a')) { close(); input.value = ''; input.blur(); } });
  input.addEventListener('blur', () => setTimeout(close, 100));
  form.addEventListener('submit', close);
  window.addEventListener('hashchange', close);
  // "/" focuses the search box, as on many sites
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    e.preventDefault();
    input.focus();
    input.select();
  });
}
