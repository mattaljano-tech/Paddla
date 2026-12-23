// Appens version och filer, på ett enda ställe. Sidan och service workern (sw.js) läser båda den här listan.
// Höj VERSION här och ?v= i index.html och spel.html när någon av filerna ändras (testet säger till om de inte stämmer),
// annars kan telefoner ligga kvar på den gamla appen.
self.FLYT_FILER = (() => { const VERSION = 14;
  const v = u => u + '?v=' + VERSION;   // samma tillägg står i index.html, så att gamla och nya filer aldrig blandas
  return { version: VERSION, app: 'paddla-app-v' + VERSION,
    // utan dessa startar inte appen: alla måste gå att hämta, annars behålls den gamla versionen
    krav: ['/', ...['/filer.js', '/gemensam.js', '/intro.js', '/lib/leaflet.js', '/lib/leaflet.css', '/sol.js', '/vader.js', '/hinder.js', '/turer.js', '/meny.js', '/service.js', '/vattna.js'].map(v), '/lib/vt.js', '/hinderrad.js'],
    // bra att ha: hämtas en och en, och en miss stoppar inte resten
    extra: [v('/lib/font/overpass.css'), '/lib/font/overpass-latin-400-normal.woff2', '/lib/font/overpass-latin-600-normal.woff2', '/lib/font/overpass-latin-800-normal.woff2', '/lan.geojson', '/data/lander.json', '/logo-s.png', '/splash.jpg', '/splash-wide.jpg', '/favicon.png', '/manifest.json'] }; })();
