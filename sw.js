// Offline shell. The cache is served first, so the app opens instantly and every
// file comes from the same release. A changed VERSION is what makes phones fetch
// a new release: run `node tests/version.mjs --write` after changing any file.
const VERSION = 'c6256f1ec7';
const PREFIX = 'prayer-shell-';
const CACHE = PREFIX + VERSION;
const SHELL = [
  './',
  'styles.css',
  'manifest.webmanifest',
  'js/theme.js',
  'js/app.js',
  'js/i18n.js',
  'js/journal.js',
  'js/logic.js',
  'js/offline.js',
  'js/people.js',
  'js/person.js',
  'js/session.js',
  'js/settings.js',
  'js/store.js',
  'js/text.js',
  'js/ui.js',
  'fonts/literata-400.woff2',
  'fonts/literata-500.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  // `reload` skips the HTTP cache, which GitHub Pages sets to ten minutes.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

// The page asks for this when the user chooses the new version.
self.addEventListener('message', (e) => {
  if (e.data === 'activate') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit ?? fetch(e.request);
  })());
});
