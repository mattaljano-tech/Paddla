// Hinder längs rutten: dammar, kraftverk, fall, forsar och slussar.
// Två källor: OpenStreetMap (Overpass) och höjdskillnader i terrängdata längs vattnet.
window.Hinder = (() => {
  const R = 6371;
  const rad = d => d*Math.PI/180;
  const hav = (a,b) => { const dLa=rad(b[0]-a[0]), dLo=rad(b[1]-a[1]); const h=Math.sin(dLa/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dLo/2)**2; return 2*R*Math.asin(Math.sqrt(h)); };
  const cum = P => { const c=[0]; for(let i=1;i<P.length;i++) c.push(c[i-1]+hav(P[i-1],P[i])); return c; };
  const at = (P,C,d) => { if(d<=0) return P[0]; const t0=C[C.length-1]; if(d>=t0) return P[P.length-1]; let i=1; while(C[i]<d) i++; const t=(d-C[i-1])/(C[i]-C[i-1]||1); return [P[i-1][0]+(P[i][0]-P[i-1][0])*t, P[i-1][1]+(P[i][1]-P[i-1][1])*t]; };
  function nearest(P,C,p){ let best=1e9,km=0; for(let i=1;i<P.length;i++) for(let k=0;k<=12;k++){ const d=C[i-1]+(C[i]-C[i-1])*k/12, q=at(P,C,d), x=hav(q,p); if(x<best){best=x;km=d;} } return {km,off:best}; }

  const KIND = {
    dam:'Damm', weir:'Fördämning', waterfall:'Vattenfall', lock_gate:'Sluss', rapids:'Fors', hydro:'Kraftverk', drop:'Höjdskillnad', stopp:'Stopp'
  };
  const ADVICE = {
    dam:'Kliv av före dammen och bär runt på land.', weir:'Kliv av och bär runt – fördämningar har farliga bakvatten.',
    waterfall:'Kliv av i god tid och bär runt.', lock_gate:'Slussa eller bär runt – kolla öppettider.',
    rapids:'Bedöm forsen från land först. Bär runt om ni är osäkra.', hydro:'Kraftverk: kliv av i god tid och bär runt – farlig ström vid intag och utlopp.',
    drop:'Troligen fors, fall eller damm. Kolla platsen i Google Earth och planera att bära runt.'
  };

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

  async function osm(P){
    const la=P.map(p=>p[0]), lo=P.map(p=>p[1]), pad=.01;
    const bb=[Math.min(...la)-pad,Math.min(...lo)-pad*1.8,Math.max(...la)+pad,Math.max(...lo)+pad*1.8].map(v=>v.toFixed(4)).join(',');
    const q=`[out:json][timeout:25];(nwr["waterway"~"^(dam|weir|waterfall|lock_gate|rapids)$"](${bb});nwr["whitewater"](${bb});nwr["power"~"^(plant|generator)$"]["plant:source"="hydro"](${bb});nwr["power"="generator"]["generator:source"="hydro"](${bb});nwr["man_made"="dam"](${bb}););out center tags;`;
    for(const u of ['https://overpass-api.de/api/interpreter?data=','https://overpass.kumi.systems/api/interpreter?data=','/api/osm?q=']){
      try{ const j=await (await fetch(u+encodeURIComponent(q))).json(); if(!j.elements) continue;
        return j.elements.map(e=>{ const t=e.tags||{}; const p=[e.lat??e.center?.lat, e.lon??e.center?.lon]; if(!p[0]) return null;
          const kind = t.power ? 'hydro' : t.whitewater ? 'rapids' : (t.waterway||t.man_made==='dam'&&'dam'||'dam');
          return {kind, p, name:t.name||'', src:'osm'}; }).filter(Boolean);
      }catch(e){}
    }
    return null;
  }

  // höjddata (Terrarium) längs rutten
  async function drops(P,C){
    const z=13, n=2**z, tot=C[C.length-1], step=.03, samples=[];
    for(let d=0; d<=tot; d+=step) samples.push({d, p:at(P,C,d)});
    const tx=lon=>(lon+180)/360*n, ty=lat=>{ const r=rad(lat); return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n; };
    const tiles=new Map();
    for(const s of samples){ const k=Math.floor(tx(s.p[1]))+'/'+Math.floor(ty(s.p[0])); if(!tiles.has(k)) tiles.set(k,null); }
    if(tiles.size>120) return [];
    await Promise.all([...tiles.keys()].map(k=>new Promise(res=>{ const [x,y]=k.split('/'); const im=new Image(); im.crossOrigin='anonymous';
      im.onload=()=>{ const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0); tiles.set(k,g.getImageData(0,0,256,256).data); res(); };
      im.onerror=()=>res(); im.src=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`; })));
    // vattenmask ur OpenStreetMap-plattor: höjdskillnader räknas bara där rutten går på vatten
    const WM=new Map(), HM=new Map();   // HM = bara hav: där är ytan alltid lika hög
    try{
      const A=await import('/lib/vt.js'), B={default:A.Pbf};
      const url=(await (await fetch('https://tiles.openfreemap.org/planet')).json()).tiles[0];
      await Promise.all([...tiles.keys()].map(async k=>{ const [x,y]=k.split('/'); try{
        const vt=new A.VectorTile(new B.default(await (await fetch(url.replace('{z}',z).replace('{x}',x).replace('{y}',y))).arrayBuffer()));
        const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.fillStyle=g.strokeStyle='#fff'; g.lineWidth=3; g.lineCap='round';
        const Lw=vt.layers.water, yta=hav=>{ if(Lw) for(let i=0;i<Lw.length;i++){ const f=Lw.feature(i); if(f.type!==3||(hav&&f.properties.class!=='ocean')) continue; g.beginPath(); for(const r of f.loadGeometry()){ r.forEach((p,j)=>{ const X=p.x/Lw.extent*256, Y=p.y/Lw.extent*256; j?g.lineTo(X,Y):g.moveTo(X,Y); }); g.closePath(); } g.fill('evenodd'); } };
        yta(true); HM.set(k,g.getImageData(0,0,256,256).data); yta(false);
        const Ww=vt.layers.waterway; if(Ww) for(let i=0;i<Ww.length;i++){ const f=Ww.feature(i); for(const r of f.loadGeometry()){ g.beginPath(); r.forEach((p,j)=>{ const X=p.x/Ww.extent*256, Y=p.y/Ww.extent*256; j?g.lineTo(X,Y):g.moveTo(X,Y); }); g.stroke(); } }
        WM.set(k,g.getImageData(0,0,256,256).data); }catch(e){} }));
    }catch(e){}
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
    return out;
  }

  async function find(P){
    if(!P || P.length<2) return [];
    const C=cum(P);
    const [o,dd]=await Promise.all([osm(P).catch(()=>null), drops(P,C).catch(()=>[])]);
    const list=stopp(P,C);
    for(const x of (o||[])){ const n=nearest(P,C,x.p); if(n.off<=.15) list.push({...x,km:n.km,off:n.off}); }
    // höjdskillnader som inte redan förklaras av något i OSM
    for(const x of dd){ if(!list.some(y=>Math.abs(y.km-x.km)<.5)) list.push({...x,off:0}); }
    // slå ihop dubbletter (t.ex. damm + kraftverk på samma ställe)
    list.sort((a,b)=>a.km-b.km);
    const merged=[]; for(const x of list){ const m=merged.find(y=>Math.abs(y.km-x.km)<.25); if(m){ if(x.kind==='stopp') Object.assign(m,x); else if(m.kind==='stopp') continue; else if(x.kind==='hydro'||(!m.name&&x.name)){ m.kind = x.kind==='hydro'?'hydro':m.kind; m.name=m.name||x.name; } } else merged.push({...x}); }
    merged.forEach(x=>{ x.label=(KIND[x.kind]||'Hinder')+(x.name?' – '+x.name:''); x.advice=x.advice||ADVICE[x.kind]||ADVICE.drop; });
    return {list:merged, osmOk:!!o};
  }
  return {find, KIND, ADVICE, _stopp:P=>stopp(P,cum(P))};
})();
