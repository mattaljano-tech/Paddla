// Kollar turförslagen mot dagens kartor: går någon linje genom ett fågelskydd eller över land, stämmer längden, och fungerar länkarna?
// Körs varje vecka av .github/workflows/turkoll.yml mot den riktiga sidan. Lugnt tempo, så att karttjänsterna inte belastas.
//   TURER=nora,natan   bara dessa turer      DEL=lankar eller DEL=turer   bara den ena delen
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const BAS = process.env.BAS || 'https://paddla.mattaljano.workers.dev', bara = (process.env.TURER || '').split(',').filter(Boolean), DEL = process.env.DEL || '', fel = [], sleep = ms => new Promise(r => setTimeout(r, ms));
const las = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), win = {}; vm.runInNewContext(las('turer.js'), { window: win });

// ---------- länkarna ----------
// En sida som är borta, eller en adress som numera leder till någon annans webbplats, ska bytas. Sidor som stänger ute robotar går inte att bedöma.
if (DEL !== 'turer') {
  const L = new Map(), lagg = (u, namn) => { if (/^https?:/.test(u || '')) L.set(u, [...(L.get(u) || []), namn]); };
  for (const t of win.TURER) if (!bara.length || bara.includes(t.id)) lagg(t.w, t.n); if (!bara.length) for (const m of las('service.js').matchAll(/\bn: '([^']+)'[^\n]*?\bw: '(https?:[^']+)'/g)) lagg(m[2], m[1]);
  const doman = u => new URL(u).hostname.replace(/^www\./, '').split('.').slice(-2).join('.'), sett = new Map(); let ok = 0; const oklart = [];
  // samma innehavare under ett nytt namn
  const SAMMA = [['msb.se', 'mcf.se']];
  for (const [u, namn] of L) { const h = new URL(u).hostname, vanta = (sett.get(h) || 0) + 1500 - Date.now(); if (vanta > 0) await sleep(vanta); let svar = null;
    for (let n = 0; n < 2 && !svar; n++) { try { const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(25000), headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Flyt-lankkoll', 'accept-language': 'sv,en;q=0.8' } }); if (r.status >= 500 && !n) throw new Error('svar ' + r.status); svar = { s: r.status, u: r.url }; r.body?.cancel().catch(() => {}); } catch (e) { if (n) svar = { f: e.cause?.code || e.name }; else await sleep(8000); } }
    sett.set(h, Date.now()); const vem = namn.join(', ');
    if (svar.f && /ENOTFOUND|ERR_TLS|CERT/.test(svar.f)) fel.push(`Länken för ${vem} fungerar inte (${svar.f}): ${u}`); else if (svar.f || [401, 403, 405, 406, 429].includes(svar.s) || svar.s >= 500) oklart.push(`${vem}: ${svar.f || svar.s} ${u}`);
    else if (svar.s >= 400) fel.push(`Sidan för ${vem} är borta (${svar.s}): ${u}`); else if (doman(svar.u) !== doman(u) && !SAMMA.some(p => p.includes(doman(u)) && p.includes(doman(svar.u)))) fel.push(`Länken för ${vem} leder numera till en annan webbplats, ${doman(svar.u)}: ${u}`); else ok++; }
  console.log(`Länkar: ${ok} av ${L.size} fungerar`); if (oklart.length) console.log('Kunde inte bedömas:\n  ' + oklart.join('\n  '));
}

// ---------- rutterna ----------
if (DEL !== 'lankar') {
  const b = await chromium.launch(), pg = await (await b.newContext({ serviceWorkers: 'block' })).newPage();
  pg.on('pageerror', e => fel.push('sidan: ' + e.message)); await pg.addInitScript(`localStorage.setItem('flyt.intro','1')`); await pg.goto(BAS + '/'); await pg.waitForFunction('window.__fore && window.Flyt', null, { timeout: 30000 }); await pg.waitForTimeout(2500);
  const ids = await pg.evaluate(() => TURER.map(t => [t.id, t.n, !Flyt.TALT[t.r]]));
  for (const [id, namn, sv] of ids) { if (bara.length && !bara.includes(id)) continue;
    const r = await pg.evaluate(async ([id, sv]) => { const t = TURER.find(x => x.id === id), A = __fore.A; let P = t.linje && Flyt.avkoda(t.linje), ok = true, lager = []; if (t.led) { const l = (await (await fetch('/data/leder.json')).json()).led[id]; P = Flyt.avkoda(l.linje); lager = l.lager; } if (!P) { const R = await Vattna.vattna(t.via, A.waterTile, A.undvik); P = R.pts; ok = R.ok; }
      const C = Flyt.cum(P), tot = C.at(-1), inne = {}, okand = new Set(); let fail = 0, n = 0; if (sv) for (let d = 0; d <= tot; d += .03) { const p = Flyt.at(P, C, d), S = await Flyt.skyddArea(p[0], p[1]); n++; if (S.fail) fail++; for (const o of S) if (Flyt.djur(o) && Flyt.inGeom(o.g, p[1], p[0])) { if (Flyt.forbud(o).length) inne[o.n] = (inne[o.n] || 0) + 30; else if (o.okand) okand.add(o.n); } }
      const land = await A.landkoll(P), H = await Hinder.find(P), hus = []; for (const [i, p] of lager.entries()) { const h = await Flyt.husCheck(p), s = sv ? await Flyt.skyddKoll(p, new Date('2027-07-15T12:00')) : { st: 'g' }; hus.push(`${i + 1}:${h.st}${h.d < 1e8 ? Math.round(h.d) : ''}/${s.st}`); }
      const koda = (await import('/hinderrad.js')).koda; return { ok, led: !!t.led, km: +tot.toFixed(1), sagt: t.km, inne, okand: [...okand], fail: +(fail / (n || 1)).toFixed(2), land: land.runs.map(([f, t]) => `${f.toFixed(1)}:${Math.round((t - f) * 1000)}`), miss: +land.miss.toFixed(2), lager: hus, osm: H.osm, hojd: H.hojd, hinder: H.list.map(x => `${x.label} ${x.km.toFixed(1)}${x.nara ? ' (nära)' : ''}`), linje: koda(P) }; }, [id, sv]).catch(e => ({ fel: e.message.split('\n')[0] }));
    const { linje, ...ut } = r; console.log(id, JSON.stringify(ut)); if (bara.length && !r.led && linje) console.log('LINJE ' + id + ' ' + JSON.stringify(linje));
    if (r.fel) { fel.push(`${namn}: ${r.fel}`); continue; } if (!r.ok) fel.push(`${namn}: linjen hittar inte hela vägen i vattnet`); if (Math.abs(r.km - r.sagt) > Math.max(.6, r.sagt * .12)) fel.push(`${namn}: rutten är ${r.km} km men texten säger ${r.sagt}`);
    for (const n in r.inne) if (r.inne[n] >= 60) fel.push(`${namn}: linjen går ${r.inne[n]} m genom ${n}, som har tillträdesförbud`); const torrt = r.led ? r.land.filter(x => +x.split(':')[1] > 100) : r.land; if (r.miss < .02 && torrt.length) fel.push(`${namn}: linjen går över land vid km ${torrt.join(', ')} (km:meter)`);   // på de långa lederna bär man korta bitar förbi dammar
    await pg.waitForTimeout(800); }
  await b.close();
}
if (fel.length) { console.error('ATT RÄTTA:\n' + fel.join('\n')); writeFileSync('turkoll.txt', fel.map(f => '- ' + f).join('\n') + '\n'); process.exit(1); } console.log('Alla turer ok');
