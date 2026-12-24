// Flyt: statiska filer och några små mellanhänder mot öppna karttjänster, med cache
import { fraga, urOverpass } from '../public/hinderrad.js';
import { parkering, uthyrare } from './osm.js';
const HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const UA = 'flyt-paddelplanerare (paddla.mattaljano.workers.dev)';
const json = (body, status = 200, cache = 'no-store') => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': cache } });

// Bara appen själv får använda mellanhänderna, annars kan vem som helst belasta karttjänsterna i vårt namn.
function egen(req, url) { const s = req.headers.get('sec-fetch-site'); if (s) return s === 'same-origin'; try { return new URL(req.headers.get('referer')).host === url.host; } catch (e) { return false; } }

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/film/')) return film(req, env);
    if (url.pathname.startsWith('/api/')) {
      if (req.method !== 'GET') return json({ error: 'bara GET' }, 405);
      if (!egen(req, url)) return json({ error: 'bara för Flyt' }, 403);
      if (url.pathname === '/api/geo') return geo(url, ctx);
      if (url.pathname === '/api/skydd') return skydd(url, ctx);
      if (url.pathname === '/api/hinder') return hinder(url, ctx);
      if (url.pathname === '/api/service') return service(url, ctx);
      if (url.pathname === '/api/eld') return eld(url, ctx);
      return json({ error: 'finns inte' }, url.pathname === '/api/osm' ? 410 : 404);
    }
    return env.ASSETS.fetch(req);
  }
};

