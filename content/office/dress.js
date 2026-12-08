// What changes about the player and their devices when the drill moves out of
// the office. Returns the computer's profile; the product is edited in place
// before the engine reads it.

const closeUp = (title, body, event, choices) => ({ title, body, event, ...(choices ? { choices } : {}) });

// Close ups of the things in the other rooms. A drill can override any of them.
const CARDS = {
  notebook: closeUp('Your notebook', ['Numbers you wrote down yourself, from sources you trusted at the time: the IT service desk on 4040, security on 4999.', 'A number you already had is worth more than any number in a message that just arrived.'], 'notebook:read'),
  usb: closeUp('A USB stick that is not yours', ['No owner, a label chosen to make you curious. Found sticks are bait.'], 'usb:examined', [
    { id: 'hand', label: 'Hand it to IT without plugging it in', primary: true, emit: 'usb:handedIn' },
    { id: 'plug', label: 'Plug it in to see whose it is', emit: 'usb:plugged' }
  ]),
  badge: closeUp('A badge and lanyard', ['A name, an employer and often a department, worn face out on the way home. Tuck it away when you leave the building.'], 'badge:checked'),
  whiteboard: closeUp('The board on the wall', ['Anything written here can be read, and photographed, by anyone who walks past.'], 'whiteboard:read'),
  drawer: closeUp('The paper file', ['Names and details on paper are still personal data. Close it when you step away.'], 'drawer:opened'),
  intercom: closeUp('The door intercom', ['A small screen, a camera on the door, and a button that unlocks it.', 'Nobody is there right now.'], 'intercom:checked')
};

const TESTER_CARDS = {
  drawer: closeUp('Authorisation to test: Brindle & Co', [
    'Signed by Priya Nandan, Head of IT, and by your own lead. Window: today 18:00 to 23:00.',
    'In scope: 192.0.2.10 (customer portal), 192.0.2.20 (file server), 192.0.2.30 (build server), and the brindle-co.test names that point at them.',
    'Out of scope: everything else, including anything hosted by another company. No denial of service. No reading or copying personal data. Ask before leaving anything behind.',
    'Emergency contact: Priya, extension 4040.'
  ], 'drawer:opened', [{ id: 'read', label: 'I have read the scope', primary: true, emit: 'scope:read' }]),
  whiteboard: closeUp('The engagement board', ['1 Reconnaissance, 2 Enumeration, 3 Exploitation, 4 Post-exploitation, 5 Lateral movement, 6 Persistence and clean up.', 'Under every line, in red: is it in scope, and did you write it down?'], 'whiteboard:read'),
  printer: closeUp('The lab rack', ['Your own practice machines, patched into nothing outside this room. Try a technique here before you try it on a client.'], 'printer:checked'),
  notebook: closeUp('Your engagement notes', ['Time, command, target, result. If it is not written down you cannot report it, and you cannot clean it up.'], 'notebook:read')
};

const TESTER = {
  apps: ['terminal', 'mail', 'browser', 'files', 'notes'],
  mail: 'noor.aziz@northlight-testing.test',
  bookmarks: [],
  notes: [{ title: 'Brindle & Co', lines: ['Read the authorisation letter before anything', 'Stay on the three listed hosts', 'Write down every change you make'], sign: 'Noor' }]
};

function dressTester(product) {
  const base = product.initialWorld;
  product.player = { name: 'Noor Aziz', initial: 'N', role: 'Junior penetration tester', bio: 'Junior penetration tester at Northlight Testing. You have a signed letter, an evening, and one client to keep safe.' };
  product.persona = { username: 'noor.aziz', email: TESTER.mail };
  product.desktop = { startLabel: 'Noor Aziz', date: product.desktop.date, wallpaperText: 'NORTHLIGHT', user: { name: 'Noor Aziz', account: 'noor@testbox' } };
  product.phone = { ...product.phone, widget: 'Test window closes 23:00', contacts: [{ id: 'priya', name: 'Priya Nandan (client)', number: '+44 7700 900404', note: 'Emergency contact' }] };
  product.deskphone = { extension: '2210', directory: [{ number: '4040', name: 'Priya Nandan', note: 'Brindle & Co, emergency contact' }], lines: { 4040: { name: 'Priya Nandan', genuine: true, voice: { gender: 'female', tone: 'calm' }, script: [{ say: 'Priya. If it is urgent, tell me what you found and which machine. Otherwise put it in an email.', end: true }] } } };
  product.clock = { start: 18 * 60, end: 23 * 60 };
  Object.assign(product, {
    episodeLabel: 'Hacker’s Methodology', debriefKicker: 'Hacker’s Methodology', debriefTitle: 'Your test, replayed',
    feedTitle: 'Your test so far', timelineTitle: 'Timeline of the test', newRunLabel: 'New test',
    // The office's links and its other attacks belong to the night shift.
    links: {}, workplaceActions: null, workplaceFallback: null
  });
  product.fictionNote = 'Brindle & Co, Northlight Testing and every person, address and machine here are made up. The terminal is a script: it runs nothing and reaches no network. Test only what you have written permission to test.';
  product.initialWorld = (w) => {
    base(w);
    w.desktop.files = [];
    w.phone.chats = [];
    w.phone.codes = [];
    w.phone.bank = {};
  };
}

export function dressProduct(product, room) {
  if (room.id === 'office') return {};
  product.loadingText = `Setting up: ${room.name.toLowerCase()}`;
  product.objectCards = { ...CARDS };
  if (room.id !== 'attacker') return {};
  product.objectCards = TESTER_CARDS;
  dressTester(product);
  return TESTER;
}
