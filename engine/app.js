import * as THREE from 'three';
import { bus } from './core/bus.js';
import { store, freshWorld } from './core/store.js';
import { Rng } from './core/rng.js';
import { createRenderers } from './core/renderer.js';
import { CameraRig, framePoints, boxCorners, objectPose } from './core/cameraRig.js';
import { Interaction } from './core/interaction.js';
import { Outliner } from './core/outline.js';
import { Hotspots } from './core/hotspots.js';
import { Screen3D } from './core/screen.js';
import { FlatScreen, FlatRig, FlatInteraction, FlatHotspots } from './core/flat.js';
import { loadBakedRoom } from './core/bakedRoom.js';
import { makeSky } from './core/sky.js';
import { audio } from './core/audio.js';
import { hush } from './core/voice.js';
import { nightProgress, setClock, configureClock, format } from './core/clock.js';
import { configureStorage, save, load } from './core/storage.js';
import { el, clear, prefersReducedMotion } from './core/dom.js';

import { PhoneOS } from './os/phone/phoneOS.js';
import { DesktopOS } from './os/desktop/desktopOS.js';

import { ScenarioRunner } from './scenario/runner.js';
import { ActionLog } from './scenario/log.js';
import { Scoreboard } from './scenario/score.js';
import { runActions } from './scenario/actions.js';
import { pickScenarios } from './scenario/picker.js';

import { Shell } from './ui/shell.js';
import { Overlay } from './ui/overlay.js';
import { mountCaptions } from './ui/captions.js';
import { buildStartScreen } from './ui/startScreen.js';
import { buildDebrief } from './ui/debrief.js';
import { GameMenu } from './ui/menu.js';
import { CoachPointer } from './ui/pointer.js';

// The same query as the compact layout in engine.css: phones, phones held
// sideways, and tablets held upright. One rule, so the CSS and this cannot drift.
export const COMPACT_QUERY = '(max-width: 999px), (max-height: 559px)';

// How long the room may load without getting any further before the player is
// offered the 2D screens. It keeps loading behind the offer.
const STALL_MS = 9000;

// Give a live object another one's behaviour, for the code that already holds it.
function standIn(live, other, props) {
  for (const name of Object.getOwnPropertyNames(Object.getPrototypeOf(other))) {
    if (name !== 'constructor') live[name] = (...args) => other[name](...args);
  }
  for (const name of props) Object.defineProperty(live, name, { configurable: true, get: () => other[name], set: (v) => { other[name] = v; } });
}

// The engine. The product (room, cast, apps, scenarios, sites, copy) is
// injected: Netizen passes the bedroom, Hacker's Notes passes the office, and
// the engine knows nothing about either.
export class Engine {
  constructor({ root, product, room, sites, scenarios, phoneApps, desktopApps, extras = {} }) {
    this.root = root;
    this.product = product;
    this.roomConfig = room;
    this.sites = sites;
    this.scenarios = scenarios;
    this.phoneAppDefs = phoneApps;
    this.desktopAppDefs = desktopApps;
    this.extras = extras;
    this.vars = {};
    this.screens = {};
    this.dirty = true;
    this.bus = bus;   // for the console and the tests
    configureStorage(product.storagePrefix || product.id);
    configureClock(product.clock);
  }

  async boot() {
    this.shell = new Shell({ root: this.root, product: this.product });
    this.showLoading();
    performance.mark('boot:start');
    try {
      if (!this.flat) {
        // Only the renderer allocation is recoverable by switching views in
        // place. Nothing has subscribed to the camera/interaction events yet.
        try { this.renderers = createRenderers(this.shell.layers); }
        catch (err) {
          console.warn('[engine] 3D unavailable, using 2D screens:', err.message);
          this.flat = true;
          this.noteFlat();
        }
      }
      if (this.flat) this.buildFlatStage();
      else {
        this.buildStage();
        await this.loadRoom();
      }
      performance.mark('boot:room');
      this.buildScreens();
      this.buildObjects();
      if (this.extras.afterObjects) this.extras.afterObjects(this);
      this.buildUi();
      performance.mark('boot:ui');
      if (!this.flat) {
        try { await this.webgl.compileAsync(this.scene, this.rig.camera); } catch (err) { console.warn(err); }
        this.startLoop();
        this.outliner.buildWhenIdle();
      }
      performance.mark('boot:shaders');
      this.hideLoading();
      this.showStart();
      performance.mark('boot:ready');
      bus.emit('engine:ready', {});
    } catch (err) {
      console.error(err);
      this.loadingFailed(err);
    }
    return this;
  }

