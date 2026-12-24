// Gör formerna för vattnen i menyn Hitta vatten (public/data/vatten), så att appen inte behöver fråga någon söktjänst när man väljer ett vatten.
// Körs bara när listan WATERS i index.html ändras. Kommer ur Geofabriks färdiga landsfil (OpenStreetMap):
//   node scripts/vatten.mjs --filter > filter.txt
//   osmium tags-filter -e filter.txt -o v.osm.pbf sweden-latest.osm.pbf
//   osmium export -a type,id -f geojsonseq -o v.geojsonseq v.osm.pbf && osmium cat -t relation -f opl -o v.opl v.osm.pbf
//   node scripts/vatten.mjs v.geojsonseq v.opl
import { createReadStream, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createInterface } from 'node:readline';
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), a = html.indexOf('const WATERS = ['), WATERS = new Function('return ' + html.slice(html.indexOf('[', a), html.indexOf('\n];', a) + 2))();
const ALIAS = { 'Helgeån': ['Helge å', 'Helgeån', 'Helge Å'], 'Dalslands kanal': ['Dalslands kanal', 'Dalslands Kanal'] }, namn = q => ALIAS[q] || [q];   // stavningen i kartan
const MED = { 'Halen': ['Raslången'] };   // fler sjöar som hör till samma rad i listan
const Q = [...new Set(WATERS.map(w => w.q).filter(Boolean))];
if (process.argv[2] === '--filter') { console.log([...Q.flatMap(namn), ...Object.values(MED).flat()].map(n => 'nwr/name=' + n).join('\n')); process.exit(0); }
const UT = new URL('../public/data/vatten/', import.meta.url).pathname, slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');
const km = (p, q) => { const k = Math.PI / 180; return 6371 * Math.hypot((q[0] - p[0]) * k * Math.cos((p[1] + q[1]) / 2 * k), (q[1] - p[1]) * k); };   // punkter som [lon, lat]
const yta = r => { let s = 0; for (let i = 1; i < r.length; i++) s += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return Math.abs(s) / 2 * 111.32 * 110.57 * Math.cos(r[0][1] * Math.PI / 180); };
const inne = (r, p) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
// glesa ut en linje (Douglas–Peucker), tol i km
function glesa(L, tol) { const k = Math.cos(L[0][1] * Math.PI / 180) * 111.32, P = L.map(p => [p[0] * k, p[1] * 110.57]), kvar = new Uint8Array(L.length); kvar[0] = kvar[L.length - 1] = 1; const st = [[0, L.length - 1]];
  while (st.length) { const [i, j] = st.pop(); let m = 0, b = -1; const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], l = Math.hypot(dx, dy); for (let q = i + 1; q < j; q++) { const d = l < 1e-9 ? Math.hypot(P[q][0] - P[i][0], P[q][1] - P[i][1]) : Math.abs((P[q][0] - P[i][0]) * dy - (P[q][1] - P[i][1]) * dx) / l; if (d > m) { m = d; b = q; } } if (m > tol) { kvar[b] = 1; st.push([i, b], [b, j]); } } return L.filter((_, i) => kvar[i]); }
// samma kodning som turernas linjer (Flyt.avkoda)
const koda = L => { let la = 0, lo = 0, s = ''; const n = v => { v = v < 0 ? ~(v << 1) : v << 1; let o = ''; while (v >= 32) { o += String.fromCharCode((32 | v & 31) + 63); v >>= 5; } return o + String.fromCharCode(v + 63); }; for (const [x, y] of L) { const a = Math.round(y * 1e5), b = Math.round(x * 1e5); s += n(a - la) + n(b - lo); la = a; lo = b; } return s; };

// En å kan stå som en samling av bitar (relation) där bara samlingen har namnet: då får bitarna låna det
const LANAT = new Map(), REL = {}; for (const rad of readFileSync(process.argv[3], 'utf8').split('\n')) { const f = rad.split(' '), txt = x => x.replace(/%([0-9a-f]+)%/g, (_, h) => String.fromCodePoint(parseInt(h, 16))), t = Object.fromEntries((f.find(x => x[0] === 'T') || 'T').slice(1).split(',').filter(Boolean).map(x => x.split('=').map(txt))), M = (f.find(x => x[0] === 'M') || 'M').slice(1).split(',').filter(x => x[0] === 'w');
  if (t.type === 'waterway' && t.name) { for (const m of M) { const id = +m.slice(1).split('@')[0]; (LANAT.get(id) || LANAT.set(id, new Set()).get(id)).add(t.name); } } if (t.name) (REL[t.name] ||= []).push(`${t.type}/${t.waterway || t.natural || t.route || t.water || ''} ${M.length} bitar`); }
