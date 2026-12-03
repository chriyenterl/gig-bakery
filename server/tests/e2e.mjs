// Browser check of the whole loop against a LOCAL server: a customer
// pre-orders on index.html with a board message, staff sign in on orders.html,
// mark it ready, then collected. config.js is swapped in the browser only.
//   API=http://127.0.0.1:8799 SITE=http://127.0.0.1:4500 TEST_PASS=... TEST_NOW=... node server/tests/e2e.mjs
// TEST_NOW must match the server's, so the page offers the same pickup days.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const API = process.env.API || 'http://127.0.0.1:8799';
const SITE = process.env.SITE || 'http://127.0.0.1:4500';
const PASS = process.env.TEST_PASS;
const NOW = Date.parse(process.env.TEST_NOW || '2026-12-10T12:00:00+08:00');
const CHROME = process.env.SCROLLCRAFT_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.LIMA_CONFIG = { apiUrl: '${API}' };` }));
// Freeze the page's clock to the same moment as the server's.
await ctx.addInitScript(`{ const N = ${NOW}; const D = Date; Date = class extends D { constructor(...a) { a.length ? super(...a) : super(N); } static now() { return N; } }; }`);
const errors = [];
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(SITE + '/index.html');
await page.locator('[data-add="yulelog"]').dispatchEvent('click');
assert.equal(await page.textContent('[data-bar-count]'), '1');
console.log('  ok  "Add to pre-order" on the table adds a cake');

await page.click('.bar__order');
await page.click('[data-pick] li[data-id="santa"] [data-inc]');
await page.click('[data-pick] li[data-id="santa"] [data-inc]');
assert.equal(await page.textContent('[data-total]'), 'RM 414');
await page.fill('[data-msg="santa"]', 'Merry Christmas, Mak');
assert.equal(await page.textContent('[data-preview-text]'), 'Merry Christmas, Mak');
assert.equal(await page.locator('.line[data-id="santa"] [data-preview]').count(), 1, 'preview sits under the Santa line');
console.log('  ok  message appears on the plaque under the cake being written for');

await page.click('[data-submit]');
assert.ok((await page.textContent('[data-error="date"]')).length > 0, 'missing day is flagged');
await page.locator('[data-days] input').nth(1).check();
await page.locator('[data-slots] input[value="14"]').check();
await page.fill('#f-name', 'Browser Test');
await page.fill('#f-phone', '019 876 5432');
await page.click('[data-submit]');
await page.waitForSelector('[data-done]:not([hidden])');
const code = (await page.textContent('[data-done-code]')).trim();
assert.match(code, /^LP-\d{4}$/);
console.log('  ok  customer pre-ordered', code, '-', await page.textContent('[data-done-when]'));

const staff = await ctx.newPage();
await staff.goto(SITE + '/orders.html');
await staff.waitForSelector('[data-signin]:not([hidden])');
await staff.fill('#passcode', PASS);
await staff.click('[data-signin-form] button');
const card = staff.locator('.ticket', { hasText: code });
await card.waitFor();
assert.match(await card.textContent(), /Merry Christmas, Mak/);
assert.match(await card.textContent(), /2 to 4pm/);
assert.match(await staff.textContent('[data-bake-list]'), /2Santa/);
console.log('  ok  staff see', code, 'with the board message, slot and to-make count');
await card.locator('[data-set="ready"]').click();
await staff.click('[data-tab="ready"]');
const wa = await staff.locator('.ticket', { hasText: code }).locator('.wa').getAttribute('href');
assert.match(wa, /^https:\/\/wa\.me\/60198765432\?text=.*Christmas/);
await staff.locator('.ticket', { hasText: code }).locator('[data-set="collected"]').click();
await staff.click('[data-tab="collected"]');
await staff.locator('.ticket', { hasText: code }).waitFor();
console.log('  ok  marked ready (WhatsApp link) and collected');

// After the deadline the page closes ordering by itself.
const late = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await late.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.LIMA_CONFIG = { apiUrl: '${API}' };` }));
await late.addInitScript(`{ const N = ${Date.parse('2026-12-24T09:00:00+08:00')}; const D = Date; Date = class extends D { constructor(...a) { a.length ? super(...a) : super(N); } static now() { return N; } }; }`);
const lp = await late.newPage();
await lp.goto(SITE + '/index.html');
assert.match(await lp.textContent('.hero__closed'), /ready-made Christmas cakes are at our outlets/);
assert.equal(await lp.isVisible('[data-add="ribbon"]'), false);
console.log('  ok  from 24 Dec the page shows the outlets note and no ordering');

await browser.close();
assert.deepEqual(errors, [], 'no console errors');
console.log('\nend-to-end loop works, no console errors');
