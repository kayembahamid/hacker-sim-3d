// Every place a drill can be played. The office is the original, hand built
// room; the rest come from the room kit (tools/blender/kit.py) and all have the
// same three working devices, so almost any drill can move between them.
//
// A drill can ask for a place (scenario.room) and can insist on it
// (scenario.pin). Otherwise the player may pick, with ?room=<id> or from the
// title card, among the places that have everything the drill touches.
import { room as office } from './room/index.js';

// Things every room has, so a drill that only uses these can play anywhere.
export const COMMON = ['computer', 'second', 'phone', 'deskphone', 'notebook'];

const SCREENS = {
  computer: { pxWidth: 1280, fit: 0.92, clip: 0.55 },
  phone: { pxWidth: 390, fit: 0.9, clip: 0.3 },
  deskphone: { pxWidth: 320, fit: 0.72, clip: 0.3 }
};

const DEVICES = {
  computer: { label: 'Computer', hint: 'Mail, the browser, the terminal and more.', icon: 'browser' },
  phone: { label: 'Mobile phone', hint: 'Calls, texts, the authenticator, your bank.', icon: 'phone' },
  deskphone: { label: 'Work phone', hint: 'Call back on numbers you already trust.', icon: 'deskphone' },
  notebook: { label: 'Notebook', hint: 'Numbers you checked yourself.', icon: 'note', pose: { dir: [0.08, 1, 0.5], fill: 0.4, clip: 0.4 } }
};

// The extra things a room can have: [label, hint, icon, camera pose].
const FLAT = { dir: [0.18, 1, 0.5], fill: 0.34, clip: 0.4 };
const ON_LEFT_WALL = { dir: [1, 0.08, 0.12], fill: 0.8 };
const ON_BACK_WALL = { dir: [0.12, 0.1, 1], fill: 0.8 };
const extra = (label, hint, icon, pose) => ({ label, hint, icon, pose });

const place = (id, name, { second = false, sky, objects = {}, late = [0.95, 0.96, 0.99], note } = {}) => ({
  id,
  name,
  note,
  config: {
    url: `assets/room/${id}.glb`,
    overview: { dir: [1, 1.02, 1.06], fill: 0.95, fillPortrait: 0.99 },
    lateTint: late,
    sky: sky || { dusk: '#d9825a', zenith: '#18285c', night: '#070d24', skyline: true },
    screens: second ? { ...SCREENS, second: { pxWidth: 1280, fit: 0.9, clip: 0.55 } } : SCREENS,
    objects: { ...DEVICES, ...objects }
  }
});

const DAY = { dusk: '#bfe0f5', zenith: '#5a9bd4', night: '#1b2a52', skyline: true };
const usb = extra('USB stick', 'Not yours.', 'usb', FLAT);
const badge = extra('Badge', 'Your pass.', 'badge', FLAT);
const board = (label, hint, pose = ON_LEFT_WALL) => extra(label, hint, 'whiteboard', pose);
const papers = (label, hint) => extra(label, hint, 'drawer', { dir: [0.15, 1, 0.5], fill: 0.4, clip: 0.4 });

