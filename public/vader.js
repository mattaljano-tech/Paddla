// Väder för paddelturer: prognos (Open-Meteo) eller normalväder (snitt av 5 år), en plats per dagsetapp
window.Vader = (() => {
  const V = 'temperature_2m,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,relative_humidity_2m,weather_code';
  const ymd = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const day0 = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
  const addD = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
  const q = P => `latitude=${P.map(p=>p[0].toFixed(3)).join()}&longitude=${P.map(p=>p[1].toFixed(3)).join()}&hourly=${V}&wind_speed_unit=ms&timezone=auto`;   // tider i platsens egen tidszon
  const pack = h => ({t:h.temperature_2m, p:h.precipitation, w:h.wind_speed_10m, g:h.wind_gusts_10m, dir:h.wind_direction_10m, c:h.cloud_cover, rh:h.relative_humidity_2m||h.cloud_cover.map(()=>75), wc:h.weather_code||null});
  const FALT = ['t','p','w','g','dir','c','rh','wc'], MAXD = 14;

  // en fråga för alla platser; svaret är en lista när platserna är flera
  async function hamta(bas, P, s, e){
    const r = await (await fetch(`https://${bas}?${q(P)}&start_date=${ymd(s)}&end_date=${ymd(e)}`)).json(), l = Array.isArray(r) ? r : [r];
    if(l.length < P.length || l.some(x => !x.hourly)) throw new Error(l[0].reason||'inget väder');
    return l.map(x => pack(x.hourly));
  }
  // platserna (en per dag) samlas ihop om de ligger nära varandra, så att det blir få platser att fråga om
  function platser(pts, days, steg, max){
    const P = [], ix = [];
    for(let i=0;i<days;i++){ const p = pts[Math.min(i, pts.length-1)]; let j = P.findIndex(o => Math.abs(o[0]-p[0])<steg && Math.abs(o[1]-p[1])<steg*2);
      if(j<0){ if(P.length<max){ P.push(p); j=P.length-1; } else { let b=1e9; P.forEach((o,k)=>{ const d=Math.hypot(o[0]-p[0],(o[1]-p[1])/2); if(d<b){ b=d; j=k; } }); } } ix.push(j); }
    return {P, ix};
  }
  // dag i tas från sin egen plats (natten efter dagen läses från nästa dygn på samma plats)
  const satt = (L, ix, days) => { const ut = {}; for(const f of FALT){ if(!L[0][f]){ ut[f]=null; continue; } ut[f]=[]; for(let i=0;i<days;i++) ut[f].push(...L[ix[i]][f].slice(i*24,i*24+24)); } return ut; };

  // pts = [lat, lon] eller en punkt per dag
  async function get(pts, start, days){
    if(typeof pts[0] === 'number') pts = [pts];
    start = day0(start); days = Math.max(1, Math.min(MAXD, days|0));
    const end = addD(start, days-1), today = day0(new Date()), lat = pts[0][0];
    const lead = Math.round((start - today)/864e5), leadEnd = Math.round((end - today)/864e5);
    if((lead >= -80 && leadEnd <= 15) || leadEnd < -80){
      const {P, ix} = platser(pts, days, .1, 8), L = await hamta(leadEnd < -80 ? 'archive-api.open-meteo.com/v1/archive' : 'api.open-meteo.com/v1/forecast', P, start, end);
      return {kind: lead < 0 ? 'historik' : 'prognos', start, days, lat, platser:P.length, ...satt(L, ix, days)};
    }
    // långt fram: samma datum de fem senaste åren som redan har varit
    const {P, ix} = platser(pts, days, .5, 3);
    let y0 = start.getFullYear(); while(addD(new Date(y0, start.getMonth(), start.getDate()), days-1) > addD(today,-6)) y0--;
    const res = await Promise.all([0,1,2,3,4].map(async k => { const s = new Date(y0-k, start.getMonth(), start.getDate()); try{ return satt(await hamta('archive-api.open-meteo.com/v1/archive', P, s, addD(s, days-1)), ix, days); }catch(e){ return null; } }));
    const ok = res.filter(Boolean); if(!ok.length) throw new Error('inget väder');
    const n = Math.min(...ok.map(r=>r.t.length)), mitt = k => Array.from({length:n}, (_,i) => { const l = ok.map(r=>r[k][i]??0).sort((a,b)=>a-b); const m = l[(l.length-1)>>1]; return m >= .2 ? m : 0; }), avg = k => Array.from({length:n}, (_,i) => ok.reduce((s,r)=>s+(r[k][i]??0),0)/ok.length);
    return {kind:'normal', years: ok.length, start, days, lat, platser:P.length, t:avg('t'), p:avg('p'), pm:mitt('p'), w:avg('w'), g:avg('g'), c:avg('c'), rh:avg('rh'), dir:ok[0].dir.slice(0,n), wc:null, ar: ok.map(r => ({w:r.w, g:r.g}))};
  }

  // Vattnets temperatur vid ytan. Till havs finns den i Open-Meteos havsdata. Sjöar och åar mäts inte, så där räknas den ut från luften:
  // ytan följer medeltemperaturen de senaste tre veckorna, men ligger efter på våren och håller värmen på hösten. Hellre för kallt än för varmt.
  const EFTER = [0,0,-1,-2,-2,-1,0,0,1,2,1,0];
  async function vatten(p, date, hav){
    const d = day0(date), today = day0(new Date()), lead = Math.round((d-today)/864e5), pos = `latitude=${p[0].toFixed(2)}&longitude=${p[1].toFixed(2)}`, dag = async (bas, s, e, v) => { const j = await (await fetch(`https://${bas}?${pos}&daily=${v}&timezone=auto&start_date=${ymd(s)}&end_date=${ymd(e)}`)).json(); return ((j.daily||{})[v]||[]).filter(x => x!==null); };
    if(hav && lead >= -80 && lead <= 6){ try{ const j = await (await fetch(`https://marine-api.open-meteo.com/v1/marine?${pos}&hourly=sea_surface_temperature&timezone=auto&start_date=${ymd(d)}&end_date=${ymd(d)}`)).json(), l = ((j.hourly||{}).sea_surface_temperature||[]).filter(x => x!==null); if(l.length) return {t:Math.round(l.reduce((a,b)=>a+b)/l.length), matt:1}; }catch(e){} }
    let l = [], normal = 0;
    if(lead >= -60 && lead <= 15) l = await dag('api.open-meteo.com/v1/forecast', addD(d,-20), d, 'temperature_2m_mean');
    else { normal = lead > 15 ? 1 : 0; let y = d.getFullYear(); while(new Date(y, d.getMonth(), d.getDate()) > addD(today,-6)) y--; for(const k of normal ? [0,1] : [0]){ const e = new Date(y-k, d.getMonth(), d.getDate()); l.push(...await dag('archive-api.open-meteo.com/v1/archive', addD(e,-20), e, 'temperature_2m_mean')); } }
    if(l.length < 10) throw new Error('ingen temperatur');
    return {t:Math.max(0, Math.round(l.reduce((a,b)=>a+b)/l.length + EFTER[d.getMonth()])), normal}; }

  const compass = d => ['N','NO','O','SO','S','SV','V','NV'][Math.round(((d%360)+360)%360/45)%8];
  const r1 = x => (Math.round(x*10)/10).toString().replace('.',',');

  // Vindgränser i m/s per farkost: från och med "se" krävs lä och vana, från och med "stanna" (eller så hårda byar) är rådet att ligga kvar.
  // En SUP fångar mest vind och blir svårstyrd först. Gränserna är satta för vanliga motionärer.
  const VIND = {sup:{se:4, stanna:6, by:9}, kanot:{se:5, stanna:8, by:11}, kajak:{se:6, stanna:10, by:14}};
  const FARK = {sup:'SUP', kanot:'kanot', kajak:'kajak'};

  // tips per dag. start = timme då ni börjar paddla, hours = timmar ute på vattnet, craft = sup, kajak eller kanot
  function day(W, i, start=9, hours=5, craft='kajak'){
    const at = (a,b) => { const out=[]; for(let h=a; h<b; h++){ const k=i*24+h; if(k>=0 && k<W.t.length) out.push(k); } return out; };
    const s0 = Math.max(0, Math.min(22, Math.floor(start))), pad = at(s0, Math.max(s0+1, Math.min(24, Math.ceil(start+hours)))), night = at(22, 30), all = at(0,24);
    if(!pad.length) return null;
    const mx = (ks,a) => Math.max(...ks.map(k=>W[a][k])), mn = (ks,a) => Math.min(...ks.map(k=>W[a][k])), sum = (ks,a) => ks.reduce((s,k)=>s+W[a][k],0);
    const normal = W.kind==='normal', G = VIND[craft]||VIND.kajak;
    const s = {tmin:mn(pad,'t'), tmax:mx(pad,'t'), wmax:mx(pad,'w'), gmax:mx(pad,'g'), rain:sum(pad,'p'), rainDay:sum(all,'p'),
      nightMin: night.length? mn(night,'t'):null, nightRain: night.length? sum(night,'p'):0, nightWind: night.length? mx(night,'w'):0,
      dir: compass(W.dir[pad[Math.floor(pad.length/2)]]), nightDir: night.length? compass(W.dir[night[0]]):'', cloud: sum(pad,'c')/pad.length,
      varst: normal&&W.ar ? Math.max(...W.ar.map(a=>Math.max(...pad.map(k=>a.w[k]??0)))) : null};
    const D = addD(W.start, i), month = D.getMonth()+1, coldWater = month<=5 || month>=9 || (W.lat||0)>62;
    const clothes = ['Flytväst på hela tiden på vattnet'], advice = [];
    // kläder: vattnet avgör, inte luften
    if(s.tmax < 12 || coldWater) clothes.push('Kallt vatten: torrdräkt eller våtdräkt. Ylle eller fleece räcker inte om ni hamnar i vattnet');
    if(s.tmax < 12) clothes.push('Ullunderställ under dräkten, mössa och paddelhandskar');
    else if(s.tmax < 17) clothes.push('Ullunderställ eller tunn fleece, vindjacka över');
    else if(s.tmax < 23) clothes.push('T-shirt i ull eller syntet, lätta byxor, vindjacka lätt åtkomlig');
    else clothes.push('Tunn UV-tröja, keps och solkräm. Drick mycket vatten');
    if(s.rain >= 1) clothes.push('Regnjacka och regnbyxor på, sovsäcken i torrsäck');
    else if(s.rain > 0.2) clothes.push('Regnjackan överst i packningen');
    if(s.wmax >= 6 && s.tmax < 18) clothes.push('Vinden kyler: mössa och handskar till pauserna');
    if(s.nightMin !== null){
      if(s.nightMin < 8) clothes.push(`Kall natt (${r1(s.nightMin)}°): underquilt eller liggunderlag i hängmattan, mössa och torra ullstrumpor`);
      else if(s.nightMin < 13) clothes.push(`Sval natt (${r1(s.nightMin)}°): liggunderlag i hängmattan, kylan kommer underifrån`);
    }
    // råd om is, åska, paus och vind
    if((month>=12 || month<=3) && (W.lat||0)>55.5 && s.tmax < 6) advice.push('Vinter: sjöar och vikar kan vara isbelagda. Fråga någon på plats innan ni åker.');
    let farligt = advice.length>0;
    if(W.wc){ const ask = pad.filter(k => W.wc[k] >= 95); if(ask.length){ farligt = true; advice.push(`Risk för åska runt ${String(ask[0]%24).padStart(2,'0')}–${String(Math.min(24,ask[ask.length-1]%24+1)).padStart(2,'0')}. Håll er på land då, och gå i land direkt om ni hör åska.`); } }
    const fark = FARK[craft]||'kajak';
    if(s.wmax >= G.stanna || s.gmax >= G.by){ farligt = true; advice.push(normal ? `Det brukar blåsa mycket den här tiden (snitt upp mot ${r1(s.wmax)} m/s). Ha en reservplan.` : `För hård vind för ${fark} (upp mot ${r1(s.wmax)} m/s, byar ${r1(s.gmax)}). Ligg kvar på land den här dagen.`); }
    else {
      const bad = pad.filter(k => W.w[k] >= Math.max(G.se,G.stanna-1.5) || W.g[k] >= G.by*.85 || W.p[k] >= 2);
      if(bad.length && !normal){ farligt = true; const h0 = bad[0]%24, h1 = Math.min(24, bad[bad.length-1]%24+1);
        advice.push(`Sämst mellan ${String(h0).padStart(2,'0')} och ${String(h1).padStart(2,'0')}: ${W.g[bad[0]]>=G.by*.85?'byig vind':W.p[bad[0]]>=2?'kraftigt regn':'frisk vind'}. Planera en paus på land då.`); }
      if(s.wmax >= G.se){ farligt = true; advice.push(`Vind från ${s.dir}, känns tydligt i ${fark}. Paddla i lä längs stränder och öar och undvik stora öppna fjärdar.`); }
    }
    if(normal) advice.push(s.varst!==null && s.varst >= s.wmax+1 ? `Blåsigaste året av ${W.years} nådde vinden ${r1(s.varst)} m/s den här dagen.${s.varst>=G.stanna?` Det är för mycket för ${fark}.`:''}` : '');
    if(s.tmax >= 25) advice.push('Varmt: lägg långlunchen mitt på dagen och paddla morgon och kväll.');
    if(s.nightMin !== null && (s.nightRain > (normal?1.5:0.3) || s.nightWind >= 5)) advice.push(`Natten: ${[s.nightRain>(normal?1.5:0.3)&&'regn',s.nightWind>=5&&'vind'].filter(Boolean).join(' och ')} från ${s.nightDir}. Spänn tarpen lågt mot den sidan och välj läge i skogen, inte ute på udden.`);
    const rad = advice.filter(Boolean);
    if(!rad.length) rad.push(normal ? 'Brukar vara lugnt den här tiden. Det är ett snitt och ingen prognos, så kolla vädret igen dagarna innan.' : `Fint väder för ${fark}.`);
    return {s, clothes, advice:rad, farligt};
  }

  // aktuellt väder för en tidpunkt (dag i, timme h, decimaler ok). Långt fram används det mittersta av de fem åren för regnet: ett enda blött år ska inte ge regn, och inte heller några droppar (under 0,2 mm i timmen).
  function now(W, i, h){
    const k = Math.max(0, Math.min(W.t.length-1, i*24+Math.floor(h)));
    return {t:W.t[k], p:(W.pm||W.p)[k], w:W.w[k], g:W.g[k], dir:W.dir[k], c:W.c[k]/100, rh:W.rh?W.rh[k]:75};
  }
  // dimma: f = tät dimma (fuktigt och nästan vindstilla), m = tunt dis över vattnet lugna morgnar och kvällar
  function dis(wx, h){
    if(!wx) return {f:0, m:0}; const cl=x=>Math.max(0,Math.min(1,x)), rh=wx.rh==null?75:wx.rh, lugn=cl((3.4-wx.w)/2.2), hh=((h%24)+24)%24;
    const f=cl((rh-95.5)/3.5)*lugn*(wx.p>.3?.4:1)+Math.min(.22,wx.p*.10);
    const morgon=Math.exp(-(((hh-5.6)/2.1)**2)), kvall=.55*Math.exp(-(((hh-22.6)/1.5)**2));
    return {f:cl(f), m:cl(Math.max(f*.9,(morgon+kvall)*lugn*cl((rh-80)/14)*(1-wx.c*.45)))};
  }
  const label = W => W.kind==='prognos' ? 'Prognos' : W.kind==='historik' ? 'Så blev vädret' : `Så brukar det vara (snitt av ${W.years} år, ingen prognos)`;
  return {get, day, now, dis, compass, label, r1, vatten, VIND, MAXD};
})();
