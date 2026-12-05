// Writers: a filterable index of every Father, Doctor, Pope, saint and commentator (#/authors?who=&period=&church=&sort=&q=),
// and a page per writer with their profile and everything of theirs, filterable by book of the Bible and by work.
import { authors, getJSON } from './data.js';
import { docsMeta, STRIDE } from './search-engine.js';
import { renderResults } from './results.js';
import { badges, yearLabel, DEFAULT_TRADITIONS, whoMatch } from './commentary.js';
import { esc, store } from './util.js';
import { BOOK_BY_ID } from '../lib/books.js';

const WHO = [
  ['all', 'All'],
  ['fathers', 'Church Fathers', whoMatch.fathers],
  ['doctors', 'Doctors', whoMatch.doctors],
  ['popes', 'Popes', whoMatch.popes],
  ['saints', 'Saints', whoMatch.saints],
  ['mystics', 'Mystics', whoMatch.mystics],
  ['commentators', 'Commentators', (a) => a.kind === 'person' && (a.year ?? 0) > 750 && !a.roles.includes('pope')],
  ['councils', 'Councils & liturgies', (a) => ['council', 'liturgy', 'document', 'compilation'].includes(a.kind) && a.tradition !== 'apocryphal'],
  ['attributed', 'Attributed writings', (a) => a.kind === 'pseudonymous'],
];
const PERIODS = [
  ['all', 'All ages'],
  ['ante', 'Before Nicaea', 'to 325', -Infinity, 325],
  ['councils', 'Age of the Councils', '325–451', 326, 451],
  ['late', 'Late Fathers', '451–750', 452, 750],
  ['medieval', 'Middle Ages', '750–1500', 751, 1500],
  ['early-modern', 'Reformation to Revolution', '1500–1800', 1501, 1800],
  ['modern', 'Modern', 'since 1800', 1801, Infinity],
];
const CHURCHES = [['all', 'East & West'], ['west', 'Latin West'], ['greek', 'Greek East'], ['syriac', 'Oriental (Syriac, Coptic, Armenian)']];
const CHURCH_SHORT = { west: 'Latin West', greek: 'Greek East', syriac: 'Oriental' };
const SORTS = [['date', 'By date'], ['name', 'A–Z'], ['count', 'Most passages']];
const MAIN_ORDERS = ['Benedictine', 'Cistercian', 'Augustinian', 'Franciscan', 'Dominican', 'Carmelite', 'Jesuit'];
const ORDER_CHIPS = [['all', 'Any'], ...MAIN_ORDERS.map((o) => [o, o]), ['other', 'Other congregations']];
const orderMatch = (a, k) => k === 'all' || (k === 'other' ? !!a.order && !MAIN_ORDERS.includes(a.order) : a.order === k);

const fold = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
const periodOf = (a) => (a.year == null ? null : PERIODS.slice(1).find(([, , , from, to]) => a.year >= from && a.year <= to)?.[0]);
const surname = (a) => fold(a.name.replace(/^(Pope |Ven\. |Bl\. |Bp\. |Fr\. |St\. |Sts\. )+/g, ''));

