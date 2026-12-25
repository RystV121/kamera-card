/* kamera-card \u2013 podgl\u0105d kamery + okno na \u017cywo (bez browser_mod)
 * Wersja 1.5.0
 *
 * type: custom:kamera-card
 * entity: camera.xxx                 (wymagane)
 * name: Wjazd                        (tytu\u0142 okna; domy\u015blnie nazwa kamery)
 * covers:                            (opcjonalnie \u2013 bramy sterowane z okna, dowolnie wiele)
 *   - entity: cover.brama_wjazdowa
 *     name: Brama                  (w\u0142asna nazwa na podgl\u0105dzie i w oknie)
 *   - entity: cover.furtka
 *     name: Furtka
 *     show_status: false         (bez statusu na podgl\u0105dzie, przyciski zostaj\u0105)
 * alert: true                        (ramka: pomara\u0144czowa \u2013 cz\u0119\u015b\u0107 otwarta, czerwona \u2013 wszystkie otwarte)
 * show_status: true                  (statusy bram na podgl\u0105dzie)
 * confirm_open: false                (pytaj przed otwarciem)
 * live: true                         (podgl\u0105d na \u017cywo zamiast zdj\u0119\u0107; bez tego sam w\u0142\u0105cza si\u0119, gdy zdj\u0119cia nie dzia\u0142aj\u0105)
 * snapshot: stream                   (podgl\u0105d z klatek strumienia co `refresh` s \u2013 dla kamer bez zdj\u0119\u0107, np. Dahua)
 * refresh: 10                        (co ile sekund od\u015bwie\u017ca\u0107 podgl\u0105d)
 * aspect_ratio: 16/9
 *
 * Widok ca\u0142o\u015bci (siatka kamer w oknie na pe\u0142ny ekran):
 *   type: custom:kamera-grid-card
 *   name: Widok ca\u0142o\u015bci
 *   cameras: [ { entity: camera.a, name: Brama }, camera.b, ... ]
 *   per_page: 4 \u00b7 fill: true \u00b7 columns: auto (1/2/3) \u00b7 refresh: 2 \u00b7 live: false \u00b7 show_names: true
 *
 * Starsze opcje nadal dzia\u0142aj\u0105: cover: cover.x, alert_entity: cover.x, alert_ok: closed
 */
const VERSION = '1.5.0';

const STATE_PL = {
  closed: 'Zamkni\u0119to', open: 'Otwarto', opening: 'Otwieranie', closing: 'Zamykanie',
  unavailable: 'Niedost\u0119pne', unknown: 'Brak danych',
};
/* stan po polsku \u2013 najpierw t\u0142umaczenie z HA (tak jak w reszcie interfejsu), potem w\u0142asne */
function stateText(hass, entity) {
  const s = hass && hass.states[entity];
  if (!s) return STATE_PL.unknown;
  try { if (hass.formatEntityState) { const t = hass.formatEntityState(s); if (t) return t.charAt(0).toUpperCase() + t.slice(1); } } catch (e) {}
  return STATE_PL[s.state] || s.state;
}

const ICONS = {
  close: 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z',
  full: 'M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z',
  exitFull: 'M14,14H19V16H16V19H14V14M5,14H10V19H8V16H5V14M8,5H10V10H5V8H8V5M19,8V10H14V5H16V8H19Z',
  pip: 'M19,11H11V17H19V11M23,19V5C23,3.88 22.1,3 21,3H3A2,2 0 0,0 1,5V19A2,2 0 0,0 3,21H21A2,2 0 0,0 23,19M21,19H3V4.97H21V19Z',
  mute: 'M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z',
  vol: 'M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z',
  up: 'M7,15L12,10L17,15H7Z',
  down: 'M7,10L12,15L17,10H7Z',
  gate: 'M9,6V11H7V7H5V11H3V9H1V21H3V19H5V21H7V19H9V21H11V19H13V21H15V19H17V21H19V19H21V21H23V9H21V11H19V7H17V11H15V6H13V11H11V6H9M3,13H5V17H3V13M7,13H9V17H7V13M11,13H13V17H11V13M15,13H17V17H15V13M19,13H21V17H19V13Z',
  del: 'M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z',
  add: 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z',
  grid: 'M3,11H11V3H3M3,21H11V13H3M13,21H21V13H13M13,3V11H21V3',
};
const svg = (p) => `<svg viewBox="0 0 24 24"><path d="${p}"/></svg>`;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* lista bram z konfiguracji (nowa i stara sk\u0142adnia) */
function coverList(c) {
  if (Array.isArray(c.covers)) {
    return c.covers.map((x) => (typeof x === 'string' ? { entity: x } : x)).filter((x) => x && x.entity);
  }
  if (c.cover) return [{ entity: c.cover, name: c.cover_name }];
  return [];
}
function coverName(hass, cv) {
  if (cv.name) return cv.name;
  const s = hass && hass.states[cv.entity];
  return (s && s.attributes.friendly_name) || cv.entity;
}
function isOpen(hass, entity, ok) {
  const s = hass && hass.states[entity];
  return !!s && !['unavailable', 'unknown'].includes(s.state) && s.state !== (ok || 'closed');
}

function findVideo(root, depth = 0) {
  if (!root || depth > 12) return null;
  if (root.tagName === 'VIDEO') return root;
  if (root.classList && root.classList.contains('hidden')) return null;   // HA trzyma obok ukryty, zapasowy odtwarzacz
  const kids = [];
  if (root.shadowRoot) kids.push(root.shadowRoot);
  if (root.children) kids.push(...root.children);
  for (const k of kids) { const v = findVideo(k, depth + 1); if (v) return v; }
  return null;
}

async function ensureStream() {
  if (customElements.get('ha-camera-stream')) return true;
  try {
    const h = await window.loadCardHelpers();
    h.createCardElement({ type: 'picture-entity', entity: 'camera.none', camera_view: 'live' });
    await Promise.race([customElements.whenDefined('ha-camera-stream'), new Promise((r) => setTimeout(r, 3000))]);
  } catch (e) { /* brak \u2013 zostanie podgl\u0105d zdj\u0119\u0107 */ }
  return !!customElements.get('ha-camera-stream');
}

/* ---------- podgl\u0105d: zdj\u0119cia, a gdy kamera ich nie daje (np. cz\u0119\u015b\u0107 Dahua) \u2013 obraz na \u017cywo ---------- */
const noSnap = new Set();   // kamery, z kt\u00f3rych nie uda\u0142o si\u0119 pobra\u0107 zdj\u0119cia (do od\u015bwie\u017cenia strony)
const snapFails = {};
/* pobiera zdj\u0119cie; owner pilnuje, \u017ceby zapytania si\u0119 nie nak\u0142ada\u0142y. ok(url) po sukcesie, dead() gdy trzeba przej\u015b\u0107 na \u017cywo */
function loadSnap(owner, entity, url, ok, dead) {
  if (owner._snapBusy) return;
  owner._snapBusy = true;
  const n = new Image();
  let done = false;
  const end = (good, weight) => {
    if (done) return;
    done = true; clearTimeout(to); owner._snapBusy = false;
    if (good) { snapFails[entity] = 0; owner._snapOk = true; ok(url); return; }
    snapFails[entity] = (snapFails[entity] || 0) + weight;
    if (snapFails[entity] >= (owner._snapOk ? 3 : 2)) { noSnap.add(entity); if (dead) dead(); }
  };
  const to = setTimeout(() => { end(false, 2); n.src = ''; }, 8000);
  n.onload = () => end(n.naturalWidth > 1, 1);
  n.onerror = () => end(false, 1);
  n.src = url;
}

/* okna musz\u0105 by\u0107 w drzewie <home-assistant>: nowy ha-camera-stream bierze stamt\u0105d po\u0142\u0105czenie (Lit context),
   a poza nim (np. w body) strumie\u0144 nigdy nie startuje */
function overlayHost() {
  const ha = document.querySelector('home-assistant');
  return (ha && ha.shadowRoot) || document.body;
}
const mediaOf = (s) => findVideo(s) || (s.shadowRoot && s.shadowRoot.querySelector('img')) || null;
const mediaReady = (m) => !!m && (m.tagName === 'VIDEO' ? m.readyState >= 2 && m.videoWidth > 0 : m.complete && m.naturalWidth > 1);

