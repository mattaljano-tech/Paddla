// Före turen: hyra kajak/SUP/kanot, handla och parkera. Visas på kartan och i flikarna Stopp och Bilen.
// Data: OpenStreetMap (/api/service och kartplattorna) och listan UTH, som är kontrollerad mot uthyrarnas egna sidor i december 2026.
window.foreTuren = A => {
const { map, L, $, hav, fmtKm, esc, gmaps, gnav, t14x, t14y, ensureVT, snap, update, flash, setMode } = A;
const V = { a: 'kajak', s: 'SUP', k: 'kanot' }, v = s => [...s].map(c => V[c]);
const arc = (n, p, plats, sida, info, ung) => ({ n: 'ArcAdventure ' + n, p, v: v('as'), w: 'https://arcadventure.se/' + sida, info: plats + '. Självbetjäning, bokas på nätet.' + (info ? ' ' + info : ''), ung });
const UTH = [
  arc('Torö', [58.8023, 17.8356], 'Ankarudden, längst ut på Torö där vägen slutar', 'kajakuthyrning-tor%C3%B6', 'Avgiftsparkering finns vid bryggan.'),
  arc('Dalarö', [59.1201, 18.3054], 'Karlslunds marina strax före Dalarö', 'kajakuthyrning-dalar%C3%B6', 'Parkering, butik, restaurang och toaletter i marinan.'),
  arc('Åkersberga', [59.5293, 18.5060], 'Dyviks marina norr om Åkersberga', 'kajakuthyrning-%C3%A5kersberga', '', 1),
  arc('Hisingen', [57.7626, 11.8031], 'Björlanda Kile', 'kajakuthyrning-hisingen'),
  arc('Fiskebäck', [57.6450, 11.8590], 'Fiskebäcks hamn i Göteborg', 'kajakuthyrning-fiskeb%C3%A4ck', '', 1),
  arc('Tjörn', [58.0555, 11.7475], 'Myggenäs på Tjörn', 'kajakuthyrning-tj%C3%B6rn', '', 1),
  arc('Orust', [58.1233, 11.4454], 'Hälleviksstrand på Orust', 'kajakuthyrning-orust', '', 1),
  arc('Gotland', [57.3913, 18.1870], 'Klintehamn, intill Warfsholms pensionat', 'kajakuthyrning-gotland'),
  { n: 'Långholmen Kajak', p: [59.3197, 18.0286], v: v('as'), w: 'https://langholmenkajak.se/', tel: '+46 76 069 38 52', o: 'maj–september', info: 'Alstaviksvägen 3 vid Pålsundet. Parkering finns vid Långholmens camping.' },
  { n: 'Eden Kajak & SUP', p: [59.3255, 18.0241], v: v('as'), w: 'https://www.naturkartan.se/sv/stockholms-lan/eden-kajak-sup', tel: '+46 8 32 00 61', info: 'Smedsudden på Kungsholmen. Hette tidigare Rålis Kajak.' },
  { n: 'Pampas Kajak & SUP', p: [59.3437, 18.0043], v: v('ask'), w: 'https://www.naturkartan.se/sv/stockholms-lan/kajakuthyrning-pampas-kajak-sup', info: 'Karlbergs strand i Solna.' },
  { n: 'Söderkajak', p: [59.3111, 17.9928], v: v('as'), w: 'https://www.visitstockholm.com/o/soderkajak', info: 'Vinterviken.', ung: 1 },
  { n: 'Kajakboden', p: [59.2109, 18.2067], v: v('as'), tel: '+46 8 742 09 50', w: 'https://www.naturkartan.se/sv/stockholms-lan/kajakuthyrning-kurser-butik', o: 'enligt överenskommelse, från april', info: 'Vid Gudö å i Tyresö. Gratis parkering i 24 timmar intill uthyrningen.' },
  { n: 'Get Out Kayak, Stavsnäs', p: [59.2872, 18.7043], v: v('a'), w: 'https://www.visitstockholm.com/o/get-out-kayak/', info: 'Stavsnäs vinterhamn.', ung: 1 },
  { n: 'Get Out Kayak, Sollenkroka', p: [59.3725, 18.6985], v: v('a'), w: 'https://www.visitstockholm.com/o/get-out-kayak/', info: 'Sollenkroka brygga.', ung: 1 },
  { n: 'Dalarö Kajak', p: [59.1367, 18.4046], v: v('a'), w: 'https://dalarokajak.se', o: '29 maj–31 augusti 09–17' },
  { n: 'Svartsö kajak', p: [59.4379, 18.6414], v: v('a'), w: 'http://svartsökajak.se', o: 'dygnet runt' },
  { n: 'Finnhamn, Ragnars kiosk', p: [59.4794, 18.8127], v: v('as'), w: 'https://finnhamn.se/aktiviteter/', o: 'juni–augusti 08.30–21' },
  { n: 'Hemviken Kajak', p: [59.5339, 18.7196], v: v('a'), info: 'Oregelbundna tider, ring först.' },
  { n: 'Trosa Kajak', p: [58.8925, 17.5482], v: v('a') },
  { n: 'Kanotcenter Skebokvarn', p: [59.0640, 16.7159], v: v('k'), tel: '+46 157 720 28', w: 'https://www.naturkartan.se/sv/sodermanlands-lan/kanotcenter-skebokvarn', info: 'Vid riksväg 57 och sjön Båven.' },
  { n: 'Pirita Paadilaenutus', p: [59.4654, 24.8339], v: v('ak'), extra: 'roddbåt, trampbåt', tel: '+372 621 21 75', w: 'https://www.inyourpocket.com/tallinn/pirita-boat-rental_54658v', info: 'Vid Piritaflodens norra strand, precis vid bron. Paddla rakt in i floden härifrån. Kanot eller kajak har kostat runt 15 euro i timmen.' },
  { n: 'Pirita Surfiklubi', p: [59.4687, 24.8283], v: v('s'), w: 'https://www.inyourpocket.com/tallinn/surf-clubs_163043v', info: 'På Pirita strand. SUP och vindsurfing.' }
];
// Parkeringar där priset eller reglerna är kontrollerade: läggs till, eller kompletterar kartans egen uppgift inom r meter
const PINFO = [
  { p: [59.4672, 24.8318], r: 130, txt: 'Avgift 10–22 mellan 15 maj och 15 september, runt 60 cent i timmen. Övrig tid är det gratis enligt Tallinns stad.', w: 'https://visittallinn.ee/eng/visitor/plan/good-to-know/parking' },
  { p: [58.8032, 17.8346], r: 60, txt: 'Grusplan vid Ankaruddens brygga. Betala med EasyPark, område 70300. Kan vara fullt på helger.' },
  { p: [59.46759, 24.83444], r: 60, ny: 1, n: 'Merivälja tee, Europark', f: 'yes', pris: '1 EUR/hour, 5 EUR/24h', zon: 'P25', txt: 'Priset kommer från OpenStreetMap och kan ha ändrats.' },
  { p: [58.9120, 17.9535], r: 90, ny: 1, n: 'Industrivägen 6, Nynäshamn', f: 'yes', pris: '80 kr/24 h, 600 kr/30 dygn', ant: 100, txt: 'Aimo Park, zonkod 3695.', w: 'https://aimopark.se/en/cities/nynashamn/industrivagen-6' }
];
const KAT = { u: { n: 'Hyra kajak & SUP', i: '🛶', c: '#0e7490' }, h: { n: 'Handla', i: '🛒', c: '#1d5fd6' }, p: { n: 'Parkering', i: 'P', c: '#1d4ed8' } };
const on = (() => { try { return { u: 1, h: 1, p: 1, t: 1, ...JSON.parse(localStorage.getItem('flyt.fore') || '{}') }; } catch (e) { return { u: 1, h: 1, p: 1, t: 1 }; } })();
const RUTA = { h: [.2, .1], p: [.04, .02] }, cell = new Map(), lager = L.layerGroup().addTo(map);

// --- hämta ---
// Uthyrare och parkeringar ligger i egna filer som uppdateras varje vecka: hela Sverige och runt turerna utomlands. Servern frågas bara utanför det.
let hyrfil = null; const pfil = new Map(), json = async u => { const r = await fetch(u); if (r.status === 404) return null; if (!r.ok) throw new Error(u + ' ' + r.status); if (!/json/.test(r.headers.get('content-type') || '')) return null; return r.json(); };
const lasHyr = () => hyrfil = hyrfil || json('/data/hyra.json').then(j => { if (!j) throw new Error('hyra.json saknas'); return j; }).catch(e => { console.warn('Före turen:', e.message); setTimeout(() => { hyrfil = null; }, 60000); return null; });
const lasPark = k => { if (!pfil.has(k)) pfil.set(k, json(`/data/park/${k}.json`).then(j => j ? j.rader : []).catch(e => { pfil.delete(k); throw e; })); return pfil.get(k); };
async function urFil(k, x, y) { const F = await lasHyr(); if (!F) return null; await Flyt.laddaLander(); const [dx, dy] = RUTA[k], b = { w: x * dx, e: (x + 1) * dx, s: y * dy, n: (y + 1) * dy }, mitt = [(b.s + b.n) / 2, (b.w + b.e) / 2];
  if (!(F.sverige && Flyt.land(mitt) === 'Sverige') && !(k === 'h' ? F.rutor : F.parkrutor).some(r => mitt[0] >= r[0] && mitt[0] <= r[2] && mitt[1] >= r[1] && mitt[1] <= r[3])) return null;
  return (k === 'h' ? F.rader : await lasPark(Math.floor(mitt[1]) + '_' + Math.floor(mitt[0]))).filter(o => i(o.p, b)); }
let ko = Promise.resolve();   // en ruta i taget, så att OpenStreetMaps servrar inte belastas
function hamta(k, x, y) { const id = k + x + ',' + y, h = cell.get(id); if (h && !(h.fel && Date.now() - h.fel > 60000)) return h.pr;
  const o = { data: null, fel: 0 }; cell.set(id, o);
  o.pr = ko = ko.catch(() => {}).then(async () => { try { const f = await urFil(k, x, y); if (f) { o.data = f; return; } } catch (e) { console.warn('Före turen:', e.message); }
    try { const r = await fetch(`/api/service?v=3&k=${k}&c=${x},${y}`); const j = r.ok && await r.json(); if (!Array.isArray(j)) throw 0; o.data = j; } catch (e) { o.fel = Date.now(); } });
  return o.pr; }
function rutor(k, b, max) { const [dx, dy] = RUTA[k], c = [(b.w + b.e) / 2 / dx - .5, (b.s + b.n) / 2 / dy - .5], ut = [];
  for (let x = Math.floor(b.w / dx + 1e-9); x <= Math.floor(b.e / dx); x++) for (let y = Math.floor(b.s / dy + 1e-9); y <= Math.floor(b.n / dy); y++) ut.push([x, y]);
  return ut.sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1])).slice(0, max); }
