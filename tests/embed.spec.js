import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';

// A course page on the same site holds a drill in a frame.
const host = (src) => `<!doctype html><title>Course</title><iframe id="drill" src="${src}" style="width:1300px;height:850px"></iframe>
<script>window.got=[];addEventListener('message',(e)=>got.push({origin:e.origin,data:e.data}));</script>`;

const finish = async (page) => {
  await expect.poll(() => !!page.frame({ url: /scenario=/ })).toBe(true);
  const frame = page.frame({ url: /scenario=/ });
  await frame.waitForSelector('.st-card');
  await frame.click('.st-go .btn-ghost');
  await frame.waitForFunction(() => window.sim?.runner?.active);
  for (const [type, payload] of [['deskphone:connected', { verifies: 'ferrum', genuine: true }], ['erp:changeRejected', { id: 'FS-4471', genuine: false, verified: true }]]) {
    await frame.evaluate(([t, p]) => sim.bus.emit(t, p), [type, payload]);
    await page.waitForTimeout(300);
    for (let i = 0; i < 4 && await frame.locator('.overlay:not([hidden]) .btn-primary').count(); i += 1) { await frame.locator('.overlay:not([hidden]) .btn-primary').first().click(); await page.waitForTimeout(300); }
  }
  await expect(frame.locator('.debrief')).toBeVisible();
  return frame;
};

test('a course page on the same site gets the result, and can carry on', async ({ page }) => {
  await page.addInitScript(() => { window.__simAutoNext = true; });
  await page.route('**/course-host', (r) => r.fulfill({ contentType: 'text/html', body: host('/sim/?scenario=vendor-bank-change&view=2d&embed=1') }));
  await page.goto('/course-host');
  const frame = await finish(page);
  const got = await page.evaluate(() => window.got);
  expect(got.map((m) => m.data.type)).toEqual(['ready', 'result']);
  const { data, origin } = got[1];
  expect(origin).toBe('http://127.0.0.1:5174');
  expect(data).toMatchObject({ source: 'hamcodes-sim', version: 1, view: '2d', result: { schemaVersion: 1, mode: { id: 'training' } } });
  expect(data.result.scenarios.map((s) => s.id)).toEqual(['vendor-bank-change']);
  // Nothing in the frame leads out of the course.
  await expect(frame.locator('.db-feedback')).toHaveCount(0);
  await expect(frame.locator('.debrief a[target="_blank"]')).toHaveCount(0);
  await frame.getByRole('button', { name: 'Continue the course' }).click();
  await expect.poll(() => page.evaluate(() => window.got.at(-1).data.type)).toBe('continue');
});

test('without ?embed=1 a drill sends no message at all', async ({ page }) => {
  await page.addInitScript(() => { window.__simAutoNext = true; });
  await page.route('**/course-host', (r) => r.fulfill({ contentType: 'text/html', body: host('/sim/?scenario=vendor-bank-change&view=2d') }));
  await page.goto('/course-host');
  const frame = await finish(page);
  expect(await page.evaluate(() => window.got)).toEqual([]);
  await expect(frame.getByRole('button', { name: 'Continue the course' })).toHaveCount(0);
  await expect(frame.locator('.db-feedback')).toBeVisible();
});

test('a page on another site gets nothing', async ({ page }) => {
  await page.addInitScript(() => { window.__simAutoNext = true; });
  // A real second site: a different port is a different origin.
  const server = createServer((req, res) => { res.setHeader('content-type', 'text/html'); res.end(host('http://127.0.0.1:5174/sim/?scenario=vendor-bank-change&view=2d&embed=1')); });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await finish(page);
    expect(await page.evaluate(() => window.got)).toEqual([]);
  } finally { server.close(); }
});

test('opened on its own with ?embed=1 it is an ordinary drill', async ({ page }) => {
  await page.goto('./?scenario=vendor-bank-change&view=2d&embed=1');
  await page.waitForSelector('.st-card');
  expect(await page.evaluate(() => sim.product.home)).toBe('/');
});
