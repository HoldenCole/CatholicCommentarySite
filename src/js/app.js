// Hash router: #/today?form=of&date=…, #/bible/BOOK/CH?v=3-6, #/passage/<ref>, #/topics, #/topic/<id>,
// #/search?q=…, #/summa[/PART/Q?a=N], #/brief?form=&date=, #/library, #/gueranger[/id], #/goffine[/id], #/about. Any route may carry ?c=<reference> to show the commentary panel on top.
import { renderToday, initVerseTaps } from './today.js';
import { renderWords, wordsReady } from './words.js';
import { renderBible } from './bible.js';
import { renderPassage } from './passage.js';
import { renderAbout } from './about.js';
import { renderLegal } from './legal.js';
import { renderTopics, renderTopic } from './teachings.js';
import { renderSearch } from './search.js';
import { renderAuthors, renderAuthor } from './authors.js';
import { syncPanel } from './commentary.js';
import { psalmScheme } from './format.js';
import { esc } from './util.js';
import { parseReference } from '../lib/reference.js';
import './settings.js';
import { renderStudy } from './study.js';
import { nextSunday } from './sunday.js';
import { renderSumma } from './summa.js';
import { renderBrief } from './brief.js';
import { renderGueranger } from './gueranger.js';
import { renderImitation } from './imitation.js';
import { renderDaily } from './daily.js';
import { renderLibrary } from './library.js';
import { renderGoffine } from './goffine.js';
import { initSuggest, suggestions, fold } from './suggest.js';
import { initQuick, drawQuick } from './quicklinks.js';
import { renderStory } from './story.js';
import { renderTrent } from './trent.js';
import { renderWorkbench } from './workbench.js';
import { initDesigns, onDesign } from './designs.js';
import { maybeTour } from './tour.js';
import { renderPath } from './paths.js';
import { renderJourney } from './journeys.js';
import { apply as applyPrefs, pref } from './prefs.js';
import { renderModes } from './modes.js';
import { renderRosary } from './rosary.js';
import { renderDidache } from './didache.js';
import { renderEmailPage } from './email.js';
import { registerServiceWorker } from './offline.js';

let view = document.getElementById('view');
let lastViewKey = null;