const runt = (p, km) => { const a = km / 111.3, o = a / Math.cos(p[0] * Math.PI / 180); return { s: p[0] - a, n: p[0] + a, w: p[1] - o, e: p[1] + o }; };
const i = (p, b) => p[0] >= b.s && p[0] <= b.n && p[1] >= b.w && p[1] <= b.e;
const m = (a, b) => hav(a, b) * 1000;
const ren = s => (s || '').toLowerCase().replace(/[^a-zåäöõüéæø]/g, '');
function uthyrare(b) { const ut = UTH.map(o => ({ ...o, typ: 'u', koll: 1 }));
  for (const [id, c] of cell) if (id[0] === 'h' && c.data) for (const o of c.data) {
    const lik = ut.find(q => { const d = m(q.p, o.p); return d < 60 || (d < 500 && ren(q.n).slice(0, 6) === ren(o.n).slice(0, 6)); });
    if (lik) { for (const k of ['tel', 'o', 'w']) if (!lik[k] && o[k]) lik[k] = o[k]; if (o.typ === 'u') lik.typ = 'u'; continue; } ut.push({ ...o }); }
  return ut.filter(o => i(o.p, b)).map(o => ({ ...o, kat: 'u' })); }
const LANG = /\b(24|48|72|96)\s*(h|t|tim|hour)|\/\s*(day|dag|dygn|24)|dygn|day|week|vecka|month/i;
function maxTim(s) { const q = /^\s*(\d+(?:[.,]\d+)?)\s*(min|m\b|h|t|d|day|dag|week|vecka)/i.exec(s || ''); if (!q) return null; const n = +q[1].replace(',', '.'), e = q[2].toLowerCase(); return /^m/.test(e) ? n / 60 : /^[ht]/.test(e) ? n : /^d/.test(e) ? n * 24 : n * 168; }
function park(b) { const ut = [], f = new Set();
  for (const [id, c] of cell) if (id[0] === 'p' && c.data) for (const o of c.data) { const n = o.p.join(); if (f.has(n) || !i(o.p, b)) continue; f.add(n); ut.push({ ...o }); }
  for (const o of plattP.values()) if (i(o.p, b) && !(cell.get('p' + Math.floor(o.p[1] / .04) + ',' + Math.floor(o.p[0] / .02)) || {}).data && !ut.some(q => m(q.p, o.p) < 45)) ut.push({ ...o, okand: 1 });
  for (const q of PINFO) { let tr = 0; for (const o of ut) if (m(q.p, o.p) < q.r && o.f !== 'no' && !/europark/i.test(o.op || '')) { tr = 1; o.txt = q.txt; o.pris = o.pris || q.pris; o.w = o.w || q.w; o.f = o.f || q.f; o.zon = o.zon || q.zon; if (q.n) o.n = o.n || q.n; if (q.ny) break; } if (!tr && q.ny && i(q.p, b)) ut.push({ ...q }); }
  for (const o of ut) { o.kat = 'p'; const t = maxTim(o.max); o.kort = t !== null && t < 24; o.lang = !o.kort && ((t !== null && t >= 24) || LANG.test(o.pris || '')); if (/^\d+$/.test(o.n || '')) { o.zon = o.zon || o.n; o.n = ''; } }
  return ut; }
