import { test, expect } from '@playwright/test';
import { startScenario, clearCards, emit, wait } from './helpers.js';

// The simulator on real screen sizes: phones upright and sideways, tablets,
// short laptops, wide screens, and a page zoomed to 200%. On all of them the
// player must be able to start, read the task, press every control, close every
// card and get out, with nothing cut off and nothing on top of anything else.
const SIZES = [
  [320, 568], [360, 740], [390, 844], [425, 900], [640, 900], [768, 1024], [820, 1180],
  [1024, 768], [1280, 800], [1440, 900], [1920, 1080],
  [568, 320], [844, 390], [932, 430],   // phones on their side
  [1280, 620], [1366, 600],             // short laptops
  [640, 400], [720, 450]                // 1280x800 and 1440x900 zoomed to 200%
];
const touchSize = (w, h) => Math.min(w, h) < 500 || w <= 820;

// What a person would see wrong, as sentences.
async function faults(page, { buttons = [], apart = [], scrollOk = '' } = {}) {
  return page.evaluate(({ buttons, apart, scrollOk }) => {
    const out = [];
    const W = innerWidth; const H = innerHeight;
    const shown = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none'; };
    if (document.documentElement.scrollWidth > W) out.push(`the page scrolls sideways: ${document.documentElement.scrollWidth} in ${W}`);
    if (document.documentElement.scrollHeight > H + 1) out.push(`the page scrolls: ${document.documentElement.scrollHeight} in ${H}`);
    for (const sel of buttons) {
      const all = [...document.querySelectorAll(sel)].filter(shown);
      if (!all.length) { out.push(`${sel} is not shown`); continue; }
      for (const e of all) {
        const r = e.getBoundingClientRect(); const name = `${sel} "${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24)}"`;
        if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) out.push(`${name} runs off the screen: ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
        else {
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (!top || !(e.contains(top) || top.contains(e))) out.push(`${name} is covered by ${top && (top.className || top.tagName)}`);
        }
        if (r.width < 43.5 || r.height < 43.5) out.push(`${name} is small: ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    }
    const boxes = apart.flatMap((sel) => [...document.querySelectorAll(sel)].filter(shown).map((e) => [sel, e.getBoundingClientRect()]));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const [a, ra] = boxes[i]; const [b, rb] = boxes[j];
      const x = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left); const y = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (a !== b && x > 2 && y > 2) out.push(`${a} and ${b} overlap by ${Math.round(x)}x${Math.round(y)}`);
    }
    return out;
  }, { buttons, apart, scrollOk });
}

