// Order rules, shared by the page, the demo store and the server. Pure
// functions only: no DOM, no storage, no network. All dates are the bakery's
// local calendar (Malaysia time), whatever timezone the visitor's device is in.

import { BAKERY, MENU_BY_ID } from './menu.js';

export const STATUSES = ['new', 'ready', 'collected', 'cancelled'];

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fmtRM(sen) {
  return 'RM ' + (sen / 100).toFixed(2);
}

/** 310 -> "5:10am", 780 -> "1:00pm" */
export function fmtTime(min) {
  const h = Math.floor(min / 60), m = min % 60;
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
}

/** "07:30" or 450 -> 450, anything else -> NaN */
export function parseTime(v) {
  if (typeof v === 'number') return Number.isInteger(v) ? v : NaN;
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '').trim());
  if (!m) return NaN;
  const h = +m[1], mi = +m[2];
  return h < 24 && mi < 60 ? h * 60 + mi : NaN;
}

export function hhmm(min) {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

/** The bakery's local date/time for a UTC instant. */
export function localNow(nowMs = Date.now()) {
  const d = new Date(nowMs + BAKERY.timezoneOffsetMinutes * 60000);
  return {
    date: d.toISOString().slice(0, 10),
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
    weekday: d.getUTCDay(),
  };
}

export function addDays(date, n) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function weekdayOf(date) {
  return new Date(date + 'T00:00:00Z').getUTCDay();
}

/** "2026-12-04" -> "Fri 4 Dec" */
export function fmtDate(date) {
  const d = new Date(date + 'T00:00:00Z');
  return `${DAY[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
}

/** The open days an order placed now can be collected on. */
export function pickupDates(nowMs = Date.now()) {
  const now = localNow(nowMs);
  let first = addDays(now.date, now.minutes < BAKERY.orderCutoff ? 1 : 2);
  const out = [];
  for (let i = 0; out.length < BAKERY.daysAhead && i < 14; i++) {
    const date = addDays(first, i);
    if (BAKERY.closedWeekdays.includes(weekdayOf(date))) continue;
    out.push({ date, label: fmtDate(date) });
  }
  if (out.length) out[0].first = true;
  return out;
}

export function pickupTimes() {
  const out = [];
  for (let t = BAKERY.pickupOpen; t <= BAKERY.pickupClose; t += BAKERY.pickupStep) out.push(t);
  return out;
}

/** The earliest pickup time at which every item in the basket is out. */
export function earliestPickup(ids) {
  let latest = BAKERY.pickupOpen;
  for (const id of ids) {
    const m = MENU_BY_ID[id];
    if (m && m.ready > latest) latest = m.ready;
  }
  const step = BAKERY.pickupStep;
  return Math.min(BAKERY.pickupClose, Math.ceil(latest / step) * step);
}

/** Turn [{id, qty}] into priced lines. Unknown ids and bad quantities are errors. */
export function priceItems(items) {
  const errors = [];
  const merged = new Map();
  if (!Array.isArray(items)) return { lines: [], total: 0, count: 0, errors: ['Your basket is empty.'] };
  for (const it of items) {
    const m = it && MENU_BY_ID[it.id];
    const qty = it && Number(it.qty);
    if (!m) { errors.push('An item in your basket is no longer on the menu.'); continue; }
    if (!Number.isInteger(qty) || qty < 1) continue;
    merged.set(m.id, (merged.get(m.id) || 0) + qty);
  }
  const lines = [];
  let total = 0, count = 0;
  for (const [id, qty] of merged) {
    const m = MENU_BY_ID[id];
    if (qty > BAKERY.maxPerItem) errors.push(`Up to ${BAKERY.maxPerItem} of each item per order.`);
    lines.push({ id, name: m.name, qty, unit: m.price, total: m.price * qty, ready: m.ready });
    total += m.price * qty;
    count += qty;
  }
  if (!lines.length) errors.push('Your basket is empty.');
  if (count > BAKERY.maxItems) errors.push(`Up to ${BAKERY.maxItems} items per order. Call us for bigger orders.`);
  return { lines, total, count, errors };
}

/** Malaysian numbers to international digits: "012-345 6789" -> "60123456789". */
export function normalizePhone(raw) {
  let d = String(raw || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('0')) d = '60' + d.slice(1);
  d = d.replace(/\D/g, '');
  return d;
}

/**
 * Check a whole order. Returns { ok, errors: {field: message}, order } where
 * order is the cleaned, server-priced version. The client runs this to show
 * messages; the server runs it again and trusts nothing the client sent.
 */
export function checkOrder(input, nowMs = Date.now()) {
  const errors = {};
  const priced = priceItems(input && input.items);
  if (priced.errors.length) errors.items = priced.errors[0];

  const dates = pickupDates(nowMs);
  const date = String((input && input.date) || '');
  if (!dates.some((d) => d.date === date)) errors.date = 'Pick one of the days shown.';

  const time = parseTime(input && input.time);
  const earliest = earliestPickup(priced.lines.map((l) => l.id));
  if (!Number.isFinite(time) || time < BAKERY.pickupOpen || time > BAKERY.pickupClose || time % BAKERY.pickupStep) {
    errors.time = `Pick a time between ${fmtTime(BAKERY.pickupOpen)} and ${fmtTime(BAKERY.pickupClose)}.`;
  } else if (time < earliest) {
    const late = priced.lines.filter((l) => l.ready > time).map((l) => MENU_BY_ID[l.id].phrase);
    errors.time = `${cap(listJoin(late))} ${late.length > 1 ? 'come' : 'comes'} out at ${fmtTime(earliest)}. Pick ${fmtTime(earliest)} or later.`;
  }

  const name = String((input && input.name) || '').replace(/\s+/g, ' ').trim();
  if (name.length < 2) errors.name = 'Add the name we should call out.';
  else if (name.length > 60) errors.name = 'Keep the name under 60 characters.';

  const phone = normalizePhone(input && input.phone);
  if (phone.length < 9 || phone.length > 15) errors.phone = 'Add a mobile number we can WhatsApp, like 012 345 6789.';

  const notes = String((input && input.notes) || '').trim();
  if (notes.length > 300) errors.notes = 'Keep notes under 300 characters.';

  const ok = Object.keys(errors).length === 0;
  return {
    ok,
    errors,
    order: ok ? { items: priced.lines, total: priced.total, count: priced.count, date, time, name, phone, notes } : null,
  };
}

export function listJoin(arr) {
  if (arr.length <= 1) return arr.join('');
  return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
}

function cap(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** The WhatsApp link staff tap to tell a customer the order is ready. */
export function readyMessageLink(order) {
  const text = `Hi ${order.name}, your Lima Pagi order ${order.code} is ready to collect. See you soon.`;
  return `https://wa.me/${order.phone}?text=${encodeURIComponent(text)}`;
}