// butiker ur kartplattorna
const butik = new Map(), plattP = new Map();
const BOENDE = /boende|hyresg|privat|förhyrd|personal|endast kund|kundparkering|besök till/i;   // syns i kartan men är inte för besökare
const KEDJA = /supermarket|grocery/, BUT = { supermarket: 'Matbutik', convenience: 'Närbutik', general: 'Lanthandel', bakery: 'Bageri', outdoor: 'Friluftsbutik', sports: 'Sportbutik' };
function butiker(b, max) { const x0 = Math.floor(t14x(b.w)), x1 = Math.floor(t14x(b.e)), y0 = Math.floor(t14y(b.n)), y1 = Math.floor(t14y(b.s)), l = []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) l.push([x, y, Math.hypot(x - (x0 + x1) / 2, y - (y0 + y1) / 2)]);
  return Promise.all(l.sort((p, q) => p[2] - q[2]).slice(0, max).map(([x, y]) => { const k = x + '/' + y; if (!butik.has(k)) butik.set(k, (async () => { await ensureVT(); const r = await fetch(A.TILEURL.replace('{z}', 14).replace('{x}', x).replace('{y}', y)); if (!r.ok) throw 0;
    const P = new A.VT.VectorTile(new A.VT.Pbf(await r.arrayBuffer())).layers.poi, ut = []; if (P) for (let j = 0; j < P.length; j++) { const f = P.feature(j), q = f.properties, s = q.subclass || q.class, n = BUT[s] || (q.class === 'grocery' ? 'Matbutik' : null); if (s === 'parking') { if (BOENDE.test((q['name:sv'] || q.name || ''))) continue; const g = f.loadGeometry()[0][0], a = Math.PI - 2 * Math.PI * (y + g.y / P.extent) / 16384; plattP.set(k + j, { p: [+(180 / Math.PI * Math.atan(Math.sinh(a))).toFixed(5), +((x + g.x / P.extent) / 16384 * 360 - 180).toFixed(5)], n: q['name:sv'] || q.name }); continue; } if (!n || !(q['name:sv'] || q.name)) continue;
      const g = f.loadGeometry()[0][0], lon = (x + g.x / P.extent) / 16384 * 360 - 180, a = Math.PI - 2 * Math.PI * (y + g.y / P.extent) / 16384; ut.push({ kat: 'h', p: [180 / Math.PI * Math.atan(Math.sinh(a)), lon], n: q['name:sv'] || q.name, sort: n, vikt: KEDJA.test(s) || q.class === 'grocery' && !BUT[s] ? 0 : s === 'outdoor' ? 1 : s === 'convenience' || s === 'general' ? 2 : 3 }); }
    return ut; })().catch(() => { butik.delete(k); return []; })); return butik.get(k); })).then(a => a.flat().filter(o => i(o.p, b))); }

