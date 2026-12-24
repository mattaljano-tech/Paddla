// Liten server för testerna: filerna i public, tomma svar från /api, och möjlighet att låtsas att nätet är nere eller att en fil saknas.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.geojson': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
export async function starta(port, rot = 'public') {
  const S = { ner: false, trasig: null, skydd: () => [], eld: null, logg: [], byt: null };   // trasig: reguttryck för filer som ska ge fel. byt: { re, body, typ, n } = fel innehåll de n första gångerna, som mitt i en publicering
  S.http = createServer(async (q, r) => {
    if (S.ner) return q.socket.destroy(); const u = new URL(q.url, 'http://x'); S.logg.push(u.pathname + u.search);
    if (S.trasig && S.trasig.test(u.pathname + u.search)) { r.writeHead(503); return r.end(); }
    if (S.byt && S.byt.n > 0 && S.byt.re.test(u.pathname)) { S.byt.n--; r.writeHead(200, { 'content-type': S.byt.typ }); return r.end(S.byt.body); }
    if (u.pathname === '/api/skydd') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(S.skydd(u))); }
    if (u.pathname === '/api/eld' && S.eld) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(S.eld)); }
    if (u.pathname.startsWith('/api/')) { r.writeHead(502, { 'content-type': 'application/json' }); return r.end('{"error":"test"}'); }
    if (/\.html$/.test(u.pathname)) { r.writeHead(307, { location: u.pathname.replace(/(index)?\.html$/, '') + u.search }); return r.end(); }   // som Cloudflare: /om.html skickas vidare till /om
    let f = normalize(decodeURIComponent(u.pathname)); if (f === '/') f = '/index.html'; else if (/^\/[a-z]+$/.test(f)) f += '.html'; const b = await readFile(join(rot, f)).catch(() => null); if (!b) { r.writeHead(404, { 'content-type': 'text/plain' }); return r.end('finns inte'); }
    const h = { 'content-type': TYP[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || '');
    if (m) { const a = +m[1], e = Math.min(b.length - 1, m[2] ? +m[2] : b.length - 1); r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${e}/${b.length}`, 'accept-ranges': 'bytes' }); return r.end(b.subarray(a, e + 1)); }
    r.writeHead(200, h); r.end(b); });
  await new Promise(ok => S.http.listen(port, ok)); return S; }
