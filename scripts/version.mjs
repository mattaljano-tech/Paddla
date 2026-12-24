// Räknar upp appens version när någon fil har ändrats, och skriver in den i filer.js, index.html och spel.html.
//   node scripts/version.mjs          uppdatera
//   node scripts/version.mjs --kolla  säg bara till om det behövs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const P = f => new URL('../public/' + f, import.meta.url), las = f => readFileSync(P(f)), txt = f => las(f).toString();
const self = {}; new Function('self', txt('filer.js'))(self); const F = self.FLYT_FILER, summa = b => createHash('sha256').update(b).digest('hex').slice(0, 16);
const HASH = {}; for (const u of [...F.krav, ...F.extra]) { const n = u.split('?')[0]; if (n === '/filer.js') continue; const sida = { '/': 'index.html', '/om': 'om.html' }[n]; if (sida) HASH[n] = summa(txt(sida).replace(/\?v=\d+/g, '')); else if (/\.(js|css)$/.test(n)) HASH[n] = summa(las(n.slice(1))); }
if (JSON.stringify(HASH) === JSON.stringify(F.hash)) { console.log('Version ' + F.version + ' stämmer'); process.exit(0); }
const andrat = Object.keys(HASH).filter(k => HASH[k] !== F.hash[k]); if (process.argv.includes('--kolla')) { console.error('Kör  node scripts/version.mjs  Ändrat sedan sist: ' + andrat.join(', ')); process.exit(1); }
const ny = F.version + 1; writeFileSync(P('filer.js'), txt('filer.js').replace(/const VERSION = \d+;/, `const VERSION = ${ny};`).replace(/const HASH = \{[^}]*\};/, 'const HASH = ' + JSON.stringify(HASH).replace(/","/g, '", "').replace(/":"/g, '": "') + ';'));
for (const f of ['index.html', 'spel.html', 'om.html']) writeFileSync(P(f), txt(f).replace(/\?v=\d+"/g, `?v=${ny}"`)); console.log(`Version ${F.version} → ${ny}. Ändrat: ` + andrat.join(', '));
