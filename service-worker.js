/* Sound Explorers – service worker (offline support)
   - The whole learning journey and music studio are cached on the first visit and then work without internet.
   - All instrument sounds are synthesised in the browser, so there are no audio files to download.
   - Camera tracking files (MediaPipe) are cached the first time they are used, from assets/vision or the CDN.
   - Saving / loading shared compositions (Supabase) always needs the network and is never cached.
   Bump VERSION whenever you deploy changed files. */
const VERSION = 'se-v8.1.0';
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;

const APP_SHELL = [
  './',
  'index.html',
  'share.html',
  'styles.css',
  'script.js',
  'share.js',
  'audio-engine.js',
  'config.js',
  'manifest.json',
  'assets/kabir-body.png',
  'assets/kabir-arm.png',
  'assets/vendor/qrcode.js',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png'
];

// cross-origin files that may be cached for offline camera use (all serve CORS headers)
const CACHEABLE_HOSTS = ['cdn.jsdelivr.net', 'unpkg.com', 'storage.googleapis.com'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    // add files one by one so one missing optional file never breaks the whole install
    await Promise.all(APP_SHELL.map(u => cache.add(new Request(u, { cache: 'reload' })).catch(e => console.warn('[sw] not cached', u, e))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }

// network first (fresh files when online), cached copy when offline or slow
async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await Promise.race([fetch(req), timeout(4000)]);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const page = new URL(req.url).pathname.endsWith('share.html') ? 'share.html' : 'index.html';
      const fallback = await cache.match(page);
      if (fallback) return fallback;
    }
    throw e;
  }
}

// cache first (large files that never change: images, MediaPipe wasm / models)
async function cacheFirst(req) {
  const cache = await caches.open(RUNTIME);
  const hit = await cache.match(req) || await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;                       // Supabase saves (POST) always go to the network
  const url = new URL(req.url);
  if (url.pathname.includes('/rest/v1/')) return;          // never cache database requests
  if (url.origin === self.location.origin) {
    if (url.pathname.includes('/assets/vision/') || /\.(png|jpg|jpeg|svg|webp|wasm|task)$/.test(url.pathname)) {
      event.respondWith(cacheFirst(req));
    } else {
      event.respondWith(networkFirst(req));
    }
    return;
  }
  if (CACHEABLE_HOSTS.includes(url.hostname)) event.respondWith(cacheFirst(req));
});
