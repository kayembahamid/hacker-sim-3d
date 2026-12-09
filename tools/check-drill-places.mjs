// Checks that every drill the Labs site puts in a place can really be played
// there: the place exists and has every object the drill touches.
//   node tools/check-drill-places.mjs [path to labs/build/drill-places.mjs]
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ROOMS, fits } from '../content/office/rooms.js';

const file = process.argv[2] || new URL('../../labs/build/drill-places.mjs', import.meta.url).pathname;
const { drillPlace } = await import(pathToFileURL(file).href);
const data = await import(pathToFileURL(file.replace('drill-places.mjs', 'data.mjs')).href);
const dir = new URL('../content/office/scenarios/', import.meta.url).pathname;
const scenarios = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(dir + f)));
let bad = 0;
for (const [slug, id] of Object.entries(drillPlace)) {
  const sim = data.simMap[slug] || slug;
  const s = scenarios.find((x) => x.id === sim);
  const r = ROOMS.find((x) => x.id === id);
  if (!s) { console.log(`no scenario for ${slug} (${sim})`); bad++; } else if (!r) { console.log(`no room ${id} for ${slug}`); bad++; } else if (!fits(r, s)) { console.log(`${slug} cannot be played in ${id}`); bad++; }
}
console.log(`${Object.keys(drillPlace).length} placements, ${bad} problems`);
process.exit(bad ? 1 : 0);
