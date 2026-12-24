// Grafik för 3D-läget: speglande vatten, träd av riktiga barr och löv, ljus och bildbehandling.
// Nivåer: 2 = hög, 1 = mellan, 0 = snabb. Appen mäter själv och går ner ett steg om det hackar.
export function makeGrafik(THREE) {
  const U = {                        // delas av alla material
    refl: { value: null }, reflOn: { value: 0 }, reflY: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, wn: { value: null }, karta: { value: 0 },
    sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, sunI: { value: 1 }, amb: { value: new THREE.Color() }, drag: { value: new THREE.Vector2(1, 0) }, mjuk: { value: 0 }
  };
  const G = { U, niva: 2, on: false, takt: () => tick };

  // ---------- vattnet ----------
  G.vattenPars = `
    uniform sampler2D tRefl, tWN; uniform float uReflOn, uReflY, uKarta, uSunI; uniform vec2 uRes, uDrag; uniform vec3 uSunT, uSunC, uAmb;
    vec2 vagor(vec2 p, float t, float v, out float byar){            // lutningen i vattenytan: dyning, vågor och krusningar i vindens riktning
      vec2 d=uDrag, s=vec2(-d.y,d.x); vec2 q=vec2(dot(p,d),dot(p,s));
      byar=texture2D(tWN,q*vec2(.0011,.0019)+vec2(t*.0006,0.)).r*.6+texture2D(tWN,q*vec2(.0043,.0062)-vec2(t*.0014,.0)).g*.4; byar=smoothstep(.36,.62,byar);
      vec2 q2=mat2(.80,.60,-.60,.80)*q, q3=mat2(.36,-.93,.93,.36)*q; vec2 a=texture2D(tWN,q*vec2(.019,.014)+vec2(-t*.010,t*.003)).rg-.5, b=texture2D(tWN,q2*.047+vec2(-t*.022,-t*.009)).rg-.5;
      vec2 c=texture2D(tWN,q3*.128+vec2(-t*.040,t*.021)).rg-.5, e=texture2D(tWN,q2*.33+vec2(-t*.10,-t*.05)).rg-.5;
      vec2 n=a*(.16+.22*v)+b*(.13+.30*v)+(c*(.10+.44*v)+e*(.04+.26*v))*mix(.25,1.,byar);
      return d*n.x+s*n.y; }`;
  // marken på nära håll i lägret: fotolika rutor med barr och mossa, som inte upprepar sig synligt
  { const e = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); e.needsUpdate = true; G.MARK = { tBarr: { value: e }, tBarrN: { value: e }, tMossa: { value: e }, tMossaN: { value: e }, uNara: { value: 0 }, uLag: { value: new THREE.Vector3(0, 0, 0) } }; }
  G.markPars = `uniform sampler2D tBarr,tBarrN,tMossa,tMossaN; uniform float uNara; uniform vec3 uLag; float gMark; vec3 gMarkN;
    vec4 dubbel(sampler2D t,vec2 p,float k){ return mix(texture2D(t,p*.62),texture2D(t,vec2(p.x*.43+p.y*.31,p.y*.43-p.x*.31)+.37),k); }`;
  G.vattenUniforms = { tRefl: U.refl, tWN: U.wn, uReflOn: U.reflOn, uReflY: U.reflY, uKarta: U.karta, uSunI: U.sunI, uRes: U.res, uDrag: U.drag, uSunT: U.sun, uSunC: U.sunC, uAmb: U.amb };
  // sista steget i markens shader: ersätter ljuset på vattenytan
  G.vattenSlut = `
    if(gWater>.01 && uKarta<.5){
      vec3 vWP=vec3(vW.x,vH,vW.y), vv=normalize(cameraPosition-vWP); float dist=length(cameraPosition-vWP); float v=clamp((uWind-.40)*.55,.04,1.1), byar; 
      vec2 lut=vagor(vW,uTime,v,byar);
      float grund=1.-smoothstep(.55,.90,m2.r);                        // nära land: lugnare och grundare
      lut*=mix(1.,.45,grund); float plan=1./(1.+dist*.0009); vec3 n=normalize(vec3(-lut.x*plan,1.,-lut.y*plan));
      float c0=max(dot(n,vv),.0), ruff=clamp(.02+v*.055*mix(.5,1.,byar),.0,.16), cosE=clamp(c0+ruff*.55*(1.-c0),0.,1.), F=.02+.98*pow(1.-cosE,5.);
      vec3 r=reflect(-vv,n); r.y=abs(r.y); vec3 sk=mix(uHor,uZen,pow(clamp(r.y,0.,1.),.42)); vec3 himmel=sk;
      vec3 spegel=himmel; float ok=uReflOn*(1.-smoothstep(1.2,3.5,abs(vWP.y-uReflY)));
      if(ok>.01){ vec2 uv=gl_FragCoord.xy/uRes; float k=1./(1.+dist*.012); vec2 nv=(viewMatrix*vec4(n.x,0.,n.z,0.)).xy; vec2 f=vec2(dot(n.xz,normalize(vec2(-vv.z,vv.x)+1e-5)),dot(n.xz,normalize(vv.xz+1e-5)));
        vec2 o=vec2(f.x*.22,f.y*.55)*(.25+.75*k); float lod=clamp(log2(1.+ruff*mix(26.,60.,1.-k)),0.,4.5);
        vec3 s=textureLod(tRefl,uv+o,lod).rgb*.4; float st=ruff*.55*(.25+.75*(1.-k)); s+=textureLod(tRefl,uv+o+vec2(0.,st*.10),lod).rgb*.24+textureLod(tRefl,uv+o-vec2(0.,st*.10),lod).rgb*.24+textureLod(tRefl,uv+o+vec2(0.,st*.24),lod+.7).rgb*.12;   // spegelbilder dras ut på höjden
        spegel=mix(himmel,s,ok); }
      // vattnets egen färg: mörkt och lite brunt som i en svensk skogssjö, grönare där det är grunt
      vec3 djup=mix(vec3(.012,.026,.028),vec3(.006,.016,.021),smoothstep(.55,.98,m2.g)), botten=mix(vec3(.105,.082,.042),vec3(.060,.058,.034),vnoise(vW*.7));
      float syn=grund*(1.-F)*smoothstep(.02,.5,c0); vec3 kropp=mix(djup,botten,clamp(syn*1.15,0.,.85)); vec3 dagsljus=uAmb+uSunC*uSunI*max(uSunT.y,0.)*.55; kropp*=dagsljus*2.2; kropp+=djup*uSunC*uSunI*pow(max(dot(-vv,uSunT),0.),3.)*.5;
      vec3 h=normalize(vv+uSunT); float nh=max(dot(n,h),0.), al=.0016+ruff*ruff*.55+.00001*dist, dn=nh*nh*(al*al-1.)+1., D=al*al/(3.14159*dn*dn); float gnist=min(D*F*.25,60.)*uSunI*smoothstep(-.03,.03,uSunT.y);
      vec3 ut=mix(kropp,spegel,F)+uSunC*gnist*.35;
      // smala skvalp mot stranden
      float kant=smoothstep(.46,.60,m1.r)*(1.-smoothstep(.60,.74,m1.r)); float sk1=smoothstep(.52,.72,vnoise(vW*.55+vec2(uTime*.35,-uTime*.2)))*smoothstep(.45,.7,vnoise(vW*1.9-uTime*.3)); ut=mix(ut,vec3(.55)*dagsljus,kant*sk1*.35*(.35+v)/(1.+dist*.004));
      outgoingLight=mix(outgoingLight,ut,smoothstep(.0,1.,gWater)); }`;

  // spegelbilden: världen ritas en gång till, uppochner genom vattenytan
  const mc = new THREE.PerspectiveCamera(), plan = new THREE.Plane(), kp = new THREE.Vector4(), q = new THREE.Vector4(), fram = new THREE.Vector3(), tmp = new THREE.Vector3();
  const tom = new THREE.DataTexture(new Uint8Array([90, 110, 120, 255]), 1, 1); tom.needsUpdate = true; U.refl.value = tom;
  let rt = null, tick = 0; const size = new THREE.Vector2();
  G.spegla = (renderer, scene, cam, y, dolj) => {
    U.reflY.value = y; if (cam.position.y < y + .2) { U.reflOn.value = 0; tick++; return; }
    renderer.getDrawingBufferSize(size); const s = [.34, .5, .75][G.niva], w = Math.max(64, Math.round(size.x * s)), h = Math.max(64, Math.round(size.y * s)); U.res.value.copy(size);
    if (!rt) { rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); }
    else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    if (G.niva < 2 && (++tick & 1) && U.reflOn.value) return;
    U.refl.value = tom;           // varannan bild på svagare telefoner
    // spegelvänd kameran i vattenplanet: samma skärmläge, så att bilden kan läsas direkt
    mc.fov = cam.fov; mc.aspect = cam.aspect; mc.near = cam.near; mc.far = cam.far; mc.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z);
    cam.getWorldDirection(fram); tmp.copy(cam.position).add(fram); tmp.y = 2 * y - tmp.y; mc.up.set(0, 1, 0); mc.lookAt(tmp); mc.updateMatrixWorld(); mc.projectionMatrix.copy(cam.projectionMatrix);
    // skär bort allt under ytan
    plan.setFromNormalAndCoplanarPoint(tmp.set(0, 1, 0), fram.set(0, y + .12, 0)); plan.applyMatrix4(mc.matrixWorldInverse); kp.set(plan.normal.x, plan.normal.y, plan.normal.z, plan.constant);
    const p = mc.projectionMatrix.elements; q.set((Math.sign(kp.x) + p[8]) / p[0], (Math.sign(kp.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); kp.multiplyScalar(2 / kp.dot(q)); p[2] = kp.x; p[6] = kp.y; p[10] = kp.z + 1; p[14] = kp.w; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
    const syns = dolj.map(o => o && o.visible); dolj.forEach(o => { if (o) o.visible = false; });
    const sm = renderer.shadowMap.autoUpdate, on = U.reflOn.value; renderer.shadowMap.autoUpdate = false; U.reflOn.value = 0; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, mc); renderer.setRenderTarget(null);
    renderer.toneMapping = tm; renderer.shadowMap.autoUpdate = sm; dolj.forEach((o, i) => { if (o) o.visible = syns[i]; }); U.reflOn.value = 1; U.refl.value = rt.texture;
  };
  // Den speglade bilden är uppochner i höjdled: läs den med v vänt
  G.vattenSlut = G.vattenSlut.replace('vec2 uv=gl_FragCoord.xy/uRes;', 'vec2 uv=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y);');

  // ---------- träd ----------
  // atlas 4×2: gran, gran, tall, tall / tall, björk, björk, al
  G.TRAD = [['gran1', 18], ['gran2', 18], ['tall1', 18], ['tall2', 18], ['tall3', 18], ['bjork1', 16], ['bjork2', 16], ['al1', 9]];
  G.tradMaterial = (map, norm, extra, rader = 2, bildH = 2048) => {
    const m = new THREE.MeshLambertMaterial({ map, alphaTest: .4, side: THREE.DoubleSide });
    const glant = !!extra.glant;   // träd mellan kameran och båten löses upp, annars ser man bara löv i smala vatten
    m.customProgramCacheKey = () => 'trad' + rader + '_' + bildH + (glant ? 'g' : '');   // annars delar träd och strandväxter samma program
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tYta: { value: norm }, uSunT: U.sun, uSunC: U.sunC, uSunI: U.sunI, uAmb: U.amb, uHost: extra.host, uTimeT: extra.tid, uWindT: extra.vind }, glant ? { uGl: extra.glant, uGlR: extra.glantR } : null);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
          attribute vec2 cell; varying vec2 vCell; varying float vHoj; varying vec3 vWT, vRight, vUt; varying float vSlump; uniform float uTimeT,uWindT;${glant ? ' uniform vec4 uGl; uniform float uGlR; varying float vGl;' : ''}`)
        .replace('#include <uv_vertex>', `#include <uv_vertex>
          vCell=cell; vMapUv=vec2((uv.x+cell.x)*.25,(uv.y+${rader - 1}.-cell.y)/${rader}.); vHoj=uv.y;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 rot=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vSlump=fract(sin(dot(rot.xz,vec2(12.989,78.233)))*43758.5453);
          vRight=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*vec3(normal.z,0.,-normal.x)); vUt=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*vec3(normal.x,0.,normal.z));
          transformed.x+=sin(uTimeT*1.1+rot.x*.05+rot.z*.03)*uv.y*uv.y*.16*uWindT;
          ${glant ? '{ vec2 ga=uGl.xy, gb=uGl.zw-uGl.xy; float gt=clamp(dot(rot.xz-ga,gb)/max(dot(gb,gb),.001),0.,1.); vGl=uGlR>.5?smoothstep(uGlR*.78,uGlR,length(rot.xz-ga-gb*gt)):1.; }' : ''}`)
        .replace('#include <project_vertex>', '#include <project_vertex>\n vWT=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          uniform sampler2D tYta; uniform vec3 uSunT,uSunC,uAmb; uniform float uSunI,uHost; varying vec2 vCell; varying float vHoj,vSlump; varying vec3 vWT,vRight,vUt; vec3 gYta; float gLov;${glant ? ' varying float vGl;' : ''}`)
        .replace('#include <map_fragment>', `
          ${glant ? 'if(vGl<.995&&vGl<fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard;' : ''}
          vec2 dU=vMapUv*vec2(2048.,${bildH}.); float mip=max(0.,.5*log2(max(dot(dFdx(dU),dFdx(dU)),dot(dFdy(dU),dFdy(dU))))); vec4 tx=texture2D(map,vMapUv,-.6);
          tx.a*=1.+mip*.32; vec3 kr=(texture2D(tYta,vMapUv).rgb-.5)*2.;                 // kronan ska inte glesna på håll
          gLov=${rader > 1 ? 'step(4.5,vCell.x+vCell.y*4.)' : '0.'}*step(.02,tx.g-tx.b*1.15);
          vec3 ton=mix(vec3(.86,.94,.80),vec3(1.16,1.06,.98),vSlump); tx.rgb*=ton*mix(1.05,1.5,fract(vSlump*7.3));
          { float st=step(tx.g*1.05,tx.r); tx.rgb=mix(tx.rgb,mix(vec3(dot(tx.rgb,vec3(.35,.5,.15))),tx.rgb,.55)*vec3(.92,.90,.86),st); tx.rgb*=mix(vec3(${rader > 1 ? '1.10,1.02,1.02' : '1.,1.,1.'}),vec3(.78,.86,.90),gLov); }
          tx.rgb=mix(tx.rgb,tx.r*vec3(1.55,.98,.24)*mix(vec3(1.),vec3(1.15,.72,.6),fract(vSlump*3.7)),gLov*uHost);
          if(uHost>1.5&&gLov>.5) discard;                                                // kala lövträd på vintern
          diffuseColor*=tx;`)
        .replace('#include <normal_fragment_begin>', `
          float fram=dot(vUt,cameraPosition-vWT)>0.?1.:-1.; gYta=normalize(vRight*kr.x+vec3(0.,1.,0.)*(kr.z*.9+.12)+vUt*fram*max(-kr.y,.05)*1.1); vec3 normal=normalize((viewMatrix*vec4(gYta,0.)).xyz); vec3 nonPerturbedNormal=normal;`)
        .replace('#include <opaque_fragment>', `
          { vec3 v=normalize(cameraPosition-vWT); float mot=pow(max(dot(-v,uSunT),0.),3.), topp=smoothstep(.15,.9,vHoj);
            float skugga=mix(${rader > 1 ? '.72' : '.62'},1.05,topp); outgoingLight*=skugga;                                        // mörkare inne bland stammarna
            outgoingLight+=diffuseColor.rgb*uSunC*uSunI*(mot*.34+.08*max(dot(gYta,-uSunT),0.))*topp*(1.+gLov*.45); }   // solen lyser igenom barr och löv
          #include <opaque_fragment>`);
    };
    return m;
  };
  // skuggan behöver samma utsnitt ur bilden
  G.tradSkugga = map => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .45, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((uv.x+cell.x)*.25,(uv.y+1.-cell.y)*.5);'); }; return m; };
  G.tradGeo = (cell, h, bredd = .5, skivor = 3) => {   // korsade skivor
    const w = h * bredd, P = [], N = [], T = [], I = [], Ce = []; for (let k = 0; k < skivor; k++) { const a = k * Math.PI / skivor, c = Math.cos(a), s = Math.sin(a), b = k * 4; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const x = (u - .5) * w; P.push(x * c, v * h - .02 * h, -x * s); N.push(s, 0, c); T.push(u, v); Ce.push(cell % 4, cell >> 2); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('cell', new THREE.Float32BufferAttribute(Ce, 2)); g.setIndex(I); return g;
  };

  // ---------- stenar: runda granitblock, slipade av isen ----------
  G.sten = frö => {
    const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, v = new THREE.Vector3(), hs = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + frö * 53.3) * 43758.5453; return s - Math.floor(s); };
    const br = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, e = y - j, d = z - k, s = t => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t, c = (a, b, q) => hs(i + a, j + b, k + q); return L(L(L(c(0, 0, 0), c(1, 0, 0), s(f)), L(c(0, 1, 0), c(1, 1, 0), s(f)), s(e)), L(L(c(0, 0, 1), c(1, 0, 1), s(f)), L(c(0, 1, 1), c(1, 1, 1), s(f)), s(e)), s(d)); };
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let r = .62 + .55 * br(v.x * 1.3 + 9, v.y * 1.3, v.z * 1.3) + .16 * br(v.x * 3.1, v.y * 3.1 + 5, v.z * 3.1) + .05 * br(v.x * 8, v.y * 8, v.z * 8 + 3); for (const [a, b, c, d] of [[.8, .2, .55, .74], [-.6, .3, .74, .80], [.1, .95, -.2, .70]]) { const q = (v.x * a + v.y * b + v.z * c) * r; if (q > d) r *= d / q * .97 + .03; } v.multiplyScalar(r); p.setXYZ(i, v.x, v.y * .72, v.z); }
    g.computeVertexNormals(); const n = g.attributes.normal, mp = new Map(), ky = i => Math.round(p.getX(i) * 999) + ',' + Math.round(p.getY(i) * 999) + ',' + Math.round(p.getZ(i) * 999); for (let i = 0; i < p.count; i++) { const k = ky(i), o = mp.get(k) || [0, 0, 0]; o[0] += n.getX(i); o[1] += n.getY(i); o[2] += n.getZ(i); mp.set(k, o); } for (let i = 0; i < p.count; i++) { const o = mp.get(ky(i)), l = Math.hypot(...o) || 1; n.setXYZ(i, o[0] / l, o[1] / l, o[2] / l); } return g;
  };
  G.stenMaterial = brus => {
    const m = new THREE.MeshStandardMaterial({ roughness: .88 });
    m.onBeforeCompile = sh => { sh.uniforms.uReflY = U.reflY; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSp, vSw; varying float vSt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp=mat3(instanceMatrix)*position; vSw=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vSt=fract(instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.71);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uReflY; varying vec3 vSp, vSw; varying float vSt;' + brus).replace('#include <color_fragment>', `#include <color_fragment>
          vec2 a=vSp.xz*1.7+vSp.y*.9; float k=vnoise(a*9.)*.5+vnoise(a*31.)*.5, f=fbm(a*1.4+vSt*31.); vec3 c=mix(vec3(.27,.25,.24),vec3(.40,.36,.33),f); c=mix(c,vec3(.44,.34,.30),smoothstep(.5,.8,vSt)*.45); c*=.72+.56*k;
          c=mix(c,vec3(.50,.52,.44),smoothstep(.62,.72,fbm(a*2.7+7.))*.5);                                           // lavar
          float up=smoothstep(.15,.8,vSp.y); c=mix(c,vec3(.13,.17,.06),smoothstep(.54,.66,fbm(a*1.1+20.))*up*.75);    // mossa
          float v=vSw.y-uReflY; c*=mix(.38,1.,smoothstep(.04,.26,v+(f-.5)*.12)); diffuseColor.rgb=pow(c,vec3(2.2))*1.15;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(.32,roughnessFactor,smoothstep(.04,.26,vSw.y-uReflY));'); };
    return m;
  };

  // ---------- bilden: ljusglöd, solens ljus i luften, filmisk ton ----------
  const kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const vs = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad);
  const ner = mat(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float forsta; vec3 k(vec3 c){ if(forsta<.5) return c; c=min(c,vec3(30.)); float l=max(c.r,max(c.g,c.b)); return c*smoothstep(.85,2.2,l)/(1.+l*.12); }
      void main(){ vec3 s=k(texture2D(t,vUv).rgb)*.25; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.); s+=k(texture2D(t,vUv+o*px).rgb)*.125+k(texture2D(t,vUv+o*px*vec2(2.,0.)*step(1.5,float(i))+o*px*vec2(0.,2.)*step(float(i),1.5)).rgb)*.0625; } gl_FragColor=vec4(s,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, forsta: { value: 0 } });
  const upp = mat(`varying vec2 vUv; uniform sampler2D t,u; uniform vec2 px; void main(){ vec3 s=texture2D(t,vUv).rgb*.25; s+=(texture2D(t,vUv+px*vec2(1,0)).rgb+texture2D(t,vUv-px*vec2(1,0)).rgb+texture2D(t,vUv+px*vec2(0,1)).rgb+texture2D(t,vUv-px*vec2(0,1)).rgb)*.125; s+=(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb)*.0625; gl_FragColor=vec4(texture2D(u,vUv).rgb+s*1.05,1.); }`, { t: { value: null }, u: { value: null }, px: { value: new THREE.Vector2() } });
  const slut = mat(`varying vec2 vUv; uniform sampler2D t,b,d; uniform float glod,near,far,exp0,disk,natt; uniform mat4 inv; uniform vec3 sun,sunC,hor;
      vec3 aces(vec3 x){ const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(c*x,0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 c=texture2D(t,vUv).rgb; float z=texture2D(d,vUv).x; vec4 w=inv*vec4(vec3(vUv,z)*2.-1.,1.); vec3 r=w.xyz/w.w; float l=length(r); r/=l; float himmel=step(.99999,z); if(himmel>.5) l=9000.;
        // ljuset sprids i luften: varmt mot solen, svalt och blått på håll
        float s=max(dot(r,sun),0.), luft=1.-exp(-l*disk); vec3 dis=hor*.55+vec3(.035,.055,.085)*(1.-natt); c=mix(c,dis,luft*.55*(1.-himmel)*(1.-smoothstep(.0,.5,r.y))); c+=sunC*(pow(s,5.)*.10+pow(s,28.)*.20)*luft*(1.-himmel*.75);
        c+=texture2D(b,vUv).rgb*glod; c*=exp0; vec2 q=vUv-.5; c*=1.-dot(q,q)*.34; c=aces(c/.6);
        float g=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(g),c,1.10); c=mix(c,c*c*(3.-2.*c),.16); c+=vec3(-.004,.001,.008)*(1.-g)+vec3(.010,.003,-.008)*g;
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/170.,1.); }`,
    { t: { value: null }, b: { value: null }, d: { value: null }, glod: { value: .10 }, near: { value: 1 }, far: { value: 1 }, exp0: { value: 1 }, disk: { value: .00009 }, natt: { value: 0 }, inv: { value: new THREE.Matrix4() }, sun: U.sun, sunC: { value: new THREE.Color() }, hor: { value: new THREE.Color() } });
  let main = null, B = [], S = []; const vy = new THREE.Matrix4();
  const pass = (r, m, till) => { quad.material = m; r.setRenderTarget(till); r.render(qs, kam); };
  G.rita = (renderer, scene, cam, o) => {
    renderer.getDrawingBufferSize(size); const w = size.x, h = size.y, sam = G.niva > 1 ? 4 : G.niva ? 2 : 0;
    if (!main || main.width !== w || main.height !== h || main.samples !== sam) {
      if (main) { main.dispose(); main.depthTexture.dispose(); B.concat(S).forEach(x => x.dispose()); }
      main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: sam, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); B = []; S = [];
      for (let i = 1; i <= 5; i++) { const mk = () => new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), { type: THREE.HalfFloatType, depthBuffer: false }); B.push(mk()); S.push(mk()); }
    }
    renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, cam); const ac = renderer.autoClear; renderer.autoClear = false;
    let src = main.texture, sw = w, sh = h; B.forEach((b, i) => { ner.uniforms.t.value = src; ner.uniforms.px.value.set(1 / sw, 1 / sh); ner.uniforms.forsta.value = i ? 0 : 1; pass(renderer, ner, b); src = b.texture; sw = b.width; sh = b.height; });
    let up = B[4]; for (let i = 3; i >= 0; i--) { upp.uniforms.t.value = up.texture; upp.uniforms.u.value = B[i].texture; upp.uniforms.px.value.set(1 / up.width, 1 / up.height); pass(renderer, upp, S[i]); up = S[i]; }
    const u = slut.uniforms; u.t.value = main.texture; u.b.value = up.texture; u.d.value = main.depthTexture; u.exp0.value = o.exp; u.disk.value = o.dis; u.natt.value = o.natt; u.glod.value = o.glod ?? .10; u.sunC.value.copy(U.sunC.value).multiplyScalar(U.sunI.value * .3); u.hor.value.copy(o.hor);
    vy.copy(cam.matrixWorldInverse).setPosition(0, 0, 0); u.inv.value.multiplyMatrices(cam.projectionMatrix, vy).invert(); pass(renderer, slut, null); renderer.autoClear = ac;
  };
  // Mät bildtakten i verklig tid. Under ungefär 50 bilder/s i ett par sekunder → en nivå ner, riktigt långsamt → ner direkt.
  // Blev det inte snabbare av att sänka är det något annat som bromsar (energisparläge, skärmen): då går vi tillbaka och låter bli.
  let forra = 0, n = 0, start = 0, vila = 0, fore = 0, klar = false; G.latt = false;
  const byt = (niva, nu) => { G.niva = niva; vila = nu + 1500; G.byt && G.byt(niva); };
  G.mat = () => { const nu = performance.now(), d = nu - forra; forra = nu; if (!vila) { vila = nu + 2500; return; } if (nu < vila || document.hidden || d > 4000) { n = 0; return; }
    if (!n++) { start = nu; return; } const t = nu - start; if (t < 2500 && !(n > 4 && t / (n - 1) > 160)) return; const m = t / (n - 1); n = 0; G.ms = m;
    if (fore) { const hjalpte = m < fore * .9; if (!hjalpte && fore < 45) { fore = 0; klar = true; byt(G.niva + 1, nu); return; } fore = 0; }
    if (G.niva > 0) { if (!klar && m > (G.grans || 20.5)) { fore = m; byt(G.niva - 1, nu); } } else if (m > 55) G.latt = true; };
  // glesare bilder med flit (pausat): räkna inte det som att datorn är långsam
  G.vila = () => { n = 0; vila = performance.now() + 1200; };
  // datorns inbyggda grafikkrets orkar mycket mindre än ett eget grafikkort
  G.inbyggd = namn => /Intel|UHD|Iris|Radeon(\(TM\))? (Vega \d+ |\d{3}M )?Graphics|Radeon\(TM\) \d{3}M|Basic Render|SwiftShader|llvmpipe/i.test(namn || '') && !/Arc\(TM\) [AB]\d|RTX|GTX|GeForce|Radeon RX/i.test(namn || '');
  return G;
}