/* obraz na \u017cywo wstawiony w kafel/kart\u0119; zwraca obiekt ze stop() i frame() */
function mountLive(box, before, hass, entity, onPlay) {
  const s = document.createElement('ha-camera-stream');
  s.hass = hass; s.stateObj = hass.states[entity]; s.muted = true; s.controls = false; s.fitMode = 'cover';
  s.style.pointerEvents = 'none';
  box.insertBefore(s, before);
  let media = null, played = false;
  const look = () => {
    const m = mediaOf(s);
    if (m && m !== media) {
      media = m;
      if (m.tagName === 'VIDEO') { m.muted = true; m.setAttribute('playsinline', ''); m.playsInline = true; }
      Object.assign(m.style, { width: '100%', height: '100%', maxHeight: 'none', objectFit: 'cover' });
    }
    if (!played && mediaReady(media)) { played = true; onPlay(); }
  };
  const timer = setInterval(look, 300);
  return {
    el: s,
    frame() {   // ostatnia klatka jako zdj\u0119cie \u2013 maskuje start strumienia w oknie i po powrocie
      if (!mediaReady(media)) return '';
      const w = media.videoWidth || media.naturalWidth, h = media.videoHeight || media.naturalHeight;
      try {
        const c = document.createElement('canvas'); const k = Math.min(1, 1280 / w);
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(media, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', 0.8);
      } catch (e) { return ''; }
    },
    stop() { clearInterval(timer); s.remove(); },
  };
}

/* podgl\u0105d z klatek: co `every` s na chwil\u0119 w\u0142\u0105cza strumie\u0144, bierze klatk\u0119 i go wy\u0142\u0105cza; najwy\u017cej 3 kamery naraz */
const frames = {};              // ostatnia klatka ka\u017cdej kamery, wsp\u00f3lna dla kart i siatki
const noFrames = new Set();     // obraz jest, ale nie da si\u0119 z niego zrobi\u0107 zdj\u0119cia \u2013 zostaje na \u017cywo
let slots = 3; const waiting = [];
const release = () => { slots++; const w = waiting.shift(); if (w) w(); };
function startFrames(box, before, getHass, entity, every, onFrame, onBroken) {
  let m = null, stopped = false, held = false, tNext, tMax, tGrab;
  const drop = () => { clearTimeout(tMax); clearTimeout(tGrab); if (m) { m.stop(); m = null; } if (held) { held = false; release(); } };
  const end = (played) => {
    const f = m && m.frame();
    drop();
    if (stopped) return;
    if (f) { frames[entity] = { url: f, t: Date.now() }; onFrame(f); }
    else if (played) { noFrames.add(entity); onBroken(); return; }
    tNext = setTimeout(run, every);
  };
  const run = () => {
    if (stopped) return;
    if (slots <= 0) { waiting.push(run); return; }
    slots--; held = true;
    m = mountLive(box, before, getHass(), entity, () => { tGrab = setTimeout(() => end(true), 400); });
    m.el.style.opacity = '0.01';
    tMax = setTimeout(() => end(false), 25000);
  };
  const last = frames[entity];
  if (last) onFrame(last.url);
  tNext = setTimeout(run, last ? Math.max(0, every - (Date.now() - last.t)) : 0);
  return { stop() { stopped = true; clearTimeout(tNext); const i = waiting.indexOf(run); if (i >= 0) waiting.splice(i, 1); drop(); } };
}
/* spos\u00f3b podgl\u0105du: snap = zdj\u0119cia z kamery, frames = klatki ze strumienia, live = ci\u0105g\u0142y obraz */
function previewMode(live, snapshot, entity) {
  if (live === true) return 'live';
  if (snapshot === 'stream' || noSnap.has(entity)) return noFrames.has(entity) ? 'live' : 'frames';
  return 'snap';
}

/* gdy otwarte jest okno albo siatka, podgl\u0105dy pod spodem zatrzymuj\u0105 strumienie */
const overlays = new Set();
const liveOwners = new Set();
const syncAll = () => liveOwners.forEach((o) => o._syncLive());
document.addEventListener('visibilitychange', syncAll);

/* ---------- okno na \u017cywo ---------- */
class KameraDialog extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); }
  connectedCallback() { overlays.add(this); syncAll(); }
  disconnectedCallback() { overlays.delete(this); syncAll(); }

  open(card, parent) {
    this.card = card; this.cfg = card._config; this._hass = card._hass;
    this.covers = coverList(this.cfg);
    const r = this.shadowRoot;
    const many = this.covers.length > 1;
    r.innerHTML = `
<style>
:host { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center;
  background: rgba(0,0,0,.78); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif); animation: fade .18s ease; }
@keyframes fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes pop { from { transform: scale(.96); opacity: 0 } to { transform: none; opacity: 1 } }
.box { width: min(960px, 100vw); max-height: 100vh; overflow: auto; box-sizing: border-box;
  padding: max(12px, env(safe-area-inset-top)) 12px max(16px, env(safe-area-inset-bottom)); animation: pop .2s ease; }
.hd { display: flex; align-items: center; gap: 10px; color: #fff; margin: 0 2px 10px; }
.hd .t { flex: 1; font-size: 18px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
button { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; -webkit-tap-highlight-color: transparent; }
button svg { width: 24px; height: 24px; fill: currentColor; }
.x { width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,.12); color: #fff; }
.vid { position: relative; border-radius: 16px; overflow: hidden; background: #000; aspect-ratio: ${this.cfg.aspect_ratio || '16/9'}; }
.vid ha-camera-stream, .vid img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; object-fit: contain; }
.vid ha-camera-stream { opacity: 0; transition: opacity .25s; z-index: 1; } .vid ha-camera-stream.on { opacity: 1; }
.live, .ctl { z-index: 2; }
.live { position: absolute; top: 10px; left: 10px; display: flex; align-items: center; gap: 6px; padding: 4px 9px;
  border-radius: 8px; background: rgba(0,0,0,.55); color: #fff; font-size: 12px; font-weight: 700; letter-spacing: .06em; pointer-events: none; }
.live i { width: 8px; height: 8px; border-radius: 50%; background: #f44336; animation: blink 1.4s infinite; }
.live.wait i { background: #ff9800; }
@keyframes blink { 50% { opacity: .3 } }
.ctl { position: absolute; right: 8px; bottom: 8px; display: flex; gap: 6px; align-items: center; }
.ctl button { width: 40px; height: 40px; border-radius: 12px; background: rgba(0,0,0,.55); color: #fff; }
.ctl input { width: 90px; accent-color: #fff; }
.gates { margin-top: 12px; display: grid; grid-template-columns: ${many ? 'repeat(auto-fit, minmax(260px, 1fr))' : '1fr'}; gap: 12px; }
.gr { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.gr .st { grid-column: 1 / -1; color: rgba(255,255,255,.75); font-size: 14px; margin: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gr .st b { color: #fff; } .gr .st b.alert { color: #ff6b6b; }
.gr button { height: ${many ? 50 : 56}px; border-radius: 14px; background: rgba(255,255,255,.1); color: #fff; font-size: 15px; font-weight: 600; gap: 6px; }
.gr button:active { background: rgba(255,255,255,.2); }
.hide { display: none !important; }
/* pe\u0142ny ekran w aplikacji (iPhone nie pozwala na prawdziwy) */
:host(.max) .vid { position: fixed; inset: 0; z-index: 10; border-radius: 0; aspect-ratio: auto; height: 100vh; height: 100dvh;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); box-sizing: border-box; }
:host(.max) .live { top: max(10px, env(safe-area-inset-top)); left: max(10px, env(safe-area-inset-left)); }
:host(.max) .ctl { right: max(10px, env(safe-area-inset-right)); bottom: max(10px, env(safe-area-inset-bottom)); }
/* telefon poziomo: obraz na ca\u0142\u0105 wysoko\u015b\u0107, bramy z boku, bez przewijania */
@media (orientation: landscape) and (max-height: 600px) {
  .box { width: 100vw; height: 100vh; height: 100dvh; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: auto minmax(0, 1fr); padding: max(6px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left)); }
  .hd { grid-column: 1 / -1; margin-bottom: 6px; } .hd .t { font-size: 16px; } .x { width: 34px; height: 34px; }
  .vid { aspect-ratio: auto; min-height: 0; height: 100%; }
  .box.nogate .vid { grid-column: 1 / -1; }
  .gates { margin: 0 0 0 10px; width: ${many ? 170 : 150}px; grid-template-columns: 1fr; align-content: end; overflow: auto; gap: 10px; }
  .gr { grid-template-columns: ${many ? '1fr 1fr' : '1fr'}; }
  .gr button { height: ${many ? 44 : 56}px; font-size: 14px; }
  ${many ? '.gr button span { display: none; }' : ''}
}
</style>
<div class="box ${this.covers.length ? '' : 'nogate'}">
  <div class="hd"><div class="t"></div><button class="x" title="Zamknij">${svg(ICONS.close)}</button></div>
  <div class="vid"><div class="live wait"><i></i><span>\u0141\u0104CZENIE\u2026</span></div>
    <div class="ctl">
      <button class="mute hide" title="D\u017awi\u0119k">${svg(ICONS.mute)}</button>
      <input class="volume hide" type="range" min="0" max="1" step="0.05" value="1">
      <button class="pip hide" title="Obraz w obrazie">${svg(ICONS.pip)}</button>
      <button class="full" title="Pe\u0142ny ekran">${svg(ICONS.full)}</button>
    </div></div>
  <div class="gates ${this.covers.length ? '' : 'hide'}">
    ${this.covers.map((cv, i) => `<div class="gr" data-i="${i}"><div class="st"></div>
      <button data-s="open_cover" title="Otw\u00f3rz">${svg(ICONS.up)}<span>Otw\u00f3rz</span></button>
      <button data-s="close_cover" title="Zamknij">${svg(ICONS.down)}<span>Zamknij</span></button></div>`).join('')}
  </div>
</div>`;
    const st = this._hass.states[this.cfg.entity];
    r.querySelector('.t').textContent = this.cfg.name || (st && st.attributes.friendly_name) || this.cfg.entity;
    r.querySelector('.x').onclick = () => this.close();
    this.onclick = (e) => { if (e.composedPath()[0] === this) this.close(); };
    this._key = (e) => { if (e.key === 'Escape') { if (this.classList.contains('max')) this.toggleMax(); else this.close(); } };
    window.addEventListener('keydown', this._key);
    this._pop = () => this.close(true);
    history.pushState({ kameraCard: true }, '');
    window.addEventListener('popstate', this._pop);

    r.querySelector('.full').onclick = () => this.fullscreen();
    r.querySelector('.pip').onclick = () => this.pip();
    r.querySelector('.mute').onclick = () => this.toggleMute();
    r.querySelector('.volume').oninput = (e) => { if (this.video) { this.video.volume = +e.target.value; this.video.muted = +e.target.value === 0; this.syncMute(); } };

    r.querySelectorAll('.gr').forEach((g) => {
      const cv = this.covers[+g.dataset.i];
      g.querySelectorAll('button').forEach((b) => {
        b.onclick = () => {
          if (b.dataset.s === 'open_cover' && this.cfg.confirm_open && !window.confirm(`Otworzy\u0107: ${coverName(this._hass, cv)}?`)) return;
          this._hass.callService('cover', b.dataset.s, { entity_id: cv.entity });
        };
      });
    });
    (parent || overlayHost()).appendChild(this);
    this.startVideo();
    this.update();
  }

  set hass(h) { this._hass = h; if (this.stream) this.stream.hass = h; this.update(); }

  update() {
    if (!this.covers || !this._hass) return;
    this.shadowRoot.querySelectorAll('.gr').forEach((g) => {
      const cv = this.covers[+g.dataset.i];
      g.querySelector('.st').innerHTML = `${esc(coverName(this._hass, cv))}: <b class="${isOpen(this._hass, cv.entity) ? 'alert' : ''}">${esc(stateText(this._hass, cv.entity))}</b>`;
    });
  }

  async startVideo() {
    const box = this.shadowRoot.querySelector('.vid');
    // 1) od razu: ostatnia klatka, od\u015bwie\u017cana co sekund\u0119, dop\u00f3ki nie ruszy obraz na \u017cywo
    const img = document.createElement('img');
    img.className = 'snap';
    box.prepend(img);
    const tick = () => {
      const s2 = this._hass.states[this.cfg.entity];
      if (!s2 || !s2.attributes.entity_picture || this.cfg.snapshot === 'stream' || noSnap.has(this.cfg.entity)) return;
      loadSnap(this, this.cfg.entity, `${s2.attributes.entity_picture}&t=${Date.now()}`, (u) => { img.src = u; });
    };
    if (this.card && this.card._src) img.src = this.card._src;
    tick(); this._img = setInterval(tick, 1000);
    // 2) w tle: strumie\u0144 na \u017cywo
    const st = this._hass.states[this.cfg.entity];
    const canStream = st && (st.attributes.frontend_stream_type || (st.attributes.supported_features & 2)) && (await ensureStream());
    const only = this.cfg.live === true || this.cfg.snapshot === 'stream' || noSnap.has(this.cfg.entity);   // bez zdj\u0119\u0107: pr\u00f3buj strumienia mimo wszystko
    if (!this.isConnected) return;
    if (!canStream && !(only && (await ensureStream()))) { this.badge('PODGL\u0104D'); return; }
    if (!this.isConnected) return;
    const s = document.createElement('ha-camera-stream');
    s.hass = this._hass; s.stateObj = st; s.muted = true; s.controls = false; s.allowExoPlayer = true;
    box.prepend(s); this.stream = s;
    // HA mo\u017ce podmieni\u0107 odtwarzacz (WebRTC/HLS) ju\u017c po starcie \u2013 pilnuj ca\u0142y czas, nie tylko raz
    const t0 = Date.now(); let cur = null;
    this._find = setInterval(() => {
      const m = mediaOf(s);
      if (m && m !== cur) { cur = m; if (m.tagName === 'VIDEO') this.attachVideo(m); else Object.assign(m.style, { width: '100%', height: '100%', objectFit: 'contain' }); }
      if (mediaReady(m)) this.shown();
      else if (!this._shown && Date.now() - t0 > 25000) this.badge('BRAK OBRAZU NA \u017bYWO');
    }, 200);
  }
  badge(t, live) { const b = this.shadowRoot.querySelector('.live'); b.classList.toggle('wait', !live); b.querySelector('span').textContent = t; }
  shown() {
    if (this._shown || !this.stream) return;
    this._shown = true;
    this.badge('NA \u017bYWO', true);
    this.stream.classList.add('on');
    clearInterval(this._img);
    const sn = this.shadowRoot.querySelector('.snap'); if (sn) setTimeout(() => sn.remove(), 300);
  }

  attachVideo(v) {
    this.video = v;
    v.setAttribute('playsinline', ''); v.playsInline = true;
    Object.assign(v.style, { width: '100%', height: '100%', maxHeight: 'none', objectFit: 'contain', background: '#000' });
    let el = v;
    for (let i = 0; i < 10 && el && el !== this.stream; i++) {
      el = el.parentElement || (el.getRootNode && el.getRootNode().host);
      if (el && el !== this.stream && el.style && !/-PLAYER$/.test(el.tagName)) Object.assign(el.style, { width: '100%', height: '100%', display: 'block' });
    }
    const r = this.shadowRoot;
    r.querySelector('.mute').classList.remove('hide');
    // iOS nie pozwala ustawia\u0107 g\u0142o\u015bno\u015bci ze strony \u2013 suwak tylko tam, gdzie dzia\u0142a
    const before = v.volume; try { v.volume = 0.5; } catch (e) {}
    const volOk = Math.abs(v.volume - 0.5) < 0.01; try { v.volume = before; } catch (e) {}
    if (volOk) r.querySelector('.volume').classList.remove('hide');
    const pipOk = (document.pictureInPictureEnabled && !v.disablePictureInPicture) ||
      (typeof v.webkitSupportsPresentationMode === 'function' && v.webkitSupportsPresentationMode('picture-in-picture'));
    if (pipOk) r.querySelector('.pip').classList.remove('hide');
    this.syncMute();
  }

  toggleMute() {
    const v = this.video; if (!v) return;
    v.muted = !v.muted; if (!v.muted && v.volume === 0) v.volume = 1;
    v.play && v.play().catch(() => {});
    this.syncMute();
  }
  syncMute() {
    const v = this.video; if (!v) return;
    this.shadowRoot.querySelector('.mute').innerHTML = svg(v.muted ? ICONS.mute : ICONS.vol);
    this.shadowRoot.querySelector('.volume').value = v.muted ? 0 : v.volume;
  }

  fullscreen() {
    const t = this.shadowRoot.querySelector('.vid');
    const real = document.fullscreenEnabled || document.webkitFullscreenEnabled;
    if (real) {
      if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      const p = t.requestFullscreen ? t.requestFullscreen() : t.webkitRequestFullscreen && t.webkitRequestFullscreen();
      if (p && p.catch) p.catch(() => this.toggleMax());
      return;
    }
    this.toggleMax();
  }
  toggleMax() {
    const on = this.classList.toggle('max');
    this.shadowRoot.querySelector('.full').innerHTML = svg(on ? ICONS.exitFull : ICONS.full);
  }

  async pip() {
    const v = this.video; if (!v) return;
    try {
      if (document.pictureInPictureElement) { await document.exitPictureInPicture(); return; }
      if (v.requestPictureInPicture) { await v.requestPictureInPicture(); return; }
    } catch (e) { /* spr\u00f3buj wersji Safari */ }
    if (v.webkitSetPresentationMode) v.webkitSetPresentationMode(v.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture');
  }

  close(fromPop) {
    clearInterval(this._img); clearInterval(this._find);
    window.removeEventListener('keydown', this._key);
    window.removeEventListener('popstate', this._pop);
    if (!fromPop && history.state && history.state.kameraCard) history.back();
    try { if (document.pictureInPictureElement) document.exitPictureInPicture(); } catch (e) {}
    this.stream = null; this.video = null;
    this.remove();
    if (this.card) this.card._dialog = null;
  }
}
if (!customElements.get('kamera-card-dialog')) customElements.define('kamera-card-dialog', KameraDialog);

