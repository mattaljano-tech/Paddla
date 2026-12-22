// De som sitter vid brasan på riktigt: levande figurer ovanpå den renderade bilden. Bildens djup avgör vad de går bakom.
const S3 = (x, y, z) => [x, z, -y];                       // Blender (z upp) → three (y upp)
export const DJUP = {};                                    // delas med figurernas material i spel.html
export function djupMat(THREE, m) {                        // göm det som ligger bakom något i bilden
  if (!DJUP.on) Object.assign(DJUP, { on: { value: 0 }, bild: { value: null }, res: { value: new THREE.Vector2(1, 1) }, bit: { value: new THREE.Vector4(0, 0, 1, 1) }, marg: { value: 0 } });
  const f0 = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { f0 && f0.call(m, sh, r); Object.assign(sh.uniforms, { uDjOn: DJUP.on, tDj: DJUP.bild, uDjR: DJUP.res, uDjB: DJUP.bit, uDjM: DJUP.marg });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDjOn; uniform sampler2D tDj; uniform vec2 uDjR; uniform vec4 uDjB; uniform float uDjM;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if(uDjOn>.5){ vec4 q=texture2D(tDj,uDjB.xy+gl_FragCoord.xy/uDjR*uDjB.zw); float d=(q.r*65280.+q.g*255.)/65535.*16.; if(d>.05&&1./gl_FragCoord.w>d+${(m.userData.djupMarg ?? .055).toFixed(3)}+uDjM) discard; }`); };
  m.customProgramCacheKey = () => 'djup' + (m.userData.djupMarg ?? '') + (f0 ? f0.toString().length : ''); return m;
}
// ljuset i varje bild: solens riktning och färg, himlen och marken
const SOL = { fram: 10, sida: -42, sidah: 58, bakom: 166, regn: 0 }, TID = {
  morgon: { az: 150, ho: 9, sol: [1, .72, .45], s: 2.1, him: [.62, .72, .92], mark: [.40, .25, .14], h: .60, eld: 2 },
  dag: { az: 85, ho: 38, sol: [1, .93, .82], s: .75, him: [.66, .77, .95], mark: [.30, .20, .13], h: .78, eld: 1.6 },
  guld: { az: 0, ho: 3.2, sol: [1, .55, .28], s: .55, him: [.74, .74, .80], mark: [.20, .13, .09], h: .56, eld: 4.2 },
  bla: { az: 0, ho: 5, sol: [.5, .6, .9], s: .05, him: [.36, .42, .64], mark: [.10, .08, .08], h: .58, eld: 9 } };
const blanda = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
function ljus(id, tid) { const t = TID[tid] || TID.guld, az = (SOL[id] + t.az) * Math.PI / 180, ho = t.ho * Math.PI / 180, r = { ...t, rikt: S3(-Math.sin(az) * Math.cos(ho), Math.cos(az) * Math.cos(ho), Math.sin(ho)) }; if (id === 'regn') { r.s = 0; r.him = blanda(r.him, [.6, .64, .68], .7); r.h *= .85; } if (id === 'bakom' && tid === 'guld') r.s = 4.2; return r; }

export function makeBrasliv(THREE, FOTO, L) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(2 * Math.atan(12 / 16) * 180 / Math.PI, 1, .05, 60), sol = new THREE.DirectionalLight('#fff', 1), him = new THREE.HemisphereLight('#fff', '#432', 1), eld = new THREE.PointLight('#ffa45c', 10, 14, 2), eld2 = new THREE.PointLight('#ff8a40', 4, 6, 2);
  const M = L.cam, C = new THREE.Matrix4().set(...M[0], ...M[1], ...M[2], ...M[3]), K = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1); cam.matrixAutoUpdate = false; cam.matrix.multiplyMatrices(K, C); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  eld.position.set(...S3(L.fire[0], L.fire[1], L.fire[2] + .42)); eld2.position.set(...S3(L.fire[0], L.fire[1], L.fire[2] + .12)); scene.add(sol, sol.target, him, eld, eld2);
  const mz = (x, y) => { const g = L.mark, u = Math.max(0, Math.min(31.99, (x + 3) / .25)), v = Math.max(0, Math.min(35.99, (y + 1) / .25)), i = u | 0, j = v | 0, a = u - i, b = v - j; return (g[j][i] * (1 - a) + g[j][i + 1] * a) * (1 - b) + (g[j + 1][i] * (1 - a) + g[j + 1][i + 1] * a) * b; };
  // skuggan under var och en
  const sg = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const skugga = () => { const m = new THREE.MeshBasicMaterial({ map: sg, transparent: true, depthWrite: false, toneMapped: false, opacity: .5 }); m.userData.djupMarg = .25; djupMat(THREE, m); const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m); s.renderOrder = -1; scene.add(s); return s; };
  // pinnen med korv och kåsan
  const mat = (c, r) => djupMat(THREE, new THREE.MeshStandardMaterial({ color: c, roughness: r }));
  const pinne = () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0085, 1.24, 7).translate(0, .40, 0), mat('#6a4a30', .85)), k = new THREE.Mesh(new THREE.CapsuleGeometry(.0145, .13, 4, 10).translate(0, .955, 0), mat('#8a3f26', .4)); g.add(a, k); return g; };
  const kasa = () => { const p = [[0, 0], [.030, .002], [.042, .022], [.045, .050], [.041, .050], [.037, .024], [.024, .008], [0, .007]].map(q => new THREE.Vector2(...q)), g = new THREE.Group(), a = new THREE.Mesh(new THREE.LatheGeometry(p, 20).translate(0, -.028, 0), mat('#8a5c34', .6)), k = new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .002, 16).translate(0, .012, 0), mat('#1d110a', .15)); a.material.side = THREE.DoubleSide; g.add(a, k); return g; };

  for (const s of [L.KS, L.VS]) if (!s.flyttad) { s[0] -= Math.cos(s[3]) * .06; s[1] -= Math.sin(s[3]) * .06; s.flyttad = 1; }      // lite längre in på stocken
  const FRAM = .5, ART = {
    grill: { sida: 0, sak: pinne, sits: L.KS, clip: 'grill', arenden: [{ vag: [[1.25, 2.95], [1.84, 3.5]], mot: [2.55, 3.75], gor: 'packa', tid: 13 }, { vag: [[1.25, 3.05], [1.2, 5.0]], mot: [.75, 6.5], gor: 'idle', tid: 9 }] },
    kaffe: { sida: 1, sak: kasa, sits: L.VS, clip: 'kaffe', arenden: [{ vag: [[-.88, 4.08], [-1.85, 4.95], [-2.3, 5.75]], mot: [-1.6, 9], gor: 'packa', tid: 7, sen: ['idle', 9] }, { vag: [[-.88, 4.08], [-1.85, 4.95], [-2.3, 5.7]], mot: [-.5, 9], gor: 'idle', tid: 14 }] } };
  const akt = []; let nasta = 22, tur = 0, t = 0, aktiv = false;
  function spela(A, n, fade = .4, o = {}) { const a = A.P.acts[n]; if (!a) return; if (A.nu === a && !o.om) return; a.enabled = true; a.reset(); a.setLoop(o.en ? THREE.LoopOnce : THREE.LoopRepeat, o.en ? 1 : Infinity); a.clampWhenFinished = !!o.en; a.timeScale = o.fart ?? 1; if (o.bak) { a.time = a.getClip().duration; a.timeScale = -1; } a.setEffectiveWeight(1); a.play(); if (A.nu && A.nu !== a) { if (fade > 0) A.nu.crossFadeTo(a, fade, false); else A.nu.stop(); } A.nu = a; }
  function satt(A) { const r = A.P.root; r.position.set(...S3(A.x, A.y, mz(A.x, A.y) + A.lyft)); r.rotation.set(0, A.v + Math.PI / 2, 0); }
  function sittner(A) { const s = A.typ.sits; A.x = s[0]; A.y = s[1]; A.v = s[3]; A.lyft = .012; A.lage = 'sitter'; spela(A, A.typ.clip, 0); A.nu.time = Math.random() * A.nu.getClip().duration; hall(A, true); }
  // saken i handen: läget är uträknat i Blender och räknas om till handens eget rum
  function hall(A, i) { const s = A.sak; if (!s) return; if (i && A.hand) { A.hand.add(s); s.position.copy(A.gp); s.quaternion.copy(A.gq); } else { scene.add(s); const v = A.vila; s.position.set(...v.p); s.quaternion.copy(v.q); } }
  function lagg(P, art) {
    const A = { P, typ: ART[art], sak: ART[art].sak(), lyft: .012, vag: null }; const r = P.root, par = r.parent; A.hem = par; r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); r.scale.set(1, 1, 1); scene.add(r);
    if (P.grepp) { const o = A.typ.sida * 6, g = P.grepp, hn = A.typ.sida ? 'handR' : 'handL', h = r.getObjectByName(hn); if (h && P.vila[hn]) { const inv = P.vila[hn].clone().invert(), p = new THREE.Vector3(g[o], g[o + 1], g[o + 2]).applyMatrix4(inv), d = new THREE.Vector3(g[o + 3], g[o + 4], g[o + 5]).transformDirection(inv); A.hand = h; A.gp = p; A.gq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); } }
    // när ingen håller i den: pinnen vilar mot stenringen, kåsan står på stocken
    if (art === 'grill') { const a = new THREE.Vector3(...S3(.72, 1.95, mz(.72, 1.95) + .02)), b = new THREE.Vector3(...S3(L.fire[0] + .10, L.fire[1] - .08, L.fire[2] + .36)); A.vila = { p: a.toArray(), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()) }; }
    else { const s = L.VS, v = s[3], q = [s[0] - Math.sin(v) * -.34 - .03, s[1] + Math.cos(v) * -.34]; A.vila = { p: S3(q[0], q[1], mz(q[0], q[1]) + .365), q: new THREE.Quaternion() }; }
    P.paddles && P.paddles(null); P.mixer.stopAllAction(); A.sk = skugga(); A.sk2 = skugga(); akt.push(A); sittner(A); satt(A); return A;
  }
  const rot = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  function steg(A, dt) {
    A.k = (A.k || 0) + dt;
    if (A.lage === 'reser') { if (A.k > 1.5) { A.x += Math.cos(A.v) * FRAM; A.y += Math.sin(A.v) * FRAM; A.lage = 'går'; A.lyft = 0; spela(A, 'idle', 0); A.ben = [...A.ar.vag]; A.hemat = false; A.k = 0; } }
    else if (A.lage === 'går') { const m = A.ben[0]; if (!m) { if (A.hemat) { A.lage = 'vänder'; A.k = 0; spela(A, 'idle', .35); } else { A.lage = 'gör'; A.k = 0; A.del = 0; spela(A, 'idle', .35); } }
      else { const dx = m[0] - A.x, dy = m[1] - A.y, d = Math.hypot(dx, dy), v = Math.atan2(dy, dx), fel = Math.abs(Math.atan2(Math.sin(v - A.v), Math.cos(v - A.v))); A.v = rot(A.v, v, Math.min(1, dt * 4.5)); const f = .80 * Math.max(.12, 1 - fel / 1.4) * Math.min(1, .35 + A.k * 1.2); if (A.nu !== A.P.acts.walk) spela(A, 'walk', .3); A.nu.timeScale = f / 1.04; const s = Math.min(d, f * dt); A.x += Math.cos(v) * s; A.y += Math.sin(v) * s; if (d < .07 || (A.ben.length > 1 && d < .22)) A.ben.shift(); } }
    else if (A.lage === 'gör') { const a = A.ar, v = Math.atan2(a.mot[1] - A.y, a.mot[0] - A.x); A.v = rot(A.v, v, Math.min(1, dt * 3)); if (A.del === 0 && A.k > .9) { A.del = 1; A.k = 0; spela(A, a.gor, .7); } else if (A.del === 1 && A.k > a.tid) { A.k = 0; if (a.sen) { A.del = 2; spela(A, a.sen[0], .8); } else A.del = 3; } else if (A.del === 2 && A.k > a.sen[1]) { A.del = 3; A.k = 0; } if (A.del === 3) { if (A.nu !== A.P.acts.idle) spela(A, 'idle', .7); if (A.k > .8) { A.lage = 'går'; A.k = 0; A.hemat = true; const s = A.typ.sits; A.ben = [...a.vag.slice(0, -1)].reverse().concat([[s[0] + Math.cos(s[3]) * FRAM, s[1] + Math.sin(s[3]) * FRAM]]); } } }
    else if (A.lage === 'vänder') { const s = A.typ.sits; A.v = rot(A.v, s[3], Math.min(1, dt * 4)); if (A.k > 1.3) { A.x = s[0]; A.y = s[1]; A.v = s[3]; A.lyft = .012; A.lage = 'sätter'; A.k = 0; spela(A, 'upp', 0, { en: 1, bak: 1 }); } }
    else if (A.lage === 'sätter') { if (A.k > 1.5) { A.lage = 'sitter'; hall(A, true); spela(A, A.typ.clip, .5); } }
    satt(A); A.P.mixer.update(dt);
    const z = mz(A.x, A.y) + .015, sitter = /sitter|sätter|reser/.test(A.lage), fx = A.x + (sitter ? Math.cos(A.v) * .25 : 0), fy = A.y + (sitter ? Math.sin(A.v) * .25 : 0); A.sk.position.set(...S3(fx, fy, z)); A.sk.scale.set(sitter ? .95 : .62, 1, sitter ? .95 : .62);
    const ax = A.x - L.fire[0], ay = A.y - L.fire[1], ad = Math.hypot(ax, ay), lang = 1.5; A.sk2.position.set(...S3(A.x + ax / ad * lang * .5, A.y + ay / ad * lang * .5, mz(A.x + ax / ad * lang * .5, A.y + ay / ad * lang * .5) + .02)); A.sk2.rotation.y = Math.atan2(ay, ax); A.sk2.scale.set(lang * 1.25, 1, .62);
  }
  function skicka(A, i) { if (!A || A.lage !== 'sitter') return; A.ar = A.typ.arenden[i % A.typ.arenden.length]; A.lage = 'reser'; A.k = 0; hall(A, false); spela(A, 'upp', 0, { en: 1 }); }
  const mal = new THREE.Vector2(), buf = new THREE.Vector2();
  // figurerna ritas för sig med mjuka kanter och läggs sedan på bilden
  const rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType, depthBuffer: true }), kv = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, uLate: { value: 0 } }, depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform float uLate; void main(){ vec4 c=texture2D(t,vUv); if(c.a<.003) discard; gl_FragColor=vec4(c.rgb/max(c.a,.003),1.);
      #include <tonemapping_fragment>
      gl_FragColor.rgb*=mix(vec3(1.),vec3(.62)*vec3(.80,.87,1.18),uLate);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*c.a,c.a); }` })), ks = new THREE.Scene(), kk = new THREE.Camera(); kv.frustumCulled = false; ks.add(kv);
  return {
    scene, cam, akt, get aktiv() { return aktiv; },
    borja(P1, P2) { if (aktiv) return; aktiv = true; if (P1) lagg(P1, 'grill'); if (P2) lagg(P2, 'kaffe'); nasta = t + 18; },
    sluta() { if (!aktiv) return; aktiv = false; DJUP.on.value = 0; for (const A of akt) { A.P.mixer.stopAllAction(); A.P.nolla && A.P.nolla(); A.sak.removeFromParent(); A.sk.removeFromParent(); A.sk2.removeFromParent(); if (A.hem) A.hem.add(A.P.root); } akt.length = 0; },
    skicka(k, i = 0) { skicka(akt[k], i); }, hoppa(s) { for (let i = 0; i < s * 30; i++) for (const A of akt) steg(A, 1 / 30); },
    render(renderer, dt, { a = 'guld', b = 'bla', mix = 0 } = {}) {
      if (!aktiv || !FOTO.ready) return; t += dt; for (const A of akt) steg(A, dt);
      if (t > nasta && akt.every(A => A.lage === 'sitter')) { tur++; const A = akt[tur % akt.length]; skicka(A, Math.floor(tur / akt.length)); nasta = t + 55 + Math.random() * 35; }
      const id = FOTO.cur.id, x = ljus(id, a), y = ljus(id, b), g = n => blanda(x[n], y[n], mix), fl = .86 + .10 * Math.sin(t * 13) + .07 * Math.sin(t * 7.3 + 1) + .05 * Math.sin(t * 23.1);
      sol.color.setRGB(...g('sol')); sol.intensity = g('s'); sol.position.set(...g('rikt')).multiplyScalar(20); him.color.setRGB(...g('him')); him.groundColor.setRGB(...g('mark')); him.intensity = g('h'); eld.intensity = g('eld') * fl; eld2.intensity = g('eld') * .25 * fl; eld.position.x = L.fire[0] + .03 * Math.sin(t * 9.1); eld.position.y = L.fire[2] + .42 + .04 * Math.sin(t * 11.7);
      const natt = Math.min(1, g('eld') / 12); for (const A of akt) { A.sk.material.opacity = .55 - .2 * natt; A.sk2.material.opacity = .10 + .42 * natt; }
      // samma utsnitt som bilden
      renderer.getSize(mal); const W = mal.x, H = mal.y, va = W / H, U = FOTO.U, px = U.uPan.value, py = U.uPanY.value; let u0 = 0, v0 = 0, w = 1, h = 1; if (va < 1) { w = va; u0 = (1 - w) * px; } else { h = 1 / va; v0 = (1 - h) * py; } const F = va < 1 ? H : W; cam.setViewOffset(F, F, u0 * F, (1 - v0 - h) * F, W, H); cam.updateProjectionMatrix();
      renderer.getDrawingBufferSize(buf); if (rt.width !== buf.x || rt.height !== buf.y) rt.setSize(buf.x, buf.y); DJUP.res.value.copy(buf); DJUP.bit.value.set(u0, v0, w, h); DJUP.bild.value = FOTO.djup; DJUP.on.value = FOTO.djup ? 1 : 0; DJUP.marg.value = akt.some(A => A.lage === 'gör' && A.typ === ART.grill) ? .16 : 0;
      const ac = renderer.autoClear, tm = renderer.toneMapping, te = renderer.toneMappingExposure, ca = renderer.getClearAlpha(), cc = renderer.getClearColor(new THREE.Color()); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.autoClear = false; renderer.render(scene, cam);
      renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.12; kv.material.uniforms.uLate.value = U.uLate.value; renderer.render(ks, kk); renderer.autoClear = ac; renderer.toneMapping = tm; renderer.toneMappingExposure = te; DJUP.on.value = 0;
    }
  };
}
