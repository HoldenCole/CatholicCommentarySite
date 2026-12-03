// Hash router: #/today?form=of&date=…, #/bible/BOOK/CH?v=3-6, #/passage/<ref>, #/topics, #/topic/<id>,
// #/search?q=…, #/summa[/PART/Q?a=N], #/brief?form=&date=, #/library, #/gueranger[/id], #/goffine[/id], #/about. Any route may carry ?c=<reference> to show the commentary panel on top.
import { renderToday } from './today.js';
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
import { renderSunday } from './sunday.js';
import { renderSumma } from './summa.js';
import { renderBrief } from './brief.js';
import { renderGueranger } from './gueranger.js';
import { renderImitation } from './imitation.js';
import { renderDaily } from './daily.js';
import { renderLibrary } from './library.js';
import { renderGoffine } from './goffine.js';
import { initSuggest } from './suggest.js';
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
import { registerServiceWorker } from './offline.js';

let view = document.getElementById('view');
let lastViewKey = null;

async function renderView(parts, params) {
  // each page draws into a fresh element, so no page's listeners outlive it (they would act on the next page)
  const fresh = view.cloneNode(false);
  view.replaceWith(fresh);
  view = fresh;
  view.className = 'view';
  const section = { passage: 'bible', topic: 'topics', search: 'topics', author: 'authors', sunday: 'library', summa: 'library', brief: 'library', gueranger: 'library', goffine: 'library', imitation: 'library', didache: 'library', story: 'library', trent: 'library', rosary: 'library', words: 'library', word: 'library', study: 'study', path: 'library', journey: 'library', workbench: 'workbench', mode: 'library', settings: 'library', about: 'library', legal: 'library' }[parts[0]] || parts[0];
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
      case 'sunday': await renderSunday(view, params); setTitle('Sunday preparation · Glossa'); break;
      case 'summa': await renderSumma(view, parts.slice(1), params); setTitle(`${el.querySelector('.page-title')?.textContent || 'Summa Theologica'} · Glossa`); break;
      case 'gueranger': await renderGueranger(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'The Liturgical Year'} · Glossa`); break;
      case 'didache': await renderDidache(view); setTitle('The Didache · Glossa'); break;
      case 'imitation': await renderImitation(view, parts.slice(1)); setTitle(`${el.querySelector('.page-title')?.textContent || 'The Imitation of Christ'} · Glossa`); break;
      case 'daily': await renderDaily(view, params); setTitle('My daily reading · Glossa'); break;
      case 'story': await renderStory(view, parts.slice(1), params); setTitle(`${el.querySelector('.page-title')?.textContent || 'The Story of Salvation'} · Glossa`); break;
      case 'trent': await renderTrent(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'The Catechism of the Council of Trent'} · Glossa`); break;
      case 'workbench': await renderWorkbench(view, params); setTitle('Homily workbench · Glossa'); break;
      case 'rosary': await renderRosary(view, parts.slice(1)); setTitle(`${el.querySelector('.page-title')?.textContent || 'The Mysteries of the Rosary'} · Glossa`); break;
      case 'words': case 'word': await renderWords(view, parts.slice(1)); setTitle(`${el.querySelector('.page-title, .kw-tr')?.textContent || 'Words of Scripture'} · Glossa`); break;
      case 'mode': case 'settings': renderModes(view); setTitle('Settings · Glossa'); break;
      case 'library': renderLibrary(view); setTitle('Library · Glossa'); break;
      case 'goffine': await renderGoffine(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'Devout Instructions'} · Glossa`); break;
      case 'brief': await renderBrief(view, params); setTitle('Print a brief · Glossa'); break;
      case 'study': renderStudy(view); setTitle('My Study · Glossa'); break;
      case 'journey': await renderJourney(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'Journey'} · Glossa`); break;
      case 'path': await renderPath(view, parts[1]); setTitle(`${el.querySelector('.page-title')?.textContent || 'Study path'} · Glossa`); break;
      case 'about': renderAbout(view); setTitle('About · Glossa'); break;
      case 'legal': renderLegal(view); setTitle('Copyright, privacy & terms · Glossa'); break;
      default: view.innerHTML = '<h1 class="page-title">Page not found</h1><p class="error">There is no page at this address. <a href="#/today">Go to today’s Mass</a> or <a href="#/library">the Library</a>.</p>'; setTitle('Page not found · Glossa');
    }
  } catch (err) {
    console.error(err);
    view.innerHTML = `<h1 class="page-title">Something went wrong</h1><p class="error">${navigator.onLine ? esc(err.message) : 'You’re offline, and this page hasn’t been saved on this device yet.'} <a href="#/today">Go to today’s Mass</a>.</p>`;
  }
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

document.getElementById('search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('search-input');
  const q = input.value.trim();
  if (!q) return;
  // a reference with a number ("Romans 8:3-6", "Psalm 23") opens the passage; anything else is a search
  const isPassage = /\d/.test(q) && !/^\s*(ccc|catechism)\b/i.test(q) && !/^\s*\d+\s*$/.test(q) && parseReference(q, { psalmScheme: psalmScheme() }).length;
  location.hash = isPassage ? `#/passage/${encodeURIComponent(q)}` : `#/search?q=${encodeURIComponent(q)}`;
  input.blur();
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
applyPrefs();
initDesigns();
maybeTour();
// a new design lays the page out afresh
onDesign(() => { lastViewKey = null; route(); });
// a reading setting changed under Aa: draw the page again with it
window.addEventListener('cc:prefs', () => { lastViewKey = null; route(); });
registerServiceWorker();