/* ---------- karta ---------- */
class KameraCard extends HTMLElement {
  static getConfigElement() { return document.createElement('kamera-card-editor'); }
  static getStubConfig(h) {
    const e = Object.keys(h.states).find((k) => k.startsWith('camera.'));
    return { entity: e || 'camera.x' };
  }

  setConfig(c) {
    if (!c || !c.entity) throw new Error('Wybierz kamer\u0119 (entity: camera.\u2026)');
    this._config = { refresh: 10, alert_ok: 'closed', ...c };
    this._build();
    if (this._hass) this.hass = this._hass;
  }
  getCardSize() { return 4; }
  getGridOptions() { return { columns: 12, rows: 'auto', min_columns: 3 }; }

  /* encje, od kt\u00f3rych zale\u017cy ramka */
  _alertEntities() {
    const c = this._config;
    if (c.alert_entity) return [].concat(c.alert_entity);
    if (c.alert === false) return [];
    return coverList(c).map((x) => x.entity);
  }

  _build() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    const c = this._config;
    this._stopLive();
    this._snapOk = false; this._src = ''; this._playing = false;
    this.shadowRoot.innerHTML = `
<style>
ha-card { overflow: hidden; cursor: pointer; transition: border-color .2s, box-shadow .2s; }
ha-card.part { border: 3px solid #ff9800 !important; box-shadow: 0 0 14px rgba(255,152,0,.5) !important; }
ha-card.all { border: 3px solid #f44336 !important; box-shadow: 0 0 14px rgba(244,67,54,.55) !important; }
.wrap { position: relative; aspect-ratio: ${c.aspect_ratio || '16/9'}; background: #000; }
img { width: 100%; height: 100%; display: block; object-fit: cover; }
.off { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,.6); font-size: 14px; }
.off[hidden] { display: none; }
img:not([src]) { visibility: hidden; }
ha-camera-stream { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.chips { position: absolute; left: 8px; bottom: 8px; right: 8px; display: flex; flex-wrap: wrap; gap: 6px; pointer-events: none; }
.chip { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px 4px 6px; border-radius: 10px; background: rgba(0,0,0,.6);
  color: #fff; font-size: 12px; font-weight: 600; font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif); }
.chip svg { width: 16px; height: 16px; fill: #9e9e9e; } .chip.open svg { fill: #ff6b6b; } .chip.open { color: #ffb4b4; }
</style>
<ha-card><div class="wrap"><img alt=""><div class="off" hidden>Kamera niedost\u0119pna</div><div class="chips"></div></div></ha-card>`;
    this.shadowRoot.querySelector('ha-card').onclick = () => this._open();
    this._last = 0;
  }

  set hass(h) {
    this._hass = h;
    if (this._dialog) this._dialog.hass = h;
    if (!this._config || !this.shadowRoot) return;
    const c = this._config;
    const st = h.states[c.entity];
    const card = this.shadowRoot.querySelector('ha-card');
    // ramka: cz\u0119\u015b\u0107 otwarta \u2192 pomara\u0144czowa, wszystkie \u2192 czerwona
    const al = this._alertEntities();
    const open = al.filter((e) => isOpen(h, e, c.alert_ok)).length;
    card.classList.toggle('all', al.length > 0 && open === al.length);
    card.classList.toggle('part', open > 0 && open < al.length);
    // statusy bram na podgl\u0105dzie
    const covers = coverList(c).filter((cv) => cv.show_status !== false);
    const chips = this.shadowRoot.querySelector('.chips');
    if (covers.length && c.show_status !== false) {
      chips.innerHTML = covers.map((cv) => `<span class="chip ${isOpen(h, cv.entity) ? 'open' : ''}">${svg(ICONS.gate)}${esc(coverName(h, cv))}: ${esc(stateText(h, cv.entity))}</span>`).join('');
    } else chips.innerHTML = '';
    const off = !st || st.state === 'unavailable';
    const msg = this.shadowRoot.querySelector('.off');
    msg.textContent = off ? 'Kamera niedost\u0119pna' : '\u0141adowanie obrazu\u2026';
    msg.hidden = !off && !!(this._src || this._playing);
    if (this._live) this._live.el.hass = h;
    this._syncLive();
    if (!off && Date.now() - this._last > c.refresh * 1000) this._refresh();
  }

  _refresh() {
    const st = this._hass && this._hass.states[this._config.entity];
    if (!st || st.state === 'unavailable' || !st.attributes.entity_picture || document.hidden || this._mode() !== 'snap') return;
    this._last = Date.now();
    loadSnap(this, this._config.entity, `${st.attributes.entity_picture}&width=${Math.round(Math.max(320, this.clientWidth * (window.devicePixelRatio || 1)))}&t=${this._last}`,
      (u) => this._show(u), () => this._syncLive());
    if (snapFails[this._config.entity]) setTimeout(() => this.isConnected && this._refresh(), 2000);
  }
  _show(u) {
    if (!u) return;
    this._src = u;
    this.shadowRoot.querySelector('img').src = u;
    this.shadowRoot.querySelector('.off').hidden = true;
  }

  /* podgl\u0105d na \u017cywo: tylko gdy karta jest na ekranie i nic jej nie zas\u0142ania */
  _mode() { return previewMode(this._config.live, this._config.snapshot, this._config.entity); }
  _stopLive() {
    if (this._live) { this._live.stop(); this._live = null; }
    if (this._frames) { this._frames.stop(); this._frames = null; }
    this._playing = false;
  }
  async _syncLive() {
    if (!this._hass || !this.shadowRoot) return;
    const ent = this._config.entity;
    const want = () => {
      const st = this._hass.states[ent];
      return this._config.entity === ent && this.isConnected && this._visible && !document.hidden && !overlays.size && this._mode() !== 'snap' && !!st && st.state !== 'unavailable';
    };
    if (!want()) {
      if (this._live) this._show(this._live.frame());
      this._stopLive();
      return;
    }
    if (this._live || this._frames || !(await ensureStream()) || this._live || this._frames || !want()) return;
    if (this._mode() === 'frames') {
      this._frames = startFrames(this.shadowRoot.querySelector('.wrap'), this.shadowRoot.querySelector('.chips'), () => this._hass, ent,
        Math.max(5, +this._config.refresh || 10) * 1000, (u) => this._show(u), () => { this._stopLive(); this._syncLive(); });
      return;
    }
    this._live = mountLive(this.shadowRoot.querySelector('.wrap'), this.shadowRoot.querySelector('.chips'), this._hass, ent,
      () => { this._playing = true; this.shadowRoot.querySelector('.off').hidden = true; });
  }

  connectedCallback() {
    ensureStream();
    clearInterval(this._timer);
    this._timer = setInterval(() => this._refresh(), (this._config.refresh || 10) * 1000);
    liveOwners.add(this);
    if (window.IntersectionObserver) {
      this._io = new IntersectionObserver((en) => { this._visible = en[en.length - 1].isIntersecting; this._syncLive(); }, { rootMargin: '100px' });
      this._io.observe(this);
    } else { this._visible = true; this._syncLive(); }
    this._refresh();
  }
  disconnectedCallback() {
    clearInterval(this._timer);
    liveOwners.delete(this);
    if (this._io) { this._io.disconnect(); this._io = null; }
    this._visible = false;
    this._stopLive();
  }

  _open() {
    if (this._dialog || this._editMode()) return;
    if (this._live) this._show(this._live.frame());
    this._dialog = document.createElement('kamera-card-dialog');
    this._dialog.open(this);
  }
  _editMode() { return !!this.closest && !!(this.parentElement && this.parentElement.closest && this.parentElement.closest('hui-card-preview, hui-card-element-editor')); }
}
if (!customElements.get('kamera-card')) customElements.define('kamera-card', KameraCard);

