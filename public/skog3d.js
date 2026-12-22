// Lägret på nära håll: riktiga träd, ris och prylar runt den som går, i stället för skogens bilder.
export function makeNara(THREE, GFX, D) {   // D: terrainY, isWater(x,z), skog(x,z) 0–1, trees(), scene, wind, host, LOW, loader
  const { scene, LOW } = D, R = LOW ? 19 : 34, MAX = LOW ? 24 : 72, RV = LOW ? 17 : 27, N = {}, V = 'lager/';
  let klar = null, pa = false, senast = null, dolda = [], egna = [], stang = () => false;
  const tl = new THREE.TextureLoader(), bild = (n, srgb, rep = true) => new Promise(r => tl.load(V + n + '.webp', t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.flipY = false; r(t); }, undefined, () => r(null)));

  const FOK = { value: new THREE.Vector4(0, 0, 0, 0) };
  const SKYM = `if(uFok.w>.5){ vec3 a=uFok.xyz-cameraPosition, b=vWT-cameraPosition; float la=length(a), t=dot(b,a)/(la*la), rd=length(b-a*t);      // grenar som skymmer den som går tonas bort
            float bort=(1.-smoothstep(2.1,2.7,rd))*step(0.,t)*(1.-smoothstep(.93,1.02,t)); bort=max(bort,1.-smoothstep(4.2,5.0,length(b))); if(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))<bort) discard; }`;
  function kvistMat(map) {
    const m = new THREE.MeshLambertMaterial({ map, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true }); m.color.setRGB(2, 2, 2);
    m.customProgramCacheKey = () => 'kvist';
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uSunT: GFX.U.sun, uSunC: GFX.U.sunC, uSunI: GFX.U.sunI, uHost: D.host, uTimeT: D.tid, uWindT: D.wind, uFok: FOK });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWT, vWN; varying float vSl; uniform float uTimeT,uWindT;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 rot=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz, vp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vSl=fract(sin(dot(rot.xz,vec2(12.989,78.233)))*43758.5453);
          float hj=max(0.,vp.y-rot.y), sv=sin(uTimeT*1.1+rot.x*.05+rot.z*.03)*hj*hj*.0006+sin(uTimeT*2.6+vp.x*1.7+vp.y*2.1+vp.z*1.3)*.016;
          transformed.xz+=vec2(sv,sv*.6)*uWindT/max(length(instanceMatrix[0].xyz),1e-6);`)
        .replace('#include <project_vertex>', '#include <project_vertex>\n vWT=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunT,uSunC; uniform float uSunI,uHost; uniform vec4 uFok; varying vec3 vWT,vWN; varying float vSl;')
        .replace('#include <map_fragment>', `
          ${SKYM}
          vec2 dU=vMapUv*1024.; float mip=max(0.,.5*log2(max(dot(dFdx(dU),dFdx(dU)),dot(dFdy(dU),dFdy(dU))))); vec4 tx=texture2D(map,vMapUv,-.5); tx.a*=1.+mip*.34;
          float lov=step(.5,vMapUv.y)*step(.02,tx.g-tx.b*1.15); tx.rgb*=mix(vec3(.92,.98,.86),vec3(1.12,1.04,.98),vSl)*1.5;
          tx.rgb=mix(tx.rgb,tx.r*vec3(1.55,.98,.24),lov*uHost); if(uHost>1.5&&lov>.5) discard; diffuseColor*=tx;`)
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(vWN,0.)).xyz); vec3 nonPerturbedNormal=normal;')
        .replace('#include <opaque_fragment>', `
          { vec3 v=normalize(cameraPosition-vWT); float mot=pow(max(dot(-v,uSunT),0.),3.); outgoingLight+=diffuseColor.rgb*uSunC*uSunI*(mot*.42+.10*max(dot(vWN,-uSunT),0.))*(1.+lov*.5); }
          #include <opaque_fragment>`);
    };
    return m;
  }
  function ladda() {
    return klar || (klar = (async () => {
      const glb = n => new Promise(r => D.loader.load(V + n + '.glb', r, undefined, () => r(null)));
      const [nara, pr, kvist, ...b] = await Promise.all([glb('nara'), glb('prylar'), bild('kvist', 1, false), bild('bark_tall', 1), bild('bark_talln'), bild('bark_gran', 1), bild('bark_grann'), bild('bark_bjork', 1), bild('bark_bjorkn'), bild('prylar', 1), bild('prylarn'), bild('glod', 1), bild('barr'), bild('barrn'), bild('mossa'), bild('mossan')]);
      if (!nara || !pr || !kvist || b.some(x => !x)) { klar = null; return false; }
      const st = (m, n, g = .95) => { const k = new THREE.MeshStandardMaterial({ map: m, normalMap: n, vertexColors: true, roughness: .92 }); k.color.setRGB(g, g, g); k.normalScale.set(1.5, 1.5);
        k.onBeforeCompile = sh => { sh.uniforms.uFok = FOK; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWT;').replace('#include <project_vertex>', '#include <project_vertex>\n vWT=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uFok; varying vec3 vWT;').replace('#include <map_fragment>', SKYM + '\n#include <map_fragment>'); }; return k; };
      const M = { tall: st(b[0], b[1]), gran: st(b[2], b[3]), al: st(b[2], b[3]), bjork: st(b[4], b[5], .95) }, km = kvistMat(kvist), ks = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: kvist, alphaTest: .4, side: THREE.DoubleSide });
      N.trad = {}; nara.scene.updateMatrixWorld(true);
      nara.scene.traverse(o => { if (!o.isMesh) return; let n = o.name; if (!/_(stam|kvist)/.test(n)) n = o.parent.name; const [art, del] = n.split('_'), kv = del.startsWith('kvist'), im = new THREE.InstancedMesh(o.geometry, kv ? km : M[art.replace(/\d/, '')], MAX);
        im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; if (kv) im.customDepthMaterial = ks; im.visible = false; scene.add(im); (N.trad[art] ||= []).push({ im, L: o.matrixWorld.clone() }); });
      // prylar
      const hart = new THREE.MeshStandardMaterial({ map: b[6], normalMap: b[7], emissiveMap: b[8], emissive: '#ffffff', emissiveIntensity: 1, roughness: .82 }), tyg = (c, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .8, side: THREE.DoubleSide, ...o });      // tunt tyg: ljuset syns igenom
        m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uSunT: GFX.U.sun, uSunC: GFX.U.sunC, uSunI: GFX.U.sunI, uAmbT: GFX.U.amb }); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunT,uSunC,uAmbT; uniform float uSunI;').replace('#include <opaque_fragment>', '{ vec3 nw=(vec4(normal,0.)*viewMatrix).xyz; outgoingLight+=diffuseColor.rgb*(uAmbT*.55+uSunC*uSunI*.30*max(dot(-nw,uSunT),0.)); }\n#include <opaque_fragment>'); }; return m; };
      const T = { t_tarp: tyg('#66704f'), t_lina: tyg('#c8642c'), t_hangmatta: tyg('#39474f'), t_sovsack: tyg('#a8552e', { roughness: .6 }), hart };
      pr.scene.traverse(o => { if (o.isMesh) { const nm = [o.name, o.parent.name].find(n => T['t_' + n]); o.material = nm ? T['t_' + nm] : hart; o.castShadow = o.receiveShadow = true; } }); N.prylar = pr.scene; N.hart = hart;
      Object.assign(GFX.MARK, { tBarr: { value: b[9] }, tBarrN: { value: b[10] }, tMossa: { value: b[11] }, tMossaN: { value: b[12] } }); D.mark(GFX.MARK);
      // ris, ljung och starr
      const mt = GFX.tradMaterial(D.markBild[0], D.markBild[1], { host: { value: 0 }, tid: D.tid, vind: D.wind }, 1, 512); N.vaxt = [[2, .9], [3, .9], [1, 1.1]].map(([c, h]) => { const im = new THREE.InstancedMesh(GFX.tradGeo(c, h, 1, 3), mt, LOW ? 900 : 2600); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.visible = false; scene.add(im); return im; });
      const sm = GFX.stenMaterial(D.NOISE); N.sten = [1, 2, 3].map(k => { const im = new THREE.InstancedMesh(GFX.sten(k), sm, 80); im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.visible = false; scene.add(im); return im; });
      return true;
    })());
  }
  // skogens bild byts mot ett riktigt träd med samma frö, plats och storlek
  const ART = ['gran2', 'gran2', 'tall1', 'tall1', 'tall3', 'bjork1', 'bjork1', 'al1'], BR = [1.2, 1, 1, .95, 1, .95, 1.05, 1], O = new THREE.Object3D(), A = new THREE.Matrix4(), P = new THREE.Vector3();
  const hs = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hs(i, j, 5) * (1 - u) + hs(i + 1, j, 5) * u) * (1 - v) + (hs(i, j + 1, 5) * (1 - u) + hs(i + 1, j + 1, 5) * u) * v; };
  function aterstall() { const r = new Set(); for (const [m, i, a] of dolda) { m.instanceMatrix.array.set(a, i * 16); r.add(m); } for (const m of r) m.instanceMatrix.needsUpdate = true; dolda = []; }
  function flytta(x, z, tvinga) {
    if (!pa || !N.trad) return; if (!tvinga && senast && Math.hypot(x - senast[0], z - senast[1]) < 2.5) return; senast = [x, z]; aterstall();
    const hitta = [], ror = new Set();
    for (const { mesh, n } of D.trees()) { const s = mesh.boundingSphere; if (s && Math.hypot(s.center.x - x, s.center.z - z) > s.radius + R) continue; const a = mesh.instanceMatrix.array; for (let i = 0; i < n; i++) { const dx = a[i * 16 + 12] - x, dz = a[i * 16 + 14] - z, d = dx * dx + dz * dz; if (d < R * R) hitta.push([d, mesh, i]); } }
    hitta.sort((p, q) => p[0] - q[0]); const L = {}; for (const k in N.trad) L[k] = []; let n = egna.length; for (const e of egna) L[e.art].push(e.M);
    for (const [, mesh, i] of hitta) { const a = mesh.instanceMatrix.array, tx = a[i * 16 + 12], tz = a[i * 16 + 14], bort = stang(tx, tz); if (!bort && n >= MAX) continue; const c = a.slice(i * 16, i * 16 + 16); dolda.push([mesh, i, c]); if (!bort) { n++; const g = mesh.geometry.attributes.cell, sort = g.getX(0) + g.getY(0) * 4, M = new THREE.Matrix4().fromArray(c); M.scale(P.set(BR[sort], 1, BR[sort])); L[ART[sort]].push(M); } a.fill(0, i * 16, i * 16 + 16); ror.add(mesh); }
    for (const m of ror) m.instanceMatrix.needsUpdate = true;
    for (const k in N.trad) for (const { im, L: l } of N.trad[k]) { im.count = L[k].length; L[k].forEach((M, i) => im.setMatrixAt(i, A.multiplyMatrices(M, l))); im.instanceMatrix.needsUpdate = true; im.visible = im.count > 0; }
    // undervegetation: samma buske står alltid på samma ställe
    const C = LOW ? .75 : .6, c0 = Math.floor((x - RV) / C), c1 = Math.floor((x + RV) / C), r0 = Math.floor((z - RV) / C), r1 = Math.floor((z + RV) / C), nV = [0, 0, 0], nS = [0, 0, 0];
    for (let i = c0; i <= c1; i++) for (let j = r0; j <= r1; j++) { const px = (i + hs(i, j, 1)) * C, pz = (j + hs(i, j, 2)) * C, d = Math.hypot(px - x, pz - z); if (d > RV) continue; const r = hs(i, j, 3); if (D.isWater(px, pz) || stang(px, pz, 1)) continue; const f = D.skog(px, pz), t = vn(px * .33, pz * .33) * .7 + vn(px * .9, pz * .9) * .3, s0 = Math.min(1, (RV - d) / 5);
      if (r > .985) { const k = Math.floor(hs(i, j, 7) * 3); if (nS[k] < 80) { const s = (.05 + .3 * hs(i, j, 8) ** 3) * s0; O.position.set(px, D.terrainY(px, pz) + s * .1, pz); O.rotation.set(0, r * 900, 0); O.scale.set(s * 1.3, s, s); O.updateMatrix(); N.sten[k].setMatrixAt(nS[k]++, O.matrix); } continue; }
      let k = -1; if (f > .4) { if (t > .47 && r < .80) k = hs(i, j, 4) < .72 ? 0 : 1; else if (r < .05) k = 2; } else if (r < .30) k = 2; if (k < 0) continue; const im = N.vaxt[k]; if (nV[k] >= im.instanceMatrix.count) continue; const s = (.62 + .55 * hs(i, j, 6)) * (k === 2 ? .7 : 1) * (.3 + .7 * s0); O.position.set(px, D.terrainY(px, pz) - .02, pz); O.rotation.set((hs(i, j, 9) - .5) * .15, r * 700, (hs(i, j, 10) - .5) * .15); O.scale.set(s * 1.25, s, s * 1.25); O.updateMatrix(); im.setMatrixAt(nV[k]++, O.matrix); }
    N.vaxt.forEach((im, k) => { im.count = nV[k]; im.instanceMatrix.needsUpdate = true; im.visible = nV[k] > 0; }); N.sten.forEach((im, k) => { im.count = nS[k]; im.instanceMatrix.needsUpdate = true; im.visible = nS[k] > 0; });
  }
  return {
    N, ladda, flytta, fokus(p, pa_) { FOK.value.set(p.x, p.y + 1.2, p.z, pa_ ? 1 : 0); }, get pa() { return pa; },
    satt(e, s) { egna = e; stang = s; senast = null; },
    visa(v) { if (v === pa) return; pa = v; GFX.MARK.uNara.value = v ? 1 : 0; if (!v) { aterstall(); senast = null; if (N.trad) { for (const k in N.trad) for (const t of N.trad[k]) t.im.visible = false; [...N.vaxt, ...N.sten].forEach(m => { m.visible = false; }); } } },
    stat: () => ({ trad: Object.fromEntries(Object.entries(N.trad || {}).map(([k, v]) => [k, v[0].im.count])), vaxt: (N.vaxt || []).map(m => m.count), sten: (N.sten || []).map(m => m.count), dolda: dolda.length })
  };
}
