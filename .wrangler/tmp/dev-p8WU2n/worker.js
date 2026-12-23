var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// public/hinderrad.js
var koda = /* @__PURE__ */ __name((P) => {
  let s = "", a = 0, b = 0;
  const e = /* @__PURE__ */ __name((v) => {
    v = v < 0 ? ~(v << 1) : v << 1;
    while (v >= 32) {
      s += String.fromCharCode((32 | v & 31) + 63);
      v >>= 5;
    }
    s += String.fromCharCode(v + 63);
  }, "e");
  for (const p of P) {
    const x = Math.round(p[0] * 1e5), y = Math.round(p[1] * 1e5);
    e(x - a);
    e(y - b);
    a = x;
    b = y;
  }
  return s;
}, "koda");
function sort(t) {
  if (t.power) return /^(plant|generator)$/.test(t.power) && (t["plant:source"] === "hydro" || t["generator:source"] === "hydro") ? 5 : -1;
  if (t.waterway === "dam" || t.man_made === "dam") return 0;
  if (t.waterway === "weir") return 1;
  if (t.waterway === "waterfall" || t.natural === "waterfall") return 2;
  if (t.waterway === "lock_gate" || t.lock === "yes" && t.waterway) return 3;
  if (t.waterway === "rapids" || /^(rapid|hazard)$/.test(t.whitewater || "")) return 4;
  return -1;
}
__name(sort, "sort");
function glesa(P) {
  if (P.length < 3) return P;
  const k = Math.cos(P[0][0] * Math.PI / 180), keep = /* @__PURE__ */ new Set([0, P.length - 1]), st = [[0, P.length - 1]];
  if (Math.abs(P[0][0] - P[P.length - 1][0]) + Math.abs(P[0][1] - P[P.length - 1][1]) < 1e-6) {
    let m = 0, j = 1;
    P.forEach((p, i) => {
      const d = Math.hypot(p[0] - P[0][0], (p[1] - P[0][1]) * k);
      if (d > m) {
        m = d;
        j = i;
      }
    });
    keep.add(j);
    st.pop();
    st.push([0, j], [j, P.length - 1]);
  }
  while (st.length) {
    const [a, b] = st.pop(), ax = P[a][1] * k, ay = P[a][0], dx = P[b][1] * k - ax, dy = P[b][0] - ay, l = dx * dx + dy * dy || 1e-18;
    let m = 0, j = -1;
    for (let i = a + 1; i < b; i++) {
      const x = P[i][1] * k - ax, y = P[i][0] - ay, t = Math.max(0, Math.min(1, (x * dx + y * dy) / l)), d = Math.hypot(x - t * dx, y - t * dy);
      if (d > m) {
        m = d;
        j = i;
      }
    }
    if (m > 7e-5) {
      keep.add(j);
      st.push([a, j], [j, b]);
    }
  }
  return P.filter((_, i) => keep.has(i));
}
__name(glesa, "glesa");
function rader(t, linjer) {
  const s = sort(t);
  if (s < 0) return [];
  const n = (t["name:sv"] || t.name || "").slice(0, 60);
  return linjer.filter((l) => l.length && l[0][0] != null).map((l) => [s, n, koda(glesa(l))]);
}
__name(rader, "rader");
var VAL = '["waterway"~"^(dam|weir|waterfall|lock_gate|rapids)$"];["lock"="yes"]["waterway"];["whitewater"~"^(rapid|hazard)$"];["power"="plant"]["plant:source"="hydro"];["power"="generator"]["generator:source"="hydro"];["man_made"="dam"]'.split(";");
var fraga = /* @__PURE__ */ __name((b, tid = 25) => `[out:json][timeout:${tid}][bbox:${b.map((v) => +v.toFixed(4)).join()}];(${VAL.map((v) => "nwr" + v + ";").join("")});out tags geom;`, "fraga");
function urOverpass(j) {
  const ut = [];
  for (const e of j.elements || []) {
    const pt = /* @__PURE__ */ __name((g) => g.map((q) => q && [q.lat, q.lon]).filter(Boolean), "pt"), l = e.lat != null ? [[[e.lat, e.lon]]] : e.geometry ? [pt(e.geometry)] : (e.members || []).filter((m) => m.geometry && m.role !== "inner").map((m) => pt(m.geometry));
    ut.push(...rader(e.tags || {}, l));
  }
  return ut;
}
__name(urOverpass, "urOverpass");