/* ---------- konfigurator (edytor wizualny) ---------- */
const MAIN_SCHEMA = [
  { name: 'entity', required: true, selector: { entity: { domain: 'camera' } } },
  { name: 'name', selector: { text: {} } },
];
const OPT_SCHEMA = [
  { type: 'grid', name: '', schema: [
    { name: 'alert', selector: { boolean: {} } },
    { name: 'show_status', selector: { boolean: {} } },
    { name: 'confirm_open', selector: { boolean: {} } },
    { name: 'live', selector: { boolean: {} } },
  ] },
  { type: 'grid', name: '', schema: [
    { name: 'refresh', selector: { number: { min: 2, max: 120, step: 1, mode: 'box', unit_of_measurement: 's' } } },
    { name: 'aspect_ratio', selector: { select: { mode: 'dropdown', options: [
      { value: '16/9', label: '16:9' }, { value: '4/3', label: '4:3' }, { value: '1/1', label: '1:1' }, { value: '9/16', label: '9:16 (pion)' }] } } },
  ] },
];
const COVER_SCHEMA = [
  { type: 'grid', name: '', schema: [
    { name: 'entity', required: true, selector: { entity: { domain: 'cover' } } },
    { name: 'name', selector: { text: {} } },
  ] },
  { name: 'show_status', selector: { boolean: {} } },
];
const LABELS = {
  entity: 'Kamera', name: 'Nazwa (tytu\u0142 okna)', alert: 'Ramka, gdy brama otwarta', show_status: 'Statusy bram na podgl\u0105dzie (wszystkie)',
  confirm_open: 'Pytaj przed otwarciem', live: 'Podgl\u0105d na \u017cywo', refresh: 'Od\u015bwie\u017canie podgl\u0105du', aspect_ratio: 'Proporcje obrazu',
};
const COVER_LABELS = { entity: 'Brama / furtka', name: 'W\u0142asna nazwa (podgl\u0105d i okno)', show_status: 'Poka\u017c status na podgl\u0105dzie' };
const HELPERS = {
  alert: 'Pomara\u0144czowa \u2013 cz\u0119\u015b\u0107 bram otwarta, czerwona \u2013 wszystkie otwarte.',
  live: 'Bez tego podgl\u0105d to zdj\u0119cia; gdy kamera ich nie daje, co kilka sekund brana jest klatka ze strumienia.',
};

