// Paddla: statiska filer + en liten proxy mot OpenStreetMap (Overpass) med cache
const HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

const UA = 'flyt-paddelplanerare (paddla.mattaljano.workers.dev)';

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/api/osm') {
      const q = url.searchParams.get('q') || '';
      if (q.length < 10 || q.length > 4000 || !q.startsWith('[out:json]')) return new Response('bad query', { status: 400 });
      const cache = caches.default, key = new Request(url.toString(), { method: 'GET' });
      const hit = await cache.match(key); if (hit) return hit;
      for (const h of HOSTS) {
        try {
          const r = await fetch(h, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'paddla.mattaljano.workers.dev' } });
          if (!r.ok) continue;
          const body = await r.text();
          if (!body.startsWith('{')) continue;
          const res = new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400', 'access-control-allow-origin': '*' } });
          ctx.waitUntil(cache.put(key, res.clone()));
          return res;
        } catch (e) {}
      }
      return new Response('{"error":"overpass unavailable"}', { status: 502, headers: { 'content-type': 'application/json' } });
    }
    if (url.pathname === '/api/geo') {
      const r = await fetch('https://nominatim.openstreetmap.org/search' + url.search, { headers: { 'user-agent': 'paddla.mattaljano.workers.dev (paddelplanerare)', 'accept-language': 'sv' } });
      return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' } });
    }
    if (url.pathname === '/api/skydd') return skydd(url, ctx);
    if (url.pathname === '/api/service') return service(url, ctx);
    if (url.pathname.startsWith('/film/')) return film(req, env);
    return env.ASSETS.fetch(req);
  }
};

