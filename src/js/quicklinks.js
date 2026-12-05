// Quick links in the left rail (on a computer): the site's works and tools, so they need not be hunted for.
// Each reader chooses their own: "+" adds one from the list (or the page they are on), "×" takes one away,
// and "Reset" brings back the defaults. Kept in this browser (cc.quick), and in the My Study backup.
import { store, esc } from './util.js';

/** Everything that can be a quick link: [id, address, name] */
// the name a "This page" link gets: the page heading, with the day for homily preparation
function hereName() {
  const v = document.querySelector('#view');
  let t = (v?.querySelector('.page-title, .day-title')?.textContent || document.title.replace(/\s*·\s*Glossa$/, '')).trim();
  const day = v?.querySelector('.wb-day strong')?.textContent;
  if (day && /^Homily preparation/.test(t)) t = `Homily: ${day}`;
  return t.replace(/\s+/g, ' ').slice(0, 60);
}

export const QUICK = [
  ['workbench', '#/workbench', 'Prepare a homily'],
  ['pray', '#/daily?pray=1', 'Pray with the Gospel'],
  ['rosary', '#/rosary', 'The Mysteries of the Rosary'],
  ['journey', '#/journey', 'Help with a struggle'],
  ['imitation', '#/imitation', 'The Imitation of Christ'],
  ['path', '#/path', 'Study paths'],
  ['story', '#/story', 'The Story of Salvation'],
  ['words', '#/words', 'Words of Scripture'],
  ['summa', '#/summa', 'Summa Theologica'],
  ['trent', '#/trent', 'Catechism of Trent'],
  ['brief', '#/brief', 'Print a brief'],
  ['gueranger', '#/gueranger', 'Guéranger’s Liturgical Year'],
  ['goffine', '#/goffine', 'Goffine’s Instructions'],
  ['didache', '#/didache', 'The Didache'],
  ['mystics', '#/authors?who=mystics', 'The mystics'],
  ['topics', '#/topics', 'Teachings'],
  ['authors', '#/authors', 'Writers'],
  ['daily', '#/daily', 'My daily reading'],
  ['bible', '#/bible', 'The Bible'],
  ['study', '#/study', 'My Study'],
  ['about', '#/about', 'Sources & notes'],
  ['settings', '#/settings', 'Settings'],
];
// Each mode starts with the links its readers look for (a link repeating a visible tab is left out)
const DEFAULTS = {
  reader: ['pray', 'rosary', 'journey', 'imitation', 'path', 'story', 'words', 'mystics'],
  contemplative: ['pray', 'rosary', 'imitation', 'mystics', 'journey', 'story'],
  study: ['summa', 'words', 'authors', 'path', 'story', 'topics', 'trent', 'didache'],
  priest: ['workbench', 'brief', 'summa', 'trent', 'topics', 'pray', 'rosary', 'imitation'],
  traditional: ['workbench', 'goffine', 'gueranger', 'brief', 'summa', 'trent', 'rosary', 'imitation'],
};
const defaults = () => {
  const { siteMode = 'reader', siteKind = '' } = document.documentElement.dataset;
  return DEFAULTS[siteMode === 'priest' && siteKind === 'traditional' ? 'traditional' : siteMode] || DEFAULTS.reader;
};
const BY_ID = Object.fromEntries(QUICK.map(([id, href, name]) => [id, { id, href, name }]));

/** The reader's links: catalogue ids, or { href, name } for a page they added themselves */
function list() {
  let saved = null;
  try { saved = JSON.parse(store('cc.quick') || 'null'); } catch { /* reset below */ }
  if (!Array.isArray(saved)) return defaults().map((id) => BY_ID[id]);
  return saved.map((x) => (typeof x === 'string' ? BY_ID[x]
    : x && typeof x.href === 'string' && x.href.startsWith('#/') && typeof x.name === 'string' ? { href: x.href, name: x.name.slice(0, 60) } : null)).filter(Boolean);
}
const save = (items) => store('cc.quick', JSON.stringify(items.map((x) => x.id || { href: x.href, name: x.name })));

