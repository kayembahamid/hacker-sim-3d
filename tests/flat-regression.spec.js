import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { startScenario, emit, clearCards } from './helpers.js';

async function block3D(page) {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    window.__webglAttempts = 0;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (/webgl/i.test(type)) { window.__webglAttempts++; return null; }
      return get.call(this, type, ...args);
    };
  });
}

test('no-WebGL 2D assessment completes and exports its result', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await block3D(page);
  await startScenario(page, 'vendor-bank-change&view=2d', 'assessment');
  // Shared scenario engine reacts to the same events as the visible controls.
  for (const [event, payload] of [
    ['drawer:opened', {}], ['erp:vendorViewed', { id: 'ferrum' }],
    ['headers:viewed', { genuine: false }], ['deskphone:connected', { verifies: 'ferrum', genuine: true }],
    ['erp:changeRejected', { id: 'FS-4471', genuine: false, verified: true }]
  ]) await emit(page, event, payload);
  await clearCards(page);
  await expect(page.locator('.debrief')).toBeVisible();
  expect(await page.evaluate(() => sim.score.list()[0].stars)).toBe(3);
  const arrival = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export my result' }).click();
  const download = await arrival;
  expect(await download.failure()).toBeNull();
  const path = testInfo.outputPath('assessment-result.json');
  await download.saveAs(path);
  const result = JSON.parse(await readFile(path, 'utf8'));
  expect(result.mode.id).toBe('assessment');
  expect(result.scenarios).toEqual(await page.evaluate(() => sim.score.list()));
  expect(result.scenarios[0].id).toBe('vendor-bank-change');
  expect(await page.evaluate(() => __webglAttempts)).toBe(0);
  expect(errors).toEqual([]);
});

for (const [name, width, height, touch] of [
  ['portrait phone', 390, 844, true], ['landscape phone', 844, 390, true],
  ['portrait tablet', 820, 1180, true], ['landscape tablet', 1180, 820, true],
  ['desktop keyboard', 1280, 720, false]
]) {
  test(`no-WebGL 2D ${name}: usable launcher and screens`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch && Math.min(width,height) < 500 });
    try {
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      await block3D(page);
      await startScenario(page, 'vendor-bank-change&view=2d', 'assessment');
      const launcher = page.getByRole('navigation', { name: 'Screens and objects' });
      await expect(launcher).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const button = launcher.locator('[data-flat-object="computer"]');
      if (touch) await button.tap();
      else { await button.focus(); await page.keyboard.press('Enter'); }
      await expect(page.locator('.desktop-os')).toBeVisible();
      const screen = await page.locator('.desktop-os').boundingBox();
      const stage = await page.locator('.stage').boundingBox();
      expect(screen.x).toBeGreaterThanOrEqual(stage.x - 1);
      expect(screen.x + screen.width).toBeLessThanOrEqual(stage.x + stage.width + 1);
      expect(screen.y).toBeGreaterThanOrEqual(stage.y - 1);
      expect(screen.y + screen.height).toBeLessThanOrEqual(stage.y + stage.height + 1);
      if (touch) await page.locator('.back-btn').tap();
      else await page.keyboard.press('Escape');
      await expect(launcher).toBeVisible();
      const phone = launcher.locator('[data-flat-object="phone"]');
      if (touch) await phone.tap();
      else { await phone.focus(); await page.keyboard.press('Enter'); }
      await expect(page.locator('.phone-os')).toBeVisible();
      const phoneBox = await page.locator('.phone-os').boundingBox();
      expect(phoneBox.x).toBeGreaterThanOrEqual(stage.x - 1);
      expect(phoneBox.x + phoneBox.width).toBeLessThanOrEqual(stage.x + stage.width + 1);
      expect(phoneBox.y).toBeGreaterThanOrEqual(stage.y - 1);
      expect(phoneBox.y + phoneBox.height).toBeLessThanOrEqual(stage.y + stage.height + 1);
      expect(await page.evaluate(() => __webglAttempts)).toBe(0);
      expect(errors).toEqual([]);
    } finally { await ctx.close(); }
  });
}

test('3D asset failure shows an accessible retry and same-scenario 2D link', async ({ page }) => {
  await page.route(/\.glb(?:$|\?)/i, route => route.abort());
  await page.goto('./?scenario=chatbot-data-leak&seed=review-seed');
  const alert = page.getByRole('alert').filter({ hasText: 'The 3D room did not load' });
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('heading', { name: '3D unavailable: continue in 2D' })).toBeVisible();
  await expect(alert.getByRole('link', { name: 'Try 3D again' })).toBeVisible();
  const link = alert.getByRole('link', { name: 'Continue in 2D' });
  const url = new URL(await link.getAttribute('href'));
  expect(url.searchParams.get('scenario')).toBe('chatbot-data-leak');
  expect(url.searchParams.get('seed')).toBe('review-seed');
  expect(url.searchParams.get('view')).toBe('2d');
  await link.click();
  await expect(page.locator('.st-card')).toBeVisible();
  await expect(page.locator('[name="view"]')).toHaveValue('2d');
});
