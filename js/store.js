// Where orders go. With an API address in config.js they go to the Cloudflare
// server; without one the site runs in DEMO MODE and keeps orders in this
// browser only, so the page and the staff list can be tried with nothing set up.

import { checkOrder, STATUSES } from './rules.js';
import { SEASON } from './season.js';

const API = ((window.LIMA_CONFIG && window.LIMA_CONFIG.apiUrl) || '').replace(/\/+$/, '');
export const MODE = API ? 'server' : 'demo';

const DEMO_KEY = 'walnut-demo-v1';
const TOKEN_KEY = 'walnut-staff-token';

function readDemo() {
  try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || { orders: [] }; }
  catch { return { orders: [] }; }
}
function writeDemo(db) {
  try { localStorage.setItem(DEMO_KEY, JSON.stringify(db)); return true; }
  catch { return false; }
}
function newCode(taken) {
  for (let i = 0; i < 50; i++) {
    const c = SEASON.codePrefix + '-' + String(1000 + Math.floor(Math.random() * 9000));
    if (!taken.has(c)) return c;
  }
  return SEASON.codePrefix + '-' + Date.now().toString().slice(-6);
}

async function api(path, opts = {}) {
  const headers = { 'content-type': 'application/json' };
  const token = getToken();
  if (token) headers.authorization = 'Bearer ' + token;
  let res;
  try {
    res = await fetch(API + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
  } catch {
    return { ok: false, offline: true, error: "We couldn't reach the bakery. Check your connection and try again." };
  }
  let data = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) return { ok: false, status: res.status, ...data };
  return { ok: true, ...data };
}

// ------------------------------------------------------------- customers --

export async function placeOrder(input) {
  const check = checkOrder(input);
  if (!check.ok) return { ok: false, errors: check.errors };
  if (MODE === 'server') return api('/api/orders', { method: 'POST', body: input });

  const db = readDemo();
  const order = {
    ...check.order,
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    code: newCode(new Set(db.orders.map((o) => o.code))),
    status: 'new',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.orders.push(order);
  if (!writeDemo(db)) return { ok: false, error: "This browser won't let the demo save orders (private window?)." };
  return { ok: true, order: { code: order.code, date: order.date, time: order.time, total: order.total } };
}

// ----------------------------------------------------------------- staff --

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}
function setToken(t) {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

/** { mode, signedIn } */
export async function staffStatus() {
  if (MODE === 'demo') return { ok: true, mode: 'demo', signedIn: true };
  if (!getToken()) return { ok: true, mode: 'server', signedIn: false };
  const r = await api('/api/staff/me');
  if (!r.ok && r.status === 401) setToken('');
  return { ...r, mode: 'server', signedIn: r.ok };
}

export async function login(passcode) {
  if (MODE === 'demo') return { ok: true };
  const r = await api('/api/staff/login', { method: 'POST', body: { passcode } });
  if (r.ok && r.token) setToken(r.token);
  return r;
}

export async function logout() {
  if (MODE === 'server' && getToken()) await api('/api/staff/logout', { method: 'POST' });
  setToken('');
}

export async function listOrders() {
  if (MODE === 'server') return api('/api/staff/orders');
  return { ok: true, orders: readDemo().orders.slice() };
}

export async function setStatus(id, status) {
  if (!STATUSES.includes(status)) return { ok: false, error: 'Unknown status.' };
  if (MODE === 'server') return api('/api/staff/orders/' + encodeURIComponent(id), { method: 'POST', body: { status } });
  const db = readDemo();
  const o = db.orders.find((x) => x.id === id);
  if (!o) return { ok: false, error: 'That order is gone.' };
  o.status = status;
  o.updatedAt = new Date().toISOString();
  writeDemo(db);
  return { ok: true, order: o };
}

/** Demo only: wipe the sample orders kept in this browser. */
export function clearDemo() {
  if (MODE === 'demo') writeDemo({ orders: [] });
}