let box = null, picking = false;
/** The link just removed, so it can be put back ({ item, at, timer }) */
let removed = null;
/** The tabs shown, so a link repeating a tab is left out (set from prefs.js) */
let tabs = [];

const here = () => document.querySelector('#view [data-here]')?.dataset.here || (location.hash || '#/today').replace(/^#?\/?/, '#/');
const routeOf = (href) => href.replace(/^#\//, '').split(/[/?]/)[0];

export function drawQuick(shownTabs = tabs) {
  tabs = shownTabs;
  box = box || document.querySelector('.nav-quick');
  if (!box) return;
  const items = list();
  const cur = here(), curRoute = routeOf(cur);
  const isCurrent = (x) => x.href === cur || (!x.href.includes('?') && routeOf(x.href) === curRoute && !cur.includes('pray=1'));
  const shown = items.map((x, i) => [x, i]).filter(([x]) => !(x.id && tabs.includes(x.id)));
  const have = new Set(items.map((x) => x.href));
  const choices = QUICK.filter(([id, href]) => !have.has(href) && !tabs.includes(id));
  const pageTitle = hereName();
  box.innerHTML = `<div class="nav-quick-head"><span class="nav-quick-h" id="nav-quick-h">Quick links</span>
      <button class="nav-quick-btn" data-quick-pick aria-expanded="${picking}" title="${picking ? 'Done' : 'Add a quick link'}" aria-label="${picking ? 'Done adding quick links' : 'Add a quick link'}">${picking ? '✓' : '+'}</button></div>
    ${shown.map(([x, i]) => `<div class="nav-quick-row"><a href="${esc(x.href)}"${isCurrent(x) ? ' aria-current="page"' : ''}>${esc(x.name)}</a><button class="nav-quick-x" data-quick-del="${i}" title="Remove from quick links" aria-label="Remove ${esc(x.name)} from quick links">×</button></div>`).join('')}
    ${removed ? `<p class="nav-quick-undo" role="status">Removed “${esc(removed.item.name)}”. <button data-quick-undo>Undo</button></p>` : ''}
    ${shown.length ? '' : '<p class="nav-quick-empty">None yet. Tap + to add one.</p>'}
    ${picking ? `<div class="nav-quick-pick" role="group" aria-label="Add a quick link">
      ${have.has(cur) || !pageTitle ? '' : `<button data-quick-here>+ This page: ${esc(pageTitle)}</button>`}
      ${choices.map(([id, , name]) => `<button data-quick-add="${id}">+ ${esc(name)}</button>`).join('')}
      <button class="nav-quick-reset" data-quick-reset>Reset to the defaults</button>
    </div>` : ''}`;
}

export function initQuick() {
  box = document.querySelector('.nav-quick');
  if (!box) return;
  addEventListener('hashchange', () => { picking = false; }); // a new page closes the list
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    e.preventDefault();
    const items = list();
    if (b.hasAttribute('data-quick-pick')) picking = !picking;
    else if (b.dataset.quickDel != null) {
      const at = +b.dataset.quickDel;
      clearTimeout(removed?.timer);
      removed = { item: items[at], at, timer: setTimeout(() => { removed = null; drawQuick(); }, 8000) };
      items.splice(at, 1); save(items);
    } else if (b.hasAttribute('data-quick-undo') && removed) {
      clearTimeout(removed.timer);
      items.splice(Math.min(removed.at, items.length), 0, removed.item); save(items);
      removed = null;
    }
    else if (b.dataset.quickAdd) { items.push(BY_ID[b.dataset.quickAdd]); save(items); }
    else if (b.hasAttribute('data-quick-here')) {
      const name = hereName();
      items.push({ href: here(), name }); save(items);
    } else if (b.hasAttribute('data-quick-reset')) { store('cc.quick', ''); picking = false; }
    drawQuick();
    box.querySelector('[data-quick-pick]')?.focus({ preventScroll: true });
  });
  drawQuick();
}
