// Hinder längs rutten: dammar, kraftverk, fall, forsar och slussar.
// Två källor som kontrolleras var för sig: OpenStreetMap (en egen fil som uppdateras varje vecka) och höjdskillnader i terrängdata längs vattnet.
window.Hinder = (() => {
  const { hav, cum, at, avkoda } = Flyt, rad = d => d*Math.PI/180;
  const SORT = ['dam','weir','waterfall','lock_gate','rapids','hydro'];
  const KIND = {
    dam:'Damm', weir:'Fördämning', waterfall:'Vattenfall', lock_gate:'Sluss', rapids:'Fors', hydro:'Kraftverk', drop:'Höjdskillnad', stopp:'Stopp'
  };
  const ADVICE = {
    dam:'Kliv av före dammen och bär runt på land.', weir:'Kliv av och bär runt. Fördämningar har farliga bakvatten.',
    waterfall:'Kliv av i god tid och bär runt.', lock_gate:'Slussa eller bär runt. Kolla öppettider.',
    rapids:'Bedöm forsen från land först. Bär runt om ni är osäkra.', hydro:'Kraftverk: kliv av i god tid och bär runt. Strömmen är farlig vid intag och utlopp.',
    drop:'Det kan vara en fors, ett fall eller en damm, men också träd eller en bro som stör mätningen. Kolla platsen i Google Earth och på satellitbilden.'
  };
  // så nära linjen (km) räknas det som att rutten går genom hindret. Lite längre bort nämns det som "nära".
  const NARA = { dam:.05, weir:.05, lock_gate:.025, waterfall:.08, rapids:.1, hydro:.1 }, BORT = .2;

  // Ställen där det är stopp för paddlare. Linjen går tvärs över vattnet: korsar rutten den får man en varning.
  // Slussen: Länsstyrelsens föreskrift 01FS 2025:41 (avlyst 1 januari 2026 – 30 april 2027).
  const STOPP = [
    {name:'Slussen', a:[59.3223,18.0726], b:[59.3190,18.0726], advice:()=> new Date()<new Date('2027-05-01') ? 'Avlyst för båttrafik till och med 30 april 2027. Håll er på ena sidan: Mälaren eller Saltsjön. Vill ni byta sida går vägen genom Hammarbyslussen, eller bär över land.' : 'Räkna med att det är stopp för kajak, kanot och SUP. Håll er på ena sidan, eller ta Hammarbyslussen. Kolla vad som gäller hos Stockholms Hamnar.'},
    {name:'Norrström', a:[59.3303,18.0664], b:[59.3258,18.0682], advice:()=>'Här rinner Mälaren ut i Saltsjön och strömmen kan vara stark. Paddla inte igenom. Byt sida genom Hammarbyslussen, eller bär över land.'}
  ];
  function stopp(P,C){
    const ut=[], v=(a,b,c)=>(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);
    for(const s of STOPP) for(let i=1;i<P.length;i++){ const p=P[i-1], q=P[i], d1=v(s.a,s.b,p), d2=v(s.a,s.b,q), d3=v(p,q,s.a), d4=v(p,q,s.b);
      if((d1>0)!==(d2>0)&&(d3>0)!==(d4>0)){ const t=d1/(d1-d2), x=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]; ut.push({kind:'stopp',name:s.name,p:x,km:C[i-1]+hav(p,x),off:0,src:'egen',advice:s.advice()}); } }
    return ut;
  }

  // ---------- OpenStreetMap ----------
  let fil=null; const lasFil=()=>fil=fil||fetch('/data/hinder.json').then(r=>{ if(!r.ok||!/json/.test(r.headers.get('content-type')||'')) throw new Error('hinderfilen saknas'); return r.json(); }).catch(e=>{ console.warn('Hinder:',e.message); fil=null; return null; });
  const rutCache=new Map();
  async function ruta(k){ if(rutCache.has(k)) return rutCache.get(k); const r=await fetch('/api/hinder?c='+k); if(!r.ok) throw new Error('hinder '+r.status); const j=await r.json(); if(!Array.isArray(j)) throw new Error('hinder'); rutCache.set(k,j); return j; }
  async function direkt(ks){ // reserv: fråga OpenStreetMap direkt från telefonen, en gång för hela området
    const xs=ks.map(k=>k.split(',').map(Number)), b=[Math.min(...xs.map(q=>q[1]))*.15,Math.min(...xs.map(q=>q[0]))*.25,(Math.max(...xs.map(q=>q[1]))+1)*.15,(Math.max(...xs.map(q=>q[0]))+1)*.25];
    const H=await import('/hinderrad.js'), r=await fetch('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(H.fraga(b)),{signal:AbortSignal.timeout?AbortSignal.timeout(28000):undefined}); if(!r.ok) throw new Error('overpass '+r.status); const j=await r.json(); if(!j.elements||/error|timed out/i.test(j.remark||'')) throw new Error('overpass'); return H.urOverpass(j); }
  // alla ställen där rutten passerar en damm- eller forslinje: korsning ger 0, annars kortaste avståndet
  function traffar(P,C,D,max){
    const kx=111.32*Math.cos(rad(D[0][0])), ky=111.2, o=D[0], xy=p=>[(p[1]-o[1])*kx,(p[0]-o[0])*ky], d=D.map(xy); let w=1e9,e=-1e9,s=1e9,n=-1e9; for(const [x,y] of d){ w=Math.min(w,x); e=Math.max(e,x); s=Math.min(s,y); n=Math.max(n,y); } w-=max; e+=max; s-=max; n+=max;
    const ps=(p,a,b)=>{ const dx=b[0]-a[0], dy=b[1]-a[1], t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1))); return [Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy),t]; };
    const ut=[]; let q=xy(P[0]);
    for(let i=1;i<P.length;i++){ const a=q, b=q=xy(P[i]); if(Math.max(a[0],b[0])<w||Math.min(a[0],b[0])>e||Math.max(a[1],b[1])<s||Math.min(a[1],b[1])>n) continue; let bd=1e9, bt=0;
      for(let j=0;j<d.length;j++){ const [x,t]=ps(d[j],a,b); if(x<bd){ bd=x; bt=t; } if(j){ const c=d[j-1], f=d[j], X=(u,v,z)=>(v[0]-u[0])*(z[1]-u[1])-(v[1]-u[1])*(z[0]-u[0]), g=X(c,f,a), h=X(c,f,b); if((g>0)!==(h>0)&&(X(a,b,c)>0)!==(X(a,b,f)>0)){ bd=0; bt=g/(g-h); break; }
          const [x1]=ps(a,c,f), [x2]=ps(b,c,f); if(x1<bd){ bd=x1; bt=0; } if(x2<bd){ bd=x2; bt=1; } } }
      if(bd<=max) ut.push({km:C[i-1]+(C[i]-C[i-1])*bt,off:bd}); }
    // samma passage ger flera träffar i rad: behåll den närmaste. Passerar rutten stället igen på hemvägen räknas det en gång till.
    const g=[]; for(const t of ut.sort((a,b)=>a.km-b.km)){ const f=g[g.length-1]; if(f&&t.km-f.slut<.5){ f.slut=t.km; if(t.off<f.off){ f.off=t.off; f.km=t.km; } } else g.push({...t,slut:t.km}); } return g; }
  // bara första punkten i en kodad linje, så att tusentals rader går snabbt att sålla
  const forsta=s=>{ let i=0; const t=()=>{ let r=0,k=0,c; do{ c=s.charCodeAt(i++)-63; r|=(c&31)<<k; k+=5; }while(c>=32); return (r&1?~(r>>1):r>>1)/1e5; }; return [t(),t()]; };
  async function osm(P,C){
    await Flyt.laddaLander(); const F=await lasFil(), tot=C[C.length-1], ks=new Set(); let R=[], tackt=false;
    if(F) R=R.concat(F.rader);
    // delar av rutten som filen inte täcker hämtas ruta för ruta
    for(let d=0; d<=tot; d+=Math.max(.5,tot/400)){ const p=at(P,C,d); if(F&&((F.sverige&&Flyt.land(p)==='Sverige')||(F.rutor||[]).some(b=>p[0]>=b[0]+.01&&p[0]<=b[2]-.01&&p[1]>=b[1]+.02&&p[1]<=b[3]-.02))){ tackt=true; continue; } ks.add(Math.floor(p[1]/.25)+','+Math.floor(p[0]/.15)); }
    let status='ok'; const kvar=[...ks]; if(kvar.length>12){ kvar.length=12; status='delvis'; }
    const fel=[]; for(const k of kvar){ if(fel.length>1){ fel.push(k); continue; } try{ R=R.concat(await ruta(k)); }catch(e){ fel.push(k); } }
    if(fel.length) try{ R=R.concat(await direkt(fel)); }catch(e){ console.warn('Hinder:',e.message); status=tackt||fel.length<kvar.length?'delvis':'fel'; }
    const la=P.map(p=>p[0]), lo=P.map(p=>p[1]), b=[Math.min(...la)-.04,Math.max(...la)+.04,Math.min(...lo)-.08,Math.max(...lo)+.08], ut=[], sett=new Set();
    for(const [s,name,kod] of R){ const id=s+kod; if(sett.has(id)) continue; const f=forsta(kod); if(f[0]<b[0]||f[0]>b[1]||f[1]<b[2]||f[1]>b[3]) continue; sett.add(id);
      const kind=SORT[s], D=avkoda(kod); for(const t of traffar(P,C,D,BORT)) ut.push({kind,name,p:t.off<.02?at(P,C,t.km):D[Math.floor(D.length/2)],km:t.km,off:t.off,nara:t.off>NARA[kind],src:'osm'}); }
    return {list:ut,status,at:F&&!ks.size?F.at:null};
  }

  // ---------- höjddata (Terrarium) längs rutten ----------
  async function drops(P,C){
    const z=13, n=2**z, tot=C[C.length-1], step=.03, samples=[];
    for(let d=0; d<=tot; d+=step) samples.push({d, p:at(P,C,d)});
    const tx=lon=>(lon+180)/360*n, ty=lat=>{ const r=rad(lat); return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n; };
    const tiles=new Map();
    for(const s of samples){ const k=Math.floor(tx(s.p[1]))+'/'+Math.floor(ty(s.p[0])); if(!tiles.has(k)) tiles.set(k,null); }
    if(tiles.size>120) return {list:[],ok:false};
    await Promise.all([...tiles.keys()].map(k=>new Promise(res=>{ const [x,y]=k.split('/'); const im=new Image(); im.crossOrigin='anonymous'; const slut=setTimeout(res,20000);
      im.onload=()=>{ clearTimeout(slut); const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0); tiles.set(k,g.getImageData(0,0,256,256).data); res(); };
      im.onerror=()=>{ clearTimeout(slut); res(); }; im.src=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`; })));
    const saknas=[...tiles.values()].filter(v=>!v).length;
    // vattenmask ur OpenStreetMap-plattor: höjdskillnader räknas bara där rutten går på vatten
    const WM=new Map(), HM=new Map();   // HM = bara hav: där är ytan alltid lika hög
    try{
      await Flyt.vt(); const VT=Flyt.VT;
      await Promise.all([...tiles.keys()].map(async k=>{ const [x,y]=k.split('/'); try{
        const vt=new VT.VectorTile(new VT.Pbf(await (await fetch(Flyt.plattUrl(z,x,y))).arrayBuffer()));
        const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.fillStyle=g.strokeStyle='#fff'; g.lineWidth=3; g.lineCap='round';
        const Lw=vt.layers.water, yta=hav=>{ if(Lw) for(let i=0;i<Lw.length;i++){ const f=Lw.feature(i); if(f.type!==3||(hav&&f.properties.class!=='ocean')) continue; g.beginPath(); for(const r of f.loadGeometry()){ r.forEach((p,j)=>{ const X=p.x/Lw.extent*256, Y=p.y/Lw.extent*256; j?g.lineTo(X,Y):g.moveTo(X,Y); }); g.closePath(); } g.fill('evenodd'); } };
        yta(true); HM.set(k,g.getImageData(0,0,256,256).data); yta(false);
        const Ww=vt.layers.waterway; if(Ww) for(let i=0;i<Ww.length;i++){ const f=Ww.feature(i); for(const r of f.loadGeometry()){ g.beginPath(); r.forEach((p,j)=>{ const X=p.x/Ww.extent*256, Y=p.y/Ww.extent*256; j?g.lineTo(X,Y):g.moveTo(X,Y); }); g.stroke(); } }
        WM.set(k,g.getImageData(0,0,256,256).data); }catch(e){} }));
    }catch(e){ console.warn('Hinder: vattnet kunde inte läsas',e); }
    const isW=(lat,lon,M=WM)=>{ if(!M.size) return true; const X=tx(lon), Y=ty(lat), d=M.get(Math.floor(X)+'/'+Math.floor(Y)); if(!d) return false; const px=Math.floor((X%1)*256), py=Math.floor((Y%1)*256);
      for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ const qx=Math.min(255,Math.max(0,px+a)), qy=Math.min(255,Math.max(0,py+b)); if(d[(qy*256+qx)*4+3]>60) return true; } return false; };
    const H=(lat,lon)=>{ const X=tx(lon), Y=ty(lat), k=Math.floor(X)+'/'+Math.floor(Y), d=tiles.get(k); if(!d) return null; const px=Math.floor((X%1)*256), py=Math.floor((Y%1)*256), i=(py*256+px)*4; return d[i]*256+d[i+1]+d[i+2]/256-32768; };
    // vattnets nivå = lägsta höjd strax runt punkten (stränderna är högre)
    const h=samples.map(s=>{ let m=1e9; for(const [a,b] of [[0,0],[.00015,0],[-.00015,0],[0,.0003],[0,-.0003]]){ const v=H(s.p[0]+a,s.p[1]+b); if(v!=null) m=Math.min(m,v); } return m<1e8?m:null; });
    const wet=samples.map(s=>isW(s.p[0],s.p[1]));
    // median mot brus
    const med=h.map((_,i)=>{ const w=h.slice(Math.max(0,i-2),i+3).filter(v=>v!=null).sort((a,b)=>a-b); return w.length? w[w.length>>1] : null; });
    // Öppet vatten ger säkra nivåer. Ligger sjön före och sjön efter lika högt kan det inte finnas något fall däremellan:
    // då är det trädtopparna över en smal å som lurar höjddatan (Natån mellan Naten och Båven).
    const opp=samples.map((s,j)=>{ if(!wet[j]||h[j]==null) return false; const [la,lo]=s.p; let n=0; for(let k=0;k<12;k++) if(isW(la+Math.cos(k*Math.PI/6)*.0007,lo+Math.sin(k*Math.PI/6)*.0007/Math.cos(rad(la)))) n++; return n>=11; });
    // en runda börjar och slutar på samma ställe: leta då vidare runt hörnet
    const runda=tot>.8&&hav(P[0],P[P.length-1])<.15;
    const niva=(i,dir)=>{ const w=[], N=h.length; for(let k=0,j=i;k<N&&w.length<9;k++,j+=dir){ if(j<0||j>=N){ if(!runda) break; j=(j+N)%N; } if(opp[j]) w.push(h[j]); } return w.length>3? w.sort((a,b)=>a-b)[w.length>>1] : null; };
    // vattnets nivå 300 meter bort från stället, mätt på all vattenyta runt punkten och inte bara under linjen (som kan gå nära en brant strand)
    const bred=j=>{ const q=samples[j]; if(!q) return null; const w=[]; for(let a=-5;a<=5;a++) for(let b=-5;b<=5;b++){ if(a*a+b*b>26) continue; const la=q.p[0]+a*.00022, lo=q.p[1]+b*.00022/Math.cos(rad(la)); if(isW(la,lo)){ const v=H(la,lo); if(v!=null) w.push(v); } } return w.length>=30? w.sort((p,r)=>p-r)[Math.floor(w.length*.2)] : null; };
    const out=[], W=7; // ~200 m fönster
    for(let i=0;i+W<med.length;i++){
      if(med[i]==null||med[i+W]==null) continue;
      if(!wet[i]||!wet[i+W]||!wet[i+(W>>1)]) continue;
      const dz=med[i]-med[i+W];
      if(Math.abs(dz)>=4){ // höjddatan stör uppåt vid broar, kajer och båtar: jämför de låga värdena en bit före och efter
        const lag=(a,b)=>{ const w=h.slice(Math.max(0,a),Math.max(0,b)).filter((v,j)=>v!=null&&wet[Math.max(0,a)+j]).sort((p,q)=>p-q); return w.length>3?w[Math.floor(w.length*.2)]:null; }, f=lag(i-16,i+2), e=lag(i+W-1,i+W+17); if(f!=null&&e!=null&&(Math.abs(f-e)<3||Math.sign(f-e)!==Math.sign(dz))) continue;
        const fore=niva(i,-1), efter=niva(i+W,1); if(fore!=null&&efter!=null&&Math.abs(fore-efter)<3) continue;
        if(HM.size&&isW(...samples[i].p,HM)&&isW(...samples[i+W].p,HM)) continue;   // havet har inga fall
        const b1=bred(i-10), b2=bred(i+W+10); if(b1!=null&&b2!=null&&Math.abs(b1-b2)<3) continue;
        // mitt ute på öppet vatten finns inga fall: då är det mätfel
        const oppet=j=>{ const [la,lo]=samples[Math.max(0,Math.min(samples.length-1,j))].p; let n=0; for(let k=0;k<12;k++) if(isW(la+Math.cos(k*Math.PI/6)*.0009,lo+Math.sin(k*Math.PI/6)*.0009/Math.cos(rad(la)))) n++; return n>=10; }; if(oppet(i+(W>>1))||(oppet(i)&&oppet(i+W))) continue;
        const mid=samples[i+(W>>1)]; const prev=out[out.length-1];
        if(prev && mid.d-prev.km<.6){ if(Math.abs(dz)>Math.abs(prev.drop)){ prev.drop=dz; prev.km=mid.d; prev.p=mid.p; } }
        else out.push({kind:'drop', p:mid.p, km:mid.d, drop:dz, name:'', src:'dem'}); }
    }
    return {list:out, ok:saknas<=tiles.size*.1 && WM.size>=tiles.size*.9};
  }

  // ---------- allt ihop ----------
  // delsvar(r) anropas så fort en av källorna är klar. r.osm och r.hojd: null = kollas fortfarande, 'ok', 'delvis' eller 'fel'
  async function find(P, delsvar){
    if(!P || P.length<2) return {list:[], osm:'ok', hojd:'ok'};
    const C=cum(P), S=stopp(P,C); let O=null, D=null;
    const svar=()=>{ const list=S.slice(); for(const x of O?O.list:[]) list.push({...x});
      // höjdskillnader som inte redan förklaras av något i OSM
      for(const x of D?D.list:[]) if(!list.some(y=>!y.nara&&Math.abs(y.km-x.km)<.5)) list.push({...x,off:0});
      // slå ihop dubbletter (t.ex. damm + kraftverk på samma ställe)
      list.sort((a,b)=>a.km-b.km); const merged=[];
      for(const x of list){ const m=merged.find(y=>Math.abs(y.km-x.km)<.25); if(!m){ merged.push(x); continue; }
        if(m.kind==='stopp') continue; if(x.kind==='stopp'||(m.nara&&!x.nara)){ const namn=m.name; Object.assign(m,x); if(!m.name) m.name=namn; continue; } if(x.nara&&!m.nara) continue;
        if(x.kind==='hydro') m.kind='hydro'; if(!m.name&&x.name) m.name=x.name; }
      merged.forEach(x=>{ x.label=(KIND[x.kind]||'Hinder')+(x.name&&x.name.toLowerCase()!==(KIND[x.kind]||'').toLowerCase()?' – '+x.name:''); x.advice=x.advice||ADVICE[x.kind]||ADVICE.drop; });
      return {list:merged, osm:O?O.status:null, hojd:D?(D.ok?'ok':'fel'):null, at:O&&O.at}; };
    const sag=()=>{ if(delsvar) try{ delsvar(svar()); }catch(e){ console.warn(e); } };
    await Promise.all([osm(P,C).catch(e=>{ console.warn('Hinder:',e); return {list:[],status:'fel'}; }).then(r=>{ O=r; sag(); }), drops(P,C).catch(e=>{ console.warn('Höjddata:',e); return {list:[],ok:false}; }).then(r=>{ D=r; sag(); })]);
    return svar();
  }
  return {find, KIND, ADVICE, _stopp:P=>stopp(P,cum(P)), _traffar:traffar};
})();