// --- text ---
const avst = d => d < .95 ? Math.max(10, Math.round(d * 100) * 10) + ' m' : fmtKm(d);
const sida = w => { try { return new URL(w).hostname.replace(/^www\./, ''); } catch (e) { return 'Webbplats'; } };
const tid = o => esc(o).replace(/^&quot;|&quot;$/g, '').replace('summertime', 'sommartid').replace('24/7', 'dygnet runt');
function pRad(o) { const a = []; if (o.pris) a.push('Pris: ' + esc(o.pris).replace(/hour/g, 'timme').replace(/EUR/g, 'euro')); else if (o.f === 'no') a.push('Gratis enligt kartan'); else if (o.f && o.f !== 'no') a.push('Avgift'); if (o.max) a.push('Högst ' + esc(o.max)); if (o.ant) a.push(o.ant + ' platser'); if (o.zon) a.push('område ' + esc(o.zon)); return a.join(' · '); }
const namn = o => o.n || (o.kat === 'p' ? (o.hus ? 'Parkeringshus' : 'Parkering') : 'Uthyrning');
const typ = o => o.typ === 'k' ? 'Paddelklubb. Fråga om de hyr ut.' : o.typ === 'b' ? 'Butik med paddelutrustning' : 'Hyr: ' + ([...(o.v || []), ...(o.extra ? [o.extra] : [])].join(', ') || 'båtar, kolla vilka');
const se = p => p[0] > 55 && p[0] < 69.2 && p[1] > 10.5 && p[1] < 20.2;
function pop(o) { const t = o.kat === 'u' ? `<b>${esc(namn(o))}</b><br>${esc(typ(o))}${o.o ? '<br>Öppet: ' + tid(o.o) : ''}${o.info ? `<br><small>${esc(o.info)}</small>` : ''}${o.ung ? '<br><small>Platsen är ungefärlig.</small>' : ''}`
    : o.kat === 'h' ? `<b>${esc(o.n)}</b><br>${o.sort}` : `<b>${esc(namn(o))}</b>${pRad(o) ? '<br>' + pRad(o) : ''}${o.pr ? '<br>Pendlarparkering' : ''}${o.txt ? `<br><small>${esc(o.txt)}</small>` : ''}<p class="note" style="margin:6px 0 0">${o.lang ? 'Priset gäller hela dygn, men läs skylten för längsta tid.' : o.kort ? 'För kort tid för en tur med övernattning.' : o.okand && !o.txt ? 'Kartan vet inte om platsen är öppen för alla eller vad den kostar. Läs skylten.' : 'Kartan vet inte hur länge man får stå. Läs skylten' + (se(o.p) ? ': på gatan gäller högst 24 timmar på vardagar om inget annat står.' : ' innan ni lämnar bilen över natten.')}</p>`;
  const lk = [`<a href="${gnav(o.p)}" target="_blank" rel="noopener">Kör hit</a>`, ...(o.kat === 'h' ? [`<a href="${gmaps(o.p)}" target="_blank" rel="noopener">Google Maps</a>`] : [])]; if (o.w && /^https?:/.test(o.w)) lk.unshift(`<a href="${esc(o.w)}" target="_blank" rel="noopener">${esc(sida(o.w))}</a>`); if (o.tel) lk.push(`<a href="tel:${esc(o.tel.replace(/[^+\d]/g, ''))}">Ring</a>`);
  return t + `<div class="links">${lk.join('')}</div>` + (o.kat === 'p' ? `<button class="btn" style="margin-top:8px;width:100%" data-stall="${o.p}">Ställ bilen här</button>` : o.kat === 'u' && A.S.pts.length < 1 ? `<button class="btn" style="margin-top:8px;width:100%" data-borja="${o.p}">Börja rutten här</button>` : ''); }