class KameraCardEditor extends HTMLElement {
  setConfig(c) {
    const cfg = { ...c };
    // przenie\u015b star\u0105 sk\u0142adni\u0119 do nowej
    if (!cfg.covers && cfg.cover) { cfg.covers = [{ entity: cfg.cover }]; delete cfg.cover; }
    this._config = cfg;
    // nie przebudowuj formularza przy ka\u017cdej literze (traci fokus i chowa klawiatur\u0119) \u2013 tylko podmie\u0144 dane
    if (this._done && this.shadowRoot) { this._sync(); return; }
    this._render();
  }
  _optData() {
    const c = this._config;
    return { alert: c.alert !== false, show_status: c.show_status !== false, confirm_open: !!c.confirm_open, live: !!c.live,
      refresh: c.refresh || 10, aspect_ratio: c.aspect_ratio || '16/9' };
  }
  _sync() {
    const r = this.shadowRoot;
    const main = r.querySelector('.main'); if (main) main.data = this._config;
    const opt = r.querySelector('.opt'); if (opt) opt.data = this._optData();
    const covers = Array.isArray(this._config.covers) ? this._config.covers : [];
    const forms = r.querySelectorAll('.list ha-form');
    // pusty, dopiero dodany wiersz nie trafia do konfiguracji \u2013 nie kasuj go
    if (forms.length !== covers.length && !(forms.length === covers.length + 1 && this._pending)) { this._renderCovers(); return; }
    covers.forEach((cv, i) => { const f = forms[i]; if (f) { const o = typeof cv === 'string' ? { entity: cv } : cv; f.data = { ...o, show_status: o.show_status !== false }; } });
  }
  set hass(h) { this._hass = h; this.shadowRoot && this.shadowRoot.querySelectorAll('ha-form').forEach((f) => { f.hass = h; }); if (!this._done) this._render(); }

  _emit(cfg) {
    this._config = cfg;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: cfg }, bubbles: true, composed: true }));
  }
  _clean(cfg) {
    const c = { ...cfg };
    ['alert', 'show_status'].forEach((k) => { if (c[k] === true) delete c[k]; });
    if (c.confirm_open === false) delete c.confirm_open;
    if (c.live === false) delete c.live;
    if (c.refresh === 10) delete c.refresh;
    if (c.aspect_ratio === '16/9') delete c.aspect_ratio;
    if (!c.name) delete c.name;
    if (c.covers && !c.covers.length) delete c.covers;
    return c;
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this._done = true;
    const r = this.shadowRoot;
    r.innerHTML = `
<style>
.sec { margin-top: 18px; } .ttl { font-weight: 500; margin: 0 0 8px; font-size: 15px; }
.hint { color: var(--secondary-text-color); font-size: 12px; margin: -2px 0 10px; }
.cv { display: flex; gap: 8px; align-items: flex-start; padding: 10px; border: 1px solid var(--divider-color); border-radius: 12px; margin-bottom: 8px; }
.cv ha-form { flex: 1; }
button { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; color: var(--primary-color); font-weight: 500; }
button svg { width: 22px; height: 22px; fill: currentColor; }
.del { width: 36px; height: 36px; border-radius: 50%; color: var(--secondary-text-color); margin-top: 10px; }
.del:hover { background: var(--secondary-background-color); }
.add { padding: 8px 12px; border-radius: 10px; }
.add:hover { background: var(--secondary-background-color); }
</style>
<ha-form class="main"></ha-form>
<div class="sec"><div class="ttl">Bramy przy tej kamerze</div>
  <div class="hint">Opcjonalnie. W oknie na \u017cywo pojawi\u0105 si\u0119 przyciski Otw\u00f3rz / Zamknij dla ka\u017cdej bramy.</div>
  <div class="list"></div>
  <button class="add">${svg(ICONS.add)}Dodaj bram\u0119</button></div>
<div class="sec"><div class="ttl">Opcje</div><ha-form class="opt"></ha-form></div>`;

    const main = r.querySelector('.main');
    main.hass = this._hass; main.schema = MAIN_SCHEMA; main.data = this._config;
    main.computeLabel = (s) => LABELS[s.name] || s.name;
    main.addEventListener('value-changed', (e) => { e.stopPropagation(); this._emit(this._clean({ ...this._config, ...e.detail.value })); });

    const opt = r.querySelector('.opt');
    opt.hass = this._hass; opt.schema = OPT_SCHEMA;
    opt.data = this._optData();
    opt.computeLabel = (s) => LABELS[s.name] || s.name;
    opt.computeHelper = (s) => HELPERS[s.name];
    opt.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      const v = e.detail.value; const c = { ...this._config, ...v };
      if (v.alert === false) c.alert = false;
      if (v.show_status === false) c.show_status = false;
      this._emit(this._clean(c));
    });

    this._renderCovers();
    r.querySelector('.add').onclick = () => {
      this._rows = [...this._currentRows(), { entity: '' }];
      this._pending = true;
      this._renderCovers(true);
    };
  }

  _currentRows() {
    return Array.isArray(this._config.covers) ? this._config.covers.map((x) => (typeof x === 'string' ? { entity: x } : { ...x })) : [];
  }
  _renderCovers(keepRows) {
    const list = this.shadowRoot.querySelector('.list');
    if (!keepRows) { this._rows = this._currentRows(); this._pending = false; }
    const rows = this._rows;
    list.innerHTML = '';
    const push = () => {
      const valid = rows.filter((x) => x.entity);
      this._pending = valid.length !== rows.length;
      this._emit(this._clean({ ...this._config, covers: valid }));
    };
    rows.forEach((cv, i) => {
      const row = document.createElement('div'); row.className = 'cv';
      const f = document.createElement('ha-form');
      f.hass = this._hass; f.schema = COVER_SCHEMA; f.data = { ...cv, show_status: cv.show_status !== false };
      f.computeLabel = (s) => COVER_LABELS[s.name] || s.name;
      f.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const v = { ...e.detail.value };
        if (!v.name) delete v.name;
        if (v.show_status !== false) delete v.show_status;
        rows[i] = v;
        push();
      });
      const del = document.createElement('button'); del.className = 'del'; del.title = 'Usu\u0144'; del.innerHTML = svg(ICONS.del);
      del.onclick = () => { rows.splice(i, 1); push(); this._renderCovers(true); };
      row.append(f, del); list.append(row);
    });
  }
}
if (!customElements.get('kamera-card-editor')) customElements.define('kamera-card-editor', KameraCardEditor);

/* ---------- widok ca\u0142o\u015bci: siatka kamer w oknie na pe\u0142ny ekran ---------- */
function bestCols(n, w, h, ratio) {
  // liczba kolumn daj\u0105ca najwi\u0119ksze kafle dla n kamer w oknie w\u00d7h
  let best = 1, bestA = 0;
  for (let c = 1; c <= n; c++) {
    const r = Math.ceil(n / c);
    let tw = w / c, th = tw / ratio;
    if (th * r > h) { th = h / r; tw = th * ratio; }
    if (tw * th > bestA + 1) { bestA = tw * th; best = c; }
  }
  return best;
}

