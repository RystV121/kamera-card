/* kamera-card \u2013 podgl\u0105d kamery + okno na \u017cywo (bez browser_mod)
 * Wersja 1.2.1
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
 * refresh: 10                        (co ile sekund od\u015bwie\u017ca\u0107 podgl\u0105d)
 * aspect_ratio: 16/9
 *
 * Starsze opcje nadal dzia\u0142aj\u0105: cover: cover.x, alert_entity: cover.x, alert_ok: closed
 */
const VERSION = '1.2.1';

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

/* ---------- okno na \u017cywo ---------- */
class KameraDialog extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); }

  open(card) {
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
  <div class="vid"><div class="live"><i></i>NA \u017bYWO</div>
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
    document.body.appendChild(this);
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
      if (s2 && s2.attributes.entity_picture) img.src = `${s2.attributes.entity_picture}&t=${Date.now()}`;
    };
    if (this.card && this.card._src) img.src = this.card._src;
    tick(); this._img = setInterval(tick, 1000);
    // 2) w tle: strumie\u0144 na \u017cywo
    const st = this._hass.states[this.cfg.entity];
    const canStream = st && (st.attributes.frontend_stream_type || (st.attributes.supported_features & 2)) && (await ensureStream());
    if (!this.isConnected || !canStream) return;
    const s = document.createElement('ha-camera-stream');
    s.hass = this._hass; s.stateObj = st; s.muted = true; s.controls = false; s.allowExoPlayer = true;
    box.prepend(s); this.stream = s;
    let n = 0;
    this._find = setInterval(() => {
      const v = findVideo(s);
      if (v || ++n > 120) { clearInterval(this._find); if (v) this.attachVideo(v); }
    }, 150);
  }

  attachVideo(v) {
    this.video = v;
    const shown = () => {
      if (!this.stream) return;
      this.stream.classList.add('on');
      clearInterval(this._img);
      const sn = this.shadowRoot.querySelector('.snap'); if (sn) setTimeout(() => sn.remove(), 300);
    };
    if (v.readyState >= 2 && !v.paused) shown(); else { v.addEventListener('playing', shown, { once: true }); v.addEventListener('loadeddata', shown, { once: true }); }
    v.setAttribute('playsinline', ''); v.playsInline = true;
    Object.assign(v.style, { width: '100%', height: '100%', maxHeight: 'none', objectFit: 'contain', background: '#000' });
    let el = v;
    for (let i = 0; i < 10 && el && el !== this.stream; i++) {
      el = el.parentElement || (el.getRootNode && el.getRootNode().host);
      if (el && el !== this.stream && el.style) Object.assign(el.style, { width: '100%', height: '100%', display: 'block' });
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
    this.shadowRoot.innerHTML = `
<style>
ha-card { overflow: hidden; cursor: pointer; transition: border-color .2s, box-shadow .2s; }
ha-card.part { border: 3px solid #ff9800 !important; box-shadow: 0 0 14px rgba(255,152,0,.5) !important; }
ha-card.all { border: 3px solid #f44336 !important; box-shadow: 0 0 14px rgba(244,67,54,.55) !important; }
.wrap { position: relative; aspect-ratio: ${c.aspect_ratio || '16/9'}; background: #000; }
img { width: 100%; height: 100%; display: block; object-fit: cover; }
.off { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,.6); font-size: 14px; }
.off[hidden] { display: none; }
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
    this.shadowRoot.querySelector('.off').hidden = !off;
    if (!off && Date.now() - this._last > c.refresh * 1000) this._refresh();
  }

  _refresh() {
    const st = this._hass && this._hass.states[this._config.entity];
    if (!st || !st.attributes.entity_picture || document.hidden) return;
    this._last = Date.now();
    const img = this.shadowRoot.querySelector('img');
    const n = new Image();
    n.onload = () => { img.src = n.src; this._src = n.src; };
    n.src = `${st.attributes.entity_picture}&width=${Math.round(Math.max(320, this.clientWidth * (window.devicePixelRatio || 1)))}&t=${this._last}`;
  }

  connectedCallback() {
    ensureStream();
    clearInterval(this._timer);
    this._timer = setInterval(() => this._refresh(), (this._config.refresh || 10) * 1000);
    this._refresh();
  }
  disconnectedCallback() { clearInterval(this._timer); }

  _open() {
    if (this._dialog || this._editMode()) return;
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
  confirm_open: 'Pytaj przed otwarciem', refresh: 'Od\u015bwie\u017canie podgl\u0105du', aspect_ratio: 'Proporcje obrazu',
};
const COVER_LABELS = { entity: 'Brama / furtka', name: 'W\u0142asna nazwa (podgl\u0105d i okno)', show_status: 'Poka\u017c status na podgl\u0105dzie' };
const HELPERS = {
  alert: 'Pomara\u0144czowa \u2013 cz\u0119\u015b\u0107 bram otwarta, czerwona \u2013 wszystkie otwarte.',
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
    return { alert: c.alert !== false, show_status: c.show_status !== false, confirm_open: !!c.confirm_open,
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

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'kamera-card', name: 'Kamera \u2013 podgl\u0105d i okno na \u017cywo', preview: true,
  description: 'Podgl\u0105d co kilka sekund, po stukni\u0119ciu okno na \u017cywo z pe\u0142nym ekranem, PiP, d\u017awi\u0119kiem i sterowaniem bramami.',
});
console.info(`%c KAMERA-CARD %c ${VERSION} `, 'background:#f44336;color:#fff;font-weight:700', 'background:#333;color:#fff');
