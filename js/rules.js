// Order rules, shared by the page, the demo store and the server. Pure
// functions only. All dates are the bakery's calendar (Malaysia time), whatever
// timezone the visitor's device is in. The season's settings are in season.js.

import { SEASON, MENU_BY_ID, SLOT_BY_ID } from './season.js';

export const STATUSES = ['new', 'ready', 'collected', 'cancelled'];

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fmtRM(sen) {
  return 'RM ' + (sen / 100).toFixed(sen % 100 ? 2 : 0);
}

/** The bakery's local date for a UTC instant. */
export function localNow(nowMs = Date.now()) {
  const d = new Date(nowMs + SEASON.timezoneOffsetMinutes * 60000);
  return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export function addDays(date, n) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "2026-12-24" -> "Thu 24 Dec" */
export function fmtDate(date) {
  const d = new Date(date + 'T00:00:00Z');
  return `${DAY[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
}

export function slotLabel(startOrId) {
  const s = typeof startOrId === 'number' ? SEASON.slots.find((x) => x.start === startOrId) : SLOT_BY_ID[startOrId];
  return s ? s.label : '';
}

export function isOpen(nowMs = Date.now()) {
  return nowMs <= Date.parse(SEASON.orderUntil);
}

/** The pickup days an order placed now can still choose. */
export function pickupDates(nowMs = Date.now()) {
  if (!isOpen(nowMs)) return [];
  const earliest = addDays(localNow(nowMs).date, SEASON.leadDays);
  return SEASON.pickupDays.filter((d) => d >= earliest).map((date) => ({ date, label: fmtDate(date) }));
}

/** Plaque text: printable, single spaces, at most messageMax characters. */
export function cleanMessage(raw) {
  return String(raw || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
}

/** Turn [{id, qty, msg}] into priced lines. Unknown ids and bad quantities are errors. */
export function priceItems(items) {
  const errors = [];
  if (!Array.isArray(items)) return { lines: [], total: 0, count: 0, errors: ['Your order is empty.'] };
  const merged = new Map();
  for (const it of items) {
    const m = it && MENU_BY_ID[it.id];
    const qty = it && Number(it.qty);
    if (!m) { errors.push('A cake in your order is no longer on the menu.'); continue; }
    if (!Number.isInteger(qty) || qty < 1) continue;
    const msg = cleanMessage(it.msg);
    if (msg.length > SEASON.messageMax) errors.push(`Keep each message to ${SEASON.messageMax} letters.`);
    const prev = merged.get(m.id);
    merged.set(m.id, { qty: (prev ? prev.qty : 0) + qty, msg: msg || (prev ? prev.msg : '') });
  }
  const lines = [];
  let total = 0, count = 0;
  for (const [id, { qty, msg }] of merged) {
    const m = MENU_BY_ID[id];
    if (qty > SEASON.maxPerItem) errors.push(`Up to ${SEASON.maxPerItem} of each cake per order.`);
    lines.push({ id, name: m.name, size: m.size, qty, unit: m.price, total: m.price * qty, msg });
    total += m.price * qty;
    count += qty;
  }
  if (!lines.length) errors.push('Your order is empty.');
  if (count > SEASON.maxItems) errors.push(`Up to ${SEASON.maxItems} cakes per order. Call us for bigger orders.`);
  return { lines, total, count, errors };
}

/** Malaysian numbers to international digits: "012-345 6789" -> "60123456789". */
export function normalizePhone(raw) {
  let d = String(raw || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('0')) d = '60' + d.slice(1);
  return d.replace(/\D/g, '');
}

/**
 * Check a whole order. Returns { ok, errors: {field: message}, order } where
 * order is the cleaned, server-priced version. The client runs this to show
 * messages; the server runs it again and trusts nothing the client sent.
 */
export function checkOrder(input, nowMs = Date.now()) {
  const errors = {};
  if (!isOpen(nowMs)) {
    return { ok: false, errors: { form: SEASON.closedNote }, order: null };
  }
  const priced = priceItems(input && input.items);
  if (priced.errors.length) errors.items = priced.errors[0];

  const date = String((input && input.date) || '');
  if (!pickupDates(nowMs).some((d) => d.date === date)) errors.date = 'Pick one of the days shown.';

  const slot = SLOT_BY_ID[String((input && input.slot) || '')];
  if (!slot) errors.slot = 'Pick a time to collect.';

  const name = String((input && input.name) || '').replace(/\s+/g, ' ').trim();
  if (name.length < 2) errors.name = 'Add the name the order is under.';
  else if (name.length > 60) errors.name = 'Keep the name under 60 characters.';

  const phone = normalizePhone(input && input.phone);
  if (phone.length < 9 || phone.length > 15) errors.phone = 'Add a mobile number we can WhatsApp, like 012 345 6789.';

  const notes = String((input && input.notes) || '').trim();
  if (notes.length > 300) errors.notes = 'Keep notes under 300 characters.';

  const ok = Object.keys(errors).length === 0;
  return {
    ok,
    errors,
    order: ok ? { items: priced.lines, total: priced.total, count: priced.count, date, slot: slot.id, time: slot.start, name, phone, notes } : null,
  };
}

/** The WhatsApp link staff tap to tell a customer the order is ready. */
export function readyMessageLink(order) {
  const text = `Hi ${order.name}, your ${SEASON.bakery} ${SEASON.name} order ${order.code} is ready to collect. See you soon.`;
  return `https://wa.me/${order.phone}?text=${encodeURIComponent(text)}`;
}
