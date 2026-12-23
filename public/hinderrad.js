// Gemensamt för appen, workern och veckans datahämtning: så här ser ett hinder ut, oavsett om det kommer från filen eller direkt från OpenStreetMap.
// En rad = [sort, namn, platsen kodad som linje]. Dammar sparas med hela sin utsträckning, så att en lång damm inte missas.
export const SORT = ['dam', 'weir', 'waterfall', 'lock_gate', 'rapids', 'hydro'];
export const koda = P => { let s = '', a = 0, b = 0; const e = v => { v = v < 0 ? ~(v << 1) : v << 1; while (v >= 32) { s += String.fromCharCode((32 | v & 31) + 63); v >>= 5; } s += String.fromCharCode(v + 63); }; for (const p of P) { const x = Math.round(p[0] * 1e5), y = Math.round(p[1] * 1e5); e(x - a); e(y - b); a = x; b = y; } return s; };
export function sort(t) {
  if (t.power) return /^(plant|generator)$/.test(t.power) && (t['plant:source'] === 'hydro' || t['generator:source'] === 'hydro') ? 5 : -1;
  if (t.waterway === 'dam' || t.man_made === 'dam') return 0; if (t.waterway === 'weir') return 1; if (t.waterway === 'waterfall' || t.natural === 'waterfall') return 2;
  if (t.waterway === 'lock_gate' || (t.lock === 'yes' && t.waterway)) return 3; if (t.waterway === 'rapids' || /^(rapid|hazard)$/.test(t.whitewater || '')) return 4; return -1; }
// förenkla: ungefär 8 meter räcker
function glesa(P) { if (P.length < 3) return P; const k = Math.cos(P[0][0] * Math.PI / 180), keep = new Set([0, P.length - 1]), st = [[0, P.length - 1]];
  if (Math.abs(P[0][0] - P[P.length - 1][0]) + Math.abs(P[0][1] - P[P.length - 1][1]) < 1e-6) { let m = 0, j = 1; P.forEach((p, i) => { const d = Math.hypot(p[0] - P[0][0], (p[1] - P[0][1]) * k); if (d > m) { m = d; j = i; } }); keep.add(j); st.pop(); st.push([0, j], [j, P.length - 1]); }
  while (st.length) { const [a, b] = st.pop(), ax = P[a][1] * k, ay = P[a][0], dx = P[b][1] * k - ax, dy = P[b][0] - ay, l = dx * dx + dy * dy || 1e-18; let m = 0, j = -1; for (let i = a + 1; i < b; i++) { const x = P[i][1] * k - ax, y = P[i][0] - ay, t = Math.max(0, Math.min(1, (x * dx + y * dy) / l)), d = Math.hypot(x - t * dx, y - t * dy); if (d > m) { m = d; j = i; } } if (m > 7e-5) { keep.add(j); st.push([a, j], [j, b]); } }
  return P.filter((_, i) => keep.has(i)); }
// taggar + linjer ([[lat, lon], …], …) → rader
export function rader(t, linjer) { const s = sort(t); if (s < 0) return []; const n = (t['name:sv'] || t.name || '').slice(0, 60); return linjer.filter(l => l.length && l[0][0] != null).map(l => [s, n, koda(glesa(l))]); }
export const VAL = '["waterway"~"^(dam|weir|waterfall|lock_gate|rapids)$"];["lock"="yes"]["waterway"];["whitewater"~"^(rapid|hazard)$"];["power"="plant"]["plant:source"="hydro"];["power"="generator"]["generator:source"="hydro"];["man_made"="dam"]'.split(';');
// fråga till Overpass för en ruta [s, w, n, e]
export const fraga = (b, tid = 25) => `[out:json][timeout:${tid}][bbox:${b.map(v => +v.toFixed(4)).join()}];(${VAL.map(v => 'nwr' + v + ';').join('')});out tags geom;`;
export function urOverpass(j) { const ut = []; for (const e of j.elements || []) { const pt = g => g.map(q => q && [q.lat, q.lon]).filter(Boolean), l = e.lat != null ? [[[e.lat, e.lon]]] : e.geometry ? [pt(e.geometry)] : (e.members || []).filter(m => m.geometry && m.role !== 'inner').map(m => pt(m.geometry)); ut.push(...rader(e.tags || {}, l)); } return ut; }
