// End-to-end checks against a local `wrangler dev` (see run.sh). Never touches
// the real database: run.sh points the server at a throwaway folder.
import assert from 'node:assert/strict';
import { pickupDates, isOpen } from '../../js/rules.js';

const BASE = process.env.API || 'http://127.0.0.1:8799';
const PASS = process.env.TEST_PASS;
const ORIGIN = 'http://127.0.0.1:4500';
let passed = 0;

async function call(path, { method = 'GET', body, token, origin = ORIGIN } = {}) {
  const headers = { 'content-type': 'application/json', origin };
  if (token) headers.authorization = 'Bearer ' + token;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data = {};
  try { data = await res.json(); } catch {}
  return { status: res.status, data, headers: res.headers };
}
async function check(name, fn) {
  await fn();
  passed++;
  console.log('  ok  ' + name);
}

// The server runs with TEST_NOW (see run.sh) so these dates hold whatever day the tests run.
const NOW = Date.parse(process.env.TEST_NOW || '2026-12-10T12:00:00+08:00');
const day = pickupDates(NOW)[1].date;
const good = { items: [{ id: 'ribbon', qty: 1, msg: '  Merry   Christmas, Mak ' }, { id: 'yulelog', qty: 2 }], date: day, slot: '12', name: 'Test Customer', phone: '012-345 6789', notes: 'Less sweet' };

await check('health answers', async () => {
  const r = await call('/api/health');
  assert.equal(r.status, 200);
});

await check('CORS allows the site and refuses others', async () => {
  const ok = await call('/api/health');
  assert.equal(ok.headers.get('access-control-allow-origin'), ORIGIN);
  const bad = await call('/api/health', { origin: 'https://evil.example' });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
});

let code;
await check('a good order is saved and priced by the server', async () => {
  const r = await call('/api/orders', { method: 'POST', body: { ...good, total: 1 } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.match(r.data.order.code, /^LP-\d{4}$/);
  assert.equal(r.data.order.total, 13800 + 2 * 11800);
  code = r.data.order.code;
});

await check('days outside 23 to 26 Dec, missing slots and long messages are refused', async () => {
  const r = await call('/api/orders', { method: 'POST', body: { ...good, date: '2026-12-22', slot: '' } });
  assert.equal(r.status, 400);
  assert.ok(r.data.errors.date && r.data.errors.slot);
  const m = await call('/api/orders', { method: 'POST', body: { ...good, items: [{ id: 'santa', qty: 1, msg: 'x'.repeat(25) }] } });
  assert.equal(m.status, 400);
  assert.match(m.data.errors.items, /24 letters/);
});

await check('unknown items, bad days and missing names are refused', async () => {
  const r = await call('/api/orders', { method: 'POST', body: { ...good, items: [{ id: 'sourdough', qty: 1 }], date: '2001-01-01', name: '' } });
  assert.equal(r.status, 400);
  assert.ok(r.data.errors.items && r.data.errors.date && r.data.errors.name);
});

await check('the hidden bot field blocks an order', async () => {
  const r = await call('/api/orders', { method: 'POST', body: { ...good, website: 'spam' } });
  assert.equal(r.status, 400);
});

await check('staff list needs a sign-in', async () => {
  const r = await call('/api/staff/orders');
  assert.equal(r.status, 401);
});

await check('a wrong passcode is refused', async () => {
  const r = await call('/api/staff/login', { method: 'POST', body: { passcode: 'nope' } });
  assert.equal(r.status, 401);
});

let token;
await check('the right passcode signs in', async () => {
  const r = await call('/api/staff/login', { method: 'POST', body: { passcode: PASS } });
  assert.equal(r.status, 200);
  assert.match(r.data.token, /^[0-9a-f]{64}$/);
  token = r.data.token;
});

let id;
await check('staff see the order with server prices', async () => {
  const r = await call('/api/staff/orders', { token });
  assert.equal(r.status, 200);
  const o = r.data.orders.find((x) => x.code === code);
  assert.ok(o, 'order listed');
  assert.equal(o.status, 'new');
  assert.equal(o.phone, '60123456789');
  assert.equal(o.time, 12 * 60);
  assert.deepEqual(o.items.map((i) => [i.id, i.qty, i.msg]), [['ribbon', 1, 'Merry Christmas, Mak'], ['yulelog', 2, '']]);
  id = o.id;
});

await check('status moves new -> ready -> collected', async () => {
  for (const s of ['ready', 'collected']) {
    const r = await call('/api/staff/orders/' + id, { method: 'POST', token, body: { status: s } });
    assert.equal(r.status, 200);
    assert.equal(r.data.order.status, s);
  }
  const bad = await call('/api/staff/orders/' + id, { method: 'POST', token, body: { status: 'eaten' } });
  assert.equal(bad.status, 400);
});

await check('sign-out ends the session', async () => {
  await call('/api/staff/logout', { method: 'POST', token });
  const r = await call('/api/staff/orders', { token });
  assert.equal(r.status, 401);
});

await check('repeated wrong passcodes get locked out', async () => {
  let last;
  for (let i = 0; i < 9; i++) last = await call('/api/staff/login', { method: 'POST', body: { passcode: 'wrong' + i } });
  assert.equal(last.status, 429);
});

await check('the rules close pre-orders after 23 Dec', async () => {
  assert.equal(isOpen(Date.parse('2026-12-23T23:59:00+08:00')), true);
  assert.equal(isOpen(Date.parse('2026-12-24T00:01:00+08:00')), false);
  assert.deepEqual(pickupDates(Date.parse('2026-12-23T10:00:00+08:00')).map((d) => d.date), ['2026-12-24', '2026-12-25', '2026-12-26']);
  assert.deepEqual(pickupDates(Date.parse('2026-12-24T10:00:00+08:00')), []);
});

console.log(`\n${passed} checks passed (pickup on ${day})`);
