// Röktest: öppnar planeraren och 3D-läget och misslyckas om sidan kastar fel.
import { chromium } from 'playwright';
import { starta } from './server.mjs';
import { mkdirSync } from 'node:fs';
mkdirSync('shots', { recursive: true });
const srv = await starta(8123);
const B = 'http://localhost:8123';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
async function page(name, url, setup, wait = 8000) {
  const ctx = await browser.newContext({ viewport: { width: 400, height: 800 } });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  if (setup) await pg.addInitScript(setup);
  await pg.goto(B + url);
  await pg.waitForTimeout(wait);
  await pg.screenshot({ path: `shots/${name}.png`, timeout: 150000 });
  return { pg, ctx };
}
const route = JSON.stringify({ id: 1, name: 'Test', pts: [[59.020,16.880],[59.030,16.905],[59.040,16.930],[59.048,16.960]], park: null, nights: [] });
const init = `localStorage.setItem('paddla.cur', ${JSON.stringify(route)}); localStorage.setItem('paddla.cfg', JSON.stringify({speed:5.5,cur:0,hours:5,start:9,date:'2027-07-12',craft:'sup'}));`;
// Planeraren
{ const { pg, ctx } = await page('planerare', '/index.html#demo');
  const km = await pg.textContent('#sum'); if (!/km/.test(km || '')) errors.push('planerare: ingen sträcka i panelen');
  await pg.click('#tExp'); await pg.waitForTimeout(3000); await pg.screenshot({ path: 'shots/lan.png', timeout: 150000 });
  await ctx.close(); }
// Introfilmen: visas vid första besöket men inte för den som redan har en tur
{ const ctx = await browser.newContext({ viewport: { width: 400, height: 800 } }), pg = await ctx.newPage(); pg.on('pageerror', e => errors.push('intro: ' + e.message));
  await pg.goto(B + '/', { waitUntil: 'commit' }); await pg.waitForSelector('#intro', { state: 'attached', timeout: 8000 }).catch(() => errors.push('intro: filmen visades inte första gången'));
  const r = await ctx.request.get(B + '/film/intro-mobil.mp4'); if (!r.ok()) errors.push('intro: filmen saknas'); await ctx.close();
  const c2 = await browser.newContext(), p2 = await c2.newPage(); await p2.addInitScript(init); await p2.goto(B + '/'); await p2.waitForTimeout(2500);
  if (await p2.$('#intro')) errors.push('intro: filmen visades för en återkommande användare'); await c2.close(); }
// Dela turen: länken ska ge samma rutt hos mottagaren och den egna turen ska sparas undan
{ const { pg, ctx } = await page('dela', '/index.html#tur=' + Buffer.from(JSON.stringify({ v: 1, n: 'Delad', p: "ohhgJ_xcfBo}@ozD", h: '', c: '', s: [] })).toString('base64url'), init, 4000);
  const r = await pg.evaluate(() => ({ cur: JSON.parse(localStorage.getItem('paddla.cur')), trips: JSON.parse(localStorage.getItem('paddla.trips') || '[]') }));
  if (r.cur.name !== 'Delad' || r.cur.pts.length !== 2) errors.push('dela: länken gav fel tur');
  if (r.trips.length !== 1 || r.trips[0].pts.length !== 4) errors.push('dela: den egna turen sparades inte');
  await ctx.close(); }
