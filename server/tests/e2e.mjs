// Browser check of the whole loop against a LOCAL server: a customer orders on
// index.html, staff sign in on orders.html, mark it ready, then collected.
//   API=http://127.0.0.1:8799 SITE=http://127.0.0.1:4500 TEST_PASS=... node server/tests/e2e.mjs
// config.js is swapped in the browser only, so the real file is never edited.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const API = process.env.API || 'http://127.0.0.1:8799';
const SITE = process.env.SITE || 'http://127.0.0.1:4500';
const PASS = process.env.TEST_PASS;
const CHROME = process.env.SCROLLCRAFT_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.LIMA_CONFIG = { apiUrl: '${API}' };` }));
const errors = [];
ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(String(e))));
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(SITE + '/index.html');
await page.click('#item-croissant [data-inc]');
await page.click('#item-baguette [data-inc]');
await page.click('#item-baguette [data-inc]');
assert.equal(await page.textContent('[data-total]'), 'RM 21.50');

await page.locator('[data-time]').fill('390');
assert.equal(await page.isDisabled('[data-submit]'), true, 'too-early pickup blocks the order');
assert.match(await page.textContent('[data-time-status]'), /baguette is still in the oven/);
await page.click('[data-snap]');
assert.equal(await page.textContent('[data-time-out]'), '7:10am');

await page.fill('#f-name', 'Browser Test');
await page.fill('#f-phone', '019 876 5432');
await page.click('[data-submit]');
await page.waitForSelector('[data-done]:not([hidden])');
const code = (await page.textContent('[data-done-code]')).trim();
assert.match(code, /^LP-\d{4}$/);
console.log('  ok  customer placed', code, '-', await page.textContent('[data-done-when]'));

const staff = await ctx.newPage();
await staff.goto(SITE + '/orders.html');
await staff.waitForSelector('[data-signin]:not([hidden])');
await staff.fill('#passcode', PASS);
await staff.click('[data-signin-form] button');
const card = staff.locator('.ticket', { hasText: code });
await card.waitFor();
console.log('  ok  staff see', code, 'after signing in');
assert.match(await staff.textContent('[data-bake-list]'), /Baguette/);
await card.locator('[data-set="ready"]').click();
await staff.click('[data-tab="ready"]');
const wa = await staff.locator('.ticket', { hasText: code }).locator('.wa').getAttribute('href');
assert.match(wa, /^https:\/\/wa\.me\/60198765432\?text=/);
console.log('  ok  marked ready, WhatsApp link ready');
await staff.locator('.ticket', { hasText: code }).locator('[data-set="collected"]').click();
await staff.click('[data-tab="collected"]');
await staff.locator('.ticket', { hasText: code }).waitFor();
console.log('  ok  marked collected');

await staff.reload();
await staff.waitForSelector('[data-board]:not([hidden])');
console.log('  ok  staff stay signed in after a reload');

await browser.close();
assert.deepEqual(errors, [], 'no console errors');
console.log('\nend-to-end loop works, no console errors');