class KameraGridDialog extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); }
  connectedCallback() { overlays.add(this); liveOwners.add(this); syncAll(); }
  disconnectedCallback() { overlays.delete(this); liveOwners.delete(this); syncAll(); }

  open(card) {
    this.card = card; this.cfg = card._config; this._hass = card._hass;
    this.cams = (this.cfg.cameras || []).map((x) => (typeof x === 'string' ? { entity: x } : x)).filter((x) => x && x.entity);
    this.per = Math.max(1, Math.min(9, +this.cfg.per_page || 4));
    this.pages = [];
    for (let i = 0; i < this.cams.length; i += this.per) this.pages.push(this.cams.slice(i, i + this.per));
    const ratio = this.cfg.aspect_ratio || '16/9';
    const r = this.shadowRoot;
    r.innerHTML = `
<style>
:host { position: fixed; inset: 0; z-index: 9998; background: #000; color: #fff; display: flex; flex-direction: column;
  font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif); animation: fade .15s ease;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); box-sizing: border-box; }
@keyframes fade { from { opacity: 0 } to { opacity: 1 } }
button { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; -webkit-tap-highlight-color: transparent; }
button svg { width: 24px; height: 24px; fill: currentColor; }
.top { display: flex; align-items: center; gap: 10px; padding: 8px 10px; flex: none; }
.x { width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,.14); }
.t { flex: 1; font-size: 17px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pg { font-size: 13px; color: rgba(255,255,255,.65); font-variant-numeric: tabular-nums; }
.full { width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,.14); }
.pages { flex: 1; min-height: 0; display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory;
  -webkit-overflow-scrolling: touch; scrollbar-width: none; overscroll-behavior: contain; }
.pages::-webkit-scrollbar { display: none; }
.page { flex: 0 0 100%; width: 100%; height: 100%; scroll-snap-align: start; display: flex; align-items: center; justify-content: center; box-sizing: border-box; padding: 0 4px; }
.pages { container-type: size; }
:host { --c: var(--cp, 1); --r: var(--rp, 4); }
@media (orientation: landscape) { :host { --c: var(--cl, 2); --r: var(--rl, 2); } }
.grid { display: grid; gap: 4px; width: 100%; height: 100%; align-content: center; justify-content: center;
  --tw: min(calc((100cqw - 8px - (var(--c) - 1) * 4px) / var(--c)), calc((100cqh - (var(--r) - 1) * 4px) / var(--r) * var(--ar, 1.7778)));
  grid-template-columns: repeat(var(--c), var(--tw)); }
.tile { position: relative; background: #111; border-radius: 6px; overflow: hidden; aspect-ratio: ${ratio}; cursor: pointer; box-sizing: border-box; }
.tile img, .tile ha-camera-stream { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.tile .nm { position: absolute; left: 6px; bottom: 6px; padding: 3px 8px; border-radius: 7px; background: rgba(0,0,0,.6); font-size: 12px; font-weight: 600; z-index: 2; }
.tile .off { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,.5); font-size: 13px; }
.tile img:not([src]) { visibility: hidden; } .tile ha-camera-stream { z-index: 1; }
.tile .off[hidden], .tile .nm[hidden] { display: none; }
.tile::after { content: ''; position: absolute; inset: 0; border-radius: 6px; pointer-events: none; z-index: 3; }
.tile.part::after { box-shadow: inset 0 0 0 3px #ff9800; } .tile.all::after { box-shadow: inset 0 0 0 3px #f44336; }
.dots { flex: none; display: flex; justify-content: center; gap: 7px; padding: 8px 0 10px; }
.dots i { width: 7px; height: 7px; border-radius: 50%; background: rgba(255,255,255,.3); transition: background .2s, transform .2s; }
.dots i.on { background: #fff; transform: scale(1.25); }
.dots.one { display: none; }
.empty { margin: auto; color: rgba(255,255,255,.6); }
/* wype\u0142nienie: kafle rozci\u0105gni\u0119te na ca\u0142e okno (obraz lekko przyci\u0119ty po bokach) */
:host(.fill) .page { padding: 0 2px; }
:host(.fill) .grid { align-content: stretch; justify-content: stretch; gap: 3px;
  grid-template-columns: repeat(var(--c), minmax(0, 1fr)); grid-template-rows: repeat(var(--r), minmax(0, 1fr)); }
:host(.fill) .tile { aspect-ratio: auto; width: 100%; height: 100%; border-radius: 4px; }
:host(.fill) .tile::after { border-radius: 4px; }
/* telefon poziomo: pasek i kropki nad obrazem, \u017ceby kamery mia\u0142y ca\u0142\u0105 wysoko\u015b\u0107 */
@media (orientation: landscape) and (max-height: 600px) {
  .top { position: absolute; top: 0; left: 0; right: 0; z-index: 5; padding: max(6px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) 18px max(10px, env(safe-area-inset-left));
    background: linear-gradient(rgba(0,0,0,.7), rgba(0,0,0,0)); pointer-events: none; }
  .top > * { pointer-events: auto; } .t, .pg { pointer-events: none; }
  .x, .full { width: 36px; height: 36px; background: rgba(0,0,0,.55); }
  .dots { position: absolute; left: 0; right: 0; bottom: max(4px, env(safe-area-inset-bottom)); z-index: 5; padding: 0; pointer-events: none; }
  .dots i { pointer-events: auto; box-shadow: 0 0 3px rgba(0,0,0,.8); }
  :host { padding-top: 0; padding-bottom: 0; }
}
</style>
<div class="top"><button class="x" title="Zamknij">${svg(ICONS.close)}</button>
  <div class="t"></div><div class="pg"></div>
  <button class="full" title="Pe\u0142ny ekran">${svg(ICONS.full)}</button></div>
<div class="pages">${this.pages.length ? this.pages.map((p, pi) => `<div class="page" data-p="${pi}"><div class="grid">${p.map((c, ci) =>
  `<div class="tile" data-i="${pi * this.per + ci}"><img alt=""><div class="off" hidden>Niedost\u0119pna</div><div class="nm"></div></div>`).join('')}</div></div>`).join('')
  : '<div class="empty">Dodaj kamery w konfiguracji przycisku.</div>'}</div>
<div class="dots ${this.pages.length > 1 ? '' : 'one'}">${this.pages.map((_, i) => `<i data-p="${i}"></i>`).join('')}</div>`;

    r.querySelector('.t').textContent = this.cfg.title || this.cfg.name || 'Monitoring';
    r.querySelectorAll('.tile').forEach((t) => {
      const cam = this.cams[+t.dataset.i];
      const st = this._hass.states[cam.entity];
      t.querySelector('.nm').textContent = cam.name || (st && st.attributes.friendly_name) || cam.entity;
      if (this.cfg.show_names === false) t.querySelector('.nm').hidden = true;
      t.onclick = () => this.openCam(cam, t);
    });
    r.querySelector('.x').onclick = () => this.close();
    r.querySelector('.full').onclick = () => this.toggleReal();
    r.querySelectorAll('.dots i').forEach((d) => { d.onclick = () => this.go(+d.dataset.p); });
    const pages = r.querySelector('.pages');
    pages.addEventListener('scroll', () => {
      clearTimeout(this._sc);
      this._sc = setTimeout(() => { if (!this._busy) this.setPage(Math.round(pages.scrollLeft / Math.max(1, pages.clientWidth))); }, 80);
    }, { passive: true });
    this._key = (e) => {
      if (this._child && this._child.isConnected) return;
      if (e.key === 'Escape') this.close();
      if (e.key === 'ArrowRight') this.go(this.page + 1);
      if (e.key === 'ArrowLeft') this.go(this.page - 1);
    };
    window.addEventListener('keydown', this._key);
    this._pop = () => { if (!(history.state && history.state.kameraGrid)) this.close(true); };
    history.pushState({ kameraGrid: true }, '');
    window.addEventListener('popstate', this._pop);
    // obr\u00f3t telefonu: iOS podaje nowe wymiary z op\u00f3\u017anieniem \u2013 przelicz kilka razy i pilnuj bie\u017c\u0105cej strony
    this._rs = () => {
      const keep = this.page;
      this._busy = true;
      cancelAnimationFrame(this._raf);
      this._raf = requestAnimationFrame(() => this.layout(keep));
      clearTimeout(this._rt1); clearTimeout(this._rt2);
      this._rt1 = setTimeout(() => this.layout(keep), 250);
      this._rt2 = setTimeout(() => { this.layout(keep); this._busy = false; }, 600);
    };
    window.addEventListener('resize', this._rs);
    window.addEventListener('orientationchange', this._rs);
    if (window.ResizeObserver) {
      let w0 = 0, h0 = 0;
      this._ro = new ResizeObserver((en) => {
        const r = en[0].contentRect;
        if (Math.abs(r.width - w0) < 2 && Math.abs(r.height - h0) < 2) return;   // pierwsze wywo\u0142anie / bez zmiany
        const first = !w0; w0 = r.width; h0 = r.height;
        if (!first) this._rs();
      });
    }

    this._fill = this.cfg.fill !== false;
    this.classList.toggle('fill', this._fill);
    overlayHost().appendChild(this);
    this._ov = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    if (this.cfg.real_fullscreen !== false) this.toggleReal(true);
    if (this._ro) this._ro.observe(this.shadowRoot.querySelector('.pages'));
    this.setupLayout();
    this.layout();
    this.page = -1; this.setPage(0);
    this._timer = setInterval(() => this.refresh(), Math.max(1, +this.cfg.refresh || 2) * 1000);
  }

  set hass(h) { this._hass = h; this.borders(); if (this._child && this._child.isConnected) this._child.hass = h; this.shadowRoot.querySelectorAll('.tile').forEach((t) => { if (t._live) t._live.el.hass = h; }); }

  /* uk\u0142ad liczony raz dla obu orientacji; prze\u0142\u0105cza go CSS (@media orientation), wi\u0119c obr\u00f3t dzia\u0142a od razu,
     bez czekania na zdarzenia resize, kt\u00f3re na iOS przychodz\u0105 ze starymi wymiarami */
  setupLayout() {
    const [a, b] = String(this.cfg.aspect_ratio || '16/9').split('/').map(Number);
    const ratio = a && b ? a / b : 16 / 9;
    const sw = (window.screen && screen.width) || window.innerWidth, sh = (window.screen && screen.height) || window.innerHeight;
    const S = Math.max(sw, sh, window.innerWidth, window.innerHeight), s = Math.min(sw, sh);
    const fixed = +this.cfg.columns > 0 ? Math.min(+this.cfg.columns, this.per) : 0;
    const cp = fixed || bestCols(this.per, s - 8, S - 130, ratio);   // pion: pasek na g\u00f3rze i kropki na dole
    const cl = fixed || bestCols(this.per, S - 8, s, ratio);         // poziom: pasek i kropki na obrazie
    const st = this.style;
    st.setProperty('--cp', cp); st.setProperty('--rp', Math.ceil(this.per / cp));
    st.setProperty('--cl', cl); st.setProperty('--rl', Math.ceil(this.per / cl));
    st.setProperty('--ar', ratio);
  }

  layout(keep) {
    // tylko pilnuje bie\u017c\u0105cej strony po zmianie szeroko\u015bci (obr\u00f3t)
    const pages = this.shadowRoot.querySelector('.pages');
    if (!pages || !pages.clientWidth) return;
    const p = keep != null && keep >= 0 ? keep : this.page;
    if (p >= 0) {
      pages.style.scrollSnapType = 'none';
      pages.scrollLeft = p * pages.clientWidth;
      requestAnimationFrame(() => { pages.style.scrollSnapType = ''; });
    }
  }

  go(p) {
    if (p < 0 || p >= this.pages.length) return;
    const pages = this.shadowRoot.querySelector('.pages');
    pages.scrollTo({ left: p * pages.clientWidth, behavior: 'smooth' });
    this.setPage(p);
  }

  setPage(p) {
    if (p === this.page) return;
    this.page = p;
    this.shadowRoot.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i === p));
    this.shadowRoot.querySelector('.pg').textContent = this.pages.length > 1 ? `${p + 1} / ${this.pages.length}` : '';
    this.refresh(true);
    this._syncLive();
  }

  tilesFor(p) { return [...this.shadowRoot.querySelectorAll(`.page[data-p="${p}"] .tile`)]; }

  refresh(near) {
    if (document.hidden || this.page < 0) return;
    const ps = near ? [this.page, this.page - 1, this.page + 1] : [this.page];
    ps.forEach((p) => this.tilesFor(p).forEach((t) => {
      const cam = this.cams[+t.dataset.i];
      const st = this._hass.states[cam.entity];
      const off = !st || st.state === 'unavailable';
      const msg = t.querySelector('.off');
      msg.textContent = off ? 'Niedost\u0119pna' : '\u0141adowanie\u2026';
      msg.hidden = !off && (!!t.querySelector('img').getAttribute('src') || !!t._playing);
      if (off || !st.attributes.entity_picture || this._mode(cam) !== 'snap') return;
      loadSnap(t, cam.entity, `${st.attributes.entity_picture}&width=${Math.round(Math.max(320, t.clientWidth * (window.devicePixelRatio || 1)))}&t=${Date.now()}`,
        (u) => { t.querySelector('img').src = u; msg.hidden = true; }, () => this._syncLive());
    }));
    this._syncLive();
    this.borders();
  }

  borders() {
    if (!this.shadowRoot) return;
    this.shadowRoot.querySelectorAll('.tile').forEach((t) => {
      const cam = this.cams[+t.dataset.i];
      const al = coverList(cam).map((x) => x.entity);
      const open = al.filter((e) => isOpen(this._hass, e)).length;
      t.classList.toggle('all', al.length > 0 && open === al.length);
      t.classList.toggle('part', open > 0 && open < al.length);
    });
  }

  _mode(cam) { return previewMode(this.cfg.live === true || cam.live === true, cam.snapshot || this.cfg.snapshot, cam.entity); }
  _stopTile(t) {
    if (t._live) { t._live.stop(); t._live = null; }
    if (t._frames) { t._frames.stop(); t._frames = null; }
    t._playing = false;
  }
  _grab(t) { const f = t._live && t._live.frame(); if (f) t.querySelector('img').src = f; }
  /* strumienie tylko na widocznej stronie i tylko gdy nie jest otwarte okno pojedynczej kamery */
  async _syncLive() {
    const want = (t) => {
      const cam = this.cams[+t.dataset.i]; const st = this._hass.states[cam.entity];
      return this.isConnected && !document.hidden && !(this._child && this._child.isConnected) &&
        Math.floor(+t.dataset.i / this.per) === this.page && this._mode(cam) !== 'snap' && !!st && st.state !== 'unavailable';
    };
    const tiles = [...this.shadowRoot.querySelectorAll('.tile')];
    tiles.forEach((t) => { if ((t._live || t._frames) && !want(t)) { this._grab(t); this._stopTile(t); } });
    if (!tiles.some((t) => !t._live && !t._frames && want(t)) || !(await ensureStream())) return;
    tiles.forEach((t) => {
      if (t._live || t._frames || !want(t)) return;
      const cam = this.cams[+t.dataset.i];
      if (this._mode(cam) === 'frames') {
        t._frames = startFrames(t, t.querySelector('.nm'), () => this._hass, cam.entity, Math.max(10, +this.cfg.refresh || 0) * 1000,
          (u) => { t.querySelector('img').src = u; t.querySelector('.off').hidden = true; }, () => { this._stopTile(t); this._syncLive(); });
        return;
      }
      t._live = mountLive(t, t.querySelector('.nm'), this._hass, this.cams[+t.dataset.i].entity,
        () => { t._playing = true; t.querySelector('.off').hidden = true; });
    });
  }

  openCam(cam, tile) {
    this._grab(tile);
    const fake = { _config: { refresh: 10, alert_ok: 'closed', ...(this.cfg.snapshot ? { snapshot: this.cfg.snapshot } : {}), ...cam }, _hass: this._hass, _src: tile.querySelector('img').src, _dialog: null };
    const d = document.createElement('kamera-card-dialog');
    this._child = d;
    d.open(fake, this.shadowRoot); // w \u015brodku siatki \u2013 dzia\u0142a te\u017c, gdy siatka jest na pe\u0142nym ekranie
  }

  toggleReal(auto) {
    const real = document.fullscreenEnabled || document.webkitFullscreenEnabled;
    if (!real) { if (!auto) this.shadowRoot.querySelector('.full').style.display = 'none'; return; }
    if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    const p = this.requestFullscreen ? this.requestFullscreen() : this.webkitRequestFullscreen && this.webkitRequestFullscreen();
    if (p && p.catch) p.catch(() => {});
    setTimeout(() => this.layout(), 300);
  }

  close(fromPop) {
    clearInterval(this._timer); clearTimeout(this._sc);
    window.removeEventListener('keydown', this._key);
    window.removeEventListener('popstate', this._pop);
    window.removeEventListener('resize', this._rs);
    window.removeEventListener('orientationchange', this._rs);
    if (this._ro) this._ro.disconnect();
    clearTimeout(this._rt1); clearTimeout(this._rt2); cancelAnimationFrame(this._raf);
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    if (!fromPop && history.state && history.state.kameraGrid) history.back();
    this.shadowRoot.querySelectorAll('.tile').forEach((t) => { this._stopTile(t); });
    document.documentElement.style.overflow = this._ov || '';
    this.remove();
    if (this.card) this.card._dialog = null;
  }
}
if (!customElements.get('kamera-grid-dialog')) customElements.define('kamera-grid-dialog', KameraGridDialog);

