// Appens version och filer, på ett enda ställe. Sidan och service workern (sw.js) läser båda den här listan.
// Kör  node scripts/version.mjs  när någon av filerna har ändrats. Då räknas VERSION upp, ?v= skrivs in i index.html och spel.html
// och kontrollsummorna i HASH räknas om. Testet säger till om det är glömt.
self.FLYT_FILER = (() => { const VERSION = 23;
  const HASH = {"/": "7f410e247f1c7f75", "/gemensam.js": "a88d29bb7962a4d1", "/intro.js": "fb5e7c0d6ac250ce", "/lib/leaflet.js": "dc71f8a6880bc3ca", "/lib/leaflet.css": "a783710282418482", "/sol.js": "6de2aa1e0e56f01d", "/vader.js": "be151fe5ef7453e9", "/hinder.js": "4f2b246c6d154b09", "/turer.js": "b6077b2aed1a0baf", "/meny.js": "2b369a42f493af96", "/service.js": "a98b325398afa17d", "/vattna.js": "186d0b054ca77cd7", "/kallor.js": "938f55f3ab230bd5", "/koll.js": "5fe20e04b781bba8", "/kopia.js": "57c63006333825d7", "/lib/vt.js": "391b80e4f881bc4a", "/hinderrad.js": "4157dc1d3cc0c4f8", "/om": "119676302733aea3", "/lib/font/overpass.css": "89c99bd518b1c437"};
  const v = u => u + '?v=' + VERSION;   // samma tillägg står i index.html, så att gamla och nya filer aldrig blandas
  // Hämtar en fil och kontrollerar att det är rätt version. Precis under en publicering kan servern blanda gamla och nya filer,
  // och en sådan blandning får aldrig sparas i telefonen.
  const sida = n => n === '/' || n === '/om';   // webbsidorna: ?v= i dem räknas inte med i summan
  async function hamta(u) { const r = await fetch(u, { cache: 'reload' }), namn = u.split('?')[0]; if (!r.ok) throw new Error(u + ' ' + r.status);
    if (HASH[namn]) { let b = await r.clone().arrayBuffer(); if (sida(namn)) b = new TextEncoder().encode(new TextDecoder().decode(b).replace(/\?v=\d+/g, '')); const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join(''); if (h !== HASH[namn]) throw new Error(u + ' är fel version'); }
    else if (/html/.test(r.headers.get('content-type') || '')) throw new Error(u + ' saknas');
    return r.redirected ? new Response(await r.blob(), { headers: r.headers }) : r; }
  return { version: VERSION, hash: HASH, hamta, app: 'paddla-app-v' + VERSION,
    // utan dessa startar inte appen: alla måste gå att hämta, annars behålls den gamla versionen
    krav: ['/', ...['/filer.js', '/gemensam.js', '/intro.js', '/lib/leaflet.js', '/lib/leaflet.css', '/sol.js', '/vader.js', '/hinder.js', '/turer.js', '/meny.js', '/service.js', '/vattna.js', '/kallor.js', '/koll.js', '/kopia.js'].map(v), '/lib/vt.js', '/hinderrad.js'],
    // bra att ha: hämtas en och en, och en miss stoppar inte resten
    extra: ['/om', v('/lib/font/overpass.css'), '/lib/font/overpass-latin-400-normal.woff2', '/lib/font/overpass-latin-600-normal.woff2', '/lib/font/overpass-latin-800-normal.woff2', '/lan.geojson', '/data/lander.json', '/logo-s.png', '/splash.jpg', '/splash-wide.jpg', '/favicon.png', '/manifest.json'] }; })();
