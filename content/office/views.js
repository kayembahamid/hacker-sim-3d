// Two other ways to look at a drill:
//   ?view=both  the other side of the attack stands next to your room, with a
//               running log of what the attacker gets from what you do
//   ?view=2d    no room at all, only the screens
import * as THREE from 'three';
import { loadBakedRoom } from '../../engine/core/bakedRoom.js';
import { bus } from '../../engine/core/bus.js';
import { el } from '../../engine/core/dom.js';
import { icon } from '../../engine/ui/icons.js';

export const VIEWS = [
  { id: '3d', name: '3D room' },
  { id: 'both', name: 'Both sides of the attack' },
  { id: '2d', name: '2D screens only' }
];

export const viewFrom = (search) => {
  const v = new URLSearchParams(search).get('view');
  return VIEWS.some((x) => x.id === v) ? v : '3d';
};

// Stand the testing room beside (or, on a tall screen, below) the player's.
async function addOtherSide(engine) {
  const other = await loadBakedRoom(`${import.meta.env.BASE_URL}assets/room/attacker.glb`, { renderer: engine.webgl });
  const mine = engine.room.bounds;
  const size = mine.getSize(new THREE.Vector3());
  const tall = window.innerHeight > window.innerWidth;
  // Across the screen is +x -z for the overview camera.
  const gap = (size.x + size.z) * 0.74;
  const shift = tall ? new THREE.Vector3(0, -(size.y + 3.4), 0) : new THREE.Vector3(gap * 0.72, 0, -gap * 0.69);
  other.root.position.add(shift);
  for (const mesh of other.screens.values()) {
    mesh.visible = true;
    mesh.material = new THREE.MeshBasicMaterial({ color: 0x1d6b4a, toneMapped: false });
  }
  engine.tilt.add(other.root);
  engine.room.materials.push(...other.materials);
  engine.room.bounds.union(other.bounds.clone().translate(shift));
}

function attackerLog(parent) {
  const list = el('ol', { 'aria-live': 'polite' });
  const box = el('aside', { class: 'other-side', 'aria-label': 'The other side of the attack' }, [
    el('p', { class: 'os-title', text: 'Their screen' }), list
  ]);
  parent.append(box);
  const add = (text, tone = '') => {
    list.append(el('li', { class: tone, text }));
    while (list.children.length > 5) list.firstChild.remove();
  };
  bus.on('run:start', () => { list.textContent = ''; add('$ waiting for the target'); });
  bus.on('beat', ({ text, tone }) => {
    if (tone === 'title') add(`$ new attempt: ${text}`);
    else if (tone === 'good') add(`blocked. target: ${text}`, 'is-blocked');
    else if (tone === 'bad') add(`we are in. target: ${text}`, 'is-in');
  });
}

export function installView(engine, view) {
  if (view === 'both') engine.extras.extendRoom = addOtherSide;
  if (view === '2d') engine.flat = true;
}

// Called once the screens and objects exist.
export function mountView(engine, view) {
  if (view === '3d') return;
  attackerLog(engine.shell.stage);
  if (view === '2d') mountLauncher(engine);
}

// The 2D way to everything in the room. Also called if 3D stops mid drill.
export function mountLauncher(engine) {
  engine.shell.setFlat();
  const bar = el('nav', { class: 'flat-launch', 'aria-label': 'Screens and objects' },
    [...engine.interaction.objects.values()].map((o) => el('button', {
      type: 'button', hidden: o.available === false, dataset: { flatObject: o.id }, onclick: () => { engine.backToRoom(); engine.interaction.activate(o.id); }
    }, [icon(o.icon), el('span', { text: o.label })])));
  engine.shell.stage.append(bar);
  bus.on('interaction:availability', ({ id, available }) => {
    const button = [...bar.querySelectorAll('button')].find((b) => b.dataset.flatObject === id);
    if (button) button.hidden = available === false;
  });
}