// Skyddade områden (Naturvårdsverket, CC0) inom en ruta, med tillträdesförbud och deras perioder
const NV = 'https://geodata.naturvardsverket.se/naturvardsregistret';
async function skydd(url, ctx) {
  const b = (url.searchParams.get('bbox') || '').split(',').map(Number);
  if (b.length !== 4 || b.some(isNaN) || b[2] - b[0] > 1.2 || b[3] - b[1] > .8 || b[2] <= b[0] || b[3] <= b[1]) return new Response('bad bbox', { status: 400 });
  const r4 = b.map(v => Math.round(v * 100) / 100);   // avrunda så cachen träffar oftare
  const cache = caches.default, key = new Request(url.origin + '/api/skydd?v=2&bbox=' + r4.join(','));
  const hit = await cache.match(key); if (hit) return hit;
  const wfs = `${NV}/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=Naturvardsregistret_WFS:SkyddadeOmraden&outputFormat=GEOJSON&srsName=EPSG:4326&count=300&bbox=${r4[1]},${r4[0]},${r4[3]},${r4[2]},EPSG:4326`;
  let fc;
  try { const r = await fetch(wfs); fc = await r.json(); } catch (e) { return new Response('{"error":"nv"}', { status: 502, headers: { 'content-type': 'application/json' } }); }
  const rnd = c => typeof c[0] === 'number' ? [Math.round(c[0] * 1e5) / 1e5, Math.round(c[1] * 1e5) / 1e5] : c.map(rnd);
  const WANT = /Naturreservat|Nationalpark|Djur- och växtskydd|Naturvårdsområde|Kulturreservat/;
  const out = [];
  for (const f of fc.features || []) {
    const p = f.properties || {}; if (!WANT.test(p.SKYDDSTYP || '') || !f.geometry || !f.geometry.coordinates) continue;
    if (p.BESLSTATUS && !/G.llande/.test(p.BESLSTATUS)) continue;
    // GeoJSON från tjänsten har lat,lon-ordning i EPSG:4326 – vänd till lon,lat
    let g = rnd(f.geometry.coordinates); const flip = c => typeof c[0] === 'number' ? (c[0] > 40 ? [c[1], c[0]] : c) : c.map(flip); g = flip(g);
    out.push({ id: p.NVRID, n: p.NAMN, t: p.SKYDDSTYP, g: { type: f.geometry.type, coordinates: g }, f: [] });
  }
  await Promise.all(out.slice(0, 120).map(async o => {
    try { const r = await fetch(`${NV}/rest/v3/omrade/${o.id}/G%C3%A4llande/foreskriftsomraden`); if (!r.ok) return; const j = await r.json();
      o.f = (Array.isArray(j) ? j : []).map(x => ({ typ: x.foreskriftstyp, sub: x.foreskriftssubtyp, fran: x.franDatum, till: x.tillDatum, ha: x.areaHa })); } catch (e) {}
  }));
  const res = new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400', 'access-control-allow-origin': '*' } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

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

// Uthyrning (k=h) och parkering (k=p) i en ruta av kartan, ur OpenStreetMap. Overpass först, annars Nominatim.
const RUTA = { h: [.2, .1], p: [.04, .02] };   // grader i öst-västlig och nord-sydlig led
const ORD = /kajak|kayak|kajakk|kanot|kanuu|kanootti|canoe|süst|sysät|melonta|paddl|paddel|(^|[^a-z])sup([^a-z]|$)|paadilaenutus|baidar/i;
let overVila = 0;   // när Overpass inte svarar hoppas den över i tio minuter
async function service(url, ctx) {
  const k = url.searchParams.get('k'), [x, y] = (url.searchParams.get('c') || '').split(',').map(Number), R = RUTA[k];
  if (!R || !Number.isInteger(x) || !Number.isInteger(y) || Math.abs(x * R[0]) > 180 || Math.abs(y * R[1]) > 80) return new Response('bad cell', { status: 400 });
  const f = v => +v.toFixed(4), w = f(x * R[0]), s = f(y * R[1]), e = f(w + R[0]), n = f(s + R[1]);
  const cache = caches.default, key = new Request(`${url.origin}/api/service?v=1&k=${k}&c=${x},${y}`), hit = await cache.match(key); if (hit) return hit;
  let rows = null;
  const q = `[out:json][timeout:12][bbox:${s},${w},${n},${e}];` + (k === 'p' ? 'nwr[amenity=parking];' :
    '(nwr[amenity=boat_rental];nwr[shop~"^(boat_rental|canoe_hire)$"];nwr[rental~"kayak|canoe|sup|paddle"];nwr[~"^(canoe|kayak|standup_paddleboard)_rental$"~"yes"];nwr[sport~"canoe|kayak"][name];);') + 'out center tags 200;';
  if (Date.now() > overVila) for (const h of HOSTS.slice(0, 2)) {
    try {
      const r = await fetch(h, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': UA }, signal: AbortSignal.timeout(5000) });
      const j = r.ok && await r.json(); if (!j || !j.elements || /error|timed out/i.test(j.remark || '')) continue;
      rows = j.elements.map(o => ({ p: o.lat ? [o.lat, o.lon] : o.center && [o.center.lat, o.center.lon], t: o.tags || {} })); break;
    } catch (e2) {}
  }
  if (!rows) {
    if (Date.now() > overVila) overVila = Date.now() + 600000;
    const est = w > 21.4 && w < 28.3 && s > 57.4 && s < 59.8, fin = s >= 59.7 && w > 20.5 && w < 31.6;
    const sok = k === 'p' ? ['parking'] : est ? ['paadilaenutus', 'süst', 'surfiklubi'] : fin ? ['melonta', 'kajakki', 'kanootti'] : w < 24 && s > 54.5 ? ['kajak', 'kanot', 'sup'] : ['kayak', 'canoe'];
    const m = new Map(); let ok = 0;
    for (const [i, o] of sok.entries()) {
      if (i) await new Promise(r => setTimeout(r, 1100));   // Nominatim: högst en fråga i sekunden
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&extratags=1&namedetails=0&bounded=1&limit=40&viewbox=${w},${n},${e},${s}&q=${encodeURIComponent(o)}`, { headers: { 'user-agent': UA, 'accept-language': 'sv' }, cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 1209600, '300-599': 0 } }, signal: AbortSignal.timeout(9000) });
        if (!r.ok) continue; ok++;
        for (const j of await r.json()) if (/^(amenity|shop|leisure|club|tourism|office|sport)$/.test(j.class)) m.set(j.osm_type + j.osm_id, { p: [+j.lat, +j.lon], t: { ...(j.extratags || {}), [j.class]: j.type, name: j.name || undefined } });
      } catch (e2) {}
    }
    if (ok) rows = [...m.values()];
  }
  if (!rows) return new Response('{"error":"osm"}', { status: 502, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  const ut = rows.filter(r => r.p).map(k === 'p' ? parkering : uthyrare).filter(Boolean);
  const res = new Response(JSON.stringify(ut), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=604800' } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}
const stad = o => { for (const k in o) if (o[k] === undefined || o[k] === '' || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; return o; };
const femte = p => p.map(v => Math.round(v * 1e5) / 1e5);
const lank = t => { const w = t.website || t['contact:website'] || t.url; return w ? (/^https?:\/\//i.test(w) ? w : 'https://' + w).slice(0, 200) : undefined; };
function parkering({ p, t }) {
  if (/^(private|no|customers|permit|residents|delivery)$/.test(t.access || '') || /^(street_side|lane|on_kerb|half_on_kerb|shoulder)$/.test(t.parking || '') || /disabled only/i.test(t.description || '')) return null;
  return stad({ p: femte(p), n: t['name:sv'] || t.name, f: t.fee, pris: t.charge, max: t.maxstay || t['maxstay:conditional'], ant: +t.capacity || undefined, hus: /multi-storey|underground/.test(t.parking || '') ? 1 : undefined, pr: t.park_ride && t.park_ride !== 'no' ? 1 : undefined, op: t.operator, zon: t.zone, w: lank(t) });
}
function uthyrare({ p, t }) {
  const n = t['name:sv'] || t.name || '', ja = v => v && v !== 'no', hyr = t.amenity === 'boat_rental' || /^(boat_rental|canoe_hire)$/.test(t.shop || '') || ja(t.canoe_rental) || ja(t.kayak_rental) || ja(t.standup_paddleboard_rental) || /kayak|canoe|sup|paddle/i.test(t.rental || '') || (t.shop === 'rental' && ORD.test(n));
  if (!hyr && !(ORD.test(n) || /canoe|kayak/.test(t.sport || ''))) return null;
  if (!hyr && !(t.club || t.shop || /^(sports_centre|fitness_centre)$/.test(t.leisure || ''))) return null;
  const vad = (t.rental || '') + ' ' + (t.sport || '') + ' ' + n;
  return stad({ p: femte(p), n: n || undefined, typ: hyr ? 'u' : t.shop ? 'b' : 'k', v: [(ja(t.kayak_rental) || /kayak|kajak|süst/i.test(vad)) && 'kajak', (ja(t.canoe_rental) || /canoe|kanot|kanuu/i.test(vad)) && 'kanot', (ja(t.standup_paddleboard_rental) || /(^|[^a-z])sup([^a-z]|$)/i.test(vad)) && 'SUP'].filter(Boolean), w: lank(t), tel: t.phone || t['contact:phone'], o: t.opening_hours, info: t.description });
}
