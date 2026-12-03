// Read-only check of the LIVE site and server. Saves nothing: the order it
// sends is deliberately incomplete, so the server must refuse it.
//   node server/tests/live-smoke.mjs
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const SITE = process.env.SITE || 'https://chriyenterl.github.io/gig-bakery';
const CHROME = process.env.SCROLLCRAFT_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(SITE + '/');
await page.waitForSelector('[data-pick] li', { state: 'attached' });
const api = await page.evaluate(() => window.LIMA_CONFIG.apiUrl);
assert.match(api, /^https:\/\/lima-pagi-api\./);
console.log('  ok  live page loads and uses', api);

// From the live page's own origin, so CORS is tested the way a customer hits it.
const refused = await page.evaluate(async (api) => {
  const r = await fetch(api + '/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: [{ id: 'ribbon', qty: 1 }], date: '', slot: '', name: '', phone: '' }) });
  return { status: r.status, body: await r.json() };
}, api);
assert.equal(refused.status, 400);
assert.ok(refused.body.errors.name && refused.body.errors.phone && refused.body.errors.date);
console.log('  ok  live server answers the live page and refuses an incomplete order (nothing saved)');

await page.goto(SITE + '/orders.html');
await page.waitForSelector('[data-signin]:not([hidden])');
await page.fill('#passcode', 'not-the-passcode');
await page.click('[data-signin-form] button');
await page.waitForFunction(() => document.querySelector('[data-signin-error]').textContent.length > 0);
console.log('  ok  staff page asks for the passcode:', await page.textContent('[data-signin-error]'));

await browser.close();
const real = errors.filter((e) => !/status of (400|401|503)/.test(e));
assert.deepEqual(real, [], 'no unexpected console errors');
console.log('\nlive smoke check passed');