// --- turförslag ---
const pad = () => innerWidth < 900 ? { maxWidth: 250, autoPanPaddingTopLeft: [10, 100], autoPanPaddingBottomRight: [64, 110] } : { autoPanPaddingTopLeft: [10, 70], autoPanPaddingBottomRight: [80, 20] };
// linje = rutten kodad som polyline och kontrollerad mot vattnet i kartan. Utan linje visas bara platsen och länken.
const TIPS = (window.TURER || []).slice();
TIPS.sort((a, b) => (b.latt || 0) - (a.latt || 0) || (a.lang || 0) - (b.lang || 0));
const avkoda = s => Flyt.avkoda(s);
// de långa lederna ligger i en egen fil, som hämtas först när någon vill använda en av dem
let ledfil = null; const lasLed = id => (ledfil = ledfil || json('/data/leder.json').catch(e => { ledfil = null; throw e; })).then(j => { if (!j || !j.led[id]) throw new Error('led ' + id); return j.led[id]; });
const harRutt = t => t.linje || t.via || t.led;
// utomlands: landet står som område. Allemansrätten är nordisk, så säg vad som gäller för tält där (texterna finns i gemensam.js)
const UTL = Flyt.TALT;
const tipsPop = t => `<b>${esc(t.n)}</b><br><small>${t.latt ? 'Passar nybörjare · ' : t.lang ? 'Lång led · ' : ''}${esc(t.tid)}</small><p style="margin:6px 0">${esc(t.txt)}</p>${t.obs ? `<p class="note" style="margin:0 0 6px">${esc(t.obs)}</p>` : ''}${UTL[t.r] ? `<p class="note" style="margin:0 0 6px"><b>Tält i ${esc(t.r)}:</b> ${UTL[t.r]}</p>` : ''}<div class="links"><a href="${gnav(t.park || t.p)}" target="_blank" rel="noopener">Kör hit</a>${t.w ? `<a href="${esc(t.w)}" target="_blank" rel="noopener">Läs mer: ${esc(sida(t.w))}</a>` : ''}</div>` + (harRutt(t) ? `<button class="btn" style="margin-top:8px;width:100%" data-tips="${t.id}">Använd rutten</button>${t.runda || t.led ? '' : `<button class="btn alt" style="margin-top:6px;width:100%" data-tips="${t.id}" data-retur="1">Tur och retur</button>`}` : '');
async function anvand(id, retur) { const t = TIPS.find(q => q.id === id); if (!t || !harRutt(t)) return; let P = t.linje && avkoda(t.linje), lager = [];
  if (t.led) { flash('Hämtar leden…'); try { const l = await lasLed(id); P = avkoda(l.linje); lager = l.lager.map(p => [p[0], p[1]]); } catch (e) { return flash('Leden kunde inte hämtas just nu. Försök igen om en stund'); } } if (!P) { flash('Ritar rutten i vattnet…'); try { const R = await Vattna.vattna(t.via, A.waterTile, A.undvik); if (!R.ok) throw 0; P = R.pts; } catch (e) { return flash('Kunde inte läsa vattnet just nu. Försök igen om en stund'); } }
  const R2 = retur ? [...P, ...P.slice(0, -1).reverse()] : P, kvar = A.laggUndan(R2); snap(); A.nyRutt && A.nyRutt(); A.S = { ...A.blank(), name: t.n, pts: R2, park: t.park ? [...t.park] : null, nights: lager, hem: lager.map(() => 0), orordN: lager.length, tips: t.id, orord: JSON.stringify(R2).length };
  $('tripName').value = t.n; map.closePopup(); update(); if (innerWidth < 900) $('sheet').classList.add('min'); map.fitBounds(P, A.FITP()); flash(kvar ? 'Rutten är inlagd. Er förra tur ligger under Turer' : lager.length ? `Leden är inlagd med ${lager.length} förslag på nattläger` : 'Rutten är inlagd. Tryck Ångra om ni ändrar er'); }
