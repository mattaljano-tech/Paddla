// Flyt offline: appen, bibliotek och kartplattor sparas i telefonen. Version och fillista står i filer.js.
importScripts('/filer.js');
const APP = FLYT_FILER.app, LIB = 'paddla-lib-v1', TILES = 'paddla-tiles-v1', DATA = 'paddla-data-v1', TRIP = 'paddla-trip-v1';   // TRIP = sparade turer, rensas aldrig av sig själv
const MAX_TILES = 9000;

// En ny version tar över först när allt som krävs är hämtat. Går något fel ligger den gamla kvar och webbläsaren försöker igen senare.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const { krav, extra, hamta } = FLYT_FILER, R = await Promise.all(krav.map(hamta)), c = await caches.open(APP);   // allt eller inget, och bara rätt version
    await Promise.all(R.map((r, i) => c.put(krav[i], r)));
    await Promise.all(extra.map(async u => { try { await c.put(u, await hamta(u)); } catch (err) { console.warn('Flyt: kunde inte spara', u, err); } }));
    await self.skipWaiting();
  })());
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
// Appens egna filer hör ihop version för version. Därför skrivs det sparade aldrig över i smyg: det byts bara ut när en ny version installeras.
async function egenFil(req, versionerad) {
  const c = await caches.open(APP), hit = await c.match(req); if (hit && versionerad) return hit;
  const net = fetch(req); if (!hit) return net; net.catch(() => {});
  return Promise.race([net.then(r => r.ok ? r : hit).catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 4000))]);
}
// själva sidan: planeraren ligger sparad som '/', oavsett vad som står efter ? i adressen
async function page(req, url) {
  const planner = url.pathname === '/' || url.pathname === '/index.html', c = await caches.open(APP), home = () => c.match('/');
  const net = fetch(req);
  net.catch(() => {});
  // 3D kräver nät: gå till kartan och säg varför, i stället för att tyst visa fel sida
  if (!planner) return net.catch(async () => (await c.match(url.pathname.replace(/\.html$/, ''))) || (/^\/spel/.test(url.pathname) && await home() ? Response.redirect('/?3d=nat', 302) : (await home()) || Response.error()));
  const hit = await home(); if (!hit) return net;
  return Promise.race([net.then(r => r.status < 500 ? r : hit).catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 4000))]);
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = req.url, url = new URL(u);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') return e.respondWith(page(req, url));
    if (/^\/(api\/(skydd|service|hinder)$|data\/)/.test(url.pathname) && url.pathname !== '/data/lander.json') return e.respondWith(networkFirst(req, DATA));
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/film/')) return;   // filmen strömmas direkt
    if (url.pathname.startsWith('/models/') || url.pathname.startsWith('/lager/') || url.pathname.startsWith('/foto/')) return e.respondWith(cacheFirst(req, LIB));
    return e.respondWith(egenFil(req, url.searchParams.has('v')));
  }
  if (/tiles\.openfreemap\.org\/planet$/.test(u)) return e.respondWith(networkFirst(req, DATA));
  if (/tiles\.openfreemap\.org\/.+\.pbf/.test(u)) return e.respondWith(cacheFirst(req, TILES, ofmKey(u)));
  if (/arcgisonline\.com|tile\.openstreetmap\.org|tile\.opentopomap\.org/.test(u)) return e.respondWith(cacheFirst(req, TILES));
  if (/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/.test(u)) return e.respondWith(cacheFirst(req, LIB));
  if (/api\.open-meteo\.com|marine-api\.open-meteo|archive-api\.open-meteo|climate-api\.open-meteo/.test(u)) return e.respondWith(networkFirst(req, DATA));
});
