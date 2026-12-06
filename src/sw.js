// Glossa service worker: works offline once installed or visited.
//   • the app itself (HTML, CSS, scripts, icons) is stored when a new version is published;
//   • data (Bible, readings, commentary…) is stored as it is read and refreshed in the background;
//   • "Save for offline" (in the Aa panel) stores the whole Bible and the coming months' readings.
// build-site.mjs fills in VERSION and SHELL.
const VERSION = '__VERSION__';
const SHELL = __SHELL__;
const SHELL_CACHE = `glossa-shell-${VERSION}`;
const DATA_CACHE = 'glossa-data';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if ((k.startsWith('glossa-shell-') && k !== SHELL_CACHE) || k === 'glossa-fonts') await caches.delete(k);
    // the books numbered by chapter (Guéranger, Goffine, Trent, the Summa…) can be renumbered by a new version: a stored
    // chapter would then sit under another chapter's title. They are fetched again when next read. What "Save for
    // offline" keeps (the Bible, readings, saints) and the commentary stay.
    const data = await caches.open(DATA_CACHE);
    for (const req of await data.keys()) {
      const rel = new URL(req.url).pathname.slice(new URL(self.registration.scope).pathname.length);
      if (/^data\/(gueranger|goffine|trent|imitation|summa|words|story|didache|breviary)\/(?!index\.json$)/.test(rel)) await data.delete(req);
    }
    await self.clients.claim();
  })());
});

async function fromShell(request) {
  const cache = await caches.open(SHELL_CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  try {
    return await fetch(request);
  } catch {
    if (request.mode === 'navigate') return (await cache.match('./')) || (await cache.match('index.html'));
    throw new Error('offline');
  }
}

// Serve what we have at once; fetch a fresh copy for next time
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const fresh = fetch(request).then((res) => {
    if (res.ok) cache.put(request, res.clone());
    return res;
  });
  if (hit) {
    fresh.catch(() => {});
    return hit;
  }
  try {
    return await fresh;
  } catch {
    return new Response(JSON.stringify({ offline: true }), { status: 503, headers: { 'content-type': 'application/json' } });
  }
}

// Indexes and lists (authors, ranges of dates, …) change with each release: ask the network first, briefly,
// so a new version never reads an old index; fall back to the stored copy when offline or slow
async function networkFirst(request, cacheName, ms = 2500) {
  const cache = await caches.open(cacheName);
  const net = fetch(request, { cache: 'no-cache' }).then((res) => { if (res.ok) cache.put(request, res.clone()); return res; });
  const timer = new Promise((resolve) => setTimeout(resolve, ms, null));
  try {
    const res = await Promise.race([net, timer]);
    if (res) return res;
  } catch { /* offline */ }
  const hit = await cache.match(request);
  if (hit) { net.catch(() => {}); return hit; }
  try { return await net; } catch { return new Response(JSON.stringify({ offline: true }), { status: 503, headers: { 'content-type': 'application/json' } }); }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  const rel = url.pathname.slice(scope.pathname.length);
  // top-level lists, every index.json, and the search index (whose numbering changes with each release)
  if (/^data\/(?:[^/]+|liturgy\/[^/]+|.+\/index)\.json$|^data\/search\//.test(rel)) event.respondWith(networkFirst(request, DATA_CACHE));
  else if (rel.startsWith('data/')) event.respondWith(staleWhileRevalidate(request, DATA_CACHE));
  else event.respondWith(fromShell(request));
});
