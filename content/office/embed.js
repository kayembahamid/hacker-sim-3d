import { bus } from '../../engine/core/bus.js';
import { resultFor } from './exportResult.js';

// Playing a drill inside a course page (?embed=1). The course page is told
// when a drill is ready and when it is finished, and gets the same learning
// record a participant can download from the debrief.
//
// The rule that nothing leaves the browser still holds: the message goes only
// to the page that holds this frame, and only when that page is on the same
// site. A page anywhere else gets nothing, and a drill opened on its own never
// sends a message.
export function isEmbedded(win = window) {
  return new URLSearchParams(win.location.search).get('embed') === '1' && win.parent !== win;
}

export function prepareEmbedded(product) {
  product.home = null;          // leaving is the course page's job
  product.links = {};
  product.feedback = false;
  product.onContinue = () => send('continue');
}

function send(type, extra = {}) {
  window.parent.postMessage({ source: 'hamcodes-sim', version: 1, type, ...extra }, window.location.origin);
}

export function connectEmbedded(engine) {
  bus.on('engine:ready', () => send('ready', { view: engine.flat ? '2d' : '3d' }));
  bus.on('engine:error', () => send('error'));
  bus.on('debrief:shown', () => send('result', { view: engine.flat ? '2d' : '3d', result: resultFor(engine) }));
}
