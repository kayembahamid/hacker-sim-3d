// Plays drills by following only the guide, and keeps two pictures of the stage for
// the Labs drill pages: moment.png (the first device in use) and result.png (the last
// card before the debrief). Needs the built sim served on 4174.
//   node dev/labs-story-shots.mjs <outdir> <sim scenario id>:<room> [...]
import fs from 'node:fs';
import { chromium } from '@playwright/test';
const out = process.argv[2];
const jobs = process.argv.slice(3).map((s) => s.split(':'));
const base = process.env.BASE || 'http://127.0.0.1:4174/sim/';
const browser = await chromium.launch({ executablePath: new URL('./chrome-native.sh', import.meta.url).pathname, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=metal'] });

for (const [id, room] of jobs) {
  const dir = `${out}/${id}`;
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => { localStorage.setItem('hackersnotes3d.guide', 'true'); });
  const stage = page.locator('main.stage');
  const log = [];
  try {
    await page.goto(`${base}?scenario=${id}${room && room !== 'office' ? `&room=${room}` : ''}`);
    await page.waitForSelector('.st-card');
    await page.click('.st-go .btn-ghost');
    await page.waitForFunction(() => window.sim && sim.runner && sim.runner.active);
    await page.waitForTimeout(900);
    let deviceFrames = 0, moment = false, result = false, done = false;
    for (let i = 0; i < 70 && !done; i++) {
      await page.waitForTimeout(1100);
      const s = await page.evaluate(() => ({
        live: sim.liveScreen || null,
        card: !!document.querySelector('.overlay:not([hidden]) .ov-buttons button'),
        next: !!document.querySelector('.next-step:not([hidden])'),
        mark: !!document.querySelector('.coach-mark'),
        debrief: !!document.querySelector('.screen-root.is-debrief:not([hidden])')
      }));
      log.push(`${i} ${JSON.stringify(s)}`);
      if (s.debrief) { done = true; break; }
      if (s.live && !s.card && !moment) {
        deviceFrames++;
        if (deviceFrames === 2) { await stage.screenshot({ path: `${dir}/moment.png` }); moment = true; }
      }
      if (s.card || s.next) { await stage.screenshot({ path: `${dir}/result.png` }); result = true; }
      if (s.card) {
        const pick = (await page.$('.overlay .coach-mark')) ? '.overlay .coach-mark' : (await page.$('.ov-buttons .btn-primary')) ? '.ov-buttons .btn-primary' : '.ov-buttons button';
        await page.click(pick); continue;
      }
      if (s.next) { await page.click('.next-step'); continue; }
      if (s.mark) { await page.locator('.coach-mark').first().click({ force: true }).catch(() => {}); continue; }
    }
    if (!moment) await stage.screenshot({ path: `${dir}/moment.png` });
    console.log(id, room, done ? 'debrief' : 'NO DEBRIEF', moment ? '' : '(moment fallback)', result ? '' : '(no result)');
  } catch (e) { console.log(id, 'ERROR', e.message.split('\n')[0]); }
  fs.writeFileSync(`${dir}/log.txt`, log.join('\n'));
  await page.close();
}
await browser.close();