class KameraGridCard extends HTMLElement {
  static getConfigElement() { return document.createElement('kamera-grid-card-editor'); }
  static getStubConfig(h) {
    return { name: 'Widok ca\u0142o\u015bci', cameras: Object.keys(h.states).filter((k) => k.startsWith('camera.')).slice(0, 4).map((e) => ({ entity: e })) };
  }
  setConfig(c) {
    if (!c) throw new Error('Brak konfiguracji');
    this._config = { per_page: 4, refresh: 2, ...c };
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    const n = (c.cameras || []).length;
    this.shadowRoot.innerHTML = `
<style>
ha-card { display: flex; align-items: center; gap: 12px; padding: 12px; cursor: pointer; height: 100%; box-sizing: border-box; }
.ic { width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex: none;
  background: rgba(var(--rgb-primary-color, 3,169,244), .2); color: var(--primary-color); }
.ic svg { width: 24px; height: 24px; fill: currentColor; }
.ic ha-icon { --mdc-icon-size: 24px; }
.n { font-weight: 600; font-size: 14px; color: var(--primary-text-color); }
.s { font-size: 12px; color: var(--secondary-text-color); }
.alert .ic { background: rgba(244,67,54,.2); color: #f44336; }
</style>
<ha-card><div class="ic">${c.icon ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : svg(ICONS.grid)}</div>
  <div><div class="n">${esc(c.name || 'Widok ca\u0142o\u015bci')}</div><div class="s">${n} ${n === 1 ? 'kamera' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'kamery' : 'kamer'}</div></div></ha-card>`;
    this.shadowRoot.querySelector('ha-card').onclick = () => this._open();
  }
  set hass(h) {
    this._hass = h;
    if (this._dialog) this._dialog.hass = h;
    if (!this._config) return;
    const any = (this._config.cameras || []).some((cam) => coverList(typeof cam === 'string' ? { entity: cam } : cam).some((cv) => isOpen(h, cv.entity)));
    const card = this.shadowRoot && this.shadowRoot.querySelector('ha-card');
    if (card) card.classList.toggle('alert', any);
  }
  getCardSize() { return 1; }
  getGridOptions() { return { columns: 6, rows: 1, min_rows: 1 }; }
  _open() {
    if (this._dialog || (this.parentElement && this.parentElement.closest && this.parentElement.closest('hui-card-preview, hui-card-element-editor'))) return;
    ensureStream();
    this._dialog = document.createElement('kamera-grid-dialog');
    this._dialog.open(this);
  }
}
if (!customElements.get('kamera-grid-card')) customElements.define('kamera-grid-card', KameraGridCard);