function visaTips(id) { const t = TIPS.find(q => q.id === id); if (!t) return; $('hint').classList.add('fade'); if (innerWidth < 900) $('sheet').classList.add('min'); map.setView(t.p, 13, { animate: false }); L.popup({ ...pad(), offset: [0, -12] }).setLatLng(t.p).setContent(tipsPop(t)).openOn(map); }
const gTips = L.layerGroup();
for (const t of TIPS) t.m = L.marker(t.p, { icon: L.divIcon({ className: '', html: `<div class="fore t${t.lang ? ' lg' : ''}" title="${esc(t.n)}">★</div>`, iconSize: [30, 30], iconAnchor: [15, 34] }), zIndexOffset: 400, keyboard: false }).bindPopup(() => tipsPop(t), { ...pad(), offset: [0, -26] });
// utzoomat ligger stjärnorna på varandra: visa bara så många som får plats, resten dyker upp när man zoomar in
function gallra() { const z = map.getZoom(), q = [], oppen = map._popup && map._popup.isOpen() && map._popup._source; for (const t of TIPS) { const p = map.project(t.p, z), krock = z < 11 && q.some(o => Math.abs(o.x - p.x) < 27 && Math.abs(o.y - p.y) < 29); if (krock && t.m !== oppen) gTips.removeLayer(t.m); else { q.push(p); gTips.addLayer(t.m); } } }
gallra(); map.on('zoomend', gallra);
if (window.flytMeny) flytMeny({ map, TIPS, WATERS: A.WATERS, UTL, esc, hav, avkoda, visaTips, goWater: A.goWater, sokHela: A.sokHela });
// listan under Turer: närmast först, med urval
const URVAL = [['alla', 'Alla', () => 1], ['latt', 'Nybörjare', t => t.latt], ['kort', 'Under 10 km', t => t.km <= 10 && !t.lang], ['dag', 'Heldag', t => t.km > 10 && !t.lang], ['hav', 'Hav', t => t.v === 'hav'], ['sjo', 'Sjö', t => t.v === 'sjö'], ['a', 'Å och kanal', t => t.v === 'å' || t.v === 'kanal'], ['lang', 'Flera dagar', t => t.lang], ['utl', 'Utomlands', t => UTL[t.r]]];
let val = 'alla', antal = 8;
function tipsLista() { const c = map.getCenter(), sverige = map.getZoom() < 7, F = URVAL.find(u => u[0] === val), L2 = TIPS.filter(F[2]).map(t => ({ t, d: hav([c.lat, c.lng], t.p) })).sort((a, b) => a.d - b.d);
  $('foreTips').innerHTML = `<h3>Turförslag</h3><div class="chips" style="padding-top:2px">${URVAL.map(u => `<button data-urval="${u[0]}" class="${u[0] === val ? 'on' : ''}" aria-pressed="${u[0] === val}">${u[1]}</button>`).join('')}</div><p class="note">${L2.length} turer. ${sverige ? 'Zooma in på kartan där ni vill paddla, så hamnar de närmaste först.' : 'Närmast kartans mitt först.'}</p>` + L2.slice(0, antal).map(({ t, d }) => `<div class="row"><div><b><span class="fore t">★</span>${esc(t.n)}</b><small>${t.latt ? '<b style="display:inline;color:#1f8a4c">Nybörjare</b> · ' : ''}${esc(t.tid)}${sverige || UTL[t.r] && d > 60 ? ' · ' + esc(t.r) : d > 1 ? ` · ${Math.round(d)} km bort` : ''}<br>${esc(t.kort)}</small></div><div class="links"><button class="lk" data-visatips="${t.id}">Visa</button>${harRutt(t) ? `<button class="lk" data-tips="${t.id}">Använd rutten</button>` : ''}</div></div>`).join('') + (L2.length > antal ? `<button class="btn alt" data-flertips style="width:100%;margin-top:8px">Visa fler (${L2.length - antal} till)</button>` : ''); }
tipsLista(); let Tt; map.on('moveend', () => { clearTimeout(Tt); Tt = setTimeout(() => { antal = 8; tipsLista(); }, 500); });
$('foreTips').addEventListener('click', e => { const u = e.target.closest('[data-urval]'); if (u) { val = u.dataset.urval; antal = 8; tipsLista(); } else if (e.target.closest('[data-flertips]')) { antal += 12; tipsLista(); } });

// --- kartan ---
let T, nr = 0;
const ny = () => { clearTimeout(T); T = setTimeout(() => rita().catch(() => {}), 450); };
const vy = () => { const b = map.getBounds(); return { s: b.getSouth(), n: b.getNorth(), w: b.getWest(), e: b.getEast() }; };
async function rita() { const z = map.getZoom(), b = vy(), id = ++nr; visa(z, b, []); let H = [];
  const jobb = []; if (on.p && !on.h && z >= 13) butiker(b, 24).then(() => { if (id === nr) visa(z, b, H); });
  if (on.u && z >= 10) for (const [x, y] of rutor('h', b, 6)) jobb.push(['h', x, y]); if (on.p && z >= 13) for (const [x, y] of rutor('p', b, 6)) jobb.push(['p', x, y]);
  if (z >= 13) { const f = jobb.findIndex(q => q[0] === 'p'); if (f > 1) jobb.splice(1, 0, ...jobb.splice(f)); }   // inzoomat: parkeringen här före uthyrare längre bort
  if (on.h && z >= 13) butiker(b, 24).then(h => { H = h; if (id === nr) visa(z, b, H); });
  for (const [k, x, y] of jobb) { if (id !== nr) return; const c = cell.get(k + x + ',' + y); if (c && c.data) continue; await hamta(k, x, y); if (id === nr) visa(z, b, H); } }
