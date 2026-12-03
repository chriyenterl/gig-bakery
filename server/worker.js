// Walnut Bakery order server: a Cloudflare Worker with one D1 database.
//
//   POST /api/orders                  a customer places an order (no sign-in)
//   POST /api/staff/login             staff passcode -> token (30 days)
//   POST /api/staff/logout
//   GET  /api/staff/me
//   GET  /api/staff/orders            last 7 days and everything ahead
//   POST /api/staff/orders/:id        { status: new | ready | collected | cancelled }
//
// The order rules (the season's cakes, prices, pickup days, slots, deadline) are
// the same files the website uses: ../js/season.js and ../js/rules.js. Prices
// are always recomputed here; nothing the browser sends about money is trusted.
//
// Secrets: STAFF_PASSCODE (wrangler secret put STAFF_PASSCODE).
// Vars:    ALLOWED_ORIGINS, comma-separated sites allowed to call this API.
//          TEST_NOW, local tests only: pretend it is this date-time.

import { checkOrder, STATUSES, localNow, addDays } from '../js/rules.js';
import { SEASON } from '../js/season.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS orders (
     id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL,
     created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
     pickup_date TEXT NOT NULL, pickup_time INTEGER NOT NULL,
     name TEXT NOT NULL, phone TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '',
     items TEXT NOT NULL, total INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new')`,
  `CREATE INDEX IF NOT EXISTS orders_pickup ON orders (pickup_date, pickup_time)`,
  `CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, created_at TEXT NOT NULL, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset_at INTEGER NOT NULL)`,
];

const SESSION_DAYS = 30;
let migrated = false;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('origin') || '';
    const cors = corsHeaders(origin, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      if (!migrated) { await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s))); migrated = true; }
      const res = await route(req, env);
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
      return res;
    } catch (err) {
      console.error(err);
      return json({ error: 'Something went wrong on our side. Please try again.' }, 500, cors);
    }
  },
};

async function route(req, env) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const ip = req.headers.get('cf-connecting-ip') || 'local';

  if (path === '/api/health') return json({ ok: true });

  if (path === '/api/orders' && req.method === 'POST') {
    if (await limited(env, `order:${ip}`, 12, 3600)) return json({ error: 'Too many orders from here in the last hour. Call us instead.' }, 429);
    const body = await readJson(req);
    if (!body) return json({ error: 'That order could not be read.' }, 400);
    if (body.website) return json({ error: 'That order could not be read.' }, 400); // hidden field filled: a bot
    const check = checkOrder(body, env.TEST_NOW ? Date.parse(env.TEST_NOW) : Date.now());
    if (!check.ok) return json({ errors: check.errors }, 400);
    const o = check.order;
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    for (let attempt = 0; attempt < 6; attempt++) {
      const code = SEASON.codePrefix + '-' + String(1000 + rand(9000));
      try {
        await env.DB.prepare(
          `INSERT INTO orders (id, code, created_at, updated_at, pickup_date, pickup_time, name, phone, notes, items, total, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`,
        ).bind(id, code, now, now, o.date, o.time, o.name, o.phone, o.notes, JSON.stringify(o.items), o.total).run();
        return json({ order: { code, date: o.date, slot: o.slot, time: o.time, total: o.total } }, 201);
      } catch (e) {
        if (!String(e).includes('UNIQUE')) throw e;
      }
    }
    return json({ error: 'Please try again.' }, 503);
  }

  if (path === '/api/staff/login' && req.method === 'POST') {
    if (!env.STAFF_PASSCODE) return json({ error: 'The staff passcode has not been set up on the server yet.' }, 503);
    if (await isLimited(env, `login:${ip}`, 8)) return json({ error: 'Too many tries. Wait 15 minutes.' }, 429);
    const body = await readJson(req);
    const ok = body && typeof body.passcode === 'string' && (await sameSecret(body.passcode.trim(), env.STAFF_PASSCODE));
    if (!ok) {
      await limited(env, `login:${ip}`, 8, 900);
      return json({ error: "That passcode didn't work." }, 401);
    }
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()).run();
    await env.DB.prepare('INSERT INTO sessions (token_hash, created_at, expires_at) VALUES (?, ?, ?)')
      .bind(await sha256(token), new Date().toISOString(), Date.now() + SESSION_DAYS * 86400000).run();
    return json({ token });
  }

  if (path.startsWith('/api/staff/')) {
    const tokenHash = await staffToken(req, env);
    if (!tokenHash) return json({ error: 'Please sign in again.' }, 401);

    if (path === '/api/staff/me') return json({ signedIn: true });

    if (path === '/api/staff/logout' && req.method === 'POST') {
      await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
      return json({ signedOut: true });
    }

    if (path === '/api/staff/orders' && req.method === 'GET') {
      const since = addDays(localNow().date, -7);
      const { results } = await env.DB.prepare(
        'SELECT * FROM orders WHERE pickup_date >= ? ORDER BY pickup_date, pickup_time LIMIT 1000',
      ).bind(since).all();
      return json({ orders: results.map(toOrder) });
    }

    const m = /^\/api\/staff\/orders\/([0-9a-f-]{36})$/.exec(path);
    if (m && req.method === 'POST') {
      const body = await readJson(req);
      if (!body || !STATUSES.includes(body.status)) return json({ error: 'Unknown status.' }, 400);
      const r = await env.DB.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?')
        .bind(body.status, new Date().toISOString(), m[1]).run();
      if (!r.meta.changes) return json({ error: 'That order is gone.' }, 404);
      const row = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(m[1]).first();
      return json({ order: toOrder(row) });
    }
  }

  return json({ error: 'Not found.' }, 404);
}

