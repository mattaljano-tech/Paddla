// Snabba tester utan webbläsare: uträkningar, regler, versioner och kartdatan.
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
const fel = [], ok = (v, t) => { if (!v) fel.push(t); }, las = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const win = {}, ctx = vm.createContext({ window: win, self: win, navigator: { onLine: true }, console, setTimeout, clearTimeout, URL, Intl, Date, fetch: async u => ({ ok: true, headers: { get: () => 'application/json' }, json: async () => JSON.parse(las(u.slice(1))) }) });
for (const f of ['filer.js', 'gemensam.js', 'sol.js', 'vader.js', 'turer.js', 'kopia.js']) vm.runInContext(las(f) + (f === 'gemensam.js' ? ';var Flyt=window.Flyt;' : f === 'filer.js' ? ';var FLYT_FILER=self.FLYT_FILER;' : ''), ctx);
vm.runInContext(las('hinder.js'), ctx); const { Flyt: F, Sol, Vader, Hinder, TURER, FLYT_FILER: V } = win;

// versionen ska vara samma överallt, och alla skript som sidan laddar ska sparas för offline
const html = las('index.html'), v = [...(html + las('spel.html') + las('om.html')).matchAll(/\?v=(\d+)"/g)].map(m => +m[1]); ok(v.length > 10 && v.every(x => x === V.version), 'versionen i filer.js och ?v= stämmer inte: ' + [...new Set(v)]);
for (const m of html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)) ok([...V.krav, ...V.extra].includes(m[1]), m[1] + ' saknas i filer.js');
for (const f of [...V.krav, ...V.extra]) if (f !== '/') ok(existsSync(new URL('../public' + (f === '/om' ? '/om.html' : f.split('?')[0]), import.meta.url)), f + ' finns inte');
ok(!/fonts\.googleapis/.test(html), 'typsnittet hämtas från Google');

try { execFileSync('node', [new URL('../scripts/version.mjs', import.meta.url).pathname, '--kolla'], { stdio: 'pipe' }); } catch (e) { fel.push(String(e.stderr || e.message).trim()); }

// inställningar som inte får låsa appen
for (const x of ['1e-7', '0', '-5', '', 'abc', '1e99', 'NaN', '999999']) { const h = F.tal(x, 'hours'); ok(h >= 1 && h <= 14, 'timmar ' + x + ' gav ' + h); ok(F.etapper(300, h * F.tal(x, 'speed')).length <= F.MAXDAGAR, 'för många dagar för ' + x); }
ok(F.klocka('25:00') === null && F.klocka('09:30') === 9.5 && F.datum('2027-02-31') === '' && F.datum('2027-07-12') === '2027-07-12', 'klockslag eller datum');

// etapper och pauser
ok(F.etapper(27.6, 27.5).length === 1, 'sista dagen blev 100 meter'); ok(F.etapper(60, 27.5).length === 3, 'etapper'); ok(Math.abs(F.paus(2.3 / 5.5, 5, 1.5) * 60 - 7.5) < .5, 'pausen ska följa etappens längd'); ok(F.paus(5, 5, 1.5) === 1.5, 'full dag ska ge hela pausen'); ok(F.fmtH(25 / 60) === '25 min' && F.fmtH(1.5) === '1 h 30 min', 'tidstext');
{ const P = [[59, 17], [59.1, 17], [59, 17]], C = F.cum(P), n = F.lagerKm(P, C, [[59.05, 17], [59.05, 17]], [0, 1]); ok(n.length === 2 && n[0].km < 6 && n[1].km > 16, 'lägret på hemvägen hamnade på utvägen'); ok(F.tvaGanger(P, C, [59.05, 17]) && !F.tvaGanger([[59, 17], [59.1, 17]], F.cum([[59, 17], [59.1, 17]]), [59.05, 17]), 'tvaGanger'); }

// länder, tält och klockslag
await F.laddaLander(); for (const [n, p, fri] of [['Sverige', [59.04, 12.2], 1], ['Norge', [67.936, 13.081], 1], ['Tyskland', [51.866, 13.98], 0], ['Slovenien', [46.367, 14.087], 0], ['Åland', [60.1, 20], 0], ['Finland', [60.15, 24.87], 1], ['Estland', [59.46, 24.83], .5], ['Skottland', [57.3, -4.4], 1], ['Storbritannien', [52.7, 1.41], 0], ['Sverige', [58.79, 17.9], 1]]) { const t = F.talt(p); ok(t && t.land === n && t.fri === fri, `${n}: ${t && t.land} ${t && t.fri}`); }
for (const t of TURER) if (F.TALT[t.r]) { const l = F.land(t.p); ok(l === t.r || l === 'Skottland', `${t.id} ligger i ${l}, inte ${t.r}`); } for (const t of TURER) ok(/^https?:\/\//.test(t.w || ''), t.id + ' saknar källa');
{ const t = Sol.times(new Date('2027-07-12T12:00'), 60.15, 24.87); ok(Sol.hm(t.set, 'Europe/Helsinki') === '22:36', 'solnedgång i Helsingfors: ' + Sol.hm(t.set, 'Europe/Helsinki')); ok(Sol.times(new Date('2027-07-10T12:00'), 67.93, 13.08).midnightSun, 'midnattssol'); ok(Sol.hm(Sol.plats(new Date('2027-07-12T12:00'), 21, 'Europe/Helsinki'), 'Europe/Helsinki') === '21:00', 'klockan på platsen'); }

// förbud: alla ska vägas in, inte bara det första
{ const d = new Date('2027-06-15T12:00'), b = [{ typ: 'Tillträdesförbud', fran: '1/2', till: '1/4' }, { typ: 'Tillträdesförbud', fran: '1/4', till: '31/7' }]; ok(F.lage(b, d) === true && F.lage(b, new Date('2027-10-01T12:00')) === false && F.lage(b, null) === null && F.lage([{}], null) === true, 'förbud'); }

// väder: gränser per farkost, och normalväder får aldrig se ut som en prognos
{ const W = (w, kind = 'prognos', m = 6) => ({ kind, years: 5, start: new Date(2027, m, 12), days: 1, lat: 59, t: Array(24).fill(20), p: Array(24).fill(0), w: Array(24).fill(w), g: Array(24).fill(w * 1.4), dir: Array(24).fill(200), c: Array(24).fill(20), rh: Array(24).fill(60), wc: null, ar: [{ w: Array(24).fill(w + 5) }] });
  const r = (w, c, k, m) => Vader.day(W(w, k, m), 0, 9, 5, c).advice.join(' '); ok(/Ligg kvar/.test(r(7, 'sup')) && !/Ligg kvar/.test(r(7, 'kajak')), 'vind 7 m/s: SUP ska stanna, kajak inte'); ok(/Fint väder/.test(r(2, 'sup')), 'lugnt väder'); ok(!/Fint/.test(r(2, 'sup', 'normal')) && /ingen prognos|Blåsigaste/.test(r(2, 'sup', 'normal')), 'normalväder: ' + r(2, 'sup', 'normal'));
  const k = Vader.day(W(2, 'prognos', 9), 0).clothes; ok(/Flytväst/.test(k[0]) && k.some(x => /torrdräkt eller våtdräkt/.test(x)), 'kläder i kallt vatten'); }

{ const W = { t: [20], p: [.4], pm: [0], w: [2], g: [3], dir: [200], c: [20] }; ok(Vader.now(W, 0, 0).p === 0, 'ett blött år av fem gav regn'); delete W.pm; ok(Vader.now(W, 0, 0).p === .4, 'regnet i prognosen försvann'); }

// 3D: Lofoten är nästan trädlöst, men inte resten av Norge eller Sverige
{ const { valjStil } = await import('../public/stadsstil.js'); ok(valjStil(67.936, 13.081).karg && valjStil(68.23, 14.57).karg, 'Lofoten ska vara kalt'); ok(![[60.4, 5.5], [59.02, 16.9], [57.7, 11.96], [63.4, 10.4]].some(p => valjStil(...p).karg), 'skogen försvann utanför Lofoten'); }

// hinder: en lång damm hittas fast mitten ligger långt bort, och räknas även på hemvägen
{ const P = [[59, 17], [59.05, 17], [59, 17]], C = F.cum(P), t = Hinder._traffar(P, C, [[59.02, 16.99], [59.02, 17.03]], .2); ok(t.length === 2 && t[0].off === 0, 'lång damm: ' + JSON.stringify(t)); ok(!Hinder._traffar(P, C, [[59.02, 17.02]], .2).length, 'damm 1 km bort'); }
if (existsSync(new URL('../public/data/hinder.json', import.meta.url))) { const H = JSON.parse(las('data/hinder.json')), y = JSON.parse(las('data/hyra.json')); ok(H.rader.length > 3000 && H.rutor.length > 15 && H.sverige, 'hinder.json: ' + H.rader.length); ok(y.rader.length > 30, 'hyra.json: ' + y.rader.length); ok((Date.now() - new Date(H.at)) / 864e5 < 45, 'kartdatan är äldre än 45 dagar: ' + H.at); } else fel.push('data/hinder.json saknas');

// de långa lederna: alla har rutt, längden stämmer med texten, och lägren ligger vid rutten med rimliga dagar emellan
{ const L = JSON.parse(las('data/leder.json')).led; for (const t of TURER) { ok(t.linje || t.via || t.led, t.id + ' saknar rutt'); if (!t.led) continue; const l = L[t.id]; if (!l) { fel.push(t.id + ' saknas i leder.json'); continue; } const P = F.avkoda(l.linje), C = F.cum(P), tot = C.at(-1); ok(Math.abs(tot - t.km) <= Math.max(1.5, t.km * .05), `${t.id}: ${tot.toFixed(1)} km, texten säger ${t.km}`); ok(t.form && F.avkoda(t.form).length > 5, t.id + ' saknar form'); ok(F.hav(P[0], t.p) < 1, `${t.id}: stjärnan ligger ${F.hav(P[0], t.p).toFixed(1)} km från starten`);
    const nk = F.lagerKm(P, C, l.lager, []), S = F.etapper(tot, 25, nk); ok(l.lager.length > 0 && nk.length === l.lager.length, t.id + ': läger utan plats på rutten'); for (const n of nk) ok(n.off < 2.3, `${t.id}: läger ${n.i + 1} ligger ${n.off.toFixed(1)} km från rutten`); ok(l.lager.every((p, i) => !i || nk.findIndex(n => n.i === i) > nk.findIndex(n => n.i === i - 1)), t.id + ': lägren ligger i fel ordning'); for (const [a, b] of S) ok(b - a < 34, `${t.id}: en dag är ${(b - a).toFixed(0)} km`); } for (const id in L) ok(TURER.some(t => t.id === id && t.led), id + ' finns bara i leder.json'); }

// säkerhetskopian: en trasig eller elak fil får inte förstöra något
{ const K = win.Kopia, bra = K.ren({ id: 5, name: 'Tur', pts: [[59, 17], [59.1, 17.1]], nights: [[59.05, 17.05]], park: null }); ok(bra && bra.pts.length === 2 && bra.nights.length === 1 && bra.park === null, 'kopia: en vanlig tur'); for (const x of [null, {}, { pts: 'x' }, { pts: [[999, 1]] }, { pts: [['a', 'b']] }, { pts: [] }]) ok(K.ren(x) === null, 'kopia: trasig tur godtogs ' + JSON.stringify(x)); ok(K.ren({ pts: [[59, 17]], name: 'x'.repeat(500), nights: 'nej', park: [1], __proto__: { a: 1 } }).name.length === 80, 'kopia: långt namn'); }

// eldningsförbud: svaret tolkas efter texten, och platser utanför Sverige frågas aldrig
{ const W = (await import('../src/worker.js')).default, gFetch = globalThis.fetch; globalThis.caches = { default: { match: async () => null, put: async () => {} } }; let fr = []; const svar = st => async u => { fr.push(String(u)); return { ok: true, json: async () => ({ county: 'Flen', municipality: 'Södermanlands län', fireProhibition: { status: st, url: 'javascript:alert(1)' } }) }; };
  const be = c => W.fetch(new Request('https://x.se/api/eld?c=' + c, { headers: { 'sec-fetch-site': 'same-origin' } }), {}, { waitUntil() {} }); globalThis.fetch = svar('Inget eldningsförbud'); let j = await (await be('59.03,16.9')).json(); ok(j.forbud === false && j.kommun === 'Flen' && j.url === '', 'eld: ' + JSON.stringify(j)); globalThis.fetch = svar('Skärpt eldningsförbud'); j = await (await be('59.03,16.9')).json(); ok(j.forbud === true, 'eld: skärpt förbud missades'); fr = []; const r = await be('52.1,13.2'); ok(r.status === 400 && !fr.length, 'eld: frågade utanför Sverige'); globalThis.fetch = gFetch; }

if (fel.length) { console.error('FEL:\n' + fel.join('\n')); process.exit(1); } console.log('Enhetstester ok');
