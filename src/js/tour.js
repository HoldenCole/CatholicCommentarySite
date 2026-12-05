// A short first-visit tour: a few steps, each pointing at the part of the screen it describes. Shown once
// (remembered in this browser); "Take the tour" in the Library starts it again.
import { store, esc } from './util.js';
import { MODES, setMode, pref } from './prefs.js';

const STEPS = [
  { at: '', title: 'How will you use Glossa?', modes: true, text: 'Choose a mode and the site arranges itself for it. You can change it, or any of its settings, later: tap <strong>Aa</strong> at the top, then All settings. (A priest can choose there between the current calendar, the 1962 Missal or both.)' },
  { at: '.day-actions, .day-head', title: 'Today’s Mass', text: 'The day’s readings in the current calendar or the 1962 Missal. Read the Gospel, pray with it, or see what the Fathers say, from the buttons here.' },
  { at: '.main-nav a[data-nav="bible"]', title: 'Tap any verse', text: 'In the Bible, or in a reading, tap a verse: a few voices from the Fathers, Doctors and saints are chosen for it, to help you ponder it. Everything else they wrote on it is one tap further, if you want it.' },
  { at: '.main-nav a[data-nav="daily"]', title: 'Your daily reading', text: 'Choose what you read each day: the Gospel, a Father, the Imitation of Christ, a psalm, the saint. Keep a journal, and pray with the Gospel in four steps.' },
  { at: '.main-nav a[data-nav="library"]', title: 'The Library and My Study', text: 'Everything else is in the Library: the Rosary, the Teachings, the Writers, homily preparation, the books themselves. What you highlight, save and note gathers in My Study.' },
  { at: '#settings-btn', title: 'Aa: how it reads', text: 'Theme, text size, the Latin beside the Douay, verse numbers, and all the settings of your mode.' },
  { at: '#search-input', title: 'Search anything', text: 'A verse (“John 3:16”), a writer (“Augustine”), a teaching (“purgatory”) or a Catechism number (“CCC 1324”). Press / to jump here.' },
];

let box = null, ring = null, step = 0, pending = null, follow = null;

function close() {
  box?.remove(); ring?.remove(); box = ring = null;
  store('cc.toured', '1');
  removeEventListener('resize', place);
  removeEventListener('scroll', place);
  clearInterval(follow); follow = null;
}

function target() {
  for (const sel of STEPS[step].at.split(',').filter((x) => x.trim())) {
    const el = document.querySelector(sel.trim());
    if (el && el.offsetParent !== null) return el;
  }
  return null;
}

function place() {
  if (!ring) return;
  const el = target();
  if (!el) { ring.hidden = true; return; }
  const r = el.getBoundingClientRect();
  Object.assign(ring.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
  ring.hidden = false;
  // the card never sits over what it points at (on a phone, the buttons of the day): it moves to the top
  box.classList.remove('tour-top');
  const b = box.getBoundingClientRect();
  if (r.bottom > b.top - 8 && r.top < b.bottom + 8) box.classList.add('tour-top');
}

const touch = () => matchMedia('(hover: none), (pointer: coarse)').matches;

function draw() {
  // a step about something this screen or mode does not show (a hidden tab) is passed over
  while (step < STEPS.length - 1 && STEPS[step].at && !target()) step++;
  const s = STEPS[step];
  const text = touch() ? s.text.replace(/\s*Press \/ to jump here\./, '') : s.text;
  box.innerHTML = `<div class="tour-step">${step + 1} of ${STEPS.length}</div>
    <h3>${s.title}</h3><p>${text}</p>
    ${s.modes ? `<div class="tour-modes">${MODES.map((m) => `<button data-tour-mode="${m.id}"><b>${esc(m.name)}</b><span>${esc(m.sub)}</span></button>`).join('')}</div>` : ''}
    <div class="tour-btns"><button class="linklike" data-tour-skip>${step === STEPS.length - 1 ? 'Close' : 'Skip the tour'}</button>
    ${step < STEPS.length - 1 ? '<button class="btn primary" data-tour-next>Next</button>' : '<button class="btn primary" data-tour-skip>Begin</button>'}</div>`;
  target()?.scrollIntoView({ block: 'nearest' });
  requestAnimationFrame(place);
  // the page may still be loading under the tour: the ring follows what it points at as the page settles
  clearInterval(follow);
  let n = 0;
  follow = setInterval(() => { place(); if (++n > 20 && !document.querySelector('#view .loading')) { clearInterval(follow); follow = null; } }, 250);
}

export function startTour() {
  close();
  // seen once is enough: a reload part-way through does not start it over ("Take the tour" in the Library does)
  store('cc.toured', '1');
  step = 0;
  ring = document.createElement('div');
  ring.className = 'tour-ring no-print';
  box = document.createElement('div');
  box.className = 'tour no-print';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'A short tour');
  document.body.append(ring, box);
  box.addEventListener('click', (e) => {
    const mb = e.target.closest('[data-tour-mode]');
    if (mb) {
      setMode(mb.dataset.tourMode, mb.dataset.tourMode === 'priest' ? 'parish' : null);
      const home = `#/${pref('home')}`;
      // the page is redrawn for the new mode even when it is already the one shown
      if (location.hash === home || (!location.hash && home === '#/today')) dispatchEvent(new HashChangeEvent('hashchange'));
      else location.hash = home;
      // the next step waits for the new page to finish loading, so it points at the page and not at a placeholder
      step++;
      let waited = 0;
      const ready = () => (box && (document.querySelector('#view .loading') && (waited += 150) < 4000) ? setTimeout(ready, 150) : box && draw());
      setTimeout(ready, 350);
      return;
    }
    if (e.target.closest('[data-tour-skip]')) close();
    else if (e.target.closest('[data-tour-next]')) { step++; draw(); }
  });
  addEventListener('resize', place);
  addEventListener('scroll', place, { passive: true });
  draw();
  box.setAttribute('tabindex', '-1');
  box.focus({ preventScroll: true });
}

// Escape leaves the tour, as it closes the other panels
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box) close(); });

// The tour starts only on the front page: someone who follows a link to John 1 came to read John 1,
// not to be asked how they will use the site. They get it the first time they open Today.
const onFront = () => /^#?\/?(today)?\/?$/.test(location.hash.split('?')[0]);

/** On a first visit to the front page, once it has drawn */
export function maybeTour() {
  // never over a tour already open (choosing a mode in it moves to that mode's home page)
  if (box || pending || store('cc.toured') || /[?&]notour\b/.test(location.hash) || !onFront()) return;
  pending = setTimeout(() => { pending = null; if (!box && !store('cc.toured') && onFront()) startTour(); }, 1800);
}

document.addEventListener('click', (e) => { if (e.target.closest('[data-start-tour]')) { e.preventDefault(); startTour(); } });
