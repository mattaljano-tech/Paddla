// Paddla – offline: appen, bibliotek och kartplattor sparas i telefonen
const APP = 'paddla-app-v4', LIB = 'paddla-lib-v1', TILES = 'paddla-tiles-v1', DATA = 'paddla-data-v1';
const SHELL = ['/', '/index.html', '/sol.js', '/vader.js', '/hinder.js', '/lan.geojson', '/sw.js', '/splash.jpg', '/splash-wide.jpg', '/logo-s.png', '/favicon.png', '/manifest.json'];
const MAX_TILES = 9000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('paddla-') && ![APP, LIB, TILES, DATA].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// OpenFreeMap byter versionsmapp i adressen ibland – spara plattorna utan versionen så de hittas ändå
const ofmKey = u => { const m = u.match(/tiles\.openfreemap\.org\/[^/]+\/[^/]+\/(\d+)\/(\d+)\/(\d+)\.pbf/); return m ? `https://ofm.offline/${m[1]}/${m[2]}/${m[3]}.pbf` : u; };
self.ofmKey = ofmKey;

let trimT = 0;
async function trim() {
  const c = await caches.open(TILES), ks = await c.keys();
  if (ks.length > MAX_TILES) for (const k of ks.slice(0, ks.length - MAX_TILES)) await c.delete(k);
}

async function cacheFirst(req, name, key) {
  const c = await caches.open(name), hit = await c.match(key || req);
  if (hit) return hit;
  try {
    const r = await fetch(req);
    if (r.ok || r.type === 'opaque') { c.put(key || req, r.clone()); if (name === TILES && Date.now() - trimT > 60000) { trimT = Date.now(); trim(); } }
    return r;
  } catch (e) { return hit || new Response('', { status: 504 }); }
}
async function networkFirst(req, name) {
  const c = await caches.open(name);
  try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; }
  catch (e) { const hit = await c.match(req, { ignoreSearch: false }); if (hit) return hit; throw e; }
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = req.url, url = new URL(u);
  if (url.origin === location.origin) {
    if (url.pathname.startsWith('/api/skydd')) return e.respondWith(networkFirst(req, DATA));
    if (url.pathname.startsWith('/api/')) return;
    if (url.pathname.startsWith('/models/') || url.pathname.startsWith('/foto/')) return e.respondWith(cacheFirst(req, LIB));
    return e.respondWith(networkFirst(req, APP).catch(() => caches.match('/index.html')));
  }
  if (/tiles\.openfreemap\.org\/planet$/.test(u)) return e.respondWith(networkFirst(req, DATA));
  if (/tiles\.openfreemap\.org\/.+\.pbf/.test(u)) return e.respondWith(cacheFirst(req, TILES, ofmKey(u)));
  if (/arcgisonline\.com|tile\.openstreetmap\.org|tile\.opentopomap\.org/.test(u)) return e.respondWith(cacheFirst(req, TILES));
  if (/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(u)) return e.respondWith(cacheFirst(req, LIB));
  if (/api\.open-meteo\.com|archive-api\.open-meteo|climate-api\.open-meteo/.test(u)) return e.respondWith(networkFirst(req, DATA));
});
