// Installing Glossa as an app, and saving the Bible and coming readings for offline use.
import { getJSON, BIBLE } from './data.js';
import { store, isoDate } from './util.js';

const DATA_CACHE = 'glossa-data';
let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());
export const onAppStateChange = (fn) => listeners.add(fn);

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  const first = !navigator.serviceWorker.controller;
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then((reg) => {
    // an app on the home screen is often resumed rather than opened afresh: look for a new version each time
    // it comes back into view, not only when it is launched
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {}));
  // a new version has taken over: offer it at once (the page on screen is still the old one until reloaded)
  if (!first) {
    let shown = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (shown) return;
      shown = true;
      const t = document.createElement('div');
      t.className = 'wb-toast no-print';
      t.setAttribute('role', 'status');
      t.innerHTML = 'Glossa has been updated. <button class="linklike" data-reload style="color:inherit;text-decoration:underline">Reload</button>';
      t.querySelector('[data-reload]').onclick = () => location.reload();
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 15000);
    });
  }
  // on a first visit the page loads its data before the worker is there to keep it: store it now, so this
  // page still works offline (the browser's own cache answers most of these at once)
  if (first) navigator.serviceWorker.ready.then(async () => {
    try {
      const cache = await caches.open(DATA_CACHE);
      const seen = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => new URL(u).origin === location.origin && /\/data\/.+\.json$/.test(new URL(u).pathname));
      for (const u of new Set(seen)) if (!(await cache.match(u))) await cache.add(u).catch(() => {});
    } catch { /* storage refused */ }
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  notify();
});
window.addEventListener('appinstalled', () => { deferredPrompt = null; notify(); });

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const canPrompt = () => !!deferredPrompt;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export async function promptInstall() {
  if (!deferredPrompt) return false;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  notify();
  return outcome === 'accepted';
}

const pad = (n) => String(n).padStart(2, '0');
const ym = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** Everything "Save for offline" stores: the whole Bible (English and Latin) and the next three months. */
async function offlineList() {
  const urls = ['authors.json', 'catechism.json', 'liturgy/range.json', 'summa/index.json'];
  for (const t of [BIBLE, 'vul']) {
    try {
      const ix = await getJSON(`bibles/${t}/index.json`);
      urls.push(`bibles/${t}/index.json`);
      for (const b of ix.books || ix) urls.push(`bibles/${t}/${b.id || b}.json`);
    } catch { /* the Latin may be absent */ }
  }
  const range = await getJSON('liturgy/range.json');
  const now = new Date();
  for (let i = 0; i < 3; i++) {
    const m = ym(new Date(now.getFullYear(), now.getMonth() + i, 1));
    for (const form of ['of', 'ef']) if (range[form] && m >= range[form].min.slice(0, 7) && m <= range[form].max.slice(0, 7)) urls.push(`liturgy/${form}/${m}.json`);
  }
  for (let i = 0; i < 92; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const md = `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    urls.push(`saints/of/${md}.json`, `saints/mart/${md}.json`);
  }
  return [...new Set(urls)].map((u) => `data/${u}`);
}

/** Store the offline set; onProgress(done, total). Resolves to the number of files stored. */
export async function saveForOffline(onProgress = () => {}) {
  const cache = await caches.open(DATA_CACHE);
  const urls = await offlineList();
  let done = 0, ok = 0;
  const queue = [...urls];
  const worker = async () => {
    while (queue.length) {
      const u = queue.shift();
      try {
        const res = await fetch(u, { cache: 'no-cache' });
        if (res.ok) { await cache.put(u, res); ok++; }
      } catch { /* skip */ }
      onProgress(++done, urls.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  store('cc.offline', isoDate(new Date()));
  return ok;
}

export const savedOn = () => store('cc.offline');

/** Rough size of everything stored, in MB (null if the browser does not say). */
export async function storedMB() {
  try {
    const { usage } = await navigator.storage.estimate();
    return usage ? Math.round(usage / 1e6) : null;
  } catch {
    return null;
  }
}
