// Hämtar hinder, uthyrare och parkeringar till public/data. Körs varje vecka av .github/workflows/data.yml.
// Sverige kommer ur Geofabriks färdiga landsfil (en enda nedladdning), turerna utomlands ur Overpass med en fråga per tur.
// Så slipper varje användare fråga de öppna karttjänsterna, som ofta är överbelastade.
import { createReadStream, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import vm from 'node:vm';
import { rader, urOverpass, sort, VAL } from '../public/hinderrad.js';
import { parkering, uthyrare } from '../src/osm.js';
const UT = new URL('../public/data/', import.meta.url).pathname, seq = process.argv[2], sleep = ms => new Promise(r => setTimeout(r, ms));
const fel = t => { console.error('AVBRYTER: ' + t); process.exit(1); };
const las = f => { try { return JSON.parse(readFileSync(UT + f, 'utf8')); } catch (e) { return null; } };
const win = {}; vm.runInNewContext(readFileSync(new URL('../public/gemensam.js', import.meta.url), 'utf8') + readFileSync(new URL('../public/turer.js', import.meta.url), 'utf8'), { window: win, navigator: { onLine: true }, console, setTimeout });
const { avkoda, hav } = win.Flyt, TURER = win.TURER; const LEDER = (las('leder.json') || { led: {} }).led;

const hinder = new Map(), hyra = new Map(), park = new Map();
const laggH = r => hinder.set(r[0] + r[2], r);
// Bara parkeringar som kartan vet något om. Resten syns ändå, via kartplattorna.
const laggP = o => { if (o && (o.f || o.pris || o.max || o.zon || o.hus || o.pr || (o.ant && o.n))) park.set(o.p.join(), o); };
const laggU = o => { if (o) hyra.set(o.p.join() + (o.n || ''), o); };
const arHyra = t => t.amenity === 'boat_rental' || /^(boat_rental|canoe_hire)$/.test(t.shop || '') || t.rental || t.canoe_rental || t.kayak_rental || t.standup_paddleboard_rental || (/canoe|kayak/.test(t.sport || '') && t.name);

// ---------- Sverige ----------
let antal = 0;
for await (let rad of createInterface({ input: createReadStream(seq), crlfDelay: Infinity })) {
  rad = rad.replace(/^\x1e/, ''); if (!rad.trim()) continue; const f = JSON.parse(rad), t = f.properties || {}, g = f.geometry; if (!g) continue; antal++;
  const vand = l => l.map(([x, y]) => [y, x]), linjer = g.type === 'Point' ? [vand([g.coordinates])] : g.type === 'LineString' ? [vand(g.coordinates)] : g.type === 'Polygon' ? [vand(g.coordinates[0])] : g.type === 'MultiPolygon' ? g.coordinates.map(p => vand(p[0])) : g.type === 'MultiLineString' ? g.coordinates.map(vand) : [];
  if (!linjer.length) continue; if (sort(t) >= 0) rader(t, linjer).forEach(laggH);
  const L = linjer[0], mitt = [0, 1].map(k => L.reduce((s, p) => s + p[k], 0) / L.length);
  if (t.amenity === 'parking') laggP(parkering({ p: mitt, t })); if (arHyra(t)) laggU(uthyrare({ p: mitt, t }));
}
console.log(`Sverige: ${antal} objekt → ${hinder.size} hinder, ${hyra.size} uthyrare, ${park.size} parkeringar`);
if (hinder.size < 3000 || park.size < 1000 || hyra.size < 30) fel('landsfilen verkar ofullständig');

// ---------- turerna utomlands ----------
const HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'], UA = 'flyt-paddelplanerare (paddla.mattaljano.workers.dev), en gang i veckan';
const SLUT = Date.now() + 25 * 60000;   // högst så här länge för turerna utomlands, sedan används förra veckans data för resten
async function overpass(q) { for (let n = 0; n < 3 && Date.now() < SLUT; n++) { try { const r = await fetch(HOSTS[n % 2], { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': UA }, signal: AbortSignal.timeout(75000) }); const j = r.ok && await r.json(); if (j && j.elements && !/error|timed out/i.test(j.remark || '')) return j; console.log('  ', HOSTS[n % 2], r.status); } catch (e) { console.log('  ', HOSTS[n % 2], e.name); } await sleep(6000 * (n + 1)); } return null; }
const gammal = las('hinder.json'), gamHyra = las('hyra.json'), rutor = [], hyrutor = [], parkrutor = [], r4 = v => Math.round(v * 1e4) / 1e4, inne = (p, b) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
const UTL = TURER.filter(t => win.Flyt.TALT[t.r]).map(t => { const P = t.linje ? avkoda(t.linje) : t.led && LEDER[t.id] ? avkoda(LEDER[t.id].linje) : t.via || [t.p], la = P.map(p => p[0]), lo = P.map(p => p[1]), k = Math.cos(la[0] * Math.PI / 180), s = t.park || t.p;
  return { id: t.id, b: [Math.min(...la) - .04, Math.min(...lo) - .04 / k, Math.max(...la) + .04, Math.max(...lo) + .04 / k].map(r4), u: [s[0] - .13, s[1] - .13 / k, s[0] + .13, s[1] + .13 / k].map(r4), pk: [s[0] - .022, s[1] - .022 / k, s[0] + .022, s[1] + .022 / k].map(r4) }; }); let miss = 0;
// flera turer i samma fråga, så blir det få frågor
const PLATS = ['nwr[amenity=boat_rental]', 'nwr[shop~"^(boat_rental|canoe_hire)$"]', 'nwr[rental~"kayak|canoe|sup|paddle"]', 'nwr[~"^(canoe|kayak|standup_paddleboard)_rental$"~"yes"]', 'nwr[sport~"canoe|kayak"][name]'];
async function grupp(G, hinderdel) { const q = `[out:json][timeout:60];(` + (hinderdel ? G.map(t => VAL.map(v => `nwr${v}(${t.b});`).join('')).join('') : G.map(t => PLATS.map(v => `${v}(${t.u});`).join('') + `nwr[amenity=parking](${t.pk});`).join('')) + (hinderdel ? ');out tags geom;' : ');out center tags;');
  const j = await overpass(q); await sleep(4000); if (!j && G.length > 1 && Date.now() < SLUT) { await grupp(G.slice(0, G.length >> 1), hinderdel); return grupp(G.slice(G.length >> 1), hinderdel); }
  console.log(G.map(t => t.id).join(' ') + ':', j ? j.elements.length + (hinderdel ? ' hinder' : ' platser') : 'inget svar');
  if (hinderdel) { if (j) urOverpass(j).forEach(laggH); for (const t of G) { const kvar = gammal && (gammal.rutor || []).some(o => o.join() === t.b.join()); if (!j) { miss++; if (kvar) gammal.rader.filter(r => inne(avkoda(r[2])[0], t.b)).forEach(laggH); } if (j || kvar) rutor.push(t.b); } return; }
  if (j) for (const e of j.elements) { const p = e.lat != null ? [e.lat, e.lon] : e.center && [e.center.lat, e.center.lon]; if (!p) continue; const tg = e.tags || {}; if (tg.amenity === 'parking') laggP(parkering({ p, t: tg })); else laggU(uthyrare({ p, t: tg })); }
  for (const t of G) { const kvar = gamHyra && (gamHyra.rutor || []).some(o => o.join() === t.u.join()); if (!j) { miss++; if (kvar) gamHyra.rader.filter(o => inne(o.p, t.u)).forEach(laggU); } if (j || kvar) hyrutor.push(t.u); if (j) parkrutor.push(t.pk); } }
for (let i = 0; i < UTL.length; i += 9) { await grupp(UTL.slice(i, i + 9), true); await grupp(UTL.slice(i, i + 9), false); }
console.log(`Utomlands: ${UTL.length} turer, ${miss} svar saknas`);

// ---------- skriv ----------
mkdirSync(UT, { recursive: true }); const idag = new Date().toISOString().slice(0, 10), sorterad = m => [...m.entries()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(e => e[1]);
const skriv = (f, huvud, rows) => { const t = JSON.stringify(huvud).slice(0, -1) + ',"rader":[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]}\n'; JSON.parse(t); writeFileSync(UT + f, t); console.log(f, Math.round(t.length / 1024) + ' kB', rows.length + ' rader'); };
skriv('hinder.json', { v: 1, at: idag, sverige: true, rutor }, sorterad(hinder));
skriv('hyra.json', { v: 1, at: idag, sverige: true, rutor: hyrutor, parkrutor }, sorterad(hyra));
rmSync(UT + 'park', { recursive: true, force: true }); mkdirSync(UT + 'park'); const celler = {}; for (const o of sorterad(park)) (celler[Math.floor(o.p[1]) + '_' + Math.floor(o.p[0])] ||= []).push(o);
for (const c in celler) skriv(`park/${c}.json`, { v: 1 }, celler[c]);