// src/osm.js
var ORD = /kajak|kayak|kajakk|kanot|kanuu|kanootti|canoe|süst|sysät|melonta|paddl|paddel|(^|[^a-z])sup([^a-z]|$)|paadilaenutus|baidar/i;
var stad = /* @__PURE__ */ __name((o) => {
  for (const k in o) if (o[k] === void 0 || o[k] === "" || Array.isArray(o[k]) && !o[k].length) delete o[k];
  return o;
}, "stad");
var femte = /* @__PURE__ */ __name((p) => p.map((v) => Math.round(v * 1e5) / 1e5), "femte");
var lank = /* @__PURE__ */ __name((t) => {
  const w = t.website || t["contact:website"] || t.url;
  return w ? (/^https?:\/\//i.test(w) ? w : "https://" + w).slice(0, 200) : void 0;
}, "lank");
function parkering({ p, t }) {
  if (/^(private|no|customers|permit|residents|delivery)$/.test(t.access || "") || /^(street_side|lane|on_kerb|half_on_kerb|shoulder)$/.test(t.parking || "") || /disabled only/i.test(t.description || "")) return null;
  if (/boende|hyresg|privat|förhyrd|personal|endast kund|kundparkering|besök till/i.test([t.name, t.description, t.operator, t["access:conditional"]].join(" ")) && t.access !== "yes") return null;
  return stad({ p: femte(p), n: t["name:sv"] || t.name, f: t.fee, pris: t.charge, max: t.maxstay || t["maxstay:conditional"], ant: +t.capacity || void 0, hus: /multi-storey|underground/.test(t.parking || "") ? 1 : void 0, pr: t.park_ride && t.park_ride !== "no" ? 1 : void 0, op: t.operator, zon: t.zone, w: lank(t) });
}
__name(parkering, "parkering");
function uthyrare({ p, t }) {
  const n = t["name:sv"] || t.name || "", ja = /* @__PURE__ */ __name((v) => v && v !== "no", "ja"), hyr = t.amenity === "boat_rental" || /^(boat_rental|canoe_hire)$/.test(t.shop || "") || ja(t.canoe_rental) || ja(t.kayak_rental) || ja(t.standup_paddleboard_rental) || /kayak|canoe|sup|paddle/i.test(t.rental || "") || t.shop === "rental" && ORD.test(n);
  if (!hyr && !(ORD.test(n) || /canoe|kayak/.test(t.sport || ""))) return null;
  if (!hyr && !(t.club || t.shop || /^(sports_centre|fitness_centre)$/.test(t.leisure || ""))) return null;
  const vad = (t.rental || "") + " " + (t.sport || "") + " " + n;
  return stad({ p: femte(p), n: n || void 0, typ: hyr ? "u" : t.shop ? "b" : "k", v: [(ja(t.kayak_rental) || /kayak|kajak|süst/i.test(vad)) && "kajak", (ja(t.canoe_rental) || /canoe|kanot|kanuu/i.test(vad)) && "kanot", (ja(t.standup_paddleboard_rental) || /(^|[^a-z])sup([^a-z]|$)/i.test(vad)) && "SUP"].filter(Boolean), w: lank(t), tel: t.phone || t["contact:phone"], o: t.opening_hours, info: t.description });
}
__name(uthyrare, "uthyrare");

// src/worker.js
var HOSTS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
var UA = "flyt-paddelplanerare (paddla.mattaljano.workers.dev)";
var json = /* @__PURE__ */ __name((body, status = 200, cache = "no-store") => new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": cache } }), "json");
function egen(req, url) {
  const s = req.headers.get("sec-fetch-site");
  if (s) return s === "same-origin";
  try {
    return new URL(req.headers.get("referer")).host === url.host;
  } catch (e) {
    return false;
  }
}
__name(egen, "egen");
var worker_default = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/film/")) return film(req, env);
    if (url.pathname.startsWith("/api/")) {
      if (req.method !== "GET") return json({ error: "bara GET" }, 405);
      if (!egen(req, url)) return json({ error: "bara f\xF6r Flyt" }, 403);
      if (url.pathname === "/api/geo") return geo(url, ctx);
      if (url.pathname === "/api/skydd") return skydd(url, ctx);
      if (url.pathname === "/api/hinder") return hinder(url, ctx);
      if (url.pathname === "/api/service") return service(url, ctx);
      return json({ error: "finns inte" }, url.pathname === "/api/osm" ? 410 : 404);
    }
    return env.ASSETS.fetch(req);
  }
};
async function overpass(q, vanta) {
  for (const h of HOSTS) try {
    const r = await fetch(h, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": UA }, signal: AbortSignal.timeout(vanta) });
    const j = r.ok && await r.json();
    if (j && j.elements && !/error|timed out/i.test(j.remark || "")) return j;
  } catch (e) {
  }
  return null;
}
__name(overpass, "overpass");
var GEO = { q: /^.{1,100}$/s, format: /^(geojson|json)$/, polygon_geojson: /^1$/, polygon_threshold: /^0\.\d{1,5}$/, countrycodes: /^[a-z,]{2,80}$/, limit: /^\d$/, "accept-language": /^[a-z-]{2,5}$/, extratags: /^1$/, viewbox: /^[-\d.,]{7,90}$/, bounded: /^1$/ };
var geoNasta = 0;
async function geo(url, ctx) {
  const ut = new URLSearchParams();
  for (const k in GEO) {
    const v = url.searchParams.get(k);
    if (v !== null && GEO[k].test(v)) ut.set(k, v);
  }
  if (!ut.get("q")) return json({ error: "inget att s\xF6ka p\xE5" }, 400);
  if (!ut.get("format")) ut.set("format", "json");
  const cache = caches.default, key = new Request(`${url.origin}/api/geo?v=2&${ut}`), hit = await cache.match(key);
  if (hit) return hit;
  const vanta = Math.max(0, geoNasta - Date.now());
  if (vanta > 5e3) return json({ error: "m\xE5nga s\xF6ker just nu" }, 429);
  geoNasta = Math.max(Date.now(), geoNasta) + 1100;
  if (vanta) await new Promise((r) => setTimeout(r, vanta));
  try {
    const r = await fetch("https://nominatim.openstreetmap.org/search?" + ut, { headers: { "user-agent": UA, "accept-language": "sv" }, signal: AbortSignal.timeout(1e4) });
    if (!r.ok) return json({ error: "s\xF6kningen svarar inte" }, 502);
    const res = json(await r.text(), 200, "public, max-age=604800");
    ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    return json({ error: "s\xF6kningen svarar inte" }, 502);
  }
}
__name(geo, "geo");
var hinderVila = 0;
async function hinder(url, ctx) {
  const [x, y] = (url.searchParams.get("c") || "").split(",").map(Number);
  if (!Number.isInteger(x) || !Number.isInteger(y) || Math.abs(x) > 720 || Math.abs(y) > 560) return json({ error: "fel ruta" }, 400);
  const cache = caches.default, key = new Request(`${url.origin}/api/hinder?v=1&c=${x},${y}`), hit = await cache.match(key);
  if (hit) return hit;
  if (Date.now() < hinderVila) return json({ error: "osm" }, 502);
  const j = await overpass(fraga([y * 0.15, x * 0.25, (y + 1) * 0.15, (x + 1) * 0.25]), 2e4);
  if (!j) {
    hinderVila = Date.now() + 12e4;
    return json({ error: "osm" }, 502);
  }
  const res = json(urOverpass(j), 200, "public, max-age=1209600");
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}
__name(hinder, "hinder");
var NV = "https://geodata.naturvardsverket.se/naturvardsregistret";
var PER = 38;
var WANT = /Naturreservat|Nationalpark|Djur- och växtskydd|Naturvårdsområde|Kulturreservat/;
async function omraden(url, ctx, b) {
  const cache = caches.default, key = new Request(`${url.origin}/api/skydd-lista?v=1&bbox=${b.join()}`), hit = await cache.match(key);
  if (hit) return hit.json();
  const wfs = `${NV}/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=Naturvardsregistret_WFS:SkyddadeOmraden&outputFormat=GEOJSON&srsName=EPSG:4326&count=500&bbox=${b[1]},${b[0]},${b[3]},${b[2]},EPSG:4326`;
  const r = await fetch(wfs, { signal: AbortSignal.timeout(2e4) });
  if (!r.ok) throw 0;
  const fc = await r.json();
  if (!Array.isArray(fc.features)) throw 0;
  const rnd = /* @__PURE__ */ __name((c) => typeof c[0] === "number" ? [Math.round(c[0] * 1e5) / 1e5, Math.round(c[1] * 1e5) / 1e5] : c.map(rnd), "rnd"), ut = [];
  for (const f of fc.features) {
    const p = f.properties || {};
    if (!WANT.test(p.SKYDDSTYP || "") || !f.geometry || !f.geometry.coordinates) continue;
    if (p.BESLSTATUS && !/G.llande/.test(p.BESLSTATUS)) continue;
    const flip = /* @__PURE__ */ __name((c) => typeof c[0] === "number" ? c[0] > 40 ? [c[1], c[0]] : c : c.map(flip), "flip");
    ut.push({ id: p.NVRID, n: p.NAMN, t: p.SKYDDSTYP, g: { type: f.geometry.type, coordinates: flip(rnd(f.geometry.coordinates)) }, f: [] });
  }
  const vikt = /* @__PURE__ */ __name((o) => /Djur/.test(o.t) ? 0 : /Nationalpark/.test(o.t) ? 1 : 2, "vikt");
  ut.sort((a, c) => vikt(a) - vikt(c) || (a.id > c.id ? 1 : -1));
  ctx.waitUntil(cache.put(key, json(ut, 200, "public, max-age=86400")));
  return ut;
}
__name(omraden, "omraden");
async function skydd(url, ctx) {
  const b0 = (url.searchParams.get("bbox") || "").split(",").map(Number), del = +(url.searchParams.get("del") || 0);
  if (b0.length !== 4 || b0.some(isNaN) || b0[2] - b0[0] > 1.2 || b0[3] - b0[1] > 0.8 || b0[2] <= b0[0] || b0[3] <= b0[1] || !Number.isInteger(del) || del < 0 || del > 12) return json({ error: "fel ruta" }, 400);
  const b = b0.map((v) => Math.round(v * 100) / 100);
  const cache = caches.default, key = new Request(`${url.origin}/api/skydd?v=4&del=${del}&bbox=${b.join()}`), hit = await cache.match(key);
  if (hit) return hit;
  let ut;
  try {
    ut = await omraden(url, ctx, b);
  } catch (e) {
    return json({ error: "nv" }, 502);
  }
  const nu = ut.slice(del * PER, (del + 1) * PER);
  let fel = 0;
  await Promise.all(nu.map(async (o) => {
    try {
      const r = await fetch(`${NV}/rest/v3/omrade/${o.id}/G%C3%A4llande/foreskriftsomraden`, { signal: AbortSignal.timeout(15e3) });
      if (!r.ok && r.status !== 404) throw 0;
      const j = r.ok ? await r.json() : [];
      o.f = (Array.isArray(j) ? j : []).map((x) => ({ typ: x.foreskriftstyp, sub: x.foreskriftssubtyp, fran: x.franDatum, till: x.tillDatum, ha: x.areaHa }));
    } catch (e) {
      o.okand = 2;
      fel++;
    }
  }));
  if (!del) ut.slice(PER).forEach((o) => {
    o.okand = 1;
  });
  const res = json(del ? Object.fromEntries(nu.filter((o) => !o.okand).map((o) => [o.id, o.f])) : ut, 200, `public, max-age=${fel ? 300 : 86400}`);
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}
__name(skydd, "skydd");
async function film(req, env) {
  const r = await env.ASSETS.fetch(new Request(req.url, { method: "GET" })), m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  const type = r.headers.get("content-type") || "";
  if (!r.ok || !/^(video|image)\//.test(type)) return new Response("saknas", { status: 404 });
  const h = { "content-type": type, "accept-ranges": "bytes", "cache-control": "public, max-age=604800" };
  if (!m || !m[1] && !m[2]) return new Response(r.body, { headers: h });
  const buf = await r.arrayBuffer(), n = buf.byteLength, a = m[1] ? +m[1] : Math.max(0, n - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a >= n || a > b) return new Response(null, { status: 416, headers: { "content-range": `bytes */${n}` } });
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { ...h, "content-range": `bytes ${a}-${b}/${n}` } });
}
__name(film, "film");
var RUTA = { h: [0.2, 0.1], p: [0.04, 0.02] };
var overVila = 0;
async function service(url, ctx) {
  const k = url.searchParams.get("k"), [x, y] = (url.searchParams.get("c") || "").split(",").map(Number), R = RUTA[k];
  if (!R || !Number.isInteger(x) || !Number.isInteger(y) || Math.abs(x * R[0]) > 180 || Math.abs(y * R[1]) > 80) return new Response("bad cell", { status: 400 });
  const f = /* @__PURE__ */ __name((v) => +v.toFixed(4), "f"), w = f(x * R[0]), s = f(y * R[1]), e = f(w + R[0]), n = f(s + R[1]);
  const cache = caches.default, key = new Request(`${url.origin}/api/service?v=2&k=${k}&c=${x},${y}`), hit = await cache.match(key);
  if (hit) return hit;
  let rows = null;
  const q = `[out:json][timeout:12][bbox:${s},${w},${n},${e}];` + (k === "p" ? "nwr[amenity=parking];" : '(nwr[amenity=boat_rental];nwr[shop~"^(boat_rental|canoe_hire)$"];nwr[rental~"kayak|canoe|sup|paddle"];nwr[~"^(canoe|kayak|standup_paddleboard)_rental$"~"yes"];nwr[sport~"canoe|kayak"][name];);') + "out center tags 200;";
  if (Date.now() > overVila) {
    const j = await overpass(q, 9e3);
    if (j) rows = j.elements.map((o) => ({ p: o.lat ? [o.lat, o.lon] : o.center && [o.center.lat, o.center.lon], t: o.tags || {} }));
  }
  if (!rows && Date.now() > overVila) overVila = Date.now() + 6e5;
  if (!rows) return new Response('{"error":"osm"}', { status: 502, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  const ut = rows.filter((r) => r.p).map(k === "p" ? parkering : uthyrare).filter(Boolean);
  const res = new Response(JSON.stringify(ut), { headers: { "content-type": "application/json", "cache-control": "public, max-age=604800" } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}
__name(service, "service");

// ../../../tmp/t/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../tmp/t/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-tINwAE/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// ../../../tmp/t/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-tINwAE/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=worker.js.map