async function open(browser, [width, height], { view = '2d', touch = touchSize(width, height), extra = '' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:5174/sim/?scenario=vendor-bank-change&seed=amber-onyx-42${view === '2d' ? '&view=2d' : ''}${extra}`);
  await page.waitForSelector('.st-card');
  return { context, page, errors };
}

const TOOLS = '.stage-top .tool:not(.story-open)';

test('every size: start, the list of screens, a device, a card and the end', async ({ browser }) => {
  test.setTimeout(600_000);
  const found = [];
  for (const size of SIZES) {
    const { context, page, errors } = await open(browser, size);
    const say = async (moment, opts) => found.push(...(await faults(page, opts)).map((f) => `${size.join('x')} ${moment}: ${f}`));
    await wait(page, 500);
    await say('start', { buttons: ['.st-go .btn'] });
    await page.click('.st-go .btn-ghost');
    await page.waitForFunction(() => sim.runner && sim.runner.active);
    await wait(page, 900);
    await page.evaluate(() => { sim.pointer.cancelIdle(); sim.backToRoom(); sim.pointer.cancelIdle(); });
    await wait(page, 700);
    await say('screens', { buttons: [TOOLS, '.coach-x', '.coach-go'], apart: ['.stage-top', '.coach', '.flat-launch', '.room-banner'] });

    for (const id of ['computer', 'phone', 'deskphone']) {
      await page.evaluate((x) => { sim.backToRoom(); sim.interaction.activate(x); sim.pointer.cancelIdle(); }, id);
      await wait(page, 700);
      await say(id, { buttons: [TOOLS, '.back-btn'], apart: ['.stage-top', '.stage-bottom > .back-btn', `.screen3d-${id}`] });
      if (id === 'phone') {
        const keys = await page.evaluate(() => {
          const phone = document.querySelector('.screen3d-phone').getBoundingClientRect();
          return [...document.querySelectorAll('.ph-key')].filter((k) => { const r = k.getBoundingClientRect(); return r.top < phone.top || r.bottom > phone.bottom + 1 || r.width < 40; }).map((k) => k.textContent);
        });
        if (keys.length) found.push(`${size.join('x')} phone: keys cut off or small: ${keys}`);
      }
    }
    await page.evaluate(() => sim.bus.emit('erp:changeApproved', { id: 'FS-4471', genuine: false }));
    await wait(page, 700);
    await say('card', { buttons: ['.ov-buttons button'] });
    await clearCards(page);
    await context.close();
    if (errors.length) found.push(`${size.join('x')}: ${errors}`);
  }
  expect(found).toEqual([]);
});

test('every size in 3D: the room and the guide share the screen', async ({ browser }) => {
  test.setTimeout(600_000);
  const found = [];
  for (const size of [[320, 568], [390, 844], [820, 1180], [844, 390], [640, 400], [1024, 768], [1280, 620], [1440, 900], [1920, 1080]]) {
    const { context, page, errors } = await open(browser, size, { view: '3d' });
    await page.click('.st-go .btn-ghost');
    await page.waitForFunction(() => sim.runner && sim.runner.active);
    await wait(page, 1200);
    await page.evaluate(() => { sim.pointer.cancelIdle(); if (!sim.rig.isOverview()) sim.backToRoom(); sim.pointer.cancelIdle(); });
    await page.waitForFunction(() => sim.rig.isOverview() && !sim.rig.flight);
    await wait(page, 600);
    found.push(...(await faults(page, { buttons: [TOOLS, '.coach-x', '.coach-go'], apart: ['.stage-top', '.coach', '.hs-label'] })).map((f) => `${size.join('x')}: ${f}`));
    if (errors.length) found.push(`${size.join('x')}: ${errors}`);
    await context.close();
  }
  expect(found).toEqual([]);
});

test('text twice as long still fits, with the task and the buttons in reach', async ({ browser }) => {
  for (const size of [[320, 568], [390, 844], [844, 390], [1280, 620]]) {
    const { context, page } = await open(browser, size);
    await page.click('.st-go .btn-ghost');
    await page.waitForFunction(() => sim.runner && sim.runner.active);
    await wait(page, 800);
    await page.evaluate(() => {
      sim.pointer.cancelIdle(); sim.backToRoom(); sim.pointer.cancelIdle();
      for (const sel of ['.coach-text', '.coach-obj', '.coach-go > span:last-child', '.so-text']) for (const e of document.querySelectorAll(sel)) e.textContent = `${e.textContent} ${e.textContent}`;
    });
    await wait(page, 500);
    expect(await faults(page, { buttons: ['.coach-x', '.coach-go'], apart: ['.stage-top', '.coach'] }), size.join('x')).toEqual([]);
    await context.close();
  }
});

test('the task is on screen while a device is open, and opens in full', async ({ browser }) => {
  const { context, page } = await open(browser, [320, 568]);
  await page.tap('.st-go .btn-ghost');
  await page.waitForFunction(() => sim.runner && sim.runner.active);
  await page.evaluate(() => { sim.interaction.activate('computer'); sim.pointer.cancelIdle(); });
  await wait(page, 3500);
  const task = page.locator('.task-now');
  await expect(task).toBeVisible();
  await expect(task).toContainText('bank detail change');
  await task.tap();
  await expect(task).toHaveAttribute('aria-expanded', 'true');
  await wait(page, 300);   // the device moves down to make room
  expect(await faults(page, { apart: ['.stage-top', '.screen3d-computer'] })).toEqual([]);
  await context.close();
});

test('behind a card nothing can be reached, and focus comes back', async ({ page }) => {
  await startScenario(page, 'vendor-bank-change&view=2d', 'training', { autoNext: false });
  await wait(page, 600);
  await page.evaluate(() => { sim.pointer.cancelIdle(); sim.backToRoom(); sim.pointer.cancelIdle(); });
  const menu = page.getByRole('button', { name: 'Game menu' });
  await menu.focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('.menu-overlay');
  await expect(dialog).toBeVisible();
  await expect(page.locator('.side')).toHaveAttribute('inert', '');
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press(i % 3 ? 'Tab' : 'Shift+Tab');
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('.menu-overlay'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(menu).toBeFocused();
  await expect(page.locator('.side')).not.toHaveAttribute('inert', '');
});

test('a tool shown as an icon keeps its name', async ({ browser }) => {
  const { context, page } = await open(browser, [390, 844]);
  await page.tap('.st-go .btn-ghost');
  for (const name of [/guide/i, /text/i, /sound/i, /menu/i]) await expect(page.locator('.stage-top').getByRole('button', { name }).first()).toBeVisible();
  await context.close();
});

test('a 3D room that never arrives offers 2D, with the same drill and seed', async ({ page }) => {
  await page.route(/\.glb(?:$|\?)/i, () => {});   // asked for, never answered
  await page.goto('./?scenario=vendor-bank-change&seed=quiet-lantern-7');
  const way = page.getByRole('link', { name: 'Continue in 2D' });
  await expect(way).toBeVisible({ timeout: 25_000 });
  await way.click();
  await expect(page.locator('.st-card')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('seed')).toBe('quiet-lantern-7');
  await page.click('.st-go .btn-ghost');
  await page.waitForFunction(() => sim.runner && sim.runner.active);
});

test('trying 3D again keeps the drill and the seed typed in', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) { return /webgl/i.test(type) ? null : get.call(this, type, ...args); };
  });
  await page.goto('./?scenario=vendor-bank-change');
  await page.waitForSelector('.st-notice');
  await page.click('.st-more summary');
  await page.fill('.st-seed', 'paper-kite-19');
  await Promise.all([page.waitForNavigation(), page.getByRole('button', { name: 'Try 3D again' }).click()]);
  const url = new URL(page.url());
  expect(url.searchParams.get('scenario')).toBe('vendor-bank-change');
  expect(url.searchParams.get('seed')).toBe('paper-kite-19');
  expect(url.searchParams.get('view')).not.toBe('2d');
});

test('the graphics card stops mid drill: same step, same score, on to the end', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await startScenario(page, 'vendor-bank-change', 'training');
  await wait(page, 800);
  await page.evaluate(() => sim.pointer.cancelIdle());
  await emit(page, 'drawer:opened');
  const before = await page.evaluate(() => ({ stage: sim.runner.active.stageId, score: JSON.stringify(sim.score.list()), seed: sim.seed }));
  await page.evaluate(() => { const c = document.querySelector('.layer-webgl canvas, canvas'); (c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext(); });
  await expect(page.locator('.flat-launch, .screen3d.is-focused').first()).toBeVisible();
  await expect(page.locator('.sim-app')).toHaveClass(/is-flat/);
  const after = await page.evaluate(() => ({ stage: sim.runner.active.stageId, score: JSON.stringify(sim.score.list()), seed: sim.seed }));
  expect(after).toEqual(before);
  await page.evaluate(() => { sim.backToRoom(); sim.pointer.cancelIdle(); });
  await page.locator('[data-flat-object="computer"]').click();
  await expect(page.locator('.desktop-os')).toBeVisible();
  await page.locator('.back-btn').click();
  for (const [type, payload] of [['erp:vendorViewed', { id: 'ferrum' }], ['deskphone:connected', { verifies: 'ferrum', genuine: true }], ['erp:changeRejected', { id: 'FS-4471', genuine: false, verified: true }]]) await emit(page, type, payload);
  await clearCards(page);
  await expect(page.locator('.debrief')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the graphics card stops on the title card: Start still works', async ({ page }) => {
  await page.goto('./?scenario=vendor-bank-change&seed=a');
  await page.waitForSelector('.st-card');
  await page.evaluate(() => { const c = document.querySelector('canvas'); (c.getContext('webgl2') || c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext(); });
  await expect(page.locator('.st-notice')).toContainText('3D unavailable: continue in 2D');
  await page.click('.st-go .btn-ghost');
  await page.waitForFunction(() => sim.runner && sim.runner.active);
  await expect(page.locator('.flat-launch, .screen3d.is-focused').first()).toBeVisible();
});

test('a spoken line fits beside the guide card on a short screen, with or without a name', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await startScenario(page, 'vendor-bank-change&view=2d');
  await page.evaluate(() => { sim.pointer.cancelIdle(); sim.backToRoom(); });
  await wait(page, 400);
  await emit(page, 'caption', { text: 'I have the new bank details here, can you put them in before the run at five?', ms: 60000 });
  await wait(page, 400);
  const seen = await page.evaluate(() => {
    const box = (s) => document.querySelector(s).getBoundingClientRect(); const cap = box('.captions'); const card = box('.coach');
    return { text: document.querySelector('.captions').textContent, inside: cap.top >= 0 && cap.bottom <= innerHeight && cap.left >= 0, apart: cap.right <= card.left || cap.bottom <= card.top || cap.top >= card.bottom, card: card.height };
  });
  expect(seen.text).toBe('I have the new bank details here, can you put them in before the run at five?');
  expect(seen.inside && seen.apart).toBe(true);
  expect(seen.card).toBeGreaterThan(150);
});