// Före turen: uthyrare syns på kartan, i listan och bilen kan ställas på en parkering
{ const ctx = await browser.newContext({ viewport: { width: 400, height: 800 }, serviceWorkers: 'block' }), pg = await ctx.newPage(); pg.on('pageerror', e => errors.push('före turen: ' + e.message)); await pg.route('**/data/hyra.json', r => r.fulfill({ status: 404, body: '' }));
  await pg.route('**/api/service**', r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('k=p') ? '[{"p":[58.80317,17.83456],"n":"70300","f":"yes","ant":30}]' : '[]' }));
  await pg.addInitScript(`localStorage.setItem('flyt.intro','1'); localStorage.setItem('paddla.cur', ${JSON.stringify(JSON.stringify({ id: 2, name: 'Torö', pts: [[58.8025, 17.8360], [58.8000, 17.8500]], park: null, nights: [] }))});`);
  await pg.goto(B + '/index.html'); await pg.waitForTimeout(4000); await pg.evaluate(() => __fore.map.setView([58.803, 17.836], 15)); await pg.waitForTimeout(3000);
  if (!await pg.$('.leaflet-marker-pane .fore.u[title="ArcAdventure Torö"]')) errors.push('före turen: uthyraren saknas på kartan');
  await pg.click('[data-p=pPoi]'); await pg.waitForTimeout(2500); if (!/ArcAdventure Torö/.test(await pg.textContent('#forePoi'))) errors.push('före turen: uthyraren saknas i listan');
  await pg.click('[data-p=pCar]'); await pg.waitForTimeout(2500); await pg.click('#foreCar [data-stall]').catch(() => errors.push('före turen: ingen parkering i listan'));
  if (!await pg.evaluate(() => !!__fore.A.S.park)) errors.push('före turen: bilen ställdes inte');
  { const f = await pg.evaluate(() => { const T = TURER, f = []; if (T.length < 80) f.push('för få turer: ' + T.length); if (new Set(T.map(t => t.id)).size !== T.length) f.push('dubbla id'); for (const t of T) { if (!t.r || !t.v || !t.km || !t.tid || !t.kort || !t.txt) f.push(t.id + ' saknar uppgifter'); if (!t.lang && !t.linje && !t.via) f.push(t.id + ' saknar rutt'); } document.querySelector('#foreTips [data-urval=lang]').click(); if (document.querySelectorAll('#foreTips .row').length < 5) f.push('urvalet visar inget'); document.querySelector('#foreTips [data-urval=utl]').click(); if (document.querySelectorAll('#foreTips .row').length < 8) f.push('inga turer utomlands i urvalet'); document.querySelector('#foreTips [data-urval=alla]').click(); return f; }); errors.push(...f.map(x => 'turförslag: ' + x)); }
  await pg.click('#hitta'); await pg.waitForTimeout(400);
  errors.push(...(await pg.evaluate(() => { const f = [], M = __meny, k = s => document.querySelector(s).click(), n = s => document.querySelectorAll('#meny ' + s).length; if (M.V.some(v => !v.r)) f.push('vatten utan landsdel: ' + M.V.filter(v => !v.r).map(v => v.n)); if (n('.mRad') !== M.V.length + M.T.filter(o => !o.ut).length) f.push('allt visas inte'); k('#meny [data-typ="å"]'); const a = n('.mRad'); if (a < 10 || a > 60) f.push('filtret älv och å gav ' + a); k('#meny .mDelar [data-del="4"]'); if (!n('.mRad') || n('.mRad') >= a) f.push('landsdelen filtrerar inte'); k('#meny [data-flik=ut]'); if (n('.mLand button') < 5) f.push('länderna saknas'); k('#meny [data-flik=se]'); k('#meny [data-typ=alla]'); return f; })).map(x => 'menyn: ' + x)); await pg.screenshot({ path: 'shots/meny.png', timeout: 150000 });
  await pg.click('#meny [data-tur=natan]'); await pg.waitForTimeout(1500); await pg.click('.leaflet-popup [data-tips=natan]').catch(() => errors.push('turförslag: rutan öppnades inte')); if (!await pg.evaluate(() => __fore.A.S.pts.length > 30 && /Natån/.test(__fore.A.S.name))) errors.push('turförslag: rutten lades inte in'); await pg.screenshot({ path: 'shots/fore.png', timeout: 150000 }); await ctx.close(); }