async function overpass(q, vanta) {
  for (const h of HOSTS) try {
    const r = await fetch(h, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': UA }, signal: AbortSignal.timeout(vanta) });
    const j = r.ok && await r.json(); if (j && j.elements && !/error|timed out/i.test(j.remark || '')) return j;
  } catch (e) {}
  return null; }

// Sök på namn (Nominatim). Deras regel: högst en fråga i sekunden, och bara när någon faktiskt söker.
const GEO = { q: /^.{1,100}$/s, format: /^(geojson|json)$/, polygon_geojson: /^1$/, polygon_threshold: /^0\.\d{1,5}$/, countrycodes: /^[a-z,]{2,80}$/, limit: /^\d$/, 'accept-language': /^[a-z-]{2,5}$/, extratags: /^1$/, viewbox: /^[-\d.,]{7,90}$/, bounded: /^1$/ };
let geoNasta = 0;
async function geo(url, ctx) {
  const ut = new URLSearchParams(); for (const k in GEO) { const v = url.searchParams.get(k); if (v !== null && GEO[k].test(v)) ut.set(k, v); } if (!ut.get('q')) return json({ error: 'inget att söka på' }, 400); if (!ut.get('format')) ut.set('format', 'json');
  const cache = caches.default, key = new Request(`${url.origin}/api/geo?v=2&${ut}`), hit = await cache.match(key); if (hit) return hit;
  const vanta = Math.max(0, geoNasta - Date.now()); if (vanta > 5000) return json({ error: 'många söker just nu' }, 429); geoNasta = Math.max(Date.now(), geoNasta) + 1100; if (vanta) await new Promise(r => setTimeout(r, vanta));
  try { const r = await fetch('https://nominatim.openstreetmap.org/search?' + ut, { headers: { 'user-agent': UA, 'accept-language': 'sv' }, signal: AbortSignal.timeout(10000) }); if (!r.ok) return json({ error: 'sökningen svarar inte' }, 502);
    const res = json(await r.text(), 200, 'public, max-age=604800'); ctx.waitUntil(cache.put(key, res.clone())); return res; } catch (e) { return json({ error: 'sökningen svarar inte' }, 502); } }

// Hinder i en ruta (0,25 × 0,15 grader) som inte finns i den egna filen data/hinder.json, alltså mest utomlands
let hinderVila = 0;
async function hinder(url, ctx) {
  const [x, y] = (url.searchParams.get('c') || '').split(',').map(Number); if (!Number.isInteger(x) || !Number.isInteger(y) || Math.abs(x) > 720 || Math.abs(y) > 560) return json({ error: 'fel ruta' }, 400);
  const cache = caches.default, key = new Request(`${url.origin}/api/hinder?v=1&c=${x},${y}`), hit = await cache.match(key); if (hit) return hit;
  if (Date.now() < hinderVila) return json({ error: 'osm' }, 502);
  const j = await overpass(fraga([y * .15, x * .25, (y + 1) * .15, (x + 1) * .25]), 20000); if (!j) { hinderVila = Date.now() + 120000; return json({ error: 'osm' }, 502); }
  const res = json(urOverpass(j), 200, 'public, max-age=1209600'); ctx.waitUntil(cache.put(key, res.clone())); return res; }

// Skyddade områden (Naturvårdsverket, CC0) inom en ruta, med tillträdesförbud och deras perioder.
// Förbuden hämtas ett område i taget och servern får bara göra 50 frågor per anrop. Därför: 38 områden per omgång, fågelskydden först.
// Områden som ännu inte är uppslagna är märkta okand: 1 och hämtas med &del=1, 2 … Misslyckades uppslaget står det okand: 2.
const NV = 'https://geodata.naturvardsverket.se/naturvardsregistret', PER = 38;
const WANT = /Naturreservat|Nationalpark|Djur- och växtskydd|Naturvårdsområde|Kulturreservat/;
async function omraden(url, ctx, b) {
  const cache = caches.default, key = new Request(`${url.origin}/api/skydd-lista?v=1&bbox=${b.join()}`), hit = await cache.match(key); if (hit) return hit.json();
  const wfs = `${NV}/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=Naturvardsregistret_WFS:SkyddadeOmraden&outputFormat=GEOJSON&srsName=EPSG:4326&count=500&bbox=${b[1]},${b[0]},${b[3]},${b[2]},EPSG:4326`;
  const r = await fetch(wfs, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw 0; const fc = await r.json(); if (!Array.isArray(fc.features)) throw 0;
  const rnd = c => typeof c[0] === 'number' ? [Math.round(c[0] * 1e5) / 1e5, Math.round(c[1] * 1e5) / 1e5] : c.map(rnd), ut = [];
  for (const f of fc.features) {
    const p = f.properties || {}; if (!WANT.test(p.SKYDDSTYP || '') || !f.geometry || !f.geometry.coordinates) continue;
    if (p.BESLSTATUS && !/G.llande/.test(p.BESLSTATUS)) continue;
    // GeoJSON från tjänsten har lat,lon-ordning i EPSG:4326: vänd till lon,lat
    const flip = c => typeof c[0] === 'number' ? (c[0] > 40 ? [c[1], c[0]] : c) : c.map(flip);
    ut.push({ id: p.NVRID, n: p.NAMN, t: p.SKYDDSTYP, g: { type: f.geometry.type, coordinates: flip(rnd(f.geometry.coordinates)) }, f: [] }); }
  const vikt = o => /Djur/.test(o.t) ? 0 : /Nationalpark/.test(o.t) ? 1 : 2; ut.sort((a, c) => vikt(a) - vikt(c) || (a.id > c.id ? 1 : -1));
  ctx.waitUntil(cache.put(key, json(ut, 200, 'public, max-age=86400'))); return ut; }
async function skydd(url, ctx) {
  const b0 = (url.searchParams.get('bbox') || '').split(',').map(Number), del = +(url.searchParams.get('del') || 0);
  if (b0.length !== 4 || b0.some(isNaN) || b0[2] - b0[0] > 1.2 || b0[3] - b0[1] > .8 || b0[2] <= b0[0] || b0[3] <= b0[1] || !Number.isInteger(del) || del < 0 || del > 12) return json({ error: 'fel ruta' }, 400);
  const b = b0.map(v => Math.round(v * 100) / 100);   // avrunda så att cachen träffar oftare
  const cache = caches.default, key = new Request(`${url.origin}/api/skydd?v=4&del=${del}&bbox=${b.join()}`), hit = await cache.match(key); if (hit) return hit;
  let ut; try { ut = await omraden(url, ctx, b); } catch (e) { return json({ error: 'nv' }, 502); }
  const nu = ut.slice(del * PER, (del + 1) * PER); let fel = 0;
  await Promise.all(nu.map(async o => { try { const r = await fetch(`${NV}/rest/v3/omrade/${o.id}/G%C3%A4llande/foreskriftsomraden`, { signal: AbortSignal.timeout(15000) }); if (!r.ok && r.status !== 404) throw 0; const j = r.ok ? await r.json() : [];
    o.f = (Array.isArray(j) ? j : []).map(x => ({ typ: x.foreskriftstyp, sub: x.foreskriftssubtyp, fran: x.franDatum, till: x.tillDatum, ha: x.areaHa })); } catch (e) { o.okand = 2; fel++; } }));
  if (!del) ut.slice(PER).forEach(o => { o.okand = 1; });
  const res = json(del ? Object.fromEntries(nu.filter(o => !o.okand).map(o => [o.id, o.f])) : ut, 200, `public, max-age=${fel ? 300 : 86400}`);
  ctx.waitUntil(cache.put(key, res.clone())); return res; }

// Eldningsförbud på en plats, från Myndigheten för civilt försvar (samma öppna tjänst som deras app Brandrisk Ute). Sparas i en halvtimme.
async function eld(url, ctx) {
  const [la, lo] = (url.searchParams.get('c') || '').split(',').map(Number); if (!(la > 55 && la < 69.5 && lo > 10.5 && lo < 24.5)) return json({ error: 'utanför Sverige' }, 400);
  const c = la.toFixed(2) + ',' + lo.toFixed(2), cache = caches.default, key = new Request(`${url.origin}/api/eld?v=1&c=${c}`), hit = await cache.match(key); if (hit) return hit;
  try { const r = await fetch(`https://api.msb.se/brandrisk/v2/FireProhibition/sv/${c.replace(',', '/')}`, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(10000) }), j = r.ok && await r.json(), f = j && j.fireProhibition; if (!f || !f.status) throw 0;
    const res = json({ kommun: [j.county, j.municipality].find(x => x && !/ län$/.test(x)) || '', status: f.status, forbud: !/^inget/i.test(f.status), url: /^https:\/\//.test(f.url || '') ? f.url : '' }, 200, 'public, max-age=1800'); ctx.waitUntil(cache.put(key, res.clone())); return res; } catch (e) { return json({ error: 'svarar inte' }, 502); } }

// Introfilmen: Safari kräver att servern kan lämna ut delar av filen
async function film(req, env) {
  const r = await env.ASSETS.fetch(new Request(req.url, { method: 'GET' })), m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  const type = r.headers.get('content-type') || '';
  if (!r.ok || !/^(video|image)\//.test(type)) return new Response('saknas', { status: 404 });
  const h = { 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=604800' };
  if (!m || (!m[1] && !m[2])) return new Response(r.body, { headers: h });
  const buf = await r.arrayBuffer(), n = buf.byteLength, a = m[1] ? +m[1] : Math.max(0, n - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a >= n || a > b) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${n}` } });
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { ...h, 'content-range': `bytes ${a}-${b}/${n}` } });
}

// Uthyrning (k=h) och parkering (k=p) i en ruta av kartan, ur OpenStreetMap (Overpass).
const RUTA = { h: [.2, .1], p: [.04, .02] };   // grader i öst-västlig och nord-sydlig led
let overVila = 0;   // när Overpass inte svarar hoppas den över i tio minuter
async function service(url, ctx) {
  const k = url.searchParams.get('k'), [x, y] = (url.searchParams.get('c') || '').split(',').map(Number), R = RUTA[k];
  if (!R || !Number.isInteger(x) || !Number.isInteger(y) || Math.abs(x * R[0]) > 180 || Math.abs(y * R[1]) > 80) return new Response('bad cell', { status: 400 });
  const f = v => +v.toFixed(4), w = f(x * R[0]), s = f(y * R[1]), e = f(w + R[0]), n = f(s + R[1]);
  const cache = caches.default, key = new Request(`${url.origin}/api/service?v=2&k=${k}&c=${x},${y}`), hit = await cache.match(key); if (hit) return hit;
  let rows = null;
  const q = `[out:json][timeout:12][bbox:${s},${w},${n},${e}];` + (k === 'p' ? 'nwr[amenity=parking];' :
    '(nwr[amenity=boat_rental];nwr[shop~"^(boat_rental|canoe_hire)$"];nwr[rental~"kayak|canoe|sup|paddle"];nwr[~"^(canoe|kayak|standup_paddleboard)_rental$"~"yes"];nwr[sport~"canoe|kayak"][name];);') + 'out center tags 200;';
  if (Date.now() > overVila) { const j = await overpass(q, 9000); if (j) rows = j.elements.map(o => ({ p: o.lat ? [o.lat, o.lon] : o.center && [o.center.lat, o.center.lon], t: o.tags || {} })); }
  // Ingen reserv via Nominatim: deras regler förbjuder att hämta alla platser i ett område. Appen visar då kartplattornas platser i stället.
  if (!rows && Date.now() > overVila) overVila = Date.now() + 600000;
  if (!rows) return new Response('{"error":"osm"}', { status: 502, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  const ut = rows.filter(r => r.p).map(k === 'p' ? parkering : uthyrare).filter(Boolean);
  const res = new Response(JSON.stringify(ut), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=604800' } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}
