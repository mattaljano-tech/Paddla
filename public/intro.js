// Introfilmen: visas av sig själv första gången, och när som helst via "Så funkar det"
(() => {
  const KEY = 'flyt.intro', ls = k => { try { return localStorage.getItem(k); } catch (e) { return '1'; } };
  const seen = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} };
  const css = document.createElement('style');
  css.textContent = `#intro{position:fixed;inset:0;z-index:99990;background:#0b1a24;color:#fff;opacity:0;transition:opacity .6s ease;font-family:Overpass,system-ui,sans-serif}#intro.on{opacity:1}#intro:focus{outline:none}
#intro video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#0b1a24}
#intro.box video{object-fit:contain}
#intro button{font:inherit;border:0;cursor:pointer;color:#fff}
#introSkip{position:absolute;right:calc(env(safe-area-inset-right) + 14px);top:calc(env(safe-area-inset-top) + 14px);min-height:44px;padding:0 18px;border-radius:22px;background:rgba(12,30,42,.62);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22);font-weight:600;font-size:15px}
#introBar{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.18)}#introBar i{display:block;height:100%;width:100%;background:#fff;transform:scaleX(0);transform-origin:0 0}
#introMid{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;opacity:0;pointer-events:none;transition:opacity .4s}#introMid.on{opacity:1}#introMid.on button{pointer-events:auto}
#introPlay{width:84px;height:84px;border-radius:50%;background:rgba(12,30,42,.7)!important;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.4);display:grid;place-items:center}#introPlay svg{width:32px;height:32px;margin-left:5px}
#introVal{width:min(340px,86vw);display:flex;flex-direction:column}#introVal h2{margin:0 0 10px;font-size:27px;font-weight:800;line-height:1.15}#introVal button{background:none;text-align:left;padding:15px 0;border-top:1px solid rgba(255,255,255,.35);font-size:19px;font-weight:800}#introVal button:last-child{border-bottom:1px solid rgba(255,255,255,.35)}#introVal small{display:block;font-size:15px;font-weight:400;opacity:.88;margin-top:2px}#intro.val video{filter:brightness(.4) blur(14px);transform:scale(1.08)}#intro.val #introBar{display:none}#introAgain{min-height:44px;padding:0 20px;background:none!important;font-weight:600!important;font-size:15px!important;opacity:.85}
#intro button:focus-visible{outline:3px solid #fff;outline-offset:3px}#intro [hidden]{display:none!important}`;
  document.head.append(css);
  let el = null;
  function close(done) {
    if (!el) return; if (done) seen(); const x = el, v = x.querySelector('video'); el = null; v.pause(); x.classList.remove('on'); removeEventListener('keydown', key, true);
    setTimeout(() => { v.removeAttribute('src'); v.load(); x.remove(); }, 650);
  }
  function key(e) { if (!el) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); } if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); } }
  function mid(what) { const m = el.querySelector('#introMid'); m.classList.toggle('on', !!what); m.querySelector('#introPlay').hidden = what !== 'play'; m.querySelector('#introVal').hidden = m.querySelector('#introAgain').hidden = what !== 'end'; el.classList.toggle('val', what === 'end'); if (what === 'end') m.querySelector('#introVal button').focus({ preventScroll: true }); m.querySelector('#introInfo').hidden = what !== 'play' || !sparsam(); el.querySelector('#introSkip').hidden = what === 'end'; }
  function play() { const v = el.querySelector('video'); mid(null); const p = v.play(); if (p) p.catch(e => { if (el && e.name === 'NotAllowedError') mid('play'); }); }
  function toggle() { const v = el && el.querySelector('video'); if (!v || v.ended || el.classList.contains('val')) return; if (v.paused) play(); else { v.pause(); mid('play'); } }
  // på mobildata eller i sparläge laddas filmen först när någon trycker på den
  function sparsam() { const c = navigator.connection; return !!(c && (c.saveData || c.type === 'cellular' || /(^|-)[23]g$/.test(c.effectiveType || ''))); }
  function open(auto) {
    if (el) return; const spar = sparsam(), wide = innerWidth > innerHeight, r = innerWidth / innerHeight;
    el = document.createElement('div'); el.id = 'intro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Introfilm om Flyt');
    // film och skärm har ungefär samma form: fyll ut. Annars visas hela filmen, så att texten aldrig kapas
    if (wide ? r < 1.6 || r > 1.95 : r < .447 || r > .62) el.classList.add('box');
    const f = '/film/intro-' + (wide ? 'dator' : 'mobil');
    el.innerHTML = `<video muted playsinline preload="${spar ? 'none' : 'auto'}" poster="${f}.jpg" src="${f}.mp4?v=6"></video><div id="introMid"><button id="introPlay" aria-label="Spela filmen"><svg viewBox="0 0 24 24" fill="#fff"><path d="M4 2l18 10L4 22z"/></svg></button><span id="introInfo" hidden>Så funkar Flyt, en minut (9 MB)</span><div id="introVal"><h2>Hur vill ni börja?</h2><button data-start="tur">Välj en färdig tur<small>Med rutt, längd och tips</small></button><button data-start="sok">Sök ett vatten<small>En sjö, en å eller en plats vid kusten</small></button><button data-start="rita">Rita egen rutt<small>Tryck längs vattnet på kartan</small></button></div><button id="introAgain">Se filmen igen</button></div><button id="introSkip">Hoppa över</button><div id="introBar"><i></i></div>`;
    document.body.append(el); const v = el.querySelector('video'), bar = el.querySelector('i'), me = el;
    v.muted = true; mid(null);
    v.onended = () => { seen(); if (el === me) mid('end'); };
    // går filmen inte att spela kommer valen direkt, första gången
    v.onerror = () => { if (el !== me) return; if (auto) { seen(); mid('end'); el.querySelector('#introAgain').hidden = true; return; } close(false); if (!auto && window.flash) window.flash('Filmen går bara att se med uppkoppling'); };
    v.onclick = toggle;
    el.querySelector('#introPlay').onclick = play; // hoppar man över filmen första gången kommer valen ändå. Från knappen "Så funkar det" stängs den bara.
    el.querySelector('#introSkip').onclick = () => { if (auto) { seen(); v.pause(); mid('end'); } else close(true); };
    el.querySelector('#introVal').onclick = e => { const b = e.target.closest('[data-start]'); if (!b) return; close(true); const d = id => document.getElementById(id); setTimeout(() => { if (b.dataset.start === 'tur') d('hitta').click(); else if (b.dataset.start === 'sok') window.__meny && __meny.oppna(true); else if (!d('tDraw').classList.contains('on')) d('tDraw').click(); }, 250); };
    el.querySelector('#introAgain').onclick = () => { v.currentTime = 0; play(); };
    (function tick() { if (el !== me) return; bar.style.transform = `scaleX(${v.duration ? v.currentTime / v.duration : 0})`; requestAnimationFrame(tick); })();
    addEventListener('keydown', key, true); requestAnimationFrame(() => requestAnimationFrame(() => me.classList.add('on')));
    const lugn = matchMedia('(prefers-reduced-motion:reduce)').matches || spar;
    const start = () => { if (el !== me) return; const sp = document.getElementById('splash'); if (auto && sp && !sp.classList.contains('out')) return setTimeout(start, 80); if (auto && lugn) mid('play'); else play(); el.tabIndex = -1; el.focus({ preventScroll: true }); };
    start();
  }
  window.visaIntro = () => open(false);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-intro]')) { const m = document.getElementById('layMenu'); if (m) { m.hidden = true; document.getElementById('tLayer').classList.remove('on'); } open(false); } });
  // första besöket: ingen egen tur, ingen delad länk
  if (!ls(KEY) && !ls('paddla.trips') && !location.hash && navigator.onLine !== false) { let c = null; try { c = JSON.parse(ls('paddla.cur') || 'null'); } catch (e) {} if (!c || !c.pts || !c.pts.length) open(true); }
})();
