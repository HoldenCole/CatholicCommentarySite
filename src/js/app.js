// Hash router: #/today?form=of&date=…, #/bible/BOOK/CH?v=3-6, #/passage/<ref>, #/about
import { renderToday } from './today.js';
import { renderBible } from './bible.js';
import { renderPassage } from './passage.js';
import { renderAbout } from './about.js';
import './settings.js';
import { renderTopics, renderTopic } from './teachings.js';
import { renderSearch } from './search.js';
import { closePanel } from './commentary.js';
import { esc } from './util.js';
import { parseReference } from '../lib/reference.js';

const view = document.getElementById('view');

async function route() {
  closePanel();
  const hash = location.hash.replace(/^#\/?/, '') || 'today';
  const [path, query = ''] = hash.split('?');
  const parts = path.split('/').map(decodeURIComponent);
  const params = new URLSearchParams(query);
  view.className = 'view';
  const section = { passage: 'bible', topic: 'topics', search: 'topics' }[parts[0]] || parts[0];
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === section));
  try {
    switch (parts[0]) {
      case 'today': await renderToday(view, params); document.title = 'Today’s Mass · Catholic Commentary'; break;
      case 'bible': await renderBible(view, parts.slice(1), params); document.title = 'Bible · Catholic Commentary'; break;
      case 'passage': await renderPassage(view, parts.slice(1).join('/')); document.title = `${parts.slice(1).join('/')} · Catholic Commentary`; break;
      case 'topics': renderTopics(view); document.title = 'Teachings · Catholic Commentary'; break;
      case 'topic': await renderTopic(view, parts[1]); document.title = `${document.querySelector('.page-title')?.textContent || 'Teaching'} · Catholic Commentary`; break;
      case 'search': await renderSearch(view, params.get('q') || ''); document.title = `Search · Catholic Commentary`; break;
      case 'about': renderAbout(view); document.title = 'About · Catholic Commentary'; break;
      default: view.innerHTML = '<div class="error">Page not found. <a href="#/today">Go to today’s Mass</a>.</div>';
    }
  } catch (err) {
    console.error(err);
    view.innerHTML = `<div class="error">Something went wrong: ${esc(err.message)}</div>`;
  }
  if (!params.get('v')) window.scrollTo(0, 0);
}

document.getElementById('search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = document.getElementById('search-input').value.trim();
  if (!q) return;
  // a reference with a number ("Romans 8:3-6", "Psalm 23") opens the passage; anything else is a search
  const isPassage = /\d/.test(q) && !/^\s*(ccc|catechism)\b/i.test(q) && !/^\s*\d+\s*$/.test(q) && parseReference(q).length;
  location.hash = isPassage ? `#/passage/${encodeURIComponent(q)}` : `#/search?q=${encodeURIComponent(q)}`;
  document.getElementById('search-input').blur();
});

window.addEventListener('hashchange', route);
route();
