// Design preview: four versions of the interface (A is the current one) to compare on the real site.
// Turned on by ?ui=a|b|c|d in the address; a small switcher then stays at the bottom left until closed.
import { esc, store } from './util.js';

export const DESIGNS = [
  ['a', 'A', 'Original'],
  ['b', 'B', 'Daily habit'],
  ['c', 'C', 'Study desk (the site’s design)'],
  ['d', 'D', 'Calm reader'],
];

export const design = () => document.documentElement.dataset.ui || 'a';
const listeners = new Set();
/** Call fn whenever the design changes (views that lay themselves out differently re-render) */
export const onDesign = (fn) => listeners.add(fn);

export function setDesign(k) {
  if (k === 'a') delete document.documentElement.dataset.ui; else document.documentElement.dataset.ui = k;
  store('cc.ui', k);
  paint();
  listeners.forEach((fn) => fn(k));
}

let box;
function paint() {
  if (!box) return;
  const cur = design();
  box.innerHTML = `<span class="ds-label">Design</span>${DESIGNS.map(([k, l, name]) => `<button data-ds="${k}" aria-pressed="${cur === k}" title="${esc(name)}">${l}</button>`).join('')}<button data-ds-close aria-label="Close the design switcher" title="Close (keeps the chosen design)">✕</button>`;
}

export function initDesigns() {
  let on = false;
  try { on = localStorage.getItem('cc.uiPreview') === '1'; } catch {}
  if (!on) return;
  box = document.createElement('div');
  box.className = 'ds-switch no-print';
  document.body.appendChild(box);
  paint();
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-ds-close')) { try { localStorage.removeItem('cc.uiPreview'); } catch {} box.remove(); box = null; return; }
    setDesign(b.dataset.ds);
  });
}

// Design D: the header and tab bar step aside while reading down the page, and come back on the way up
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY;
  const hide = design() === 'd' && y > 120 && y > lastY + 4;
  if (hide || y < lastY - 4 || y < 120) document.documentElement.classList.toggle('chrome-away', hide);
  lastY = y;
}, { passive: true });

// Page experiments: four looks for one page, compared on the real site. The switcher shows on that page until
// one is chosen for good. Pure styling: html[data-bible="b"] etc.
export const EXPERIMENTS = {
  bible: {
    label: 'Bible page', route: /^#\/bible(\/[0-9A-Z]{3})?\/?(\?.*)?$/,
    options: [['a', 'A', 'Cards'], ['b', 'B', 'Printed contents'], ['c', 'C', 'Story line'], ['d', 'D', 'Quiet index']],
  },
};
function initExperiments() {
  const root = document.documentElement;
  let pill = null;
  const show = () => {
    const ex = Object.entries(EXPERIMENTS).find(([, x]) => x.route.test(location.hash));
    if (!ex) { pill?.remove(); pill = null; return; }
    const [key, x] = ex;
    const cur = root.dataset[key] || 'a';
    if (!pill) { pill = document.createElement('div'); pill.className = 'ds-switch ex-switch no-print'; document.body.appendChild(pill); }
    pill.innerHTML = `<span class="ds-label">${esc(x.label)}</span>${x.options.map(([k, l, name]) => `<button data-ex="${key}" data-v="${k}" aria-pressed="${cur === k}" title="${esc(name)}">${l}</button>`).join('')}<span class="ex-name">${esc(x.options.find(([k]) => k === cur)[2])}</span>`;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ex]');
    if (!b) return;
    const { ex, v } = b.dataset;
    root.dataset[ex] = v;
    store(`cc.x.${ex}`, v);
    show();
  });
  addEventListener('hashchange', show);
  show();
}
initExperiments();