function visa(z, b, H) { if (map.getZoom() !== z) return; const alla = []; if (on.u && z >= 8) alla.push(...uthyrare(b)); if (z >= 13) { if (on.p) alla.push(...park(b).sort((p, q) => (q.lang ? 1 : 0) - (p.lang ? 1 : 0) || (q.ant || 0) - (p.ant || 0))); if (on.h) alla.push(...H.filter(o => o.vikt < (z < 14 ? 2 : z < 15 ? 3 : 9)).sort((p, q) => p.vikt - q.vikt)); }
  const oppen = map._popup && map._popup.isOpen() && map._popup._source && map._popup._source._fore; lager.eachLayer(l => { if (l._fore !== oppen) lager.removeLayer(l); });
  const tagna = []; for (const o of alla) { const q = map.latLngToContainerPoint(o.p), r = o.kat === 'u' ? 16 : z >= 16 ? 18 : z >= 14.5 ? 34 : z >= 13.6 ? 48 : 74; if (tagna.some(t => { const g = t[2] && z >= 13 ? 17 : r; return Math.abs(t[0] - q.x) < g && Math.abs(t[1] - q.y) < g; })) continue; tagna.push([q.x, q.y, o.kat === 'u']); const key = o.kat + o.p; if (key === oppen) continue; const s = o.kat === 'u' ? 30 : 22;
    const l = L.marker(o.p, { icon: L.divIcon({ className: '', html: `<div class="fore ${o.kat}${o.lang ? ' lang' : ''}${o.kort ? ' kort' : ''}" title="${esc(namn(o))}">${KAT[o.kat].i}</div>`, iconSize: [s, s], iconAnchor: [s / 2, s / 2] }), zIndexOffset: o.kat === 'u' ? 200 : -200, keyboard: false }).bindPopup(() => pop(o), pad()); l._fore = key; l.addTo(lager); } }
map.on('moveend', ny);
document.addEventListener('click', e => { const q = s => e.target.closest && e.target.closest(s), a = q('[data-stall]'), c = q('[data-borja]'), d = q('[data-fram]'), t = q('[data-tips]'), vt = q('[data-visatips]'); if (t) anvand(t.dataset.tips, !!t.dataset.retur); if (vt) visaTips(vt.dataset.visatips);
  if (a) { snap(); A.S.park = a.dataset.stall.split(',').map(Number); map.closePopup(); update(); flash('Bilen står här. Läs skylten för längsta tid'); }
  if (c) { snap(); A.S.pts = [c.dataset.borja.split(',').map(Number)]; map.closePopup(); update(); setMode('draw'); }
  if (d) { const p = d.dataset.fram.split(',').map(Number); if (innerWidth < 900) $('sheet').classList.add('min'); map.setView(p, Math.max(15, map.getZoom())); } });

// --- knappar i kartmenyn ---
const st = document.createElement('style'); st.textContent = `.fore{display:grid;place-items:center;width:22px;height:22px;box-sizing:border-box;border-radius:6px;background:#fff;border:2px solid #1d5fd6;font-size:12px;line-height:1;box-shadow:0 1px 4px rgba(0,0,0,.45)}.fore.u{width:30px;height:30px;border-radius:50%;border-color:#0e7490;font-size:17px}.fore.t{width:30px;height:30px;border-radius:50% 50% 50% 4px;background:#d6147f;border-color:#fff;color:#fff;font-size:16px}.fore.t.lg{background:#7a2ea0}.fore.p{background:#1d4ed8;border-color:#fff;color:#fff;font:800 13px/1 Overpass,sans-serif}.fore.p.lang{box-shadow:0 0 0 3px #22c55e,0 1px 4px rgba(0,0,0,.45)}.fore.p.kort{background:#7b8794}.foreL .row .fore{display:inline-grid;vertical-align:-5px;margin-right:7px}.foreL .row{display:block}.foreL .links{display:flex;gap:18px;margin-top:2px}.foreL .links a,.foreL button.lk{min-height:44px}.foreL button.lk{border:0;background:none;padding:6px 0;font:inherit;font-weight:700;color:var(--link,#1d5fd6);cursor:pointer}`; document.head.append(st);
const tipsLager = () => on.t ? gTips.addTo(map) : gTips.remove(); tipsLager();
const spara = () => { try { localStorage.setItem('flyt.fore', JSON.stringify(on)); } catch (e) {} };
for (const [k, id] of [['u', 'tHyra'], ['h', 'tHandla'], ['p', 'tParkera'], ['t', 'tTips']]) { const b = $(id); b.classList.toggle('on', !!on[k]); b.onclick = () => { on[k] = on[k] ? 0 : 1; spara(); tipsLager(); b.classList.toggle('on', !!on[k]); rita().catch(() => {}); const z = map.getZoom(); flash(k === 't' ? (on.t ? 'Stjärnor visar färdiga turförslag' : 'Turförslag dolda') : !on[k] ? KAT[k].n + ' dolt' : k === 'u' ? (z < 10 ? 'Zooma in för fler uthyrare' : 'Tryck på 🛶 för tider och telefon') : z < 13 ? 'Zooma in för att se ' + (k === 'h' ? 'butiker' : 'parkeringar') : k === 'p' ? 'Grön ring: betalas per dygn' : 'Matbutiker, närbutiker och friluft'); }; }

