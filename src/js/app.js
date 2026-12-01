// Hash router: #/today?form=of&date=…, #/bible/BOOK/CH?v=3-6, #/passage/<ref>, #/topics, #/topic/<id>,
// #/search?q=…, #/about. Any route may carry ?c=<reference> to show the commentary panel on top.
import { renderToday } from './today.js';
import { renderBible } from './bible.js';
import { renderPassage } from './passage.js';
import { renderAbout } from './about.js';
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

const view = document.getElementById('view');
let lastViewKey = null;

async function renderView(parts, params) {
  view.className = 'view';
  const section = { passage: 'bible', topic: 'topics', search: 'topics', author: 'authors', sunday: 'today' }[parts[0]] || parts[0];
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === section));
  try {
    switch (parts[0]) {
      case 'today': await renderToday(view, params); document.title = 'Today’s Mass · Catholic Commentary'; break;
      case 'bible': await renderBible(view, parts.slice(1), params); document.title = `${document.querySelector('.page-title')?.textContent || 'Bible'} · Catholic Commentary`; break;
      case 'passage': await renderPassage(view, parts.slice(1).join('/'), params); document.title = `${document.querySelector('.page-title')?.textContent || 'Passage'} · Catholic Commentary`; break;
      case 'topics': renderTopics(view); document.title = 'Teachings · Catholic Commentary'; break;
      case 'topic': await renderTopic(view, parts[1]); document.title = `${document.querySelector('.page-title')?.textContent || 'Teaching'} · Catholic Commentary`; break;
      case 'search': await renderSearch(view, params.get('q') || ''); document.title = 'Search · Catholic Commentary'; break;
      case 'authors': await renderAuthors(view); document.title = 'Writers · Catholic Commentary'; break;
      case 'author': await renderAuthor(view, parts[1]); document.title = `${document.querySelector('.page-title')?.textContent || 'Writer'} · Catholic Commentary`; break;
      case 'sunday': await renderSunday(view, params); document.title = 'Sunday preparation · Catholic Commentary'; break;
      case 'study': renderStudy(view); document.title = 'My Study · Catholic Commentary'; break;
      case 'about': renderAbout(view); document.title = 'About · Catholic Commentary'; break;
      default: view.innerHTML = '<div class="error">Page not found. <a href="#/today">Go to today’s Mass</a>.</div>';
    }
  } catch (err) {
    console.error(err);
    view.innerHTML = `<div class="error">Something went wrong: ${esc(err.message)}</div>`;
  }
}

async function route() {
  const hash = location.hash.replace(/^#\/?/, '') || 'today';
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
    await renderView(path.split('/').map(decodeURIComponent), params);
    if (!params.get('v')) window.scrollTo(0, 0);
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

window.addEventListener('hashchange', route);
route();
