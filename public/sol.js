// Solens läge och sol upp/ned (efter SunCalc-algoritmen, V. Agafonkin, BSD)
window.Sol = (() => {
  const rad = Math.PI/180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = rad*23.4397;
  const toDays = d => d.valueOf()/dayMs - .5 + J1970 - J2000;
  const decl = (l,b) => Math.asin(Math.sin(b)*Math.cos(e) + Math.cos(b)*Math.sin(e)*Math.sin(l));
  const ra = (l,b) => Math.atan2(Math.sin(l)*Math.cos(e) - Math.tan(b)*Math.sin(e), Math.cos(l));
  function pos(date, lat, lng){
    const lw = rad*-lng, phi = rad*lat, d = toDays(date);
    const M = rad*(357.5291 + .98560028*d), C = rad*(1.9148*Math.sin(M) + .02*Math.sin(2*M) + .0003*Math.sin(3*M));
    const L = M + C + rad*102.9372 + Math.PI, dec = decl(L,0), r = ra(L,0);
    const H = rad*(280.16 + 360.9856235*d) - lw - r;
    return { az: Math.atan2(Math.sin(H), Math.cos(H)*Math.sin(phi) - Math.tan(dec)*Math.cos(phi)),   // från söder, + mot väster
             alt: Math.asin(Math.sin(phi)*Math.sin(dec) + Math.cos(phi)*Math.cos(dec)*Math.cos(H)) };
  }
  const bearing = az => ((az/rad) + 180 + 360) % 360;                       // grader från norr, medurs
  const compass = b => ['N','NNO','NO','ONO','O','OSO','SO','SSO','S','SSV','SV','VSV','V','VNV','NV','NNV'][Math.round(b/22.5)%16];
  const compassLong = b => ({N:'norr',NNO:'nordnordost',NO:'nordost',ONO:'ostnordost',O:'öster',OSO:'ostsydost',SO:'sydost',SSO:'sydsydost',S:'söder',SSV:'sydsydväst',SV:'sydväst',VSV:'västsydväst',V:'väster',VNV:'västnordväst',NV:'nordväst',NNV:'nordnordväst'})[compass(b)];
  // sol upp/ned: sök där höjden passerar -0,833° (minutupplösning). Dygnet räknas från midnatt på platsen, inte i telefonen,
  // så att en solnedgång efter klockan tolv på natten hamnar på rätt dag.
  function times(day, lat, lng){
    const d0 = new Date(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) - lng/15*36e5); const h0 = -.833*rad; let rise=null, set=null, prev=pos(d0,lat,lng).alt;
    for(let m=5; m<=1440; m+=5){ const t=new Date(d0.getTime()+m*6e4), a=pos(t,lat,lng).alt;
      if(prev<h0 && a>=h0 && !rise) rise=refine(d0,m,lat,lng,h0,1); if(prev>=h0 && a<h0 && !set) set=refine(d0,m,lat,lng,h0,-1); prev=a; }
    const s = set? pos(set,lat,lng) : null, r = rise? pos(rise,lat,lng) : null;
    return { rise, set, setBearing: s? bearing(s.az):null, riseBearing: r? bearing(r.az):null, midnightSun: !set && prev>=h0, polarNight: !rise && prev<h0 };
  }
  function refine(d0,m,lat,lng,h0,dir){ for(let k=m-5;k<=m;k++){ const t=new Date(d0.getTime()+k*6e4); if((pos(t,lat,lng).alt-h0)*dir>=0) return t; } return new Date(d0.getTime()+m*6e4); }
  // Klockslag i platsens tidszon (S.zon sätts av sidan efter var rutten ligger). Utan zon gäller telefonens tid.
  const S = { zon: undefined }, fmt = {};
  const delar = (t, zon = S.zon) => { if(zon) try{ const f=fmt[zon]=fmt[zon]||new Intl.DateTimeFormat('en-GB',{timeZone:zon,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}); const o={}; for(const p of f.formatToParts(t)) o[p.type]=+p.value; return [o.year,o.month,o.day,o.hour,o.minute]; }catch(e){}
    return [t.getFullYear(),t.getMonth()+1,t.getDate(),t.getHours(),t.getMinutes()]; };
  const hm = (t, zon) => { if(!t) return '–'; const d=delar(t,zon); return String(d[3]).padStart(2,'0')+':'+String(d[4]).padStart(2,'0'); };
  const timme = (t, zon) => { const d=delar(t,zon); return d[3]+d[4]/60; };
  // en dag och ett klockslag på platsen → rätt ögonblick
  const plats = (day, h, zon) => { const u=Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())+h*36e5, d=delar(new Date(u),zon); return new Date(2*u-Date.UTC(d[0],d[1]-1,d[2],d[3],d[4])); };
  return Object.assign(S, { pos, times, bearing, compass, compassLong, hm, timme, plats });
})();
