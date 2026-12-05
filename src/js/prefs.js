// Modes and settings. A mode is a set of defaults for the whole site (what the home page is, which form of the
// Mass, what Today shows, how the commentary opens, which tabs…); any setting can then be changed, and the
// changes are kept on top of the mode ("Custom"). Stored in this browser.
import { store } from './util.js';

/** The settings: [key, label, kind, options|null, default] */
export const PREFS = [
  ['home', 'Home page', 'choice', [['today', 'Today’s Mass'], ['daily', 'My daily reading'], ['bible', 'The Bible'], ['library', 'Library']], 'today'],
  ['form', 'Form of the Mass', 'choice', [['of', 'Current calendar'], ['ef', '1962 Missal']], 'of'],
  ['first', 'First button on Today', 'choice', [['read', 'Read the Gospel'], ['pray', 'Pray with it'], ['fathers', 'What the Fathers say'], ['prepare', 'Prepare the homily']], 'read'],
  ['today', 'Shown on Today', 'multi', [['ccc', 'Catechism on the readings'], ['trent', 'Catechism of Trent'], ['deeper', 'Go deeper (the Fathers…)'], ['story', 'Story of Salvation threads'], ['saints', 'Saint of the day'], ['gueranger', 'Guéranger (1962)'], ['goffine', 'Goffine (1962)'], ['matins', 'Homily at Matins (1962)']], ['ccc', 'trent', 'deeper', 'story', 'saints', 'gueranger', 'goffine', 'matins']],
  ['comm', 'Commentary on a passage', 'choice', [['chosen', 'A few chosen voices first'], ['all', 'Everything, with filters']], 'chosen'],
  ['who', 'Commentary opens on', 'choice', [['all', 'Everyone'], ['fathers', 'The Fathers'], ['doctors', 'Doctors of the Church'], ['popes', 'The Popes'], ['mystics', 'The mystics'], ['saints', 'The saints']], 'all'],
  ['lead', 'Brought to the top of the commentary', 'choice', [['none', 'No one'], ['homily', 'Homilies'], ['mystics', 'The mystics'], ['fathers', 'The Fathers']], 'none'],
  ['sort', 'Commentary order', 'choice', [['date', 'Oldest first'], ['focus', 'Most focused first']], 'date'],
  ['tools', 'Buttons under each excerpt', 'multi', [['save', 'Save'], ['copy', 'Copy'], ['cite', 'Cite'], ['homily', '+ Homily']], ['save', 'copy', 'cite', 'homily']],
  ['words', 'Key words in the original', 'choice', [['1', 'Marked in the text'], ['0', 'Not marked']], '1'],
  ['luminous', 'The Luminous Mysteries of the Rosary', 'choice', [['1', 'Included (since 2002)'], ['0', 'Not included (the fifteen)']], '1'],
  ['xrefs', 'Related passages', 'choice', [['closed', 'Folded'], ['open', 'Open']], 'closed'],
  ['latin', 'Latin beside the Douay', 'choice', [['0', 'Off'], ['1', 'On']], '0'],
  ['numbers', 'Verse numbers', 'choice', [['1', 'Shown'], ['0', 'Hidden (plain reading)']], '1'],
  ['storybar', 'Place in the Story of Salvation', 'choice', [['1', 'Shown'], ['0', 'Hidden']], '1'],
  ['tabs', 'Tabs', 'multi', [['today', 'Today’s Mass'], ['daily', 'My daily reading'], ['bible', 'Bible'], ['workbench', 'Homily preparation'], ['topics', 'Teachings'], ['authors', 'Writers'], ['study', 'My Study'], ['library', 'Library']], ['today', 'daily', 'bible', 'study', 'library']],
];
const DEFAULTS = Object.fromEntries(PREFS.map(([k, , , , d]) => [k, d]));

export const MODES = [
  { id: 'reader', name: 'Reader', sub: 'Read, pray and learn', text: 'Today’s Mass and your daily reading, the Bible with a few chosen voices on every passage, and your own notes. Everything else is a tap away in the Library.', set: {} },
  { id: 'priest', name: 'Priest', sub: 'Preaching and the Mass', text: 'Homily preparation for any day up front, homilies at the top of the commentary, the Catechism and the Catechism of Trent with the readings, Goffine and Guéranger for the 1962 Mass, “+ Homily” on every excerpt.',
    kinds: [['parish', 'Parish (current calendar)'], ['traditional', 'Traditional Latin Mass (1962)'], ['both', 'Both forms']],
    set: { first: 'prepare', lead: 'homily', tabs: ['today', 'workbench', 'bible', 'topics', 'authors', 'library'] },
    kind: { parish: { form: 'of' }, traditional: { form: 'ef', latin: '1', luminous: '0' }, both: { form: 'of' } } },
  { id: 'contemplative', name: 'Contemplative', sub: 'Prayer and the spiritual life', text: 'My daily reading as home, “Pray with it” first, the mystics at the top of the commentary, the Imitation, plain reading without verse numbers, and the study tools put away.',
    set: { home: 'daily', first: 'pray', lead: 'mystics', today: ['deeper', 'story', 'saints', 'gueranger', 'matins'], numbers: '0', storybar: '0', tools: ['save'], tabs: ['today', 'daily', 'bible', 'study', 'library'] } },
  { id: 'study', name: 'Study', sub: 'Seminarians, Bible study groups, catechists', text: 'The Bible as home with each passage’s place in the Story of Salvation, all the commentary with filters and the most focused first, related passages open, the teachings and the writers as tabs, and “Cite” on every excerpt. The seminary form adds the Latin beside the Douay.',
    kinds: [['group', 'Bible study and catechesis'], ['academic', 'Seminary and academic']],
    set: { home: 'bible', first: 'fathers', sort: 'focus', comm: 'all', xrefs: 'open', tools: ['save', 'copy', 'cite'], tabs: ['today', 'bible', 'topics', 'authors', 'study', 'library'] },
    kind: { group: {}, academic: { latin: '1' } } },
];

