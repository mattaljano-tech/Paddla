// Paddla: statiska filer + en liten proxy mot OpenStreetMap (Overpass) med cache
const HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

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
