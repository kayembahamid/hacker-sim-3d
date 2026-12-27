// Self hosted fonts, the same families as hacker.hamcodes.com. Nothing is
// fetched from a font service: the sim makes no third party requests.
import '@fontsource/chakra-petch/500.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';

import './styles/theme-hacker.css';
import './styles/engine.css';
import './styles/os.css';
import './content/office/office.css';
import './styles/compact.css';

import { Engine } from './engine/app.js';
import { product } from './content/office/product.js';
import { chooseRoom } from './content/office/rooms.js';
import { dressProduct } from './content/office/dress.js';
import { VIEWS, viewFrom, installView, mountView, mountLauncher } from './content/office/views.js';
import { sites } from './content/office/sites/index.js';
import { ALL_SCENARIOS } from './content/office/scenarios/index.js';
import { phoneApps, desktopApps } from './content/office/apps.js';
import { installOffice, officeTrace } from './content/office/actions.js';
import { isEmbedded, prepareEmbedded, connectEmbedded } from './content/office/embed.js';

// The office's own timeline labels, read by the scenario runner.
product.trace = officeTrace;

// Which place this link plays in, and how it is shown.
const { room, options } = chooseRoom(window.location.search, ALL_SCENARIOS);
const view = viewFrom(window.location.search);
const profile = dressProduct(product, room);
product.placePicker = {
  room: room.id, rooms: options.map(({ id, name }) => ({ id, name })),
  view, views: VIEWS
};

const embedded = isEmbedded();
if (embedded) prepareEmbedded(product);

const engine = new Engine({
  root: document.getElementById('app'),
  product, room: room.config, sites, scenarios: ALL_SCENARIOS, phoneApps,
  desktopApps: (ctx) => desktopApps(ctx, profile),
  extras: { mountScreens: installOffice, afterObjects: (e) => mountView(e, e.flat ? '2d' : view), onFlat: mountLauncher }
});
installView(engine, view);
if (embedded) connectEmbedded(engine);
// Handy in the console and in the Playwright tests.
window.sim = engine;
engine.boot().catch((err) => {
  // A failure even before the loading screen must not leave an empty page.
  console.error(err);
  const root = document.getElementById('app');
  const alert = document.createElement('p');
  alert.setAttribute('role', 'alert');
  alert.className = 'boot-failed';
  alert.textContent = 'The exercise could not start. ';
  const link = document.createElement('a');
  const url = new URL(window.location.href);
  url.searchParams.set('view', '2d');
  link.href = url.href;
  link.textContent = 'Continue in 2D';
  alert.append(link);
  root.replaceChildren(alert);
});