// --- listorna i panelen ---
let Lid = 0;
const rad = (o, d) => `<div class="row"><div><b><span class="fore ${o.kat}${o.lang ? ' lang' : ''}${o.kort ? ' kort' : ''}">${KAT[o.kat].i}</span>${esc(namn(o))}</b><small>${avst(d)} från ${o.fran}${o.kat === 'u' ? ' · ' + esc(typ(o)) + (o.o ? ' · ' + tid(o.o) : '') : o.kat === 'h' ? ' · ' + o.sort : (pRad(o) ? ' · ' + pRad(o) : '') + (o.txt ? '<br>' + esc(o.txt) : '')}</small></div><div class="links"><button class="lk" data-fram="${o.p}">Visa</button>${o.w ? `<a href="${esc(o.w)}" target="_blank" rel="noopener">Sida</a>` : ''}${o.tel ? `<a href="tel:${esc(o.tel.replace(/[^+\d]/g, ''))}">Ring</a>` : ''}${o.kat === 'p' ? `<button class="lk" data-stall="${o.p}">Ställ bilen</button>` : ''}</div></div>`;
async function listor() { const poi = $('pPoi').classList.contains('on'), car = $('pCar').classList.contains('on'); if (!poi && !car) return; const id = ++Lid, el = $(poi ? 'forePoi' : 'foreCar'); let p = A.S.pts[0], fran = 'starten'; if (!p) { if (map.getZoom() < 9) { el.innerHTML = '<p class="empty">Zooma in på kartan eller rita en rutt, så visas vad som finns i närheten.</p>'; return; } const c = map.getCenter(); p = [c.lat, c.lng]; fran = 'kartans mitt'; }
  const nara = (a, km, n, s) => a.map(o => ({ o: { ...o, fran }, d: hav(p, o.p) })).filter(q => q.d <= km).sort(s || ((x, y) => x.d - y.d)).slice(0, n).map(q => rad(q.o, q.d)).join('');
  let H = null; const klar = () => { if (id !== Lid) return; const vantar = o => o ? '<p class="empty">Letar…</p>' : '';
    if (poi) { const u = nara(uthyrare(runt(p, 25)), 25, 6), h = H && nara(H, 3, 60, (x, y) => (x.d + x.o.vikt * .6) - (y.d + y.o.vikt * .6)).split('<div class="row">').slice(0, 7).join('<div class="row">'); el.innerHTML = `<h3>Hyra kajak, SUP och kanot</h3>${u || vantar(kvar) || '<p class="empty">Ingen uthyrare i kartan inom 25 km.</p>'}<h3>Handla före turen</h3>${h || (H ? '<p class="empty">Ingen butik i kartan inom 3 km. Handla på vägen dit.</p>' : vantar(1))}<p class="note">Uthyrare har ofta öppet bara på sommaren. Ring eller boka innan ni åker.</p><h3>Längs rutten</h3>`; }
    else { const l = nara(park(runt(p, 2.5)), 2.5, 7, (x, y) => (x.d - (x.o.lang ? .6 : 0) + (x.o.kort ? 2 : 0)) - (y.d - (y.o.lang ? .6 : 0) + (y.o.kort ? 2 : 0))); el.innerHTML = `<h3>Parkering nära ${fran}</h3>${l || vantar(kvar) || '<p class="empty">Ingen allmän parkering i kartan inom 2,5 km.</p>'}<p class="note">Grön ring betyder att det går att betala per dygn. För övriga vet kartan inte hur länge man får stå, så läs skylten eller fråga uthyraren innan ni lämnar bilen i flera dygn.</p>`; } };
  let kvar = 1; klar(); const R = poi ? rutor('h', runt(p, 9), 4) : rutor('p', runt(p, 1.6), 6); butiker(runt(p, poi ? 3 : 1.8), 36).then(h => { H = h; klar(); });
  for (const [x, y] of R) { await hamta(poi ? 'h' : 'p', x, y); if (id !== Lid) return; klar(); } kvar = 0; klar(); }
let Lt; const listaSnart = t => { clearTimeout(Lt); Lt = setTimeout(() => listor().catch(() => {}), t); };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-p]'); if (b) listaSnart(30); });
let sist = ''; A.vidAndring = () => { const k = A.S.pts[0] ? A.S.pts[0].map(q => q.toFixed(3)).join() : ''; if (k !== sist) { sist = k; listaSnart(700); } };
map.on('moveend', () => { if (!A.S.pts.length) listaSnart(700); });
window.__fore = { A, map, lager };
ny();
};