// Landkoll och offline: spara turen, stäng av servern på riktigt, ladda om. 3D ska då säga att det kräver nät.
{ const { pg, ctx } = await page('land', '/', init, 9000);
  if (!/över land/.test(await pg.evaluate(() => document.getElementById('days').textContent))) errors.push('land: ingen varning fast testrutten går över land');
  await pg.evaluate(() => document.getElementById('offSave').click());
  await pg.waitForFunction(() => /Sparad offline$/.test(document.getElementById('offSave').textContent), null, { timeout: 120000 }).catch(async () => errors.push('offline: turen gick inte att spara: ' + await pg.evaluate(() => document.getElementById('offSave').textContent + ' ' + document.getElementById('offInfo').textContent)));
  srv.ner = true; await pg.reload().catch(e => errors.push('offline: ' + e.message.split('\n')[0])); await pg.waitForTimeout(6000);
  const km = await pg.evaluate(() => document.getElementById('sKm')?.textContent).catch(() => ''); if (!/5,6/.test(km || '')) errors.push('offline: appen startade inte utan nät');
  if (!/Sparad offline/.test(await pg.evaluate(() => document.getElementById('offSave')?.textContent || '').catch(() => ''))) errors.push('offline: turen visas inte som sparad efter omladdning');
  await pg.screenshot({ path: 'shots/offline.png', timeout: 150000 });
  await pg.goto(B + '/spel.html').catch(() => {}); await pg.waitForTimeout(3500); if (!/3D kräver internet/.test(await pg.evaluate(() => document.getElementById('hint')?.textContent || '').catch(() => ''))) errors.push('offline: 3D utan nät förklarar inte varför');
  srv.ner = false; await ctx.close(); }
// Offline när något inte går att hämta: får aldrig se ut som att allt är sparat
{ const ctx = await browser.newContext({ viewport: { width: 400, height: 800 }, serviceWorkers: 'block' }), pg = await ctx.newPage(); pg.on('pageerror', e => errors.push('delvis: ' + e.message)); await pg.addInitScript(init); await pg.route(/openfreemap\.org\/.*\/14\/.*pbf/, r => r.abort()); await pg.goto(B + '/'); await pg.waitForTimeout(3000);
  await pg.evaluate(() => document.getElementById('offSave').click()); await pg.waitForFunction(() => !/Sparar|Spara turen/.test(document.getElementById('offSave').textContent), null, { timeout: 90000 }).catch(() => {}); const t = await pg.evaluate(() => document.getElementById('offSave').textContent + ' | ' + document.getElementById('offInfo').textContent); if (!/Delvis sparad/.test(t) || !/kartplattor/.test(t)) errors.push('offline: saknade plattor syns inte: ' + t); await ctx.close(); }
// Ny version när en fil inte går att hämta: den gamla ska ligga kvar och fungera utan nät
{ const ctx = await browser.newContext({ viewport: { width: 400, height: 800 } }), pg = await ctx.newPage(); await pg.addInitScript(init); await pg.goto(B + '/'); await pg.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 }).catch(() => errors.push('uppdatering: service workern startade inte'));
  const r = await pg.evaluate(async () => { const c = await caches.open(FLYT_FILER.app); return (await c.keys()).length; }); if (r < 20) errors.push('uppdatering: bara ' + r + ' filer sparade'); await ctx.close();
  srv.trasig = /vader\.js/; const c2 = await browser.newContext(), p2 = await c2.newPage(); await p2.addInitScript(init); await p2.goto(B + '/').catch(() => {}); await p2.waitForTimeout(4000); const n = await p2.evaluate(async () => [!!(await navigator.serviceWorker.getRegistration())?.active, (await caches.keys()).some(k => k.startsWith('paddla-app'))]); if (n[0]) errors.push('uppdatering: en ofullständig version togs i bruk'); srv.trasig = null; await c2.close();
  // mitt i en publicering: servern blandar gamla och nya filer. En blandning får inte sparas, och en sida som fick fel fil ska rätta sig själv.
  srv.byt = { re: /vader\.js/, body: 'window.Vader={};// gammal', typ: 'text/javascript', n: 99 }; const c3 = await browser.newContext(), p3 = await c3.newPage(); await p3.addInitScript(init); await p3.goto(B + '/').catch(() => {}); await p3.waitForTimeout(5000); if (await p3.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.active)) errors.push('publicering: en blandad version sparades'); await c3.close();
  srv.byt = { re: /gemensam\.js/, body: '<!DOCTYPE html><title>fel</title>', typ: 'text/html', n: 2 }; const c4 = await browser.newContext({ serviceWorkers: 'block' }), p4 = await c4.newPage(); await p4.addInitScript(init); await p4.goto(B + '/').catch(() => {}); await p4.waitForTimeout(14000); if (!/5,6/.test(await p4.evaluate(() => document.getElementById('sKm').textContent).catch(() => ''))) errors.push('publicering: sidan rättade inte sig själv'); srv.byt = null; await c4.close(); }
