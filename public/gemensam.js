// Det som planeraren, 3D-läget och hinderkollen delar på: avstånd, dagsetapper, rimliga inställningar, regler per land och läsning av kartplattor.
window.Flyt = (() => {
  // ---------- avstånd ----------
  const R = 6371, rad = d => d * Math.PI / 180;
  const hav = (a, b) => { const dLa = rad(b[0] - a[0]), dLo = rad(b[1] - a[1]), h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const cum = P => { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + hav(P[i - 1], P[i])); return c; };
  // punkten på avståndet d längs rutten
  const at = (P, C, d) => { if (d <= 0) return P[0]; const n = C.length - 1; if (d >= C[n]) return P[n]; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (C[m] < d) a = m; else b = m; } const t = (d - C[a]) / (C[b] - C[a] || 1); return [P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t]; };
  // närmaste stället på rutten: km in i turen och avståndet dit i km. fran/till begränsar sökningen till en del av rutten.
  function narmast(P, C, p, fran = 0, till = Infinity) {
    const kx = 111.32 * Math.cos(rad(p[0])), ky = 111.2; let best = 1e9, km = 0;
    for (let i = 1; i < P.length; i++) { if (C[i] < fran || C[i - 1] > till) continue; const ax = (P[i - 1][1] - p[1]) * kx, ay = (P[i - 1][0] - p[0]) * ky, dx = (P[i][1] - P[i - 1][1]) * kx, dy = (P[i][0] - P[i - 1][0]) * ky, l = dx * dx + dy * dy, L = C[i] - C[i - 1];
      const t0 = L ? Math.max(0, (fran - C[i - 1]) / L) : 0, t1 = L ? Math.min(1, (till - C[i - 1]) / L) : 1, t = Math.max(t0, Math.min(t1, l ? -(ax * dx + ay * dy) / l : 0)), d = Math.hypot(ax + t * dx, ay + t * dy);
      if (d < best) { best = d; km = C[i - 1] + L * t; } }
    return { km, off: best }; }
  const avkoda = (s, f = 1e5) => { const P = []; let i = 0, a = 0, b = 0; const t = () => { let r = 0, k = 0, c; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << k; k += 5; } while (c >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { a += t(); b += t(); P.push([a / f, b / f]); } return P; };

  // ---------- inställningar: håll allt inom rimliga gränser ----------
  // En konstig siffra, i en delad länk eller i fältet, får aldrig kunna låsa appen.
  const GRANS = { speed: [1, 12, 5.5], current: [-6, 8, 0], hours: [1, 14, 5], extra: [0, 10, 1.5] };
  const tal = (v, id) => { const [a, b, std] = GRANS[id], n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : std; };
  const klocka = v => { const m = /^\s*(\d{1,2})(?:[:.](\d{1,2}))?/.exec(String(v == null ? '' : v)); if (!m) return null; const h = +m[1], min = +(m[2] || 0); return h < 24 && min < 60 ? h + min / 60 : null; };
  const datum = v => { if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return ''; const d = new Date(v + 'T12:00Z'); return isNaN(d) || d.toISOString().slice(0, 10) !== v || v < '1990' || v > '2100' ? '' : v; };
  const MAXDAGAR = 60;

  // ---------- dagsetapper ----------
  // nattlager = [{i, km}] i ordning längs rutten. Ger [[från, till, vilket läger eller -1]].
  // Utan läger delas rutten efter hur långt ni hinner på en dag. Sista dagen får bli 15 procent längre, så att ingen dag blir några hundra meter.
  function etapper(tot, dagKm, lager) {
    const ut = []; if (!(tot > 0)) return ut;
    if (lager && lager.length) { let a = 0; for (const n of lager) if (n.km - a > .05 && tot - n.km > .05) { ut.push([a, n.km, n.i]); a = n.km; } ut.push([a, tot, -1]); return ut; }
    const d = Math.max(dagKm, tot / MAXDAGAR), n = Math.max(1, Math.ceil(tot / d - .15 - 1e-9)); for (let k = 0; k < n; k++) ut.push([k * d, k === n - 1 ? tot : (k + 1) * d, -1]); return ut; }
  // Pauser: hela "extra tid per dag" en full paddeldag, i proportion till hur lång dagen är.
  const paus = (t, timmar, extra) => extra * Math.min(1, t / timmar);
  // Läger i ordning längs rutten. Är rutten en tur ut och tillbaka på samma vatten ligger samma ställe på två km-tal: läger tas då i den ordning de lades.
  // hem = lägret ska räknas på hemvägen
  function lagerKm(P, C, nights, hem) {
    const tot = C[C.length - 1] || 0;
    return nights.map((p, i) => { const forst = narmast(P, C, p); let v = forst;
      if (hem && hem[i]) { // sista gången rutten passerar lika nära
        let s = null; for (let k = P.length - 1; k > 0 && !s; k--) { const q = narmast(P, C, p, C[k - 1], C[k]); if (q.off <= forst.off + .05 && q.km > forst.km + .3) { s = q; for (let j = k - 1; j > 0; j--) { const r = narmast(P, C, p, C[j - 1], C[j]); if (r.km > forst.km + .3 && r.off < s.off && s.km - r.km < 1) s = r; else if (s.km - C[j - 1] > 1) break; } } } if (s) v = s; }
      return { i, km: v.km, off: v.off }; }).filter(n => n.km > .05 && n.km < tot - .05).sort((a, b) => a.km - b.km); }
  // passerar rutten samma ställe en gång till, längre fram?
  function tvaGanger(P, C, p) { const a = narmast(P, C, p); if (a.off > .4) return false; for (let k = P.length - 1; k > 0; k--) { if (C[k] < a.km + 1) break; if (narmast(P, C, p, Math.max(C[k - 1], a.km + 1), C[k]).off <= a.off + .05) return true; } return false; }

  // ---------- text ----------
  const fmtH = h => { const m = Math.max(0, Math.round(h * 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') + ' min' : ''); };
  const antal = (n, en, fler) => n + ' ' + (n === 1 ? en : fler);

  // ---------- vilket land, vilken tid och vad som gäller för tält ----------
  // fri: 1 = tälta en natt med hänsyn, .5 = bara på vissa platser, 0 = förbjudet eller kräver lov
  const LAND = {
    Sverige: [1, 'Europe/Stockholm', 'Allemansrätten: en natt, utom synhåll från hus.'],
    Norge: [1, 'Europe/Oslo', 'Allemansrätt som hemma. Håll minst 150 meter till hus och stugor.'],
    Finland: [1, 'Europe/Helsinki', 'Allemansrätt ungefär som hemma, men bara på märkta platser i nationalparker.'],
    'Åland': [0, 'Europe/Mariehamn', 'Här krävs markägarens lov för att tälta. Allemansrätten är snävare än i resten av Finland.'],
    Danmark: [.5, 'Europe/Copenhagen', 'Ingen fri tältning som hemma. Sov på shelterplats, tältplats eller i de skogar där det är tillåtet.'],
    Estland: [.5, 'Europe/Tallinn', 'Tälta på märkta platser, inte fritt i nationalpark eller på privat mark.'],
    Lettland: [.5, 'Europe/Riga', 'Tälta på märkta platser, inte fritt i nationalpark eller på privat mark.'],
    Litauen: [.5, 'Europe/Vilnius', 'Tälta på märkta platser, inte fritt i nationalpark eller på privat mark.'],
    Polen: [.5, 'Europe/Warsaw', 'Tälta på camping eller i skogarnas utpekade områden.'],
    Tyskland: [0, 'Europe/Berlin', 'Fri tältning är för det mesta förbjuden. Boka camping eller kanotplats.'],
    'Nederländerna': [0, 'Europe/Amsterdam', 'Fri tältning är förbjuden. Boka camping.'],
    Storbritannien: [0, 'Europe/London', 'I England och Wales krävs markägarens lov. Skottland tillåter tält på de flesta marker.'],
    Frankrike: [0, 'Europe/Paris', 'Fri tältning är för det mesta förbjuden. Boka camping.'],
    Kroatien: [0, 'Europe/Zagreb', 'Fri tältning är förbjuden. Boka camping.'],
    Slovenien: [0, 'Europe/Ljubljana', 'Fri tältning är förbjuden. Boka camping.'],
    Skottland: [1, 'Europe/London', 'Tält är tillåtet på de flesta marker. Håll avstånd till hus och lämna inga spår.']
  };
  const TIDZON = { Irland: 'Europe/Dublin', Belgien: 'Europe/Brussels', Luxemburg: 'Europe/Luxembourg', Schweiz: 'Europe/Zurich', 'Österrike': 'Europe/Vienna', Tjeckien: 'Europe/Prague', Slovakien: 'Europe/Bratislava', Ungern: 'Europe/Budapest', Italien: 'Europe/Rome', Spanien: 'Europe/Madrid', Portugal: 'Europe/Lisbon', Belarus: 'Europe/Minsk', Ukraina: 'Europe/Kyiv', Ryssland: 'Europe/Moscow', Serbien: 'Europe/Belgrade', 'Bosnien och Hercegovina': 'Europe/Sarajevo', Montenegro: 'Europe/Podgorica', Island: 'Atlantic/Reykjavik' };
  let lander = null, lbusy = null;
  const laddaLander = () => lander ? Promise.resolve(lander) : lbusy = lbusy || fetch('/data/lander.json').then(r => r.json()).then(j => { const ut = []; for (const n in j) for (const s of j[n]) { const P = avkoda(s, 100); let w = 1e9, e = -1e9, a = 1e9, b = -1e9; for (const [x, y] of P) { w = Math.min(w, x); e = Math.max(e, x); a = Math.min(a, y); b = Math.max(b, y); } ut.push({ n, P, w, e, s: a, b }); } return lander = ut; }).catch(e => { console.warn('Länder kunde inte läsas', e); lbusy = null; return null; });
  const iRing = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  // landets namn för en punkt, eller null om länderna inte är lästa eller punkten ligger långt ute till havs
  function land(p) { if (!lander) return null; const [y, x] = p, k = Math.cos(rad(y)); let namn = null, bd = .6;
    for (const L of lander) if (x >= L.w && x <= L.e && y >= L.s && y <= L.b && iRing(L.P, x, y)) { namn = L.n; break; }
    if (!namn) for (const L of lander) { if (x < L.w - 1.5 || x > L.e + 1.5 || y < L.s - .7 || y > L.b + .7) continue; for (let i = 1; i < L.P.length; i++) { const ax = (L.P[i - 1][0] - x) * k, ay = L.P[i - 1][1] - y, dx = (L.P[i][0] - L.P[i - 1][0]) * k, dy = L.P[i][1] - L.P[i - 1][1], t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + t * dx, ay + t * dy); if (d < bd) { bd = d; namn = L.n; } } }
    if (namn === 'Storbritannien' && (x < -3.05 ? y > 54.62 : y > 54.99 + (x + 3.05) * .8) && !(x < -5.3 && y < 55.35)) return 'Skottland';
    return namn; }
  const tidzon = p => { const n = p && land(p); return n ? (LAND[n] && LAND[n][1]) || TIDZON[n] : undefined; };
  const talt = p => { const n = land(p); if (!n) return null; const L = LAND[n]; return { land: n, fri: L ? L[0] : 0, txt: L ? L[2] : 'Räkna med att fri tältning inte är tillåten. Boka camping eller fråga på plats.' }; };
  const TALT = Object.fromEntries(Object.entries(LAND).filter(([n]) => !/Sverige|Skottland|Åland/.test(n)).map(([n, v]) => [n, v[2]]));

  // ---------- kartplattor (OpenFreeMap, OpenStreetMap-data) ----------
  // Biblioteket ligger i appen och plattadressen har en reserv, så att allt går att läsa utan nät.
  const F = { VT: null, TILEURL: null }; let vtBusy = null, vtTry = 0;
  const utanNat = () => /planet\/offline\//.test(F.TILEURL || '');
  function vt() { if (F.VT && F.TILEURL && !(utanNat() && navigator.onLine && Date.now() - vtTry > 10000)) return Promise.resolve(); return vtBusy = vtBusy || (async () => { vtTry = Date.now(); if (!F.VT) F.VT = await import('/lib/vt.js');
    try { F.TILEURL = (await (await fetch('https://tiles.openfreemap.org/planet')).json()).tiles[0]; } catch (e) { F.TILEURL = 'https://tiles.openfreemap.org/planet/offline/{z}/{x}/{y}.pbf'; } })().finally(() => { vtBusy = null; }); }
  const plattUrl = (z, x, y) => F.TILEURL.replace('{z}', z).replace('{x}', x).replace('{y}', y);
  const N14 = 16384, t14x = lon => (lon + 180) / 360 * N14, t14y = lat => { const r = rad(lat); return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * N14; };
  const mDist = (a, b) => { const k = Math.cos((a[0] + b[0]) / 2 * Math.PI / 180); return Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * k); };

  // ---------- hus i närheten ----------
  const HUS_ZON = 100, HUS_MIN = 25, husCache = new Map();
  function husTile(x, y) { const k = x + '/' + y; if (husCache.has(k)) return husCache.get(k);
    const pr = (async () => { await vt(); const r = await fetch(plattUrl(14, x, y)); if (!r.ok && (r.status !== 404 || utanNat())) throw new Error('hus ' + r.status); if (!r.ok) return [];
      const Lb = new F.VT.VectorTile(new F.VT.Pbf(await r.arrayBuffer())).layers.building; if (!Lb) return []; const out = [], E = Lb.extent;
      const ll = p => { const lon = (x + p.x / E) / N14 * 360 - 180, nn = Math.PI - 2 * Math.PI * (y + p.y / E) / N14; return [180 / Math.PI * Math.atan(Math.sinh(nn)), lon]; };
      for (let i = 0; i < Lb.length; i++) { const f = Lb.feature(i); if (f.type !== 3) continue; const g = f.loadGeometry()[0]; if (!g || g.length < 3) continue;
        let A = 0, cx = 0, cy = 0; for (let j = 0; j < g.length; j++) { const a = g[j], b = g[(j + 1) % g.length], c = a.x * b.y - b.x * a.y; A += c; cx += (a.x + b.x) * c; cy += (a.y + b.y) * c; }
        if (Math.abs(A) < 1e-6) continue; cx /= 3 * A; cy /= 3 * A; const c = ll({ x: cx, y: cy }), m = 40075016 * Math.cos(rad(c[0])) / N14 / E;
        out.push({ c, a: Math.abs(A) / 2 * m * m, ring: g.map(ll) }); }
      return out; })().catch(() => { husCache.delete(k); return Object.assign([], { fail: true }); });
    husCache.set(k, pr); return pr; }
  async function husNear(lat, lon, r) { const dl = r / 111320, dlo = r / (111320 * Math.cos(rad(lat))), ks = new Set(), out = [];
    for (const la of [lat - dl, lat, lat + dl]) for (const lo of [lon - dlo, lon, lon + dlo]) ks.add(Math.floor(t14x(lo)) + '/' + Math.floor(t14y(la)));
    for (const L of await Promise.all([...ks].map(k => husTile(...k.split('/').map(Number))))) { out.push(...L); if (L.fail) out.fail = true; } return out; }
  // lägerkoll: avstånd till närmaste hus (ungefär från väggen). Norge har en egen gräns på 150 meter.
  const husRes = new Map(), pk = p => p[0].toFixed(5) + ',' + p[1].toFixed(5);
  async function husCheck(p) { const k = pk(p); if (husRes.has(k)) return husRes.get(k); await laddaLander();
    const near = await husNear(p[0], p[1], 320), zon = land(p) === 'Norge' ? 150 : HUS_ZON; let d = 1e9, n = 0;
    for (const h of near) { if (h.a < HUS_MIN) continue; const dd = Math.max(0, mDist(p, h.c) - Math.sqrt(h.a) / 2); if (dd < d) d = dd; if (dd < 200) n++; }
    const r = { d, n, zon, st: d < zon ? 'r' : near.fail ? 'u' : d < 200 ? 'y' : 'g' }; husRes.set(k, r); if (near.fail) setTimeout(() => husRes.delete(k), 20000); return r; }

  // ---------- skyddad natur (Naturvårdsverket, via workern) ----------
  const skyddCache = new Map();
  const skyddUrl = (kx, ky, del) => `/api/skydd?bbox=${(kx * .25).toFixed(2)},${(ky * .15).toFixed(2)},${((kx + 1) * .25).toFixed(2)},${((ky + 1) * .15).toFixed(2)}${del ? '&del=' + del : ''}`;
  // Finns det fler områden än servern hinner slå upp på en gång är resten märkta med okand, och hämtas i omgångar.
  async function skyddHamta(kx, ky, hamta = fetch) { const las = async del => { const r = await hamta(skyddUrl(kx, ky, del)); if (!r.ok) throw 0; const j = await r.json(); if (!Array.isArray(j) && del === 0) throw 0; return j; };
    const A = await las(0); for (let del = 1; del < 8 && A.some(o => o.okand === 1); del++) { let f = null; try { f = await las(del); } catch (e) { break; } if (!f || Array.isArray(f)) break; for (const o of A) if (f[o.id]) { o.f = f[o.id]; delete o.okand; } if (!Object.keys(f).length) break; }
    return A; }
  function skyddArea(lat, lon) { const kx = Math.floor(lon / .25), ky = Math.floor(lat / .15), k = kx + '/' + ky; if (skyddCache.has(k)) return skyddCache.get(k);
    const pr = (async () => { await laddaLander(); // registret gäller bara Sverige
      if (lander && ![[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]].some(([a, b]) => land([(ky + b) * .15, (kx + a) * .25]) === 'Sverige')) return Object.assign([], { utland: true });
      const A = await skyddHamta(kx, ky); if (A.some(o => o.okand)) setTimeout(() => skyddCache.delete(k), 60000); return A; })().catch(() => { setTimeout(() => skyddCache.delete(k), 15000); return Object.assign([], { fail: true }); });
    skyddCache.set(k, pr); return pr; }
  const lador = new WeakMap();   // ram runt varje område, så att punkter långt utanför sållas direkt
  const lada = g => { let b = lador.get(g); if (!b) { b = [1e9, 1e9, -1e9, -1e9]; for (const P of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) for (const [x, y] of P[0] || []) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } lador.set(g, b); } return b; };
  function inGeom(g, lon, lat) { const b = lada(g); if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) return false; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; for (const P of polys) { if (P[0] && iRing(P[0], lon, lat) && !P.slice(1).some(h => iRing(h, lon, lat))) return true; } return false; }
  function nearGeom(g, lon, lat, m) { const k = Math.cos(rad(lat)); for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2; if (inGeom(g, lon + Math.cos(t) * m / (111320 * k), lat + Math.sin(t) * m / 111320)) return true; } return false; }
  // gäller förbudet ett visst datum? perioder skrivs som "1/4" till "31/7". null = beror på datumet
  function banOn(f, date) { if (!f.fran || !f.till) return true; if (!date) return null; const [d1, m1] = f.fran.split('/').map(Number), [d2, m2] = f.till.split('/').map(Number), v = (date.getMonth() + 1) * 100 + date.getDate(), a = m1 * 100 + d1, b = m2 * 100 + d2; return a <= b ? v >= a && v <= b : v >= a || v <= b; }
  const forbud = o => (o.f || []).filter(f => /Tilltr/.test(f.typ || ''));
  // alla förbud vägs in: gäller något av dem är det det som räknas
  const lage = (bans, date) => { const a = bans.map(f => banOn(f, date)); return a.some(x => x === true) ? true : a.some(x => x === null) ? null : false; };
  // Regler som inte ligger i registrets data men som märks för paddlare. Källa: parkens egen broschyr.
  const EXTRA = { 2000932: { fran: '1/1', till: '31/7', txt: 'I nationalparken är det förbjudet att gå iland på eller närma sig skyltade öar och vatten 1 januari–31 juli. Håll 100 meter till dem. Tälta bara på anvisade platser.' } };
  const djur = o => /Djur/.test(o.t);
  async function skyddKoll(p, date) { const A = await skyddArea(p[0], p[1]), hits = [];
    for (const o of A) { const inside = inGeom(o.g, p[1], p[0]), bans = forbud(o); if (!inside && !((bans.length || (o.okand && djur(o))) && nearGeom(o.g, p[1], p[0], 60))) continue; hits.push({ o, inside, bans, act: bans.length ? lage(bans, date) : false, extra: EXTRA[o.id] }); }
    let st = 'g'; for (const h of hits) { if (h.bans.length && h.act !== false && (h.inside || djur(h.o))) st = 'r'; else if (st !== 'r') st = 'y'; }
    if (A.fail && st === 'g') st = 'u'; return { hits, st, date, fail: !!A.fail }; }

  return Object.assign(F, { hav, cum, at, narmast, avkoda, tal, klocka, datum, MAXDAGAR, etapper, paus, lagerKm, tvaGanger, fmtH, antal, laddaLander, land, tidzon, talt, TALT, vt, utanNat, plattUrl, glomNat: () => { vtTry = 0; }, t14x, t14y, mDist, HUS_ZON, HUS_MIN, husTile, husNear, husCheck, husRes, pk, skyddUrl, skyddHamta, skyddArea, inGeom, nearGeom, iRing, banOn, forbud, lage, djur, EXTRA, skyddKoll });
})();
