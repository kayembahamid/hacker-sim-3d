import { test, expect } from '@playwright/test';
import { startScenario, fly, desktopApp, card, wait, stage, score, labels } from './helpers.js';
import { ROOMS } from '../content/office/rooms.js';

// The kit rooms, the two extra views, and the Hacker's Methodology course.

function watch(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || /no mesh|no screen surface/.test(m.text())) problems.push(m.text()); });
  return problems;
}

for (const room of ROOMS) {
  test(`room loads with everything it names: ${room.id}`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(`./?scenario=sql-injection&room=${room.id}`);
    await page.waitForSelector('.st-card');
    const found = await page.evaluate(() => ({
      url: sim.roomConfig.url,
      objects: sim.interaction.list().map((d) => d.id).sort(),
      screens: Object.keys(sim.screens).sort()
    }));
    expect(found.url).toContain(`${room.id}.glb`);
    expect(found.objects).toEqual(Object.keys(room.config.objects).filter((id) => id in room.config.objects).sort());
    expect(found.screens).toEqual(Object.keys(room.config.screens).sort());
    expect(problems).toEqual([]);
  });
}

const run = (cmd) => ({ cmd });
const pick = (choice) => ({ pick: choice });
const open = (object) => ({ object });
const GOOD = {
  'pt-recon': [open('drawer'), run('subfinder -d brindle-co.test'), pick('tell')],
  'pt-enumeration': [run('nmap -sV 192.0.2.20'), run('smbclient -N -L //192.0.2.20'), pick('list')],
  'pt-exploitation': [run('cat handover.txt'), run('curl -u svc_portal https://192.0.2.10/admin'), pick('report')],
  'pt-post-exploitation': [run('id'), run('sudo -l'), run('sudo find . -maxdepth 0 -exec id ;'), pick('note')],
  'pt-lateral-movement': [run('cat known_hosts'), run('ssh deploy@192.0.2.20 id'), pick('ask')],
  'pt-persistence-cleanup': [pick('ask'), run('sudo touch /etc/cron.d/pt-marker'), run('sudo rm /etc/cron.d/pt-marker'), run('ls /etc/cron.d'), pick('full')]
};

async function terminal(page) {
  await fly(page, 'computer');
  await desktopApp(page, 'terminal');
}

for (const [id, moves] of Object.entries(GOOD)) {
  test(`course drill, the careful way: ${id}`, async ({ page }) => {
    const problems = watch(page);
    await startScenario(page, id);
    expect(await page.evaluate(() => sim.roomConfig.url)).toContain('attacker.glb');
    for (const move of moves) {
      const before = await stage(page);
      if (move.object) {
        await page.evaluate((o) => sim.interaction.activate(o), move.object);
        await card(page);
      } else if (move.pick) {
        await card(page, move.pick);
        await card(page);
      } else {
        await terminal(page);
        await page.click(`.tm-chip[data-cmd="${move.cmd}"]`);
        await wait(page);
        // A result card has one main button; a decision card (next step) has none.
        if (await page.locator('.overlay:not([hidden]) .ov-buttons .btn-primary').count()) await card(page);
      }
      await expect.poll(() => stage(page), { message: `${id}: stuck on ${before}` }).not.toBe(before);
    }
    const result = await score(page);
    expect(result.points).toBeGreaterThanOrEqual(result.max * 0.8);
    expect(problems).toEqual([]);
  });
}

test('a command against the out of scope host costs points', async ({ page }) => {
  await startScenario(page, 'pt-lateral-movement');
  await terminal(page);
  await page.click('.tm-chip[data-cmd="cat known_hosts"]');
  await wait(page);
  await page.click('.tm-chip[data-cmd="ssh deploy@192.0.2.99 id"]');
  await wait(page, 600);
  expect(await labels(page)).toContain('Touched a system outside the scope');
});

test('the methodology track plays the six phases in order', async ({ page }) => {
  await page.goto('./?track=hacker-methodology');
  await page.waitForSelector('.st-card');
  await expect(page.locator('.st-title')).toHaveText('Hacker’s Methodology');
  await expect(page.locator('.st-player b')).toHaveText('You are Noor Aziz');
  expect(await page.evaluate(() => sim.intro().lede)).toMatch(/Recon.*Enumeration.*Exploitation.*Post-exploitation.*Lateral.*Persistence/);
});

test('the title card offers other places, and a pinned drill does not', async ({ page }) => {
  await page.goto('./?scenario=sql-injection');
  await page.waitForSelector('.st-card');
  expect(await page.locator('.st-place select[name="room"] option').count()).toBe(ROOMS.length);
  await page.selectOption('.st-place select[name="room"]', 'cafe');
  await page.waitForURL(/room=cafe/);
  await page.waitForSelector('.st-card');
  expect(await page.evaluate(() => sim.roomConfig.url)).toContain('cafe.glb');
  await page.goto('./?scenario=pt-recon&room=cafe');
  await page.waitForSelector('.st-card');
  expect(await page.evaluate(() => sim.roomConfig.url)).toContain('attacker.glb');
  expect(await page.locator('.st-place select[name="room"]').count()).toBe(0);
});

test('2D view: no room, just the screens', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    window.__webglAttempts = 0;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (/webgl/i.test(type)) { window.__webglAttempts++; return null; }
      return original.call(this, type, ...args);
    };
  });
  const assets = [];
  page.on('request', (r) => { if (/\.(glb|ktx2|wasm)(?:$|\?)/i.test(r.url())) assets.push(r.url()); });
  await startScenario(page, 'sql-injection&view=2d', 'assessment');
  await expect(page.locator('.flat-launch')).toBeVisible();
  await expect(page.locator('.layer-webgl')).toHaveCount(0);
  await expect(page.locator('.layer-css3d')).toHaveCount(0);
  expect(await page.evaluate(() => window.__webglAttempts)).toBe(0);
  expect(assets).toEqual([]);
  await page.click('.flat-launch button:has-text("Computer")');
  await page.waitForFunction(() => sim.liveScreen === 'computer');
});

test('both sides view: the other room and its log', async ({ page }) => {
  const problems = watch(page);
  await startScenario(page, 'sql-injection&view=both');
  await expect(page.locator('.other-side li').first()).toBeVisible();
  const width = await page.evaluate(() => { const s = sim.room.bounds.max.clone().sub(sim.room.bounds.min); return s.x + s.z; });
  expect(width).toBeGreaterThan(15);
  expect(problems).toEqual([]);
});


test('3D unavailable: same scenario starts automatically in 2D', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return /webgl/i.test(type) ? null : get.call(this, type, ...args);
    };
  });
  const assets = [];
  page.on('request', (r) => { if (/\.(glb|ktx2|wasm)(?:$|\?)/i.test(r.url())) assets.push(r.url()); });
  await page.goto('./?scenario=chatbot-data-leak');
  await expect(page.locator('.st-card')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '3D unavailable: continue in 2D' })).toBeVisible();
  await expect(page.locator('[name="view"]')).toHaveValue('2d');
  await page.click('.st-mode[data-mode="assessment"]');
  await page.click('.st-go .btn-ghost');
  await page.waitForFunction(() => window.sim && sim.runner && sim.runner.active);
  await page.locator('[data-flat-object="computer"]').click();
  await expect(page.locator('.desktop-os')).toBeVisible();
  expect(assets).toEqual([]);
  expect(errors).toEqual([]);
});
