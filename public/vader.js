// Väder för paddelturer: prognos (Open-Meteo) eller normalväder (snitt av 5 år)
window.Vader = (() => {
  const V = 'temperature_2m,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,relative_humidity_2m';
  const ymd = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const day0 = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
  const addD = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
  const q = (lat,lon) => `latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&hourly=${V}&wind_speed_unit=ms&timezone=Europe%2FStockholm`;
  const pack = h => ({t:h.temperature_2m, p:h.precipitation, w:h.wind_speed_10m, g:h.wind_gusts_10m, dir:h.wind_direction_10m, c:h.cloud_cover, rh:h.relative_humidity_2m||h.cloud_cover.map(()=>75), pp:h.precipitation.map(x=>x>0.1?100:0)});

  async function get(lat, lon, start, days){
    start = day0(start); days = Math.max(1, Math.min(14, days|0));
    const end = addD(start, days-1), today = day0(new Date());
    const lead = (start - today)/864e5, leadEnd = (end - today)/864e5;
    if(lead >= -80 && leadEnd <= 15){
      const r = await (await fetch(`https://api.open-meteo.com/v1/forecast?${q(lat,lon)}&start_date=${ymd(start)}&end_date=${ymd(end)}`)).json();
      if(!r.hourly) throw new Error(r.reason||'inget väder');
      return {kind: lead < 0 ? 'historik' : 'prognos', start, days, ...pack(r.hourly)};
    }
    if(leadEnd < -80){
      const r = await (await fetch(`https://archive-api.open-meteo.com/v1/archive?${q(lat,lon)}&start_date=${ymd(start)}&end_date=${ymd(end)}`)).json();
      if(!r.hourly) throw new Error(r.reason||'inget väder');
      return {kind:'historik', start, days, ...pack(r.hourly)};
    }
    // långt fram: samma datum de fem senaste åren som redan har varit
    let y0 = start.getFullYear(); while(new Date(y0, end.getMonth(), end.getDate()) > addD(today,-6)) y0--;
    const yrs = [0,1,2,3,4].map(k => y0-k);
    const res = await Promise.all(yrs.map(async y => {
      const s = new Date(y, start.getMonth(), start.getDate()), e = addD(s, days-1);
      const r = await (await fetch(`https://archive-api.open-meteo.com/v1/archive?${q(lat,lon)}&start_date=${ymd(s)}&end_date=${ymd(e)}`)).json();
      return r.hourly ? pack(r.hourly) : null;
    }));
    const ok = res.filter(Boolean); if(!ok.length) throw new Error('inget väder');
    const n = Math.min(...ok.map(r=>r.t.length)), avg = k => Array.from({length:n}, (_,i) => ok.reduce((s,r)=>s+(r[k][i]??0),0)/ok.length);
    return {kind:'normal', years: ok.length, start, days, t:avg('t'), p:avg('p'), w:avg('w'), g:avg('g'), c:avg('c'), rh:avg('rh'), pp:avg('pp'), dir:ok[0].dir.slice(0,n)};
  }

  const compass = d => ['N','NO','O','SO','S','SV','V','NV'][Math.round(((d%360)+360)%360/45)%8];
  const r1 = x => (Math.round(x*10)/10).toString().replace('.',',');

  // tips per dag. start = timme då ni börjar paddla, hours = paddeltimmar
  function day(W, i, start=9, hours=5){
    const at = (a,b) => { const out=[]; for(let h=a; h<b; h++){ const k=i*24+h; if(k>=0 && k<W.t.length) out.push(k); } return out; };
    const pad = at(Math.floor(start), Math.ceil(start+hours)), night = at(22, 30), all = at(0,24);
    if(!pad.length) return null;
    const mx = (ks,a) => Math.max(...ks.map(k=>W[a][k])), mn = (ks,a) => Math.min(...ks.map(k=>W[a][k])), sum = (ks,a) => ks.reduce((s,k)=>s+W[a][k],0);
    const s = {tmin:mn(pad,'t'), tmax:mx(pad,'t'), wmax:mx(pad,'w'), gmax:mx(pad,'g'), rain:sum(pad,'p'), rainDay:sum(all,'p'),
      nightMin: night.length? mn(night,'t'):null, nightRain: night.length? sum(night,'p'):0, nightWind: night.length? mx(night,'w'):0,
      dir: compass(W.dir[pad[Math.floor(pad.length/2)]]), nightDir: night.length? compass(W.dir[night[0]]):'', cloud: sum(pad,'c')/pad.length};
    const month = W.start.getMonth()+1, coldWater = month<=5 || month>=9;
    const clothes = [], advice = [];
    // kläder
    if(s.tmax < 12 || coldWater) clothes.push('Kallt vatten: våtdräkt eller ylleunderställ närmast kroppen, inte bomull');
    else if(s.tmax < 17) clothes.push('Ullunderställ + tunn fleece, vindjacka över');
    else if(s.tmax < 23) clothes.push('Syntet- eller ull-t-shirt, shorts eller tunna byxor, vindjacka lätt åtkomlig');
    else clothes.push('Tunn UV-tröja, keps och solkräm – drick mycket vatten');
    if(s.rain >= 1) clothes.push('Regnjacka och regnbyxor på – packa sovsäcken i torrsäck');
    else if(s.rain > 0.2) clothes.push('Regnjackan överst i packningen');
    if(s.wmax >= 6 && s.tmax < 18) clothes.push('Vind gör att det känns kallare – mössa och handskar till pauserna');
    if(s.nightMin !== null){
      if(s.nightMin < 8) clothes.push(`Kall natt (${r1(s.nightMin)}°): underquilt eller liggunderlag i hängmattan, mössa och torra ullstrumpor`);
      else if(s.nightMin < 13) clothes.push(`Sval natt (${r1(s.nightMin)}°): liggunderlag i hängmattan – kylan kommer underifrån`);
    }
    clothes.push('Flytväst hela tiden på vattnet');
    // råd om paus och vind
    const bad = pad.filter(k => W.w[k] >= 8 || W.g[k] >= 12 || W.p[k] >= 2);
    if(s.wmax >= 10 || s.gmax >= 15) advice.push(`Hård vind (upp mot ${r1(s.wmax)} m/s, byar ${r1(s.gmax)}). Överväg att ligga kvar på land den här dagen.`);
    else if(bad.length){
      const h0 = bad[0]%24, h1 = bad[bad.length-1]%24+1;
      advice.push(`Sämst mellan ${String(h0).padStart(2,'0')}–${String(h1).padStart(2,'0')}: ${W.g[bad[0]]>=12?'byig vind':W.p[bad[0]]>=2?'kraftigt regn':'friskt'} – planera en paus på land då.`);
    }
    if(s.wmax >= 5 && s.wmax < 10) advice.push(`Vind från ${s.dir} – paddla i lä längs stränder och öar, undvik stora öppna fjärdar.`);
    if(s.tmax >= 25) advice.push('Varmt – lägg långlunchen mitt på dagen och paddla morgon och kväll.');
    if(s.nightMin !== null && (s.nightRain > 0.3 || s.nightWind >= 5)) advice.push(`Natten: ${s.nightRain>0.3?'regn ':''}${s.nightWind>=5?'och vind ':''}från ${s.nightDir} – spänn tarpen lågt mot den sidan och välj läge i skogen, inte ute på udden.`);
    if(!advice.length) advice.push('Fint paddelväder.');
    return {s, clothes, advice};
  }

  // aktuellt väder för en tidpunkt (dag i, timme h, decimaler ok)
  function now(W, i, h){
    const k = Math.max(0, Math.min(W.t.length-1, i*24+Math.floor(h)));
    return {t:W.t[k], p:W.p[k], w:W.w[k], g:W.g[k], dir:W.dir[k], c:W.c[k]/100, rh:W.rh?W.rh[k]:75};
  }
  // dimma: f = tät dimma (fuktigt och nästan vindstilla), m = tunt dis över vattnet lugna morgnar och kvällar
  function dis(wx, h){
    if(!wx) return {f:0, m:0}; const cl=x=>Math.max(0,Math.min(1,x)), rh=wx.rh==null?75:wx.rh, lugn=cl((3.4-wx.w)/2.2), hh=((h%24)+24)%24;
    const f=cl((rh-95.5)/3.5)*lugn*(wx.p>.3?.4:1)+Math.min(.22,wx.p*.10);
    const morgon=Math.exp(-(((hh-5.6)/2.1)**2)), kvall=.55*Math.exp(-(((hh-22.6)/1.5)**2));
    return {f:cl(f), m:cl(Math.max(f*.9,(morgon+kvall)*lugn*cl((rh-80)/14)*(1-wx.c*.45)))};
  }
  const label = W => W.kind==='prognos' ? 'Prognos' : W.kind==='historik' ? 'Så blev vädret' : `Normalväder (snitt av ${W.years} år samma datum)`;
  return {get, day, now, dis, compass, label, r1};
})();