// --------------------------------------------------------------- helpers --

function toOrder(r) {
  return {
    id: r.id, code: r.code, date: r.pickup_date, time: r.pickup_time,
    name: r.name, phone: r.phone, notes: r.notes, items: JSON.parse(r.items),
    total: r.total, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

function corsHeaders(origin, env) {
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const h = { 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400', vary: 'origin' };
  if (allowed.includes(origin)) h['access-control-allow-origin'] = origin;
  return h;
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
}

async function readJson(req) {
  const text = await req.text();
  if (text.length > 10000) return null;
  try { const v = JSON.parse(text); return v && typeof v === 'object' ? v : null; } catch { return null; }
}

async function staffToken(req, env) {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('authorization') || '');
  if (!m) return null;
  const h = await sha256(m[1]);
  const row = await env.DB.prepare('SELECT expires_at FROM sessions WHERE token_hash = ?').bind(h).first();
  return row && row.expires_at > Date.now() ? h : null;
}

/** Count a hit; true when the key is over `max` inside its window. */
async function limited(env, key, max, windowSec) {
  const now = Date.now();
  const row = await env.DB.prepare('SELECT n, reset_at FROM hits WHERE k = ?').bind(key).first();
  if (!row || row.reset_at < now) {
    await env.DB.prepare('INSERT OR REPLACE INTO hits (k, n, reset_at) VALUES (?, 1, ?)').bind(key, now + windowSec * 1000).run();
    return false;
  }
  await env.DB.prepare('UPDATE hits SET n = n + 1 WHERE k = ?').bind(key).run();
  return row.n + 1 > max;
}

/** Read-only check, used where only failures should count. */
async function isLimited(env, key, max) {
  const row = await env.DB.prepare('SELECT n, reset_at FROM hits WHERE k = ?').bind(key).first();
  return !!row && row.reset_at >= Date.now() && row.n >= max;
}

async function sha256(s) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
}

async function sameSecret(a, b) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

function hex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function rand(n) {
  return crypto.getRandomValues(new Uint32Array(1))[0] % n;
}