// Rättade fel: låsande länk, konstiga värden, kort tur, läger på hemvägen, tur som följer med sina varningar, borttagen tur
{ const lank = Buffer.from(JSON.stringify({ v: 1, n: '<img src=x onerror=alert(1)>', p: 'ohhgJ_xcfBo}@ozD', h: '', c: '', t: 'spreewald', s: ['5.5', '1e-7', '0', '1e-7', '99:99', '2027-13-45', '-3', '', '0', 'kt'] })).toString('base64url');
  const ctx = await browser.newContext({ viewport: { width: 400, height: 800 }, serviceWorkers: 'block' }), pg = await ctx.newPage(); pg.on('pageerror', e => errors.push('fel: ' + e.message)); pg.on('dialog', d => { errors.push('länk: kod kördes'); d.dismiss(); }); await pg.addInitScript(init); await pg.goto(B + '/#tur=' + lank); await pg.waitForTimeout(3000);
  const r = await Promise.race([pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('paddla.cfg')); return { h: c.hours, s: c.speed, st: c.start, d: document.querySelectorAll('.day').length, t: document.getElementById('days').textContent }; }), new Promise(r2 => setTimeout(() => r2(null), 8000))]); if (!r) errors.push('länk: appen låste sig'); else { if (r.h < 1 || r.s < 1 || r.st !== 9 || r.d > 60) errors.push('länk: konstiga värden slank igenom ' + JSON.stringify(r)); if (!/Slussar och små dammar/.test(r.t)) errors.push('länk: turens varning följde inte med'); }
  const u = await pg.evaluate(async () => { const A = __fore.A, vanta = ms => new Promise(q => setTimeout(q, ms)), $ = i => document.getElementById(i), f = [];
    for (const [i, v] of [['speed', '5.5'], ['current', '0'], ['hours', '5'], ['extra', '1.5'], ['startT', '09:00'], ['date', '2027-07-12']]) { $(i).value = v; } A.S = { ...A.blank(), name: 'Kort', pts: [[59.03, 16.88], [59.0507, 16.88]] }; A.update(); let t = $('days').textContent; if (!/25 min paddling \+ (7|8) min pauser/.test(t)) f.push('kort tur: ' + t.slice(0, 200)); if ($('sDaysT').textContent !== 'dag') f.push('1 dagar'); if (!/[Hh]inder/.test(t)) f.push('hinderläget syns inte');
    A.S = { ...A.blank(), name: 'Retur', pts: [[59, 16.88], [59.1, 16.88], [59, 16.88]], nights: [[59.05, 16.88], [59.05, 16.881]], hem: [0, 1] }; A.update(); if (document.querySelectorAll('.day').length !== 3) f.push('läger på hemvägen gav ' + document.querySelectorAll('.day').length + ' dagar');
    $('startT').value = '20:30'; A.update(); if (!/före mörkret/.test($('days').textContent)) f.push('ingen varning för mörker'); $('startT').value = '09:00'; $('current').value = '-6'; A.update(); if (!/knappt framåt/.test($('days').textContent)) f.push('ingen varning för motström'); $('current').value = '0'; A.update();
    $('save').click(); const n = JSON.parse(localStorage.getItem('paddla.trips')).length; document.querySelector('#trips [data-rm]').click(); const m = JSON.parse(localStorage.getItem('paddla.trips')).length; document.querySelector('#trips [data-angra]').click(); if (m !== n - 1 || JSON.parse(localStorage.getItem('paddla.trips')).length !== n) f.push('borttagen tur gick inte att ångra');
    A.S = { ...A.blank(), name: 'Osparad', pts: [[59.2, 16.88], [59.21, 16.9]] }; A.update(); document.querySelector('#trips [data-open]').click(); await vanta(200); if (!JSON.parse(localStorage.getItem('paddla.trips')).some(x => /Osparad/.test(x.name))) f.push('den osparade turen försvann när en annan öppnades'); $('tUndo').click(); if (A.S.name !== 'Osparad') f.push('ångra efter öppnad tur gav ' + A.S.name);
    A.S = { ...A.blank(), name: 'Tyskland', pts: [[51.8667, 13.976], [51.864, 13.988], [51.8745, 14.008]], nights: [[51.8745, 14.008]] }; A.update(); await vanta(5000); if (!/Tält i Tyskland/.test($('days').textContent)) f.push('tältregeln för Tyskland saknas'); if (document.querySelector('.pin.nt.cg')) f.push('lägret i Tyskland är grönt'); return f; }); errors.push(...u.map(x => 'rättat: ' + x));
  await pg.evaluate(() => { __fore.map.fire('click', { latlng: L.latLng(0, 0) }); }); if (!await pg.evaluate(() => { const g = document.getElementById('grab'), s = document.getElementById('sheet'); s.classList.add('min'); g.focus(); return document.activeElement === g; })) errors.push('panelens handtag går inte att nå'); await pg.keyboard.press('Enter'); if (await pg.evaluate(() => document.getElementById('sheet').classList.contains('min'))) errors.push('Enter på handtaget öppnar inte panelen');
  await pg.click('#kalla [data-kallor]', { force: true }).catch(() => {}); if (!/Powered by Esri/.test(await pg.innerText('body'))) errors.push('källorna syns inte'); await pg.screenshot({ path: 'shots/kallor.png', timeout: 150000 }); await ctx.close(); }