const F = new Map(); for await (let rad of createInterface({ input: createReadStream(process.argv[2]), crlfDelay: Infinity })) { rad = rad.replace(/^\x1e/, ''); if (!rad.trim()) continue; const f = JSON.parse(rad), t = f.properties || {}; if (f.geometry) for (const n of new Set([t.name, ...(t['@type'] === 'way' && LANAT.get(+t['@id']) || [])])) if (n) (F.get(n) || F.set(n, []).get(n)).push(f); }
// sjöarna med rätt namn, den närmaste först
const hittaYtor = (alla, mal, nara) => alla.filter(f => /Polygon/.test(f.geometry.type) && (f.properties.natural === 'water' || f.properties.water)).map(f => { const P = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; return { P, A: P.reduce((s, p) => s + yta(p[0]), 0), d: Math.min(...P.map(p => mal.some(m => inne(p[0], m)) ? 0 : Math.min(...p[0].map(nara)))) }; }).filter(o => o.A > .8 && o.d < 25).sort((x, y) => x.d - y.d || y.A - x.A);
rmSync(UT, { recursive: true, force: true }); mkdirSync(UT, { recursive: true }); let tot = 0, saknas = [];
for (const q of Q) { const ws = WATERS.filter(w => w.q === q), mal = ws.map(w => w.c ? [w.c[1], w.c[0]] : [(w.a[1] + w.b[1]) / 2, (w.a[0] + w.b[0]) / 2]), alla = namn(q).flatMap(n => F.get(n) || []), nara = p => Math.min(...mal.map(m => km(m, p)));
  // sjöar: den stora ytan med rätt namn som ligger närmast
  const ytor = hittaYtor(alla, mal, nara);
  // åar och kanaler: alla bitar med rätt namn som hänger ihop, även genom sjöar på vägen
  const bitar = alla.filter(f => f.geometry.type === 'LineString' && /^(river|canal|stream)$/.test(f.properties.waterway || '')).map(f => f.geometry.coordinates);
  const sjo = ws.some(w => w.g === 'Sjöar') || !bitar.length || (ytor.length && !ws.some(w => /Kanaler|Älvar/.test(w.g)) && !/kanal/i.test(q)); let ut = null, info = '';
  if (sjo && ytor.length) { const { A } = ytor[0], P = [...ytor[0].P, ...(MED[q] || []).flatMap(n => hittaYtor(F.get(n) || [], mal, nara)[0]?.P || [])]; let tol = .02, R; for (;;) { const minst = Math.max(.004, (tol * 4) ** 2); R = P.filter(p => yta(p[0]) > minst).map(p => p.filter((r, i) => !i || yta(r) > minst).map(r => glesa(r, tol)).filter(r => r.length > 3)).filter(p => p.length); if (R.flat().reduce((s, r) => s + r.length, 0) < 6000) break; tol *= 1.35; }
    ut = { v: 1, n: q, yta: R.map(p => p.map(koda)) }; info = `sjö ${A.toFixed(0)} km², ${R.flat().length} ringar, ${R.flat().reduce((s, r) => s + r.length, 0)} punkter, avrundat ${Math.round(tol * 1000)} m, ${ytor[0].d.toFixed(1)} km från mitten`; }
  else if (bitar.length) { const lucka = /kanal/i.test(q) ? 45 : 14, G = bitar.map((_, i) => i), rot = i => G[i] === i ? i : G[i] = rot(G[i]), andar = bitar.map(b => [b[0], b.at(-1)]);
    for (let i = 0; i < bitar.length; i++) for (let j = i + 1; j < bitar.length; j++) if (rot(i) !== rot(j) && andar[i].some(p => andar[j].some(r => Math.abs(p[1] - r[1]) < lucka / 110 && km(p, r) < lucka))) G[rot(i)] = rot(j);
    const grupp = new Map(); bitar.forEach((b, i) => (grupp.get(rot(i)) || grupp.set(rot(i), []).get(rot(i))).push(b)); const [bast] = [...grupp.values()].map(g => ({ g, d: Math.min(...g.flat().map(nara)) })).sort((x, y) => x.d - y.d);
    // sätt ihop bitarna till så långa linjer som möjligt
    const kvar = bast.g.map(b => b.slice()), L = [], nyckel = p => p.join(); while (kvar.length) { let l = kvar.pop(), mer = true; while (mer) { mer = false; for (let i = 0; i < kvar.length; i++) { const b = kvar[i], s = nyckel(b[0]), e = nyckel(b.at(-1)); if (nyckel(l.at(-1)) === s) l = [...l, ...b.slice(1)]; else if (nyckel(l[0]) === e) l = [...b, ...l.slice(1)]; else if (nyckel(l.at(-1)) === e) l = [...l, ...b.slice(0, -1).reverse()]; else if (nyckel(l[0]) === s) l = [...b.slice(1).reverse(), ...l]; else continue; kvar.splice(i, 1); mer = true; break; } } L.push(l); }
    let tol = .015, R; for (;;) { R = L.map(l => glesa(l, tol)); if (R.reduce((s, r) => s + r.length, 0) < 7000) break; tol *= 1.35; } const lang = L.reduce((s, l) => s + l.slice(1).reduce((x, p, i) => x + km(l[i], p), 0), 0);
    ut = { v: 1, n: q, linje: R.map(koda) }; info = `linje ${lang.toFixed(0)} km i ${R.length} bitar, ${R.reduce((s, r) => s + r.length, 0)} punkter, avrundat ${Math.round(tol * 1000)} m, ${bast.d.toFixed(1)} km från mitten (${grupp.size} grupper)`; }
  if (!ut) { saknas.push(q); console.log(q.padEnd(18), 'SAKNAS', alla.length, 'träffar', namn(q).flatMap(n => REL[n] || []).join('; ')); continue; }
  const t = JSON.stringify(ut) + '\n'; writeFileSync(UT + slug(q) + '.json', t); tot += t.length; console.log(q.padEnd(18), (t.length / 1024).toFixed(1).padStart(5) + ' kB ', info, '|', namn(q).flatMap(n => REL[n] || []).join('; ')); }
console.log(`${Q.length - saknas.length} av ${Q.length} vatten, ${Math.round(tot / 1024)} kB` + (saknas.length ? ', saknas: ' + saknas.join(', ') : ''));