  buildFlatStage() {
    const layers = this.shell.layers;
    this.focusLayer = el('div', { class: 'focus-layer' });
    layers.append(this.focusLayer);
    this.rig = new FlatRig();
    this.interaction = new FlatInteraction({ container: this.shell.stage, rig: this.rig });
    this.hotspots = new FlatHotspots(this.shell.stage);
    const onResize = () => { if (this.liveScreen) this.layoutLiveScreen(); };
    window.addEventListener('resize', onResize);
    if (window.ResizeObserver) new ResizeObserver(onResize).observe(layers);
  }

  // ---------------------------------------------------------------- stage
  buildStage() {
    this.scene = new THREE.Scene();
    this.cssScene = new THREE.Scene();
    this.tilt = new THREE.Group();
    this.cssTilt = new THREE.Group();
    this.scene.add(this.tilt);
    this.cssScene.add(this.cssTilt);

    const layers = this.shell.layers;
    const { webgl, css, resize } = this.renderers;
    this.webgl = webgl;
    this.css = css;
    // The graphics card can give up at any moment: a phone short of memory, a
    // driver restart, a laptop waking up.
    webgl.domElement.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); this.lose3D(); });
    this.resizeRenderers = resize;
    this.focusLayer = el('div', { class: 'focus-layer' });
    layers.append(this.focusLayer);

    this.rig = new CameraRig({ container: layers, tiltGroup: this.tilt });
    this.outliner = new Outliner(this.tilt, this.product.theme.accent);
    this.interaction = new Interaction({ container: layers, rig: this.rig, outliner: this.outliner });
    this.hotspots = new Hotspots({ container: layers, rig: this.rig, interaction: this.interaction });

    const onResize = () => {
      this.resizeRenderers();
      this.rig.resize();
      if (this.liveScreen) this.layoutLiveScreen();
      this.dirty = true;
    };
    window.addEventListener('resize', onResize);
    new ResizeObserver(onResize).observe(layers);
  }

  showLoading() {
    this.loadBar = el('i');
    this.loading = el('div', { class: 'loading', role: 'status', 'aria-live': 'polite' }, [
      el('div', { class: 'ld-card' }, [
        el('img', { src: `${import.meta.env.BASE_URL}${this.product.logo || 'logo.png'}`, alt: '', width: '48', height: '48' }),
        el('p', { class: 'ld-text', text: this.product.loadingText || 'Setting up the room' }),
        el('div', { class: 'ld-bar' }, [this.loadBar])
      ])
    ]);
    this.shell.stage.append(this.loading);
    if (!this.flat) this.watchLoading();
  }

  // A room that has stopped loading looks the same as one that is slow, and
  // some failures never report back (a blocked worker, a stuck download). The
  // player always gets a way on.
  watchLoading() {
    this.lastProgress = performance.now();
    this.stallTimer = setInterval(() => {
      if (performance.now() - this.lastProgress < STALL_MS) return;
      clearInterval(this.stallTimer);
      this.loading.querySelector('.ld-text').textContent = 'The 3D room is taking longer than usual. You can wait, or continue in 2D: it is the same drill.';
      this.loading.querySelector('.ld-card').append(el('a', { class: 'btn btn-primary ld-flat', href: this.linkFor('2d'), text: 'Continue in 2D' }));
      bus.emit('engine:slow', {});
    }, 500);
  }

  // This page again in another view, with the same drill, place and seed.
  linkFor(view, seed) {
    const url = new URL(window.location.href);
    if (view) url.searchParams.set('view', view); else url.searchParams.delete('view');
    if (seed) url.searchParams.set('seed', seed);
    return url.href;
  }

  hideLoading() {
    clearInterval(this.stallTimer);
    this.loading.classList.add('is-done');
    setTimeout(() => this.loading.remove(), 600);
  }

  loadingFailed(err) {
    clearInterval(this.stallTimer);
    this.loading.classList.add('is-error');
    this.loading.setAttribute('role', 'alert');
    const card = this.loading.querySelector('.ld-card');
    card.querySelector('.ld-flat')?.remove();
    const text = card.querySelector('.ld-text');
    if (this.flat) text.textContent = 'The exercise did not start. Try refreshing or return to the catalogue.';
    else {
      text.before(el('h1', { class: 'ld-title', text: '3D unavailable: continue in 2D' }));
      text.textContent = 'The 3D room did not load. The 2D screens play the same drill, with the same seed and the same score.';
      card.append(el('a', { class: 'btn btn-primary', href: this.linkFor('2d'), text: 'Continue in 2D' }));
    }
    card.append(el('a', { class: 'btn btn-ghost', href: window.location.href, text: this.flat ? 'Retry' : 'Try 3D again' }));
    if (this.product.home) card.append(el('a', { href: this.product.home, text: 'Back to the site' }));
    bus.emit('engine:error', { message: String(err && err.message) });
  }

  // The title card says why there is no room, and offers another try.
  noteFlat() {
    if (this.product.placePicker) this.product.placePicker.view = '2d';
    this.product.viewNotice = {
      title: '3D unavailable: continue in 2D',
      text: 'This device or browser could not run the 3D room. The drill is the same on 2D screens, with the same seed and the same score.',
      retry: 'Try 3D again'
    };
  }

  // The 3D room stopped while it was in use. Everything a player can press is
  // ordinary HTML, so the run carries on where it was, on 2D screens: same
  // drill, same step, same score. Only the picture of the room goes.
  lose3D() {
    if (this.flat) return;
    console.warn('[engine] 3D stopped, carrying on with 2D screens');
    if (!this.overlay) { window.location.replace(this.linkFor('2d')); return; }   // still loading
    this.flat = true;
    this.hotspots.clear();
    this.interaction.clearHover();
    // The runner and the actions already hold these three, so they stay the
    // same objects and take on the 2D way of doing things.
    const rig = new FlatRig();
    rig.poses = new Set(this.rig.resolvers.keys());
    rig.currentPose = this.rig.flight ? this.rig.flight.id : this.rig.currentPose || 'overview';
    const interaction = new FlatInteraction({ container: this.shell.stage, rig });
    interaction.objects = this.interaction.objects;
    const landed = this.rig.flight;
    standIn(this.rig, rig, ['currentPose', 'flight', 'poses']);
    standIn(this.interaction, interaction, []);
    standIn(this.hotspots, new FlatHotspots(this.shell.stage), []);
    if (this.extras.onFlat) this.extras.onFlat(this);
    this.shell.renderInert();   // the new list of screens too, if a card is open
    if (landed) { bus.emit('camera:flightEnd', { pose: landed.id }); landed.resolve(true); }
    this.setLiveScreen(this.screens[rig.currentPose] ? rig.currentPose : null);
    this.noteFlat();
    if (this.shell.root.classList.contains('is-title')) this.showStart();
    else this.shell.roomBanner({ title: '3D stopped: you are now in 2D', body: 'Nothing is lost. Carry on where you were.', icon: 'info', ms: 9000, always: true });
    bus.emit('engine:flat', {});
  }

  async loadRoom() {
    const url = `${import.meta.env.BASE_URL}${this.roomConfig.url}`;
    this.room = await loadBakedRoom(url, {
      renderer: this.webgl,
      onProgress: (f) => { this.lastProgress = performance.now(); this.loadBar.style.width = `${Math.round(f * 100)}%`; }
    });
    this.tilt.add(this.room.root);
    this.roomMaterials = this.room.materials;
    this.tint = new THREE.Color(1, 1, 1);
    this.tintTarget = new THREE.Color(1, 1, 1);

    if (this.room.sky) this.sky = makeSky(this.room.sky, this.roomConfig.sky || {});

    // A product can add to the scene before the overview is framed.
    if (this.extras.extendRoom) await this.extras.extendRoom(this);

    const ov = this.roomConfig.overview;
    const corners = boxCorners(this.room.bounds);
    this.rig.registerPose('overview', (viewport) => framePoints(corners, {
      dir: new THREE.Vector3(...ov.dir), fill: viewport.aspect < 0.9 ? (ov.fillPortrait || 0.98) : (ov.fill || 0.92), viewport
    }));
    this.rig.flyTo('overview', { instant: true });
  }

  // ------------------------------------------------------------- screens
  buildScreens() {
    for (const [id, cfg] of Object.entries(this.roomConfig.screens)) {
      if (this.flat) {
        this.screens[id] = new FlatScreen({ id, pxWidth: cfg.pxWidth });
        this.rig.registerPose(id);
        continue;
      }
      const mesh = this.room.screens.get(id);
      if (!mesh) { console.warn('[engine] no screen surface for', id); continue; }
      const screen = new Screen3D({ id, mesh, pxWidth: cfg.pxWidth, fit: cfg.fit || 0.9 });
      screen.mount(this.cssTilt, this.tilt);
      this.screens[id] = screen;
      // Leave room for the tools along the top and the Back button and
      // captions along the bottom, so they never sit on the device.
      this.rig.registerPose(id, (viewport) => {
        const top = 70;
        const bottom = 104;
        const room = Math.max(0.4, (viewport.h - top - bottom) / viewport.h);
        return screen.pose(viewport, {
          fill: viewport.aspect < 0.9 ? 0.96 : { w: 0.96, h: Math.min(screen.fit, room) },
          offset: viewport.aspect < 0.9 ? [0, 0] : [0, (bottom - top) / 2 / viewport.h],
          clip: cfg.clip || 0.5
        });
      });
    }

    const ctxBase = { store, sites: this.sites, vars: this.vars, product: this.product };
    if (this.screens.phone) {
      this.phoneOS = new PhoneOS({ screen: this.screens.phone, ...ctxBase, apps: this.phoneAppDefs(ctxBase) }).mount();
    }
    if (this.screens.computer) {
      this.desktopOS = new DesktopOS({ screen: this.screens.computer, ...ctxBase, apps: this.desktopAppDefs(ctxBase) }).mount();
    }
    if (this.extras.mountScreens) this.extras.mountScreens(this);

    bus.on('camera:flightStart', () => this.setLiveScreen(null));
    bus.on('camera:flightEnd', ({ pose }) => this.setLiveScreen(this.screens[pose] ? pose : null));
  }

  // `flat` shows devices full size at any width (a view with no room).
  isMobile() { return !!this.flat || window.matchMedia(COMPACT_QUERY).matches; }

  setLiveScreen(id) {
    for (const [key, screen] of Object.entries(this.screens)) {
      screen.setInteractive(key === id);
      if (key !== id && screen.focused) screen.blur();
    }
    this.liveScreen = id || null;
    this.focusLayer.classList.toggle('is-on', !!id);
    if (this.webgl) this.webgl.domElement.style.pointerEvents = id ? 'none' : 'auto';
    this.interaction.setEnabled(!id);
    this.shell.root.classList.toggle('device-open', !!id);
    this.shell.root.dataset.device = id || '';
    if (this.tintTarget) this.tintTarget.setScalar(id ? 0.42 : 1);
    this.dirty = true;
    bus.emit('device:live', { id });
    // Last, when the guide's card has stepped aside and the bars have settled.
    if (id) this.layoutLiveScreen();
  }

  layoutLiveScreen() {
    const id = this.liveScreen;
    const screen = this.screens[id];
    if (!screen) return;
    const w = this.focusLayer.clientWidth;
    const h = this.focusLayer.clientHeight;
    if (this.isMobile()) {
      // Phone first: on a small screen the device fills the stage, between
      // what is really at the top (tools, the task) and what is really at the
      // bottom (Back, a finished step's Next), however tall those are today.
      const { top, bottom } = this.shell.clearance();
      const wide = id === 'computer' || id === 'second';
      const card = this.shell.cardBox();   // docked beside a phone on a wide window
      screen.fullscreen(this.focusLayer, { x: 0, y: top, w: card && card.left > w / 2 ? card.left - 12 : w, h: Math.max(160, h - top - bottom) }, { stretch: this.flat ? wide : id !== 'phone', reflow: id === 'phone' });
    } else {
      screen.focus(this.focusLayer, this.rig.camera, w, h);
    }
    const os = id === 'phone' ? this.phoneOS : this.desktopOS;
    if (os && os.setScale) os.setScale(screen.k || 1);
  }

  // The guide's card and the room share the stage: the room moves into the part
  // the card leaves free, if that part is big enough to be worth looking at.
  clearRoom() {
    if (this.flat || this.liveScreen) return;
    const { w, h } = this.rig.viewport();
    const card = this.shell.cardBox();
    const { top, bottom } = this.shell.clearance();
    let free = null;
    if (card && card.left > w * 0.4) free = { x: 0, y: top, w: card.left, h: h - top };
    else if (card && card.top - top > h * 0.28) free = { x: 0, y: top, w, h: card.top - top };
    else if (this.isMobile() && !card) free = { x: 0, y: top, w, h: h - top - bottom };
    this.rig.setFree(free);
    // A very small screen has the card and nothing else: no markers round it.
    this.shell.root.classList.toggle('room-covered', !!card && !free && this.isMobile());
  }

  // The focused screen is a flat overlay, so it is laid over the projected quad
  // again each frame while anything is still moving.
  trackLiveScreen() {
    if (!this.liveScreen || this.isMobile()) return;
    const screen = this.screens[this.liveScreen];
    if (!screen || !screen.focused) return;
    const { w, h } = this.rig.viewport();   // the focus layer covers the stage
    const rect = screen.projectRect(this.rig.camera, w, h);
    screen.place(rect.left, rect.top, rect.width / screen.pxWidth);
  }

  // ------------------------------------------------------------- objects
  buildObjects() {
    const defs = this.roomConfig.objects;
    for (const [id, cfg] of Object.entries(defs)) {
      if (this.flat) {
        this.rig.registerPose(id);
        this.interaction.register({ id, label: cfg.label, hint: cfg.hint, icon: cfg.icon, onActivate: () => this.onObjectActivated(id) });
        continue;
      }
      const object3d = this.room.interactive.get(id);
      if (!object3d) { console.warn('[engine] no mesh for interactive object', id); continue; }
      this.interaction.register({
        id, object3d, label: cfg.label, hint: cfg.hint, icon: cfg.icon, hotspotIcon: cfg.icon,
        onActivate: () => this.onObjectActivated(id)
      });
      if (this.screens[id]) continue;   // devices fly to their screen pose
      this.rig.registerPose(id, (viewport) => objectPose(object3d, {
        dir: cfg.pose.dir, fill: viewport.aspect < 0.9 ? Math.min(0.95, (cfg.pose.fill || 0.7) * 1.25) : (cfg.pose.fill || 0.7),
        clip: cfg.pose.clip ?? 0.9, viewport
      }));
    }
    const refreshPlaces = () => this.shell.setPlaces(this.interaction.list().map((d) => ({ id: d.id, label: d.label, hint: d.hint, icon: d.icon })), (id) => this.interaction.activate(id));
    refreshPlaces();
    bus.on('places:focus', ({ id }) => this.interaction.highlight(id));
    bus.on('interaction:availability', refreshPlaces);
    bus.on('room:vibrate', ({ object }) => this.vibrate(object || 'phone'));
    bus.on('room:back', () => this.backToRoom());
  }

  onObjectActivated(id) {
    if (this.screens[id]) return;
    const override = store.get().room.cards && store.get().room.cards[id];
    const card = override || (this.product.objectCards && this.product.objectCards[id]);
    bus.emit(card && card.event ? card.event : `${id}:inspected`, { object: id });
    if (!card) return;
    // Let the camera arrive before the card goes up, so the object is on screen
    // behind it.
    setTimeout(() => this.inspect(id, card), this.flat || prefersReducedMotion() ? 0 : 900);
  }

  async inspect(id, card) {
    if (card.caption) bus.emit('caption', card.caption);
    if (card.effects) runActions(card.effects, this.actionCtx());
    const choice = await this.overlay.showCard({
      kicker: card.kicker || 'Up close', title: card.title, body: card.body,
      image: card.image ? `${import.meta.env.BASE_URL}${card.image}` : null, imageAlt: card.imageAlt,
      verdict: 'neutral', wide: !!card.image,
      choices: (card.choices || [{ id: 'close', label: this.flat ? 'Back to all screens' : 'Back to the room', primary: true }])
    });
    const picked = (card.choices || []).find((c) => c.id === choice);
    if (picked && picked.emit) bus.emit(picked.emit, { object: id, choice });
    if (picked && picked.effects) runActions(picked.effects, this.actionCtx());
    if (!picked || !picked.stay) this.backToRoom();
  }

  backToRoom() {
    if (this.overlay && this.overlay.open) return;
    if (this.rig.isOverview() && !this.rig.flight) return;
    hush();
    bus.emit('room:returned', { from: this.rig.currentPose });
    this.rig.toOverview();
  }

  vibrate(id) {
    const def = this.interaction.get(id);
    if (!def || this.flat || prefersReducedMotion()) return;
    const obj = def.object3d;
    const base = obj.position.clone();
    const start = performance.now();
    const shake = () => {
      const t = performance.now() - start;
      if (t > 700) { obj.position.copy(base); this.dirty = true; return; }
      obj.position.set(base.x + Math.sin(t / 16) * 0.0035, base.y, base.z + Math.cos(t / 13) * 0.0025);
      this.dirty = true;
      requestAnimationFrame(shake);
    };
    shake();
  }

  // ------------------------------------------------------------------ ui
  buildUi() {
    this.overlay = new Overlay(this.shell.stage);
    mountCaptions(this.shell.captions);
    this.menu = new GameMenu({ engine: this, parent: this.shell.stage });
    this.pointer = new CoachPointer({ engine: this, store });
    // The Next button comes and goes, so a device open on a small screen is laid
    // out again each time (after the shell has shown or hidden it).
    for (const ev of ['stage:complete', 'coach:step', 'coach:next']) bus.on(ev, () => setTimeout(() => { if (this.liveScreen) this.layoutLiveScreen(); }, 0));
    this.shell.onClearance = () => {
      if (this.liveScreen && this.isMobile()) this.layoutLiveScreen();
      this.clearRoom();
    };
    this.screenRoot = el('div', { class: 'screen-root', hidden: true });
    this.shell.stage.append(this.screenRoot);
    const wake = () => audio.start();
    this.root.addEventListener('pointerdown', wake, { once: true });
    window.addEventListener('keydown', wake, { once: true });
    bus.on('menu:open', () => this.menu.open());
    // The walkthrough's "Take me there": fly the camera to the thing the current
    // step is about, and put its marker up so it is easy to spot on the way.
    bus.on('coach:goto', ({ target }) => {
      if (!target) return;
      this.hotspots.show(target);
      this.interaction.activate(target);
    });
    // The coach only offers the ride for something the player can actually reach.
    this.shell.canReach = (id) => { const d = this.interaction.get(id); return !!d && d.available !== false; };
  }

  actionCtx() {
    return {
      store, sites: this.sites, vars: this.vars, rig: this.rig, engine: this,
      interaction: this.interaction, hotspots: this.hotspots, shell: this.shell,
      overlay: this.overlay, desktop: this.desktopOS, phone: this.phoneOS,
      difficulty: this.mode, product: this.product
    };
  }

  // ---------------------------------------------------------------- flow
  // Links can ask for less than the whole evening:
  //   ?scenario=id        one scenario on its own (a single drill, the tests)
  //   ?scenarios=a,b,c    these, in this order
  //   ?track=name         every scenario on that track, in order
  // Without one, the product's run config deals the usual hand.
  selection() {
    const q = new URLSearchParams(window.location.search);
    const byId = (id) => this.scenarios.find((s) => s.id === id);
    const one = q.get('scenario');
    if (one && byId(one)) return { kind: 'one', list: [byId(one)] };
    const many = (q.get('scenarios') || '').split(',').map((s) => s.trim()).filter(Boolean).map(byId).filter(Boolean);
    if (many.length) return { kind: 'list', list: many };
    const track = (q.get('track') || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (track) {
      const list = this.scenarios.filter((s) => [].concat(s.track || []).includes(track)).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
      if (list.length) return { kind: 'track', track, list };
    }
    return null;
  }

  // What the title card says: the evening, or the one drill (or track) the
  // link asked for.
  intro() {
    const sel = this.selection();
    if (!sel) return null;
    if (sel.kind === 'one') {
      const s = sel.list[0];
      return { kicker: `${this.product.drillKicker || 'Drill'} · ${s.kind || ''}`.replace(/ · $/, ''), title: s.title, lede: s.brief, role: s.role || null, minutes: s.minutes || null };
    }
    const names = this.product.tracks || {};
    const title = sel.kind === 'track' ? (names[sel.track] || sel.track.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())) : 'Your drills';
    return { kicker: `${this.product.drillKicker || 'Drill'} track · ${sel.list.length} drills`, title, lede: `${sel.list.length} short drills, back to back: ${sel.list.map((s) => s.title).join(', ')}.`, role: null };
  }

  showStart() {
    this.shell.root.classList.remove('is-debrief');
    clear(this.screenRoot);
    this.screenRoot.hidden = false;
    this.screenRoot.className = 'screen-root is-start';
    this.shell.root.classList.add('is-title');
    this.shell.setCover('title');
    const intro = this.intro();
    if (intro) bus.emit('intro:shown', intro);
    this.screenRoot.append(buildStartScreen({
      product: this.product,
      intro,
      defaultMode: load(this.product.modeKey || 'mode', this.product.defaultMode),
      lastRun: load('lastRun', null),
      // ?seed=words fills in the seed, so a teacher can give a whole class the
      // same evening. Only simple seed words are accepted.
      seed: (new URLSearchParams(window.location.search).get('seed') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24) || null,
      onRetry3D: ({ seed, mode }) => { save(this.product.modeKey || 'mode', mode); window.location.assign(this.linkFor(null, seed)); },
      onStart: ({ seed, mode, sound }) => {
        audio.start();
        if (!sound && !audio.muted) audio.setMuted(true);
        if (sound && audio.muted) audio.setMuted(false);
        this.startRun(seed, mode);
      }
    }));
  }

  startRun(seed, mode) {
    save(this.product.modeKey || 'mode', mode);
    this.seed = seed;
    this.mode = mode;
    this.shell.root.classList.remove('is-title', 'is-debrief');
    this.shell.setCover(null);
    this.screenRoot.hidden = true;
    clear(this.screenRoot);
    this.shell.clearFeed();
    this.hotspots.clear();

    store.restore({ ...freshWorld(this.product), seed, difficulty: mode }, 'new-run');
    setClock(this.product.clock.start);
    for (const id of Object.keys(this.roomConfig.objects)) this.interaction.setAvailable(id, true);

    this.rng = new Rng(seed);
    this.log = new ActionLog();
    this.score = new Scoreboard();
    if (this.runner) this.runner.dispose();
    this.runner = new ScenarioRunner({
      store, sites: this.sites, rng: this.rng, log: this.log, score: this.score,
      overlay: this.overlay, actionCtx: this.actionCtx(), difficulty: mode, product: this.product
    });

    this.rig.toOverview({ instant: true });
    const chosen = this.selection();
    const list = chosen ? chosen.list : pickScenarios(this.scenarios, this.product.run, this.rng, mode);
    this.runList = list;
    this.runner.runEpisode(list).then(() => this.showDebrief());
    bus.emit('run:start', { seed, mode, scenarios: list.map((s) => s.id) });
  }

  showDebrief() {
    this.setLiveScreen(null);
    this.shell.root.classList.add('is-debrief');
    this.shell.setCover('debrief');
    this.hotspots.clear();
    const totals = this.score.total();
    save('lastRun', { seed: this.seed, stars: totals.stars, maxStars: totals.maxStars, at: Date.now() });
    this.screenRoot.hidden = false;
    this.screenRoot.className = 'screen-root is-debrief';
    clear(this.screenRoot);
    const intro = this.intro();
    this.screenRoot.append(buildDebrief({
      product: intro ? { ...this.product, debriefKicker: intro.title, debriefTitle: intro.kicker.includes('track') ? 'Your track, replayed' : 'Your drill, replayed', newRunLabel: 'Play it again' } : this.product, log: this.log, score: this.score, seed: this.seed, mode: this.mode,
      links: this.product.links,
      onReplay: () => this.startRun(this.seed, this.mode),
      onNewRun: () => this.showStart(),
      onExport: this.product.exportResult ? () => this.product.exportResult(this) : null
    }));
    this.screenRoot.scrollTop = 0;
  }

  // ---------------------------------------------------------------- loop
  updateTint(dt) {
    const night = nightProgress();
    const late = this.roomConfig.lateTint || [0.93, 0.93, 0.98];
    const base = new THREE.Color(1 - (1 - late[0]) * night, 1 - (1 - late[1]) * night, 1 - (1 - late[2]) * night);
    const want = base.multiply(this.tintTarget);
    const k = 1 - Math.pow(0.002, dt);
    if (Math.abs(this.tint.r - want.r) + Math.abs(this.tint.g - want.g) + Math.abs(this.tint.b - want.b) > 0.002) {
      this.tint.lerp(want, k);
      for (const m of this.roomMaterials) m.color.copy(this.tint);
      this.dirty = true;
    }
  }

  startLoop() {
    let last = performance.now();
    let cssCamera = '';
    const frame = (time) => {
      if (this.flat) return;   // 3D stopped: nothing left to draw
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      this.rig.update(dt);
      this.interaction.update();
      this.hotspots.update();
      this.outliner.update(this.rig.worldPerPixel());
      this.updateTint(dt);
      if (this.sky) { this.sky.update(nightProgress(), time / 1000); }
      if (this.rig.changed) this.trackLiveScreen();
      // The sky twinkles, so the room is redrawn every frame; it is a handful
      // of draw calls with no lighting, which even a cheap phone shrugs off.
      this.webgl.render(this.scene, this.rig.camera);
      // The CSS layer only needs redrawing when the camera or the tilt moved.
      const key = this.rig.camera.matrixWorld.elements.join(',') + this.tilt.rotation.x + this.tilt.rotation.y;
      if (key !== cssCamera || this.dirty) {
        this.cssTilt.rotation.copy(this.tilt.rotation);
        this.css.render(this.cssScene, this.rig.camera);
        cssCamera = key;
      }
      this.rig.changed = false;
      this.dirty = false;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