// Hinder på riktiga rutter: dammen mellan Fåsjön och Nora ska varna, och linjen ska gå runt ett fågelskydd
{ const { pg, ctx } = await page('nora', '/', init, 3000); const r = await pg.evaluate(async () => { const t = TURER.find(x => x.id === 'nora'), R = await Vattna.vattna(t.via, __fore.A.waterTile), H = await Hinder.find(R.pts); return { ok: R.ok, osm: H.osm, hojd: H.hojd, l: H.list.map(x => x.label + ' ' + x.km.toFixed(1) + (x.nara ? ' nära' : '')) }; });
  console.log('Hinder Fåsjön–Nora:', JSON.stringify(r)); if (r.osm !== 'ok') errors.push('hinder: kartdatan gick inte att läsa (' + r.osm + ')'); if (!r.l.some(x => /Damm|Fördämning|Kraftverk/.test(x) && !/nära/.test(x))) errors.push('hinder: dammen före Nora varnar inte');
  const v = await pg.evaluate(async () => { const a = [59.05, 12.193], b = [59.09, 12.193], fri = await Vattna.vattna([a, b], __fore.A.waterTile), mitt = fri.pts[fri.pts.length >> 1], ring = (d, e) => [[mitt[1] - e, mitt[0] - d], [mitt[1] + e, mitt[0] - d], [mitt[1] + e, mitt[0] + d], [mitt[1] - e, mitt[0] + d], [mitt[1] - e, mitt[0] - d]], g = { type: 'Polygon', coordinates: [ring(.002, .003)] }, runt = await Vattna.vattna([a, b], __fore.A.waterTile, async () => [g]), C = Flyt.cum(runt.pts); let inne = 0; for (let d = 0; d < C.at(-1); d += .02) { const p = Flyt.at(runt.pts, C, d); if (Flyt.inGeom(g, p[1], p[0])) inne++; } return { ok: runt.ok, inne, km: C.at(-1) }; }); console.log('Runt fågelskydd:', JSON.stringify(v)); if (!v.ok || v.inne) errors.push('fågelskydd: linjen går genom området'); await ctx.close(); }