/* konfigurator widoku ca\u0142o\u015bci */
const GRID_SCHEMA = [
  { type: 'grid', name: '', schema: [
    { name: 'name', selector: { text: {} } },
    { name: 'icon', selector: { icon: {} } },
  ] },
  { type: 'grid', name: '', schema: [
    { name: 'per_page', selector: { select: { mode: 'dropdown', options: [
      { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '4', label: '4 (2\u00d72)' }, { value: '6', label: '6' }, { value: '9', label: '9 (3\u00d73)' }] } } },
    { name: 'columns', selector: { select: { mode: 'dropdown', options: [
      { value: '0', label: 'Automatycznie' }, { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }] } } },
  ] },
  { name: 'refresh', selector: { number: { min: 1, max: 30, step: 1, mode: 'box', unit_of_measurement: 's' } } },
  { type: 'grid', name: '', schema: [
    { name: 'live', selector: { boolean: {} } },
    { name: 'show_names', selector: { boolean: {} } },
    { name: 'fill', selector: { boolean: {} } },
  ] },
];
const GRID_LABELS = { name: 'Nazwa przycisku', icon: 'Ikona', per_page: 'Kamer na stron\u0119', refresh: 'Od\u015bwie\u017canie obraz\u00f3w',
  live: 'Obraz na \u017cywo w siatce', show_names: 'Nazwy na kafelkach', columns: 'Kolumny', fill: 'Wype\u0142nij ca\u0142y ekran' };
const GRID_HELPERS = { fill: 'Kafle na ca\u0142y ekran (obraz lekko przyci\u0119ty). Wy\u0142\u0105czone: pe\u0142ny kadr z czarnymi marginesami.', columns: 'Automatycznie: najwi\u0119ksze kafle \u2013 na telefonie pionowo jedna pod drug\u0105, poziomo 2\u00d72.', live: 'Na \u017cywo tylko dla widocznej strony. Bardziej obci\u0105\u017ca telefon i sie\u0107.' };
const GCAM_SCHEMA = [
  { type: 'grid', name: '', schema: [
    { name: 'entity', required: true, selector: { entity: { domain: 'camera' } } },
    { name: 'name', selector: { text: {} } },
  ] },
];

class KameraGridCardEditor extends HTMLElement {
  setConfig(c) {
    this._config = { ...c };
    if (this._done && this.shadowRoot) { this._sync(); return; }
    this._render();
  }
  set hass(h) { this._hass = h; this.shadowRoot && this.shadowRoot.querySelectorAll('ha-form').forEach((f) => { f.hass = h; }); if (!this._done) this._render(); }
  _data() {
    const c = this._config;
    return { name: c.name || '', icon: c.icon || '', per_page: String(c.per_page || 4), columns: String(c.columns || 0), refresh: c.refresh || 2, live: !!c.live, show_names: c.show_names !== false, fill: c.fill !== false };
  }
  _emit(cfg) {
    const c = { ...cfg };
    if (!c.name) delete c.name; if (!c.icon) delete c.icon;
    if (c.per_page) c.per_page = +c.per_page; if (c.per_page === 4) delete c.per_page;
    c.columns = +c.columns || 0; if (!c.columns) delete c.columns;
    if (c.refresh === 2) delete c.refresh; if (!c.live) delete c.live; if (c.show_names !== false) delete c.show_names; if (c.fill !== false) delete c.fill;
    this._config = c;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: c }, bubbles: true, composed: true }));
  }
  _sync() {
    const r = this.shadowRoot;
    const f = r.querySelector('.main'); if (f) f.data = this._data();
    const cams = this._config.cameras || [];
    const forms = r.querySelectorAll('.list ha-form');
    if (forms.length !== cams.length && !(forms.length === cams.length + 1 && this._pending)) { this._renderList(); return; }
    cams.forEach((cv, i) => { if (forms[i]) forms[i].data = typeof cv === 'string' ? { entity: cv } : cv; });
  }
  _render() {
    if (!this._hass || !this._config) return;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this._done = true;
    const r = this.shadowRoot;
    r.innerHTML = `
<style>
.sec { margin-top: 18px; } .ttl { font-weight: 500; margin: 0 0 8px; font-size: 15px; }
.hint { color: var(--secondary-text-color); font-size: 12px; margin: -2px 0 10px; }
.cv { display: flex; gap: 6px; align-items: flex-start; padding: 8px; border: 1px solid var(--divider-color); border-radius: 12px; margin-bottom: 8px; }
.cv ha-form { flex: 1; }
button { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; color: var(--primary-color); font-weight: 500; }
button svg { width: 22px; height: 22px; fill: currentColor; }
.b { width: 32px; height: 32px; border-radius: 50%; color: var(--secondary-text-color); margin-top: 12px; }
.b:hover { background: var(--secondary-background-color); } .b[disabled] { opacity: .3; pointer-events: none; }
.add { padding: 8px 12px; border-radius: 10px; } .add:hover { background: var(--secondary-background-color); }
</style>
<ha-form class="main"></ha-form>
<div class="sec"><div class="ttl">Kamery</div>
  <div class="hint">W tej kolejno\u015bci w siatce. Strza\u0142kami zmienisz kolejno\u015b\u0107.</div>
  <div class="list"></div>
  <button class="add">${svg(ICONS.add)}Dodaj kamer\u0119</button></div>`;
    const f = r.querySelector('.main');
    f.hass = this._hass; f.schema = GRID_SCHEMA; f.data = this._data();
    f.computeLabel = (s) => GRID_LABELS[s.name] || s.name;
    f.computeHelper = (s) => GRID_HELPERS[s.name];
    f.addEventListener('value-changed', (e) => { e.stopPropagation(); this._emit({ ...this._config, ...e.detail.value }); });
    this._renderList();
    r.querySelector('.add').onclick = () => {
      this._rows = [...this._rowsNow(), { entity: '' }]; this._pending = true; this._renderList(true);
    };
  }
  _rowsNow() { return (this._config.cameras || []).map((x) => (typeof x === 'string' ? { entity: x } : { ...x })); }
  _renderList(keep) {
    const list = this.shadowRoot.querySelector('.list');
    if (!keep) { this._rows = this._rowsNow(); this._pending = false; }
    const rows = this._rows;
    list.innerHTML = '';
    const push = () => { const v = rows.filter((x) => x.entity); this._pending = v.length !== rows.length; this._emit({ ...this._config, cameras: v }); };
    rows.forEach((cv, i) => {
      const row = document.createElement('div'); row.className = 'cv';
      const f = document.createElement('ha-form');
      f.hass = this._hass; f.schema = GCAM_SCHEMA; f.data = cv;
      f.computeLabel = (s) => ({ entity: 'Kamera', name: 'Nazwa na kafelku' }[s.name] || s.name);
      f.addEventListener('value-changed', (e) => { e.stopPropagation(); const v = { ...e.detail.value }; if (!v.name) delete v.name; rows[i] = { ...rows[i], ...v }; if (!v.name) delete rows[i].name; push(); });
      const mk = (icon, title, fn, dis) => { const b = document.createElement('button'); b.className = 'b'; b.title = title; b.innerHTML = svg(icon); if (dis) b.setAttribute('disabled', ''); b.onclick = fn; return b; };
      const up = mk(ICONS.up, 'W g\u00f3r\u0119', () => { [rows[i - 1], rows[i]] = [rows[i], rows[i - 1]]; push(); this._renderList(true); }, i === 0);
      const dn = mk(ICONS.down, 'W d\u00f3\u0142', () => { [rows[i + 1], rows[i]] = [rows[i], rows[i + 1]]; push(); this._renderList(true); }, i === rows.length - 1);
      const del = mk(ICONS.del, 'Usu\u0144', () => { rows.splice(i, 1); push(); this._renderList(true); });
      row.append(f, up, dn, del); list.append(row);
    });
  }
}
if (!customElements.get('kamera-grid-card-editor')) customElements.define('kamera-grid-card-editor', KameraGridCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'kamera-card', name: 'Kamera \u2013 podgl\u0105d i okno na \u017cywo', preview: true,
  description: 'Podgl\u0105d co kilka sekund, po stukni\u0119ciu okno na \u017cywo z pe\u0142nym ekranem, PiP, d\u017awi\u0119kiem i sterowaniem bramami.',
});
window.customCards.push({
  type: 'kamera-grid-card', name: 'Kamera \u2013 widok ca\u0142o\u015bci (siatka)', preview: false,
  description: 'Przycisk otwieraj\u0105cy na pe\u0142nym ekranie siatk\u0119 wszystkich kamer, po 4 na stron\u0119, przewijan\u0105 w bok.',
});
console.info(`%c KAMERA-CARD %c ${VERSION} `, 'background:#f44336;color:#fff;font-weight:700', 'background:#333;color:#fff');