export async function renderAuthors(view, params = new URLSearchParams()) {
  view.classList.add('wide');
  const A = await authors();
  const everyone = Object.values(A).filter((a) => a.count > 0);
  // a writer named short where that is still clear: "Augustine", "Jerome"; but "John of the Cross", not "John", and
  // the full name where two writers would share the short one ("Cyril of Jerusalem", "Cyril of Alexandria")
  const fullName = (a) => a.name.replace(/^(St\.|Sts\.|Pope|Bl\.|Ven\.)\s+/, '').split(',')[0].trim();
  const shortOf = (a) => (/ of the /.test(fullName(a)) ? fullName(a) : fullName(a).split(/ of /)[0]);
  const shorts = new Map();
  for (const a of everyone) shorts.set(shortOf(a), (shorts.get(shortOf(a)) || 0) + 1);
  const shortName = (a) => (shorts.get(shortOf(a)) > 1 ? fullName(a) : shortOf(a));
  const state = {
    q: params.get('q') || '',
    who: WHO.some(([k]) => k === params.get('who')) ? params.get('who') : 'all',
    period: PERIODS.some(([k]) => k === params.get('period')) ? params.get('period') : 'all',
    church: CHURCHES.some(([k]) => k === params.get('church')) ? params.get('church') : 'all',
    sort: SORTS.some(([k]) => k === params.get('sort')) ? params.get('sort') : 'date',
    order: ORDER_CHIPS.find(([k]) => k.toLowerCase() === (params.get('order') || '').toLowerCase())?.[0] || 'all',
    others: store('cc.others') === '1',
  };
  const outside = everyone.filter((a) => !DEFAULT_TRADITIONS.has(a.tradition) || a.tradition === 'scripture').length;

  view.innerHTML = `
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">Writers</h1>
    <p class="hint">The Fathers, Doctors, Popes, saints and commentators on this site. Choose one to read everything of theirs, in the order of the Bible.</p>
    <div class="writer-tools">
      <label class="writer-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" id="w-q" placeholder="Find a writer, e.g. Augustine" value="${esc(state.q)}" autocomplete="off" aria-label="Find a writer"></label>
      <div id="w-filters"></div>
    </div>
    <div id="w-list"></div>`;

  const test = (key, list, value) => (value === 'all' ? () => true : (list.find(([k]) => k === value)?.[2] || (() => true)));
  const matchQ = (a) => !state.q.trim() || fold(`${a.name} ${a.folder || ''}`).includes(fold(state.q.trim()));
  const pass = (a, skip) => (state.others || (DEFAULT_TRADITIONS.has(a.tradition) && a.tradition !== 'scripture'))
    && matchQ(a)
    && (skip === 'who' || test('who', WHO, state.who)(a))
    && (skip === 'period' || state.period === 'all' || periodOf(a) === state.period)
    && (skip === 'church' || state.church === 'all' || a.region === state.church)
    && (skip === 'order' || orderMatch(a, state.order));

  const chips = (label, list, key, count, extra = () => '') => `<div class="chip-row"><span class="chip-label">${label}</span><div class="chips">${list.map(([k, l, ...rest]) => {
    const n = count(k);
    return `<button class="chip" data-${key}="${k}" aria-pressed="${state[key] === k}" ${!n && state[key] !== k ? 'disabled' : ''} title="${esc(extra(rest) || l)}">${esc(l)}<span class="n">${n}</span></button>`;
  }).join('')}</div></div>`;

  // on a phone the less-used filters fold away (open while one of them is in use, or once opened)
  let opened = !matchMedia('(max-width: 720px)').matches;
  const moreOpen = () => opened || state.period !== 'all' || state.church !== 'all' || state.order !== 'all' || state.sort !== 'date' || state.others;
  view.addEventListener('toggle', (e) => { if (e.target.matches?.('.more-filters')) opened = e.target.open; }, true);

  function sync() {
    const p = new URLSearchParams();
    for (const [k, d] of [['q', ''], ['who', 'all'], ['period', 'all'], ['church', 'all'], ['order', 'all'], ['sort', 'date']]) if (state[k].trim?.() && state[k] !== d) p.set(k, state[k].trim());
    history.replaceState(history.state, '', `#/authors${p.size ? `?${p}` : ''}`);
  }

  const openEras = new Set();
  function draw() {
    const base = everyone.filter((a) => pass(a, null));
    view.querySelector('#w-filters').innerHTML = `<div class="filters">
      ${chips('Who', WHO, 'who', (k) => everyone.filter((a) => pass(a, 'who') && test('who', WHO, k)(a)).length)}
      <details class="more-filters" ${moreOpen() ? 'open' : ''}><summary>More filters${state.period !== 'all' || state.church !== 'all' || state.order !== 'all' ? ' (on)' : ''}</summary>
      ${chips('When', PERIODS, 'period', (k) => everyone.filter((a) => pass(a, 'period') && (k === 'all' || periodOf(a) === k)).length, ([range]) => range)}
      ${chips('Church', CHURCHES, 'church', (k) => everyone.filter((a) => pass(a, 'church') && (k === 'all' || a.region === k)).length)}
      ${chips('Order', ORDER_CHIPS, 'order', (k) => everyone.filter((a) => pass(a, 'order') && orderMatch(a, k)).length)}
      <div class="sort-row"><label class="toggle"><input type="checkbox" data-others ${state.others ? 'checked' : ''}> Include writers outside the Catholic tradition (${outside})</label>
        <label>Order <select data-sort>${SORTS.map(([k, l]) => `<option value="${k}" ${state.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      </details>
    </div>`;
    view.querySelector('#w-list').innerHTML = listHtml(base);
    view.querySelectorAll('[data-era]').forEach((d) => { d.ontoggle = () => (d.open ? openEras.add(d.dataset.era) : openEras.delete(d.dataset.era)); });
    sync();
  }

  function card(a, max) {
    const life = [yearLabel(a), CHURCH_SHORT[a.region]].filter(Boolean).join(' · ');
    const pct = Math.max(3, Math.round((100 * Math.log1p(a.count)) / Math.log1p(max)));
    return `<a class="w-card" href="#/author/${a.id}">
      <span class="w-name">${esc(a.name)}</span>
      <span class="w-meta">${esc(life)}</span>
      ${badges(a) ? `<span class="w-badges">${badges(a)}</span>` : ''}
      <span class="w-count"><span class="w-bar"><i style="width:${pct}%"></i></span>${a.count.toLocaleString()} ${a.count === 1 ? 'passage' : 'passages'}</span>
    </a>`;
  }

  function listHtml(list) {
    if (!list.length) return `<p class="empty">No writers match.${state.q ? ` <button class="linklike" data-clear>Clear the search</button>` : ''}</p>`;
    const max = Math.max(...list.map((a) => a.count));
    const grid = (items) => `<div class="writer-grid">${items.map((a) => card(a, max)).join('')}</div>`;
    const count = `<p class="result-count">${list.length} ${list.length === 1 ? 'writer' : 'writers'}</p>`;
    if (state.sort === 'count') return count + grid([...list].sort((x, y) => y.count - x.count));
    if (state.sort === 'name') {
      const groups = new Map();
      for (const a of [...list].sort((x, y) => surname(x).localeCompare(surname(y)))) {
        const L = surname(a)[0]?.toUpperCase() || '#';
        if (!groups.has(L)) groups.set(L, []);
        groups.get(L).push(a);
      }
      return count + [...groups].map(([L, items]) => `<section class="book-section"><h2>${esc(L)}</h2>${grid(items)}</section>`).join('');
    }
    const byDate = [...list].sort((x, y) => (x.year ?? 9999) - (y.year ?? 9999) || x.name.localeCompare(y.name));
    const groups = new Map();
    for (const a of byDate) {
      const p = periodOf(a) || 'undated';
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(a);
    }
    // the ages of the Church in order, along a line
    // each age folded, with its best-known writers named, unless a search or a filter has made the list short
    const open = list.length <= 40;
    return `${count}<div class="w-line">${[...groups].map(([p, items]) => {
      const def = PERIODS.find(([k]) => k === p);
      const top = [...items].sort((x, y) => y.count - x.count).slice(0, 4).map(shortName);
      return `<details class="book-section w-era fold"${open || openEras.has(p) ? ' open' : ''} data-era="${esc(p)}"><summary><h2>${esc(def ? def[1] : 'Date uncertain')} ${def ? `<span class="muted small">· ${esc(def[2])}</span>` : ''} <span class="muted">(${items.length})</span></h2><span class="w-era-names">${esc(top.join(', '))}${items.length > 4 ? '…' : ''}</span></summary>${grid(items)}</details>`;
    }).join('')}</div>`;
  }

  view.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.who) state.who = b.dataset.who;
    else if (b.dataset.period) state.period = b.dataset.period;
    else if (b.dataset.church) state.church = b.dataset.church;
    else if (b.dataset.order) state.order = b.dataset.order;
    else if (b.hasAttribute('data-clear')) { state.q = ''; view.querySelector('#w-q').value = ''; }
    else return;
    draw();
  });
  view.addEventListener('change', (e) => {
    if (e.target.matches('[data-sort]')) state.sort = e.target.value;
    else if (e.target.matches('[data-others]')) { state.others = e.target.checked; store('cc.others', state.others ? '1' : '0'); }
    else return;
    draw();
  });
  view.querySelector('#w-q').addEventListener('input', (e) => { state.q = e.target.value; draw(); });
  draw();
}

// ---------------------------------------------------------------- one writer
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const feastLabel = (md) => (md ? `${MONTHS[+md.slice(0, 2) - 1]} ${+md.slice(3)}` : '');

export async function renderAuthor(view, id, params = new URLSearchParams()) {
  view.classList.add('wide');
  const [A, meta] = await Promise.all([authors(), docsMeta()]);
  const a = A[id];
  if (!a) { view.innerHTML = '<h1 class="page-title">Writer not found</h1><p class="error">There is nothing at this address. <a href="#/authors">See all writers</a>.</p>'; return; }
  const idx = meta.authors.indexOf(id);
  const docs = [];
  for (let d = 0; d < meta.n; d++) if (meta.docs[d * STRIDE] === idx) docs.push(d);
  let works = null;
  try { works = await getJSON('search/works.json'); } catch { /* offline and not saved: no work filter */ }
  const saint = a.saint ? await getJSON(`saints/s/${a.saint}.json`).catch(() => null) : null;

  // books of the Bible and works, with counts
  const bookCount = new Map(), workCount = new Map();
  for (const d of docs) {
    const b = meta.books[meta.docs[d * STRIDE + 2]];
    bookCount.set(b, (bookCount.get(b) || 0) + 1);
    if (works) { const w = works.doc[d]; workCount.set(w, (workCount.get(w) || 0) + 1); }
  }
  const books = meta.books.filter((b) => bookCount.has(b));
  const topBooks = [...bookCount].sort((x, y) => y[1] - x[1]).slice(0, 6);
  const MIN_WORK = 3;
  const workList = [...workCount].filter(([w, n]) => w >= 0 && n >= MIN_WORK).sort((x, y) => y[1] - x[1]);
  const smallWorks = [...workCount].filter(([w, n]) => w < 0 || n < MIN_WORK).reduce((s, [, n]) => s + n, 0);
  const state = { book: bookCount.has(params.get('book')) ? params.get('book') : '', work: params.get('work') || '' };

  const life = [yearLabel(a), CHURCH_SHORT[a.region], PERIODS.find(([k]) => k === periodOf(a))?.[1]].filter(Boolean).join(' · ');
  view.innerHTML = `
    <div class="crumbs"><a href="#/authors">Writers</a></div>
    <div class="writer-head">
      <h1 class="page-title">${esc(a.name)}</h1>
      <div class="author-intro">${esc(life)}${badges(a)}</div>
      ${saint ? `<div class="writer-profile">
        <p>${esc(saint.bio)}</p>
        <p class="muted small">${[saint.feast ? `Feast: ${feastLabel(saint.feast)}` : '', saint.region, saint.patron?.length ? `Patron of ${saint.patron.slice(0, 4).join(', ')}` : ''].filter(Boolean).map(esc).join(' · ')}</p>
      </div>` : ''}
      <p class="small">${a.wiki ? `<a href="${esc(a.wiki)}" target="_blank" rel="noopener">About ${esc(a.folder || a.name)} ↗</a>` : ''}${a.id === 'thomas-aquinas' ? `${a.wiki ? ' · ' : ''}<a href="#/summa">Read the <em>Summa Theologica</em></a>` : ''}${a.id === 'didache' ? `${a.wiki ? ' · ' : ''}<a href="#/didache">Read the whole Didache</a>` : ''}${a.order ? ` · <a href="#/authors?order=${encodeURIComponent(MAIN_ORDERS.includes(a.order) ? a.order : 'other')}">Other ${esc(MAIN_ORDERS.includes(a.order) ? a.order : 'religious-order')} writers</a>` : ''}</p>
      ${a.note ? `<p class="note">${esc(a.note)}</p>` : ''}
      ${!DEFAULT_TRADITIONS.has(a.tradition) ? '<p class="note">This writer is outside the Catholic tradition and is shown for reference.</p>' : ''}
    </div>
    <div class="writer-stats">
      <div><strong>${docs.length.toLocaleString()}</strong><span>passages</span></div>
      <div><strong>${books.length}</strong><span>${books.length === 1 ? 'book' : 'books'} of the Bible</span></div>
      ${works ? `<div><strong>${workList.length + (smallWorks ? 1 : 0)}</strong><span>${workList.length === 1 ? 'work' : 'works'}</span></div>` : ''}
    </div>
    ${topBooks.length > 1 ? `<p class="small muted most-books">Most on: ${topBooks.map(([b, n]) => `<button class="linklike" data-pick-book="${b}">${esc(BOOK_BY_ID[b].name)}</button> (${n})`).join(', ')}</p>` : ''}
    <div class="writer-filters">
      <label>Book <select data-book><option value="">All books</option>${books.map((b) => `<option value="${b}" ${state.book === b ? 'selected' : ''}>${esc(BOOK_BY_ID[b].name)} (${bookCount.get(b)})</option>`).join('')}</select></label>
      ${works && workList.length > 1 ? `<label>Work <select data-work><option value="">All works</option>${workList.map(([w, n]) => `<option value="${w}" ${state.work === String(w) ? 'selected' : ''}>${esc(works.titles[w])} (${n})</option>`).join('')}${smallWorks ? `<option value="other" ${state.work === 'other' ? 'selected' : ''}>Other writings (${smallWorks})</option>` : ''}</select></label>` : ''}
    </div>
    <div id="a-results"></div>`;

  const bigWork = new Set(workList.map(([w]) => w));
  async function results() {
    const scores = new Map();
    for (const d of docs) {
      if (state.book && meta.books[meta.docs[d * STRIDE + 2]] !== state.book) continue;
      if (works && state.work) {
        const w = works.doc[d];
        if (state.work === 'other' ? bigWork.has(w) : String(w) !== state.work) continue;
      }
      scores.set(d, 1);
    }
    const p = new URLSearchParams();
    if (state.book) p.set('book', state.book);
    if (state.work) p.set('work', state.work);
    history.replaceState(history.state, '', `#/author/${id}${p.size ? `?${p}` : ''}`);
    await renderResults(view.querySelector('#a-results'), scores, [], { emptyHtml: '<p class="empty">No passages match.</p>', others: true, orderLabel: 'in Bible order', hideAuthor: true, highlight: false });
  }
  view.addEventListener('change', (e) => {
    if (e.target.matches('[data-book]')) state.book = e.target.value;
    else if (e.target.matches('[data-work]')) state.work = e.target.value;
    else return;
    results();
  });
  view.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick-book]');
    if (!b) return;
    state.book = b.dataset.pickBook;
    view.querySelector('[data-book]').value = state.book;
    results();
  });
  await results();
}
