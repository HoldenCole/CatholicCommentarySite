// Glossa service worker: works offline once installed or visited.
//   • the app itself (HTML, CSS, scripts, icons) is stored when a new version is published;
//   • data (Bible, readings, commentary…) is stored as it is read and refreshed in the background;
//   • "Save for offline" (in the Aa panel) stores the whole Bible and the coming months' readings.
// build-site.mjs fills in VERSION and SHELL.
const VERSION = '__VERSION__';
const SHELL = __SHELL__;
const SHELL_CACHE = `glossa-shell-${VERSION}`;
const DATA_CACHE = 'glossa-data';
const FONT_CACHE = 'glossa-fonts';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('glossa-shell-') && k !== SHELL_CACHE) await caches.delete(k);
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

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(request, FONT_CACHE));
    return;
  }
  if (url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  const rel = url.pathname.slice(scope.pathname.length);
  if (rel.startsWith('data/')) event.respondWith(staleWhileRevalidate(request, DATA_CACHE));
  else event.respondWith(fromShell(request));
});
