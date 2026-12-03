// The staff order list: New -> Ready -> Collected, a "to bake" count for the
// chosen day, and a WhatsApp button that tells the customer it's ready.

import { MENU, MENU_BY_ID } from './menu.js';
import { fmtRM, fmtTime, fmtDate, localNow, addDays, parseTime, readyMessageLink } from './rules.js';
import { MODE, staffStatus, login, logout, listOrders, setStatus, clearDemo } from './store.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TABS = [
  { id: 'new', label: 'New' },
  { id: 'ready', label: 'Ready' },
  { id: 'collected', label: 'Collected' },
  { id: 'cancelled', label: 'Cancelled' },
];
let orders = [];
let tab = 'new';
let day = 'upcoming';
let timer = null;

$('[data-mode]').textContent = MODE === 'demo' ? 'Demo mode: orders saved in this browser' : '';

async function start() {
  const s = await staffStatus();
  if (!s.signedIn) return showSignin();
  $('[data-signin]').hidden = true;
  $('[data-board]').hidden = false;
  $('[data-signout]').hidden = MODE === 'demo';
  $('[data-demo-tools]').hidden = MODE !== 'demo';
  await refresh();
  clearInterval(timer);
  timer = setInterval(refresh, MODE === 'demo' ? 5000 : 30000);
}

function showSignin() {
  $('[data-board]').hidden = true;
  $('[data-signin]').hidden = false;
  $('[data-signout]').hidden = true;
  $('#passcode').focus();
}

$('[data-signin-form]').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('[data-signin-error]');
  err.textContent = '';
  const r = await login($('#passcode').value.trim());
  if (!r.ok) {
    err.textContent = r.status === 429 ? 'Too many tries. Wait a few minutes and try again.' : (r.error || "That passcode didn't work.");
    return;
  }
  $('#passcode').value = '';
  start();
});

$('[data-signout]').addEventListener('click', async () => {
  clearInterval(timer);
  await logout();
  showSignin();
});

$('[data-clear]').addEventListener('click', () => {
  if (!confirm('Clear all demo orders saved in this browser?')) return;
  clearDemo();
  refresh();
});

async function refresh() {
  const r = await listOrders();
  if (!r.ok) {
    if (r.status === 401) return showSignin();
    $('[data-updated]').textContent = r.error || "Couldn't load orders.";
    return;
  }
  orders = r.orders || [];
  const now = new Date();
  $('[data-updated]').textContent = `Updated ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
  render();
}

function inDay(o) {
  const today = localNow().date;
  if (day === 'upcoming') return o.date >= today;
  if (day === 'all') return true;
  return o.date === day;
}

function render() {
  const today = localNow().date;
  const dates = [...new Set(orders.map((o) => o.date))].filter((d) => d >= today).sort();
  const dayChips = [
    { id: 'upcoming', label: 'All upcoming' },
    ...dates.map((d) => ({ id: d, label: d === today ? `Today, ${fmtDate(d)}` : d === addDays(today, 1) ? `Tomorrow, ${fmtDate(d)}` : fmtDate(d) })),
    { id: 'all', label: 'Everything' },
  ];
  if (!dayChips.some((c) => c.id === day)) day = 'upcoming';
  $('[data-days]').innerHTML = dayChips.map((c) => `<button type="button" class="chip" data-day="${c.id}" aria-pressed="${c.id === day}">${esc(c.label)}</button>`).join('');

  const pool = orders.filter(inDay);
  $('[data-tabs]').innerHTML = TABS.map((t) => {
    const n = pool.filter((o) => o.status === t.id).length;
    return `<button type="button" class="tab" role="tab" data-tab="${t.id}" aria-selected="${t.id === tab}">${t.label}<span class="c">${n}</span></button>`;
  }).join('');

  // What has to come out of the oven for these orders (everything not cancelled).
  const need = {};
  for (const o of pool) if (o.status !== 'cancelled') for (const it of o.items) need[it.id] = (need[it.id] || 0) + it.qty;
  const bake = MENU.filter((m) => need[m.id]);
  $('[data-bake]').hidden = !bake.length;
  $('[data-bake-list]').innerHTML = bake.map((m) => `<li><b>${need[m.id]}</b>${esc(m.name)} <span class="docket__small">by ${fmtTime(m.ready)}</span></li>`).join('');

  const list = pool.filter((o) => o.status === tab).sort((a, b) => (a.date + pad(a.time)).localeCompare(b.date + pad(b.time)));
  $('[data-empty]').hidden = list.length > 0;
  $('[data-orders]').innerHTML = list.map(ticket).join('');
}

const pad = (t) => String(typeof t === 'number' ? t : parseTime(t)).padStart(4, '0');

function ticket(o) {
  const time = typeof o.time === 'number' ? o.time : parseTime(o.time);
  const items = o.items.map((it) => `<li><span class="q">${it.qty}×</span><span>${esc(it.name || (MENU_BY_ID[it.id] || {}).name)}</span><span>${fmtRM(it.total)}</span></li>`).join('');
  const phone = String(o.phone || '');
  const acts = {
    new: `<button class="cta" data-set="ready">Mark ready</button><button class="cta cta--ghost" data-set="cancelled">Cancel</button>`,
    ready: `<a class="cta wa" href="${esc(readyMessageLink(o))}" target="_blank" rel="noopener">WhatsApp: it's ready</a><button class="cta" data-set="collected">Collected</button><button class="cta cta--ghost" data-set="new">Back to new</button>`,
    collected: `<button class="cta cta--ghost" data-set="ready">Undo</button>`,
    cancelled: `<button class="cta cta--ghost" data-set="new">Restore</button>`,
  }[o.status] || '';
  return `<article class="ticket" data-id="${esc(o.id)}" data-status="${esc(o.status)}">
    <div class="ticket__top"><span class="ticket__code">${esc(o.code)}</span><span class="ticket__when">${esc(fmtDate(o.date))}<br>${esc(fmtTime(time))}</span></div>
    <div class="ticket__who"><strong>${esc(o.name)}</strong><a href="tel:+${esc(phone)}">+${esc(phone)}</a></div>
    <ul class="ticket__items">${items}</ul>
    <div class="ticket__total"><span>Pay at counter</span><span>${fmtRM(o.total)}</span></div>
    ${o.notes ? `<p class="ticket__notes">${esc(o.notes)}</p>` : ''}
    <div class="ticket__actions">${acts}</div>
  </article>`;
}

document.addEventListener('click', async (e) => {
  const d = e.target.closest('[data-day]');
  if (d) { day = d.dataset.day; return render(); }
  const t = e.target.closest('[data-tab]');
  if (t) { tab = t.dataset.tab; return render(); }
  const s = e.target.closest('[data-set]');
  if (s) {
    const card = s.closest('.ticket');
    s.disabled = true;
    const r = await setStatus(card.dataset.id, s.dataset.set);
    if (!r.ok) { s.disabled = false; alert(r.error || "Couldn't update that order."); return; }
    const o = orders.find((x) => x.id === card.dataset.id);
    if (o) o.status = s.dataset.set;
    render();
  }
});

addEventListener('storage', (e) => { if (MODE === 'demo' && e.key && e.key.startsWith('lima-pagi-demo')) refresh(); });

start();
