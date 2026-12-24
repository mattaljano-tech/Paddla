// Säkerhetskopia: alla sparade turer i en fil, som går att läsa in på en annan telefon. Inget skickas till någon server.
window.Kopia = (() => {
  let A = null; const NAR = 'flyt.kopia', ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const punkt = p => Array.isArray(p) && p.length >= 2 && Number.isFinite(+p[0]) && Number.isFinite(+p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180 ? [+(+p[0]).toFixed(6), +(+p[1]).toFixed(6)] : null;
  // en tur ur en fil är okänd data: bara det som är rimligt följer med
  function ren(t) { if (!t || !Array.isArray(t.pts) || t.pts.length > 20000) return null; const pts = t.pts.map(punkt); if (pts.includes(null) || !pts.length) return null; const nights = (Array.isArray(t.nights) ? t.nights : []).map(punkt).filter(Boolean).slice(0, Flyt.MAXDAGAR), ut = { id: Number.isFinite(+t.id) ? +t.id : Date.now(), name: String(t.name || 'Tur').slice(0, 80), pts, park: punkt(t.park), nights, hem: nights.map((_, i) => t.hem && t.hem[i] ? 1 : 0) };
    if ((window.TURER || []).some(x => x.id === t.tips)) { ut.tips = t.tips; if (Number.isFinite(t.orord)) ut.orord = t.orord; if (Number.isFinite(t.orordN)) ut.orordN = t.orordN; } if (t.auto) ut.auto = 1; return ut; }
  const lika = (a, b) => JSON.stringify([a.name, a.pts.map(p => p.map(v => (+v).toFixed(5))), (a.nights || []).length]) === JSON.stringify([b.name, b.pts.map(p => p.map(v => (+v).toFixed(5))), (b.nights || []).length]);
  function text() { const T = A.store.get(), n = +ls(NAR) || 0, d = n ? Math.round((Date.now() - n) / 864e5) : -1; const el = A.$('kopiaT'); if (!el) return;
    el.textContent = !T.length ? 'Era turer sparas bara i den här telefonen eller datorn. Har ni en kopia från en annan telefon kan ni läsa in den här.' : 'Turerna finns bara i den här telefonen eller datorn. Med en kopia får ni tillbaka dem om den byts ut. ' + (d < 0 ? 'Ingen kopia är gjord än.' : d === 0 ? 'Senaste kopian är från i dag.' : `Senaste kopian är ${Flyt.antal(d, 'dag', 'dagar')} gammal.`); }
  async function ut() { const T = A.store.get(), nu = A.S; if (nu.pts.length > 1 && !T.some(t => lika(t, nu))) T.unshift({ ...JSON.parse(JSON.stringify(nu)), name: nu.name || 'Ny tur' }); if (!T.length) return A.flash('Inga turer att kopiera än');
    const d = new Date(), namn = `Flyt turer ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, body = JSON.stringify({ flyt: 1, gjord: d.toISOString(), turer: T, installningar: Object.fromEntries(A.SETS.map(id => [id, A.$(id).value])) });
    const klar = () => { ls(NAR, String(Date.now())); text(); A.flash(`${Flyt.antal(T.length, 'tur', 'turer')} i kopian`); };
    // på telefon: dela filen till e-post eller molnet. Annars laddas den ner.
    try { const f = new File([body], namn, { type: 'application/json' }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: namn }); return klar(); } } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' })); a.download = namn; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); klar(); }
  function las(txt) { let j; try { j = JSON.parse(txt); } catch (e) { return { fel: 'Filen går inte att läsa. Välj en kopia som är gjord i Flyt' }; } if (!j || j.flyt !== 1 || !Array.isArray(j.turer)) return { fel: 'Det där är ingen kopia från Flyt' };
    const T = A.store.get(), nya = j.turer.slice(0, 500).map(ren).filter(Boolean), lagg = nya.filter(t => !T.some(x => lika(x, t))); let id = Date.now(); for (const t of lagg) if (T.some(x => x.id === t.id)) t.id = ++id; T.push(...lagg); A.store.set(T);
    // fick allt plats? Då finns turerna där när listan läses igen
    if (A.store.get().length !== T.length) return { fel: 'Turerna fick inte plats i webbläsaren' }; return { nya: lagg.length, fanns: nya.length - lagg.length, trasiga: j.turer.length - nya.length }; }
  function starta(a) { A = a; A.$('kopiaUt').onclick = () => ut().catch(e => { console.warn('Flyt: kopia', e); A.flash('Kopian kunde inte göras'); }); A.$('kopiaIn').onclick = () => A.$('kopiaFil').click();
    A.$('kopiaFil').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 2e7) return A.flash('Filen är för stor för att vara en kopia från Flyt'); const r = las(await f.text()); if (r.fel) return A.flash(r.fel); A.tripsList(); text(); A.flash(r.nya ? `${Flyt.antal(r.nya, 'tur', 'turer')} inlästa${r.fanns ? `, ${r.fanns} fanns redan` : ''}` : r.fanns ? 'Alla turer i kopian finns redan här' : 'Kopian innehöll inga turer'); };
    text(); }
  return { starta, text, las, ren };
})();
