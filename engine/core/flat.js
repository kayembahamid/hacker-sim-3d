import { bus } from './bus.js';
import { el } from './dom.js';

// A phone keeps its shape while its buttons stay big enough to press. Below
// that (a phone held sideways, a very small phone) it is drawn at this scale
// and given whatever room there is, and its pages scroll inside it.
export const MIN_SCALE = 0.72;
const WIDEST = 640;
export function reflowed(box, pxWidth) {
  const k = Math.max(MIN_SCALE, Math.min(1, box.w / pxWidth, box.h / 480));
  return { k, width: Math.min(box.w / k, box.h / k < 560 ? WIDEST : pxWidth), height: box.h / k };
}

// A DOM-only screen: same OS-facing interface, no WebGL or model geometry.
const HEIGHT = { computer: 724, second: 724, phone: 849, deskphone: 343 };
export class FlatScreen {
  constructor({ id, pxWidth }) {
    this.id = id;
    this.pxWidth = pxWidth;
    this.pxHeight = HEIGHT[id] || Math.round(pxWidth * 0.5625);
    this.root = el('div', { class: `screen3d screen3d-${id}`, dataset: { screen: id }, hidden: true });
    this.focused = false;
    this.k = 1;
  }
  setInteractive(on) {
    this.root.classList.toggle('is-live', !!on);
    this.root.hidden = !on;
  }
  fullscreen(layer, box, { stretch = false, reflow = false } = {}) {
    if (this.root.parentNode !== layer) layer.append(this.root);
    this.focused = true;
    this.mode = 'fullscreen';
    this.root.classList.add('is-focused');
    this.root.classList.toggle('is-compact', stretch);
    this.k = stretch ? 1 : Math.min(box.w / this.pxWidth, box.h / this.pxHeight);
    let width = stretch ? box.w : this.pxWidth;
    let height = stretch ? box.h : this.pxHeight;
    if (reflow && this.k < MIN_SCALE) ({ k: this.k, width, height } = reflowed(box, this.pxWidth));
    Object.assign(this.root.style, {
      position: 'absolute', width: `${width}px`, height: `${height}px`,
      left: `${box.x + (box.w - width * this.k) / 2}px`,
      top: `${box.y + (box.h - height * this.k) / 2}px`,
      transformOrigin: '0 0', transform: `scale(${this.k})`
    });
  }
  blur() {
    this.root.hidden = true;
    this.root.classList.remove('is-focused', 'is-compact');
    this.focused = false;
    this.mode = null;
  }
}

// Keep the scenario and coach event interfaces, but make all moves instant.
export class FlatRig {
  constructor() { this.poses = new Set(['overview']); this.currentPose = 'overview'; this.flight = null; }
  registerPose(id) { this.poses.add(id); }
  hasPose(id) { return this.poses.has(id); }
  isOverview() { return this.currentPose === 'overview'; }
  flyTo(id) {
    if (!this.hasPose(id)) return Promise.resolve(false);
    this.currentPose = id;
    bus.emit('camera:flightStart', { pose: id });
    bus.emit('camera:flightEnd', { pose: id });
    return Promise.resolve(true);
  }
  toOverview() { return this.flyTo('overview'); }
}

export class FlatInteraction {
  constructor({ rig, container }) { this.rig = rig; this.container = container; this.objects = new Map(); }
  register(def) { this.objects.set(def.id, def); bus.emit('interaction:registered', { id: def.id, label: def.label }); }
  get(id) { return this.objects.get(id); }
  list() { return [...this.objects.values()].filter((o) => o.available !== false); }
  setEnabled() {}
  setAvailable(id, available) {
    const def = this.get(id);
    if (!def) return;
    def.available = available;
    bus.emit('interaction:availability', { id, available });
  }
  highlight(id) {
    for (const button of this.container.querySelectorAll('[data-flat-object]')) {
      button.classList.toggle('is-highlighted', button.dataset.flatObject === id);
    }
  }
  activate(id, { fly = true } = {}) {
    const def = this.get(id);
    if (!def || def.available === false) return;
    this.highlight(null);
    bus.emit('object:activated', { id, label: def.label });
    if (def.onActivate) def.onActivate(def);
    if (fly && this.rig.hasPose(id)) this.rig.flyTo(id).then(() => bus.emit('object:focused', { id, label: def.label }));
  }
}

export class FlatHotspots {
  constructor(container) { this.container = container; }
  button(id) { return [...this.container.querySelectorAll('[data-flat-object]')].find((b) => b.dataset.flatObject === id); }
  show(id) { this.button(id)?.classList.add('is-hotspot'); }
  hide(id) { this.button(id)?.classList.remove('is-hotspot'); }
  clear() { this.container.querySelectorAll('.is-hotspot').forEach((b) => b.classList.remove('is-hotspot')); }
}
