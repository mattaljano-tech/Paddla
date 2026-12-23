// Paddla – offline: appen, bibliotek och kartplattor sparas i telefonen
const APP = 'paddla-app-v13', LIB = 'paddla-lib-v1', TILES = 'paddla-tiles-v1', DATA = 'paddla-data-v1', TRIP = 'paddla-trip-v1';   // TRIP = sparade turer, rensas aldrig av sig själv
const SHELL = ['/', '/intro.js', '/lib/leaflet.js', '/lib/leaflet.css', '/lib/vt.js', '/sol.js', '/vader.js', '/hinder.js', '/turer.js', '/meny.js', '/service.js', '/vattna.js', '/lan.geojson', '/splash.jpg', '/splash-wide.jpg', '/logo-s.png', '/favicon.png', '/manifest.json'];
const MAX_TILES = 9000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('paddla-') && ![APP, LIB, TILES, DATA, TRIP].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
  if (name === TILES) { const t = await (await caches.open(TRIP)).match(key || req); if (t) return t; }
  try {
    const r = await fetch(req);
    if (r.ok || r.type === 'opaque') { c.put(key || req, r.clone()); if (name === TILES && Date.now() - trimT > 60000) { trimT = Date.now(); trim(); } }
    return r;
  } catch (e) { return hit || new Response('', { status: 504 }); }
}
// nätet först, men vänta högst några sekunder om det finns en sparad kopia (dålig täckning på sjön)
async function networkFirst(req, name, wait = 6000) {
  const c = await caches.open(name), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok && !r.redirected) c.put(req, r.clone()); return r; });
  if (!hit) return net;
  net.catch(() => {});
  return Promise.race([net.then(r => r.ok ? r : hit).catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), wait))]);
}
// själva sidan: planeraren ligger sparad som '/', oavsett vad som står efter ? i adressen
async function page(req, url) {
  const planner = url.pathname === '/' || url.pathname === '/index.html', c = await caches.open(APP), home = () => c.match('/');
  const net = fetch(req).then(r => { if (planner && r.ok && !r.redirected && r.type === 'basic') c.put('/', r.clone()); return r; });
  net.catch(() => {});
  if (!planner) return net.catch(async () => (await home()) || Response.error());
  const hit = await home(); if (!hit) return net;
  return Promise.race([net.then(r => r.status < 500 ? r : hit).catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 4000))]);
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = req.url, url = new URL(u);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') return e.respondWith(page(req, url));
    if (url.pathname.startsWith('/api/skydd') || url.pathname === '/api/service') return e.respondWith(networkFirst(req, DATA));
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/film/')) return;   // filmen strömmas direkt
    if (url.pathname.startsWith('/models/') || url.pathname.startsWith('/lager/') || url.pathname.startsWith('/foto/')) return e.respondWith(cacheFirst(req, LIB));
    return e.respondWith(networkFirst(req, APP, 4000));
  }
  if (/tiles\.openfreemap\.org\/planet$/.test(u)) return e.respondWith(networkFirst(req, DATA));
  if (/tiles\.openfreemap\.org\/.+\.pbf/.test(u)) return e.respondWith(cacheFirst(req, TILES, ofmKey(u)));
  if (/arcgisonline\.com|tile\.openstreetmap\.org|tile\.opentopomap\.org/.test(u)) return e.respondWith(cacheFirst(req, TILES));
  if (/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(u)) return e.respondWith(cacheFirst(req, LIB));
  if (/api\.open-meteo\.com|archive-api\.open-meteo|climate-api\.open-meteo/.test(u)) return e.respondWith(networkFirst(req, DATA));
});