export const ROOMS = [
  { id: 'office', name: 'Office', config: office },
  place('attacker', 'The testing room', {
    second: true,
    objects: {
      drawer: papers('Authorisation letter', 'Signed scope. Read it first.'),
      whiteboard: board('Engagement board', 'The six phases, and where you are.'),
      printer: extra('Lab rack', 'Your own test kit, nobody else’s.', 'inspector', { dir: [0.35, 0.35, 1], fill: 0.7 })
    }
  }),
  place('home', 'Home office', { objects: { badge } }),
  place('cafe', 'Café', { sky: DAY, objects: { usb, whiteboard: board('Menu board', 'The Wi-Fi password is on it.', ON_BACK_WALL) } }),
  place('reception', 'Reception desk', {
    second: true, sky: DAY,
    objects: {
      badge, usb, drawer: papers('Visitor book', 'Who is expected today.'),
      intercom: extra('Door intercom', 'The lobby door.', 'intercom', { dir: [1, 0.12, 0.18], fill: 0.42 })
    }
  }),
  place('meeting', 'Meeting room', { sky: DAY, objects: { whiteboard: board('Whiteboard', 'Left over from the last meeting.', ON_BACK_WALL) } }),
  place('airport', 'Airport gate', { sky: DAY, objects: { usb } }),
  place('shop', 'Shop counter', { sky: DAY, objects: { usb } }),
  place('clinic', 'Clinic front desk', { second: true, sky: DAY, objects: { drawer: papers('Appointment list', 'Names that should not be on show.') } }),
  place('hotel', 'Hotel room', { objects: { usb } }),
  place('living', 'Living room', {}),
  place('booth', 'Trade-show booth', { objects: { usb, badge } }),
  place('electronics', 'Electronics lab', { second: true, sky: DAY, objects: { usb, whiteboard: board('Lab whiteboard', 'Notes anyone walking past can read.', ON_BACK_WALL) } }),
  place('ops', 'Operations room', { second: true, objects: { whiteboard: board('Shift board', 'Who is on, and what is down.'), drawer: papers('Shift log', 'The handover notes.') } }),
  place('field', 'Field post', { objects: { usb, whiteboard: board('Map board', 'Keep it covered.') } }),
  place('classroom', 'College classroom', { sky: DAY, objects: { usb, whiteboard: board('Whiteboard', 'Left up after class.', ON_BACK_WALL) } }),
  place('water', 'Water plant', { second: true, sky: DAY, objects: { usb, badge, drawer: papers('Site log', 'Visitors and changes.') } }),
  place('tenant', 'Tenant-services office', { second: true, sky: DAY, objects: { drawer: papers('Tenancy file', 'Personal details of a tenant.') } }),
  place('branch', 'Lender branch', { second: true, sky: DAY, objects: { usb, drawer: papers('Loan files', 'Applicants’ details, not yours to share.') } })
];

export const roomById = (id) => ROOMS.find((r) => r.id === id);

// Room objects a scenario touches: what it points at, and the object events it
// waits for.
const ALL_OBJECTS = [...new Set(ROOMS.flatMap((r) => Object.keys(r.config.objects)).concat(['second']))];
export function objectsUsed(scenario) {
  const used = new Set();
  (function walk(n) {
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (!n || typeof n !== 'object') return;
    for (const [k, v] of Object.entries(n)) {
      if ((k === 'target' || k === 'object') && ALL_OBJECTS.includes(v)) used.add(v);
      walk(v);
    }
  })(scenario);
  const text = JSON.stringify(scenario);
  for (const o of ALL_OBJECTS) if (text.includes(`"${o}:`)) used.add(o);
  if (/"deskphone[.:]/.test(text)) used.add('deskphone');
  return [...used];
}

// Can this drill be played here? Its own place and the office keep their
// particular props; anywhere else only the common devices carry over.
export function fits(room, scenario) {
  if (scenario.pin) return room.id === scenario.room;
  const used = objectsUsed(scenario);
  if (room.id === 'office' || scenario.room === room.id) return used.every((o) => o === 'second' || o in room.config.objects);
  return used.every((o) => COMMON.includes(o));
}

// The drills a link asks for, in the same order of preference as the engine.
export function linked(search, scenarios) {
  const q = new URLSearchParams(search);
  const byId = (id) => scenarios.find((s) => s.id === id);
  const one = byId(q.get('scenario'));
  if (one) return [one];
  const many = (q.get('scenarios') || '').split(',').map((s) => byId(s.trim())).filter(Boolean);
  if (many.length) return many;
  const track = (q.get('track') || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  const list = track ? scenarios.filter((s) => [].concat(s.track || []).includes(track)) : [];
  return list.length ? list : null;
}

// Which room to load, and which others the title card can offer.
export function chooseRoom(search, scenarios) {
  const list = linked(search, scenarios) || scenarios.filter((s) => s.pool !== false);
  const options = ROOMS.filter((r) => list.every((s) => fits(r, s)));
  const asked = new URLSearchParams(search).get('room');
  const own = list.every((s) => s.room && s.room === list[0].room) ? list[0].room : null;
  const pick = [asked, own, 'office'].map((id) => options.find((r) => r.id === id)).find(Boolean) || options[0] || roomById('office');
  return { room: pick, options };
}