const read = (k, d) => { try { return JSON.parse(store(k) || 'null') ?? d; } catch { return d; } };
// Seminarian and Bible study were one mode in all but the Latin: they are now Study, in two forms
if (store('cc.mode') === 'seminarian') { store('cc.mode', 'study'); store('cc.modeKind', 'academic'); }
export const mode = () => store('cc.mode') || 'reader';
/** The form of the current mode (which Mass for a priest, which kind of study), valid for that mode */
export const modeKind = () => {
  const m = MODES.find((x) => x.id === mode());
  const k = store('cc.modeKind');
  return m?.kinds?.some(([id]) => id === k) ? k : m?.kinds?.[0][0] || k || 'parish';
};
const overrides = () => read('cc.prefs', {});

/** The mode's value for a setting (before the person's own changes) */
function preset(key) {
  const m = MODES.find((x) => x.id === mode()) || MODES[0];
  const kind = m.kind?.[modeKind()] || {};
  return kind[key] ?? m.set[key] ?? DEFAULTS[key];
}
export const pref = (key) => overrides()[key] ?? preset(key);
export const isCustom = () => Object.keys(overrides()).length > 0;

export function setMode(id, kind) {
  store('cc.mode', id);
  const m = MODES.find((x) => x.id === id);
  if (kind && m?.kinds?.some(([k]) => k === kind)) store('cc.modeKind', kind);
  else if (m?.kinds) store('cc.modeKind', m.kinds[0][0]);
  store('cc.prefs', '{}');
  sync();
}
export function setPref(key, value) {
  const o = overrides();
  if (JSON.stringify(value) === JSON.stringify(preset(key))) delete o[key]; else o[key] = value;
  store('cc.prefs', JSON.stringify(o));
  sync();
}
export function resetPrefs() { store('cc.prefs', '{}'); sync(); }

/** Settings that older parts of the site read from their own keys, and the page's classes */
export function sync() {
  store('cc.form', pref('form'));
  store('cc.sort', pref('sort'));
  store('cc.vulgate', pref('latin'));
  apply();
}
export function apply() {
  const root = document.documentElement;
  const hide = [];
  const today = pref('today');
  for (const [k] of PREFS.find((p) => p[0] === 'today')[3]) if (!today.includes(k)) hide.push(k);
  const tools = pref('tools');
  for (const k of ['save', 'copy', 'cite', 'homily']) if (!tools.includes(k)) hide.push(`t-${k}`);
  if (pref('numbers') === '0') hide.push('vn');
  if (pref('storybar') === '0') hide.push('storybar');
  if (pref('words') === '0') hide.push('kw');
  // with a few chosen voices, the totals ("Commentary 54", "Read all 29") are not shown: a newcomer
  // should not feel there is a pile to get through
  if (pref('comm') === 'chosen') hide.push('counts');
  root.dataset.hide = hide.join(' ');
  root.dataset.siteMode = mode();
  root.dataset.siteKind = mode() === 'priest' ? modeKind() : '';
  // the tabs, in the order of the menu
  const tabs = pref('tabs');
  const nav = document.querySelector('.main-nav');
  if (nav) {
    const links = [...nav.querySelectorAll('a[data-nav]')];
    links.forEach((a) => { a.hidden = !tabs.includes(a.dataset.nav); });
    // in the mode's order (Priest: Today, Homily, Bible…)
    // (before the rail's quick links, which stay last)
    const quick = nav.querySelector('.nav-quick');
    for (const k of tabs) { const a = links.find((x) => x.dataset.nav === k); if (a) nav.insertBefore(a, quick); }
    links.filter((a) => a.hidden).forEach((a) => nav.insertBefore(a, quick));
    // a quick link to a page that already has its tab is left out
    nav.querySelectorAll('.nav-quick [data-q]').forEach((a) => { a.hidden = tabs.includes(a.dataset.q); });
  }
  root.style.setProperty('--tabs', String(tabs.length));
}
