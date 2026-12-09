// A clean picture of each place for the Labs site, taken inside the game: the room at
// its overview pose with the interface hidden. Needs the built sim served on 4174
// (npx vite build && npx vite preview --port 4174).
//   node dev/labs-room-shots.mjs <outdir>
// then, in the labs repo: node tools/import-pictures.mjs <outdir> <story outdir>
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
const base = 'http://127.0.0.1:4174/sim/';
const browser = await chromium.launch({ executablePath: new URL('./chrome-native.sh', import.meta.url).pathname, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=metal'] });
const pageMain = await browser.newPage({ viewport: { width: 1940, height: 1200 } });
const page0 = pageMain;
const wide = await browser.newPage({ viewport: { width: 1940, height: 1200 } });
await wide.addInitScript(() => { localStorage.setItem('hackersnotes3d.guide', 'false'); });
await pageMain.addInitScript(() => { localStorage.setItem('hackersnotes3d.guide', 'false'); });
const places = ['office', 'home', 'cafe', 'reception', 'meeting', 'airport', 'shop', 'clinic', 'hotel', 'living', 'booth', 'electronics', 'ops', 'field', 'classroom', 'water', 'tenant', 'branch', 'attacker', 'both'];
for (const id of places) {
  const page = id === 'both' ? wide : pageMain;
  const q = id === 'attacker' ? 'scenario=pt-recon' : id === 'both' ? 'scenario=chatbot-data-leak&view=both' : `scenario=chatbot-data-leak&room=${id}`;
  await page.goto(`${base}?${q}`);
  await page.waitForSelector('.st-card');
  await page.click('.st-go .btn-ghost');
  await page.waitForFunction(() => window.sim && sim.runner && sim.runner.active);
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '.side{display:none!important} main.stage > :not(.stage-layers){display:none!important} .other-side,.flat-launch,.hotspot,[class*=hotspot]{display:none!important}' });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(1400);
  let png = await page.locator('main.stage').screenshot();
  await sharp(png).resize(1200, 900).webp({ quality: 80 }).toFile(`${out}/${id}.webp`);
  await sharp(png).resize(320, 240).webp({ quality: 82 }).toFile(`${out}/${id}-sm.webp`);
  console.log(id, fs.statSync(`${out}/${id}.webp`).size);
}
await browser.close();
