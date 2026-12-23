// Lägger en rutt i vattnet: hittar vägen mellan punkterna över sjöar, sund, kanaler och åar i kartplattorna.
// vattna(P, hamta, undvik) → {pts, ok}. hamta(x,y) ger en z14-platta {polys, lines, sma} med koordinater 0–1.
// undvik(w,s,e,n) ger områden (GeoJSON-geometrier) som linjen ska gå runt, till exempel fågelskydd.
window.Vattna = (() => {
  const N14 = 16384, X = lon => (lon + 180) / 360 * N14, Y = lat => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * N14; };
  const LON = x => x / N14 * 360 - 180, LAT = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / N14))) * 180 / Math.PI;
  const S = 144;   // bildpunkter per platta, ungefär 9 meter i Sverige
  // en delsträcka mellan två punkter
  async function ben(a, b, hamta, marg, undvik) {
    const ax = X(a[1]), ay = Y(a[0]), bx = X(b[1]), by = Y(b[0]), x0 = Math.floor(Math.min(ax, bx) - marg), x1 = Math.floor(Math.max(ax, bx) + marg), y0 = Math.floor(Math.min(ay, by) - marg), y1 = Math.floor(Math.max(ay, by) + marg);
    const nx = x1 - x0 + 1, ny = y1 - y0 + 1; if (nx * ny > 110) return null;
    const W = nx * S, H = ny * S, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
    const l = []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) l.push([x, y]); const T = [];
    for (let i = 0; i < l.length; i += 10) T.push(...await Promise.all(l.slice(i, i + 10).map(async ([x, y]) => [x, y, await hamta(x, y)])));
    if (T.filter(t => !t[2]).length > T.length * .1) return null;
    const rita = (t, f) => { g.save(); g.translate((t[0] - x0) * S, (t[1] - y0) * S); g.beginPath(); g.rect(-1, -1, S + 2, S + 2); g.clip(); f(t[2]); g.restore(); };
    const bana = r => r.forEach((q, i) => i ? g.lineTo(q[0] * S, q[1] * S) : g.moveTo(q[0] * S, q[1] * S));
    g.lineCap = g.lineJoin = 'round';
    // rött: bäckar, grönt: åar och kanaler ritade som linjer, blått: vattenytor
    for (const t of T) if (t[2]) rita(t, d => { d.lines.forEach((r, i) => { g.beginPath(); bana(r); g.strokeStyle = d.sma && d.sma[i] ? '#f00' : '#0f0'; g.lineWidth = 1.8; g.stroke(); }); });
    for (const t of T) if (t[2]) rita(t, d => { g.fillStyle = '#00f'; for (const p of d.polys) { g.beginPath(); for (const r of p) { bana(r); g.closePath(); } g.fill('evenodd'); } });
    const D = g.getImageData(0, 0, W, H).data, n = W * H, typ = new Uint8Array(n), land = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const q = i * 4; typ[i] = D[q + 3] < 90 ? 0 : D[q + 2] > 110 ? 1 : D[q + 1] > 90 ? 2 : 3; }
    // avstånd till land (i steg), så att linjen håller sig en bit ut
    const MAX = 7; land.fill(MAX); for (let i = 0; i < n; i++) if (typ[i] !== 1) land[i] = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; land[i] = Math.min(land[i], land[i - 1] + 1, land[i - W] + 1); }
    for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; land[i] = Math.min(land[i], land[i + 1] + 1, land[i + W] + 1); }
    const kost = new Float32Array(n); for (let i = 0; i < n; i++) kost[i] = !typ[i] ? 0 : typ[i] === 3 ? 14 : typ[i] === 2 ? 2.2 : land[i] >= MAX ? 1 : 1 + (MAX - land[i]) * .16;
    // fågel- och sälskydd: linjen får bara gå där om det inte finns någon annan väg
    const forb = new Uint8Array(n); if (undvik) { const G = await undvik(LON(x0), LAT(y1 + 1), LON(x1 + 1), LAT(y0)).catch(() => []); if (G.length) { g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 5; for (const o of G) for (const P of o.type === 'Polygon' ? [o.coordinates] : o.coordinates) { g.beginPath(); for (const r of P) { r.forEach((q, i) => { const u = (X(q[0]) - x0) * S, v = (Y(q[1]) - y0) * S; i ? g.lineTo(u, v) : g.moveTo(u, v); }); g.closePath(); } g.fill('evenodd'); g.stroke(); }
      const D2 = g.getImageData(0, 0, W, H).data; for (let i = 0; i < n; i++) if (D2[i * 4 + 3] > 90) { forb[i] = 1; if (kost[i]) kost[i] += 40; } } }
    const cell = (x, y) => [(x - x0) * S, (y - y0) * S], [sx, sy] = cell(ax, ay), [ex, ey] = cell(bx, by);
    const narmast = (px, py, R) => { let bi = -1, bd = 1e9; for (let y = Math.max(1, Math.floor(py - R)); y <= Math.min(H - 2, py + R); y++) for (let x = Math.max(1, Math.floor(px - R)); x <= Math.min(W - 2, px + R); x++) { const i = y * W + x; if (!typ[i]) continue; const d = Math.hypot(x + .5 - px, y + .5 - py) + (typ[i] === 3 ? 12 : typ[i] === 2 ? 3 : 0); if (d < bd) { bd = d; bi = i; } } return bi; };
    const s = narmast(sx, sy, 40), e = narmast(ex, ey, 40); if (s < 0 || e < 0) return null;
    // A* med binär hög
    const G = new Float32Array(n).fill(Infinity), fr = new Int32Array(n).fill(-1), exx = e % W, eyy = (e / W) | 0, h = i => Math.hypot(i % W - exx, ((i / W) | 0) - eyy);
    let hi = [s], hf = [h(s)]; G[s] = 0; const klar = new Uint8Array(n), nb = [[1, 1], [-1, 1], [W, 1], [-W, 1], [W + 1, 1.414], [W - 1, 1.414], [-W + 1, 1.414], [-W - 1, 1.414]];
    const in_ = (i, f) => { let k = hi.length; hi.push(i); hf.push(f); while (k) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hi[k] = hi[p]; hf[k] = hf[p]; k = p; } hi[k] = i; hf[k] = f; };
    const ut = () => { const r = hi[0], i = hi.pop(), f = hf.pop(), m = hi.length; if (m) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= m) break; if (c + 1 < m && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hi[k] = hi[c]; hf[k] = hf[c]; k = c; } hi[k] = i; hf[k] = f; } return r; };
    while (hi.length) { const i = ut(); if (klar[i]) continue; klar[i] = 1; if (i === e) break; const x = i % W, y = (i / W) | 0; if (x < 1 || y < 1 || x > W - 2 || y > H - 2) continue;
      for (const [o, l2] of nb) { const j = i + o; if (!typ[j] || klar[j]) continue; const v = G[i] + l2 * (kost[i] + kost[j]) / 2; if (v < G[j]) { G[j] = v; fr[j] = i; in_(j, v + h(j)); } } }
    if (fr[e] < 0 && s !== e) return null;
    const V = []; for (let i = e; i >= 0; i = fr[i]) V.push(i); V.reverse();
    // räta ut: hoppa över punkter så länge det är fritt vatten mellan dem och linjen inte går närmare land än vägen gjorde
    const fritt = (p, q) => { const x = V[p] % W, y = (V[p] / W) | 0, u = V[q] % W, v = (V[q] / W) | 0, m = Math.ceil(Math.hypot(u - x, v - y) * 2); let lag = 99; for (let k = p; k <= q; k++) lag = Math.min(lag, land[V[k]]); if (lag > 3) lag = 3;
      for (let k = 0; k <= m; k++) { const i = Math.round(y + (v - y) * k / m) * W + Math.round(x + (u - x) * k / m); if (!typ[i] || land[i] < lag || (forb[i] && !(forb[V[p]] && forb[V[q]])) || (typ[i] === 3 && typ[V[p]] !== 3 && typ[V[q]] !== 3)) return false; } return true; };
    const U = [0]; let k = 0; while (k < V.length - 1) { let t = k + 1, steg = 1; while (t + steg < V.length && fritt(k, t + steg)) { t += steg; steg *= 2; } while (steg > 1) { steg >>= 1; if (t + steg < V.length && fritt(k, t + steg)) t += steg; } U.push(t); k = t; }
    return U.map(q => { const i = V[q]; return [LAT(y0 + (((i / W) | 0) + .5) / S), LON(x0 + (i % W + .5) / S)]; });
  }
  async function vattna(P, hamta, undvik) { const ut = []; let ok = true;
    for (let i = 1; i < P.length; i++) { let b = null; for (const m of [.35, 1.2, 3]) { b = await ben(P[i - 1], P[i], hamta, m, undvik).catch(() => null); if (b) break; }
      if (!b) { ok = false; b = [P[i - 1], P[i]]; } for (const q of b) { const f = ut[ut.length - 1]; if (!f || Math.abs(f[0] - q[0]) > 2e-5 || Math.abs(f[1] - q[1]) > 4e-5) ut.push(q); } }
    return { pts: ut.map(q => [+q[0].toFixed(5), +q[1].toFixed(5)]), ok }; }
  return { vattna };
})();