// 3D
// Stopp vid Slussen: rutten som korsar varnar, rutten på ena sidan gör det inte
{ const { pg, ctx } = await page('slussen', '/', init, 3000); const r = await pg.evaluate(async () => { const over = [[59.3232,18.0600],[59.3208,18.0690],[59.3206,18.0790]], mal = [[59.3262,18.0490],[59.3232,18.0600],[59.3214,18.0690]]; const a = await Hinder.find(over), b = await Hinder.find(mal); return [a.list.map(x => x.label), b.list.map(x => x.label)]; });
  console.log('Hinder i Stockholm:', JSON.stringify(r)); if (!r[0].includes('Stopp – Slussen')) errors.push('Slussen varnar inte'); if (r.flat().includes('Höjdskillnad')) errors.push('Stockholm: falsk höjdskillnad'); if (r[1].some(x => x.startsWith('Stopp'))) errors.push('Slussen varnar på fel sida'); await ctx.close(); }
// Stockholm i 3D: hus, broar och kajer ska komma med
{ const r = JSON.stringify({ id: 2, name: 'Stockholm', pts: [[59.3262,18.0490],[59.3232,18.0600],[59.3214,18.0690],[59.3222,18.0785],[59.3245,18.0800]], park: null, nights: [] });
  const ctx = await browser.newContext({ viewport: { width: 400, height: 800 } }), pg = await ctx.newPage(); pg.on('pageerror', e => errors.push('stockholm: ' + e.message));
  await pg.addInitScript(`localStorage.setItem('paddla.cur', ${JSON.stringify(r)}); localStorage.setItem('paddla.cfg', JSON.stringify({speed:5.5,cur:0,hours:5,start:10,date:'2027-07-12',craft:'kajak'}));`);
  await pg.goto(B + '/spel.html'); await pg.waitForFunction('window.__city || window.__he', null, { timeout: 90000 }).catch(() => errors.push('stockholm: staden byggdes aldrig'));
  await pg.waitForTimeout(3000); const c = await pg.evaluate(() => ({ ...(window.__city || {}), fel: window.__he || '' })); console.log('Stockholm 3D:', JSON.stringify(c));
  { const v = await pg.evaluate(() => window.__vy || []), sk = v.length ? Math.max(...v) - Math.min(...v) : -1; console.log('Nivåer:', await pg.evaluate(() => JSON.stringify([window.__niva.cell, window.__niva, (window.__vy || []).filter((_, i) => i % 25 === 0).map(y => +y.toFixed(1))]))); console.log('Vattnets höjdskillnad i Stockholm:', sk.toFixed(2), 'm,', v.length, 'punkter'); if (sk < 0 || sk > 1) errors.push('stockholm: vattnet är inte plant (' + sk.toFixed(2) + ' m)'); }
  if (c.fel) errors.push('stockholm: ' + c.fel.slice(0, 300)); if (!(c.stad > 1000)) errors.push('stockholm: för få hus (' + c.stad + ')'); if (!(c.broar > 0)) errors.push('stockholm: inga broar'); if (!(c.kaj > 0)) errors.push('stockholm: inga kajer');
  await pg.screenshot({ path: 'shots/stockholm.png', timeout: 150000 }).catch(() => {}); await ctx.close(); }
{ const { pg, ctx } = await page('3d', '/spel.html', init, 25000);
  const ok = await pg.evaluate(() => !!document.querySelector('canvas'));
  if (!ok) errors.push('3d: ingen canvas');
  // testmaskinen ritar 3D med processorn och kan ta över en minut på sig för ett klick: tryck då direkt på knappen. Det som räknas är att lägret byggs.
  await pg.click('#bLand', { timeout: 45000 }).catch(() => pg.evaluate(() => { if (!document.body.classList.contains('camp')) document.getElementById('bLand').click(); }));
  await pg.waitForFunction(() => document.body.classList.contains('camp') && window.__lager, null, { timeout: 120000 }).catch(() => errors.push('3d: lägret byggdes inte'));
  console.log('Läger:', await pg.evaluate(() => window.__lager));
  await pg.waitForTimeout(6000); await pg.screenshot({ path: 'shots/lager.png', timeout: 150000 });
  await ctx.close(); }
await browser.close(); srv.http.close(); srv.http.closeAllConnections();
if (errors.length) { console.error('FEL:\n' + errors.join('\n')); process.exit(1); }
console.log('Allt ok');