async function renderView(parts, params) {
  // each page draws into a fresh element, so no page's listeners outlive it (they would act on the next page)
  const fresh = view.cloneNode(false);
  view.replaceWith(fresh);
  view = fresh;
  view.className = 'view';
  const section = { passage: 'bible', topic: 'topics', search: 'search', author: 'authors', sunday: 'workbench', summa: 'library', brief: 'workbench', gueranger: 'library', goffine: 'library', imitation: 'library', didache: 'library', story: 'library', trent: 'library', rosary: 'library', words: 'library', word: 'library', study: 'study', path: 'library', journey: 'library', workbench: 'workbench', mode: 'settings', settings: 'settings', about: 'library', legal: 'library', email: 'library' }[parts[0]] || parts[0];
  // a page whose own tab is put away (Writers in the Reader mode) belongs to the Library
  const tabs = pref('tabs');
  const lit = Array.isArray(tabs) && !tabs.includes(section) && document.querySelector(`[data-nav="${section}"]`) ? 'library' : section;
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === lit));
  const el = fresh;
  // a slower page that was left behind must not rename the tab of the page now shown
  const setTitle = (t) => { if (view === el) document.title = t; };
  try {
    await wordsReady();
    // another route began while the word list loaded: it owns the page now
    if (view !== el) return;
    switch (parts[0]) {
      case 'today': await renderToday(view, params); setTitle('Glossa · Today’s Mass'); break;
      case 'bible': await renderBible(view, parts.slice(1), params); setTitle(`${el.querySelector('.page-title')?.textContent || 'Bible'} · Glossa`); break;
      case 'passage': await renderPassage(view, parts.slice(1).join('/'), params); setTitle(`${el.querySelector('.page-title')?.textContent || 'Passage'} · Glossa`); break;
      case 'topics': renderTopics(view, params); setTitle('Teachings · Glossa'); break;
      case 'topic': await renderTopic(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'Teaching'} · Glossa`); break;
      case 'search': await renderSearch(view, params.get('q') || ''); setTitle('Search · Glossa'); break;
      case 'authors': await renderAuthors(view, params); setTitle('Writers · Glossa'); break;
      case 'author': await renderAuthor(view, parts[1], params); setTitle(`${el.querySelector('.page-title')?.textContent || 'Writer'} · Glossa`); break;
      case 'sunday': { const q = new URLSearchParams(params); if (!/^\d{4}-\d\d-\d\d$/.test(q.get('date') || '')) q.set('date', nextSunday()); location.replace(`#/workbench?${q}`); return; }
      case 'summa': await renderSumma(view, parts.slice(1), params); setTitle(`${el.querySelector('.page-title')?.textContent || 'Summa Theologica'} · Glossa`); break;
      case 'gueranger': await renderGueranger(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'The Liturgical Year'} · Glossa`); break;
      case 'didache': await renderDidache(view); setTitle('The Didache · Glossa'); break;
      case 'imitation': await renderImitation(view, parts.slice(1)); setTitle(`${el.querySelector('.page-title')?.textContent || 'The Imitation of Christ'} · Glossa`); break;
      case 'daily': await renderDaily(view, params); setTitle('My daily reading · Glossa'); break;
      case 'story': await renderStory(view, parts.slice(1), params); setTitle(`${el.querySelector('.page-title')?.textContent || 'The Story of Salvation'} · Glossa`); break;
      case 'trent': await renderTrent(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'The Catechism of the Council of Trent'} · Glossa`); break;
      case 'workbench': await renderWorkbench(view, params); setTitle('Homily preparation · Glossa'); break;
      case 'rosary': await renderRosary(view, parts.slice(1)); setTitle(`${el.querySelector('.page-title')?.textContent || 'The Mysteries of the Rosary'} · Glossa`); break;
      case 'words': case 'word': await renderWords(view, parts.slice(1)); setTitle(`${el.querySelector('.page-title, .kw-tr')?.textContent || 'Words of Scripture'} · Glossa`); break;
      case 'mode': case 'settings': renderModes(view); setTitle('Settings · Glossa'); break;
      case 'library': renderLibrary(view); setTitle('Library · Glossa'); break;
      case 'goffine': await renderGoffine(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'Devout Instructions'} · Glossa`); break;
      case 'brief': await renderBrief(view, params); setTitle('Print a brief · Glossa'); break;
      case 'study': renderStudy(view); setTitle('My Study · Glossa'); break;
      case 'offline': {
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
        view.innerHTML = `<h1 class="page-title">Use Glossa offline</h1>
          <p class="lede">Glossa works like an app on your phone or computer, and without an internet connection.</p>
          <h2 class="subhead">1. Add it to your home screen</h2>
          <p>${ios ? 'In Safari, tap <strong>Share</strong> (the square with an arrow), then <strong>Add to Home Screen</strong>.' : 'In your browser’s menu, choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.'} It then opens on its own, like an app, and keeps itself up to date.</p>
          <h2 class="subhead">2. Save it for offline</h2>
          <p>Save the whole Bible (English and Latin) and the next three months of readings to this device. Any commentary you open is kept too.</p>
          <p><button class="btn primary" data-open-offline>Save for offline…</button></p>
          <p class="muted small">This is also under <strong>Aa</strong> at the top of every page.</p>`;
        setTitle('Use offline · Glossa');
        break;
      }
      case 'journey': await renderJourney(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'Journey'} · Glossa`); break;
      case 'path': await renderPath(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'Study path'} · Glossa`); break;
      case 'email': await renderEmailPage(view, params); setTitle('Daily email · Glossa'); break;
      case 'about': renderAbout(view); setTitle('About · Glossa'); break;
      case 'legal': renderLegal(view); setTitle('Copyright, privacy & terms · Glossa'); break;
      default: view.innerHTML = '<h1 class="page-title">Page not found</h1><p class="error">There is no page at this address. <a href="#/today">Go to today’s Mass</a> or <a href="#/library">the Library</a>.</p>'; setTitle('Page not found · Glossa');
    }
  } catch (err) {
    console.error(err);
    view.innerHTML = `<h1 class="page-title">Something went wrong</h1><p class="error">${navigator.onLine ? esc(err.message) : 'You’re offline, and this page hasn’t been saved on this device yet.'} <a href="#/today">Go to today’s Mass</a>.</p>`;
  }
  // the rail's quick links: this page marked, and offered by name to add
  if (view === el) drawQuick();
}

let routeSeq = 0;
let firstRouteDone = false;
let scrolls = {};
try { scrolls = JSON.parse(sessionStorage.getItem('cc.scrolls') || '{}'); } catch { /* none kept */ }
let entrySeq = Math.max(0, ...Object.keys(scrolls).map(Number), Number(history.state?.glossa) || 0);
let scrollTimer = 0;
window.addEventListener('scroll', () => {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    const id = history.state?.glossa;
    if (id == null) return;
    scrolls[id] = Math.round(window.scrollY);
    try { sessionStorage.setItem('cc.scrolls', JSON.stringify(scrolls)); } catch { /* full */ }
  }, 150);
}, { passive: true });
async function route() {
  const seq = ++routeSeq;
  const hash = location.hash.replace(/^#\/?/, '') || pref('home');
  const [path, query = ''] = hash.split('?');
  const params = new URLSearchParams(query);
  const panelRef = params.get('c');
  params.delete('c');
  const viewKey = `${path}?${params}`;
  if (viewKey !== lastViewKey) {
    lastViewKey = viewKey;
    // keep the search box text only on search / passage pages
    if (!/^(search|passage)/.test(path)) document.getElementById('search-input').value = '';
    syncPanel(null);
    // each history entry gets a number; coming Back (or Forward) to one returns to where it was scrolled
    const revisit = history.state?.glossa != null;
    if (!revisit) history.replaceState({ ...(history.state || {}), glossa: ++entrySeq }, '');
    const entry = history.state.glossa;
    const fromNav = document.activeElement?.closest?.('.main-nav, .site-footer, #view') || document.activeElement === document.body;
    await renderView(path.split('/').map(decodeURIComponent), params);
    // a newer navigation began while this page was loading: it decides the panel and the scroll
    if (seq !== routeSeq) return;
    const y = revisit ? scrolls[entry] : null;
    if (y != null) requestAnimationFrame(() => window.scrollTo(0, y));
    else if (!params.get('v')) window.scrollTo(0, 0);
    // keyboard and screen-reader users start on the new page, not on the link they left
    if (fromNav && firstRouteDone && !panelRef) view.focus({ preventScroll: true });
    firstRouteDone = true;
  }
  syncPanel(panelRef);
}

// the writer a name means: the only one it matches, or one who wrote far more than the rest ("Augustine")
const oneWriter = (ws) => (ws.length === 1 ? ws[0] : ws.length > 1 && [...ws].sort((x, y) => y.n - x.n)[0].n >= 5 * [...ws].sort((x, y) => y.n - x.n)[1].n ? [...ws].sort((x, y) => y.n - x.n)[0] : null);
document.getElementById('search-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('search-input');
  const q = input.value.trim();
  if (!q) return;
  input.blur();
  // the Summa by its reference: "I-II q. 81 a. 1", "ST III, q 75", "Summa 1a q2 a3"
  const st = q.match(/^\s*(?:st|s\.\s*t\.|summa(?:\s+theologi(?:c|ae)a?)?)?\s*,?\s*(I-II|II-II|III|I|1a\s*2ae|2a\s*2ae|1a-2ae|2a-2ae|3a|1a|i-ii|ii-ii|iii|i)\s*,?\s*q(?:uestion)?\.?\s*(\d{1,3})(?:\s*,?\s*a(?:rt(?:icle)?)?\.?\s*(\d{1,2}))?\s*$/i);
  if (st) {
    const part = { '1a': 'I', '3a': 'III', '1a2ae': 'I-II', '1a-2ae': 'I-II', '2a2ae': 'II-II', '2a-2ae': 'II-II' }[st[1].toLowerCase().replace(/\s+/g, '')] || st[1].toUpperCase();
    location.hash = `#/summa/${part}/${+st[2]}${st[3] ? `?a=${+st[3]}` : ''}`;
    return;
  }
  // a reference with a number ("Romans 8:3-6", "Psalm 23", "mt 16 18") opens the passage
  // (and the European "Mt 16,18" for chapter 16, verse 18)
  const ref = q.replace(/^((?:[1-4]\s*)?[a-z][a-z.]*(?:\s+(?:of\s+)?[a-z][a-z.]*)?)\s+(\d+)\s+(\d+)\s*$/i, '$1 $2:$3')
    .replace(/^([^:]*?[a-z.]\s*\d+),(\d+)/i, '$1:$2');
  const isPassage = /\d/.test(ref) && !/^\s*(ccc|catechism)\b/i.test(ref) && !/^\s*\d+\s*$/.test(ref) && parseReference(ref, { psalmScheme: psalmScheme() }).length;
  if (isPassage) { location.hash = `#/passage/${encodeURIComponent(ref)}`; return; }
  // a writer, a book, or one of the site's own works or tools, named outright: open it
  const fq = fold(q);
  const list = await suggestions(q).catch(() => []);
  const named = list.find((x) => ['Book', 'Writer', 'Go to'].includes(x.kind) && (fold(x.name) === fq || fold(x.name).replace(/^(st|the|pope|bl) /, '') === fq))
    || (fq.length >= 4 && !list.some((x) => x.kind === 'Book' || x.kind === 'Teaching') && oneWriter(list.filter((x) => x.kind === 'Writer')))
    || (fq.length >= 4 && list.find((x) => x.kind === 'Go to' && fold(x.name).split(' ').includes(fq)));
  location.hash = named ? named.href : `#/search?q=${encodeURIComponent(q)}`;
});

window.addEventListener('hashchange', () => { route(); maybeTour(); });
route();

// A shorter search prompt where the box is narrow
const searchInput = document.getElementById('search-input');
const narrow = matchMedia('(max-width: 600px)');
const setPlaceholder = () => { searchInput.placeholder = narrow.matches ? 'Search' : 'Search a passage, teaching or writer'; };
narrow.addEventListener('change', setPlaceholder);
setPlaceholder();

initSuggest(searchInput, document.getElementById('search-form'));
initQuick();
initVerseTaps();
applyPrefs();
initDesigns();
maybeTour();
// a new design lays the page out afresh
onDesign(() => { lastViewKey = null; route(); });
// a reading setting changed under Aa: draw the page again with it
window.addEventListener('cc:prefs', () => { lastViewKey = null; route(); });
registerServiceWorker();
