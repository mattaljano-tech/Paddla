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
    return env.ASSETS.fetch(req);
  }
};
