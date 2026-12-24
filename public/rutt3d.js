// Linjen som båten följer i 3D. Den ska ligga på rutten man har ritat: raka sträckor är raka, och bara hörnen rundas lite.
// En mjuk kurva genom glesa punkter buktar annars ut långt från rutten och kan hamna på land.

// mjuk kurva mellan b och c, med grannarna a och d (Catmull-Rom, centripetal, samma som i three.js)
export function kurva(a, b, c, d, t) {
  const l = (p, q) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])); let r = l(a, b), s = l(b, c), u = l(c, d); if (s < 1e-4) s = 1; if (r < 1e-4) r = s; if (u < 1e-4) u = s;
  return [0, 1].map(i => { const m = ((b[i] - a[i]) / r - (c[i] - a[i]) / (r + s) + (c[i] - b[i]) / s) * s, n = ((c[i] - b[i]) / s - (d[i] - b[i]) / (s + u) + (d[i] - c[i]) / u) * s; return b[i] + m * t + (-3 * b[i] + 3 * c[i] - 2 * m - n) * t * t + (2 * b[i] - 2 * c[i] + m + n) * t * t * t; });
}
// P = ruttens punkter [[x,z]…] i meter. vatten(x,z) = 0–1, hur mycket vatten det är där (får utelämnas).
// Ger punkterna som kurvan ska dras genom: hörnen, en punkt på var sida om varje hörn och punkter längs de raka sträckorna.
export function ruttPunkter(P, vatten) {
  const p = P.filter((q, i) => !i || Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) > .5), n = p.length; if (n < 2) return P.map(q => [...q]);
  const L = [], e = []; for (let i = 1; i < n; i++) { const x = p[i][0] - p[i - 1][0], z = p[i][1] - p[i - 1][1], l = Math.hypot(x, z); L.push(l); e.push([x / l, z / l]); }
  // hur långt från hörnet rundningen börjar: kortare ju tvärare hörnet är, så att kurvan aldrig går mer än några meter utanför rutten
  const tvar = i => { const c = Math.max(-1, Math.min(1, e[i - 1][0] * e[i][0] + e[i - 1][1] * e[i][1])); return Math.sqrt((1 - c) / Math.max(1e-6, 1 + c)); };
  // punkter som ligger tätt behöver inga extra stöd, där följer kurvan ändå rutten
  const tat = i => Math.max(L[i - 1], L[i]) < 40 && .15 * Math.max(L[i - 1], L[i]) * tvar(i) < .6;
  const D = p.map((_, i) => i && i < n - 1 && !tat(i) ? Math.max(1, Math.min(90, .45 * L[i - 1], .45 * L[i], 33 / Math.max(.01, tvar(i)))) : 0);
  const bygg = () => { const ut = [], horn = []; for (let i = 0; i < n; i++) {
    if (i) { const l = L[i - 1], fr = D[i - 1], ti = l - D[i], k = Math.max(1, Math.ceil((ti - fr) / 120)); for (let j = 0; j <= k; j++) { if (!j && !fr || j === k && !D[i]) continue; const s = fr + (ti - fr) * j / k; ut.push([p[i - 1][0] + e[i - 1][0] * s, p[i - 1][1] + e[i - 1][1] * s]); horn.push(-1); } }
    ut.push([...p[i]]); horn.push(i); } return { ut, horn }; };
  let B = bygg(); if (!vatten) return B.ut;
  // hamnar en rundning på land där rutten själv ligger i vatten görs den snävare
  for (let v = 0; v < 7; v++) { const { ut, horn } = B, m = ut.length, fel = new Set();
    for (let k = 0; k < m - 1; k++) { const h = horn[k] > 0 ? horn[k] : horn[k + 1]; if (h < 1 || h > n - 2 || D[h] <= 1.5) continue; const a = ut[Math.max(0, k - 1)], b = ut[k], c = ut[k + 1], d = ut[Math.min(m - 1, k + 2)], s = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
      for (let i = 1; i < s; i++) { const t = i / s, q = kurva(a, b, c, d, t); if (vatten(...q) < .5 && vatten(b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t) >= .5) { fel.add(h); break; } } }
    if (!fel.size) break; for (const h of fel) D[h] = Math.max(1, D[h] * .5); B = bygg(); }
  return B.ut;
}
