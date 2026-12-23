// Kollar de svenska turförslagen mot dagens kartor: går någon linje genom ett fågelskydd, över land, eller stämmer inte längden?
// Körs en gång i månaden av .github/workflows/turkoll.yml mot den riktiga sidan. Lugnt tempo, så att karttjänsterna inte belastas.
import { chromium } from 'playwright';
const BAS = process.env.BAS || 'https://paddla.mattaljano.workers.dev', bara = (process.env.TURER || '').split(',').filter(Boolean);
const b = await chromium.launch(), pg = await (await b.newContext({ serviceWorkers: 'block' })).newPage(), fel = [];
pg.on('pageerror', e => fel.push('sidan: ' + e.message)); await pg.addInitScript(`localStorage.setItem('flyt.intro','1')`); await pg.goto(BAS + '/'); await pg.waitForFunction('window.__fore && window.Flyt', null, { timeout: 30000 }); await pg.waitForTimeout(2500);
const ids = await pg.evaluate(() => TURER.filter(t => !Flyt.TALT[t.r] && (t.linje || t.via)).map(t => t.id));
for (const id of ids) { if (bara.length && !bara.includes(id)) continue;
  const r = await pg.evaluate(async id => { const t = TURER.find(x => x.id === id), A = __fore.A; let P = t.linje && Flyt.avkoda(t.linje), ok = true; if (!P) { const R = await Vattna.vattna(t.via, A.waterTile, A.undvik); P = R.pts; ok = R.ok; }
    const C = Flyt.cum(P), tot = C.at(-1), inne = {}, okand = new Set(); let fail = 0, n = 0; for (let d = 0; d <= tot; d += .03) { const p = Flyt.at(P, C, d), S = await Flyt.skyddArea(p[0], p[1]); n++; if (S.fail) fail++; for (const o of S) if (Flyt.djur(o) && Flyt.inGeom(o.g, p[1], p[0])) { if (Flyt.forbud(o).length) inne[o.n] = (inne[o.n] || 0) + 30; else if (o.okand) okand.add(o.n); } }
    const H = await Hinder.find(P); const koda = (await import('/hinderrad.js')).koda; return { ok, km: +tot.toFixed(1), sagt: t.km, inne, okand: [...okand], fail: +(fail / n).toFixed(2), osm: H.osm, hojd: H.hojd, hinder: H.list.map(x => `${x.label} ${x.km.toFixed(1)}${x.nara ? ' (nära)' : ''}`), linje: koda(P) }; }, id).catch(e => ({ fel: e.message.split('\n')[0] }));
  const { linje, ...ut } = r; console.log(id, JSON.stringify(ut)); if (bara.length) console.log('LINJE ' + id + ' ' + JSON.stringify(linje));
  if (r.fel) { fel.push(`${id}: ${r.fel}`); continue; } if (!r.ok) fel.push(id + ': linjen hittar inte hela vägen i vattnet'); if (Math.abs(r.km - r.sagt) > Math.max(.6, r.sagt * .12)) fel.push(`${id}: ${r.km} km men texten säger ${r.sagt}`);
  for (const n in r.inne) if (r.inne[n] >= 60) fel.push(`${id}: linjen går ${r.inne[n]} m genom ${n}, som har tillträdesförbud`); await pg.waitForTimeout(800); }
await b.close(); if (fel.length) { console.error('ATT RÄTTA:\n' + fel.join('\n')); process.exit(1); } console.log('Alla turer ok');
// 2026-12-23: körs även när den här filen ändras
