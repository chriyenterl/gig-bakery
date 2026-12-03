// Lima Pagi page code: builds the shelf and the menu from js/menu.js, runs the
// two bespoke scenes (the hero planes and the oven-clock shelf) off the
// engine's --sc-p, and runs the order docket with its pickup clock.

import { MENU, MENU_BY_ID, BAKERY } from './menu.js';
import { fmtRM, fmtTime, fmtDate, pickupDates, earliestPickup, checkOrder, hhmm, listJoin } from './rules.js';
import { placeOrder, MODE } from './store.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// How big each cut-out sits relative to its slot, so a tart reads smaller
// than a loaf the way it would on a real shelf.
const SCALE = { sourdough: 0.94, croissant: 1, milkloaf: 0.9, eggtart: 0.66, gularoll: 0.84, baguette: 1.04, cheesecake: 0.72 };
const SHORT = { sourdough: 'Sourdough', croissant: 'Croissant', milkloaf: 'Milk loaf', eggtart: 'Egg tart', gularoll: 'Gula roll', baguette: 'Baguette', cheesecake: 'Cheesecake' };
const ALT = {
  sourdough: 'A round country sourdough loaf, scored and floured',
  croissant: 'A golden butter croissant',
  milkloaf: 'A tall, soft milk loaf',
  eggtart: 'An egg tart with a caramelised custard top',
  gularoll: 'A stack of glazed cinnamon rolls',
  baguette: 'A floured baguette',
  cheesecake: 'A slice of burnt cheesecake',
};
const src = (m, w) => `assets/${m.img}-${w}.webp`;
const h420 = (m) => Math.round((m.h * 420) / 960);
const ICON = {
  minus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
};

// ------------------------------------------------------------ build ----

const SHELF = { sourdough: 0.66, croissant: 0.74, milkloaf: 0.64, eggtart: 0.48, gularoll: 0.6, baguette: 0.8, cheesecake: 0.52 };
$('[data-shelf]').innerHTML = MENU.map((m) => `
  <li class="batch__item" data-id="${m.id}" style="--s:${SHELF[m.id]}">
    <div class="batch__pic"><img src="${src(m, 420)}" width="420" height="${h420(m)}" alt="" decoding="async"></div>
    <div class="batch__plank" aria-hidden="true"></div>
    <p class="batch__label"><span class="batch__time">${fmtTime(m.ready)}</span> <span class="batch__name">${esc(m.name)}</span></p>
  </li>`).join('') + `
  <li class="batch__item batch__item--sign">
    <div class="batch__pic"><p class="batch__end" data-sc-cue="0.86 1 0.05 0">All of it out by ${fmtTime(Math.max(...MENU.map((m) => m.ready)))}.</p></div>
    <div class="batch__plank" aria-hidden="true"></div>
    <p class="batch__label" aria-hidden="true">&nbsp;</p>
  </li>`;

$('[data-menu]').innerHTML = MENU.map((m) => `
  <li class="item" id="item-${m.id}" data-id="${m.id}" style="--s:${SCALE[m.id]}">
    <div class="item__img" data-sc-tilt="6"><img src="${src(m, 420)}" width="420" height="${h420(m)}" alt="${esc(ALT[m.id])}" loading="lazy" decoding="async"></div>
    <div class="item__label">
      <h3 class="item__name">${esc(m.name)}</h3>
      <p class="item__what">${esc(m.what)}</p>
      <dl class="item__facts">
        <div class="ready"><dt>Ready</dt><dd>${fmtTime(m.ready)}</dd></div>
        <div><dt>Price</dt><dd>${fmtRM(m.price)}</dd></div>
      </dl>
    </div>
    <div class="qty" role="group" aria-label="${esc(m.name)}, how many">
      <button type="button" data-dec aria-label="One fewer ${esc(m.name)}">${ICON.minus}</button>
      <output aria-live="polite">0</output>
      <button type="button" data-inc aria-label="One more ${esc(m.name)}">${ICON.plus}</button>
    </div>
  </li>`).join('');

$('[data-index]').innerHTML = MENU.map((m) => `
  <li><a href="#item-${m.id}" data-id="${m.id}"><time>${fmtTime(m.ready).replace(/am|pm/, '')}</time><span>${SHORT[m.id]}<span class="n" data-n></span></span></a></li>`).join('');

window.ScrollCraft.mount(document.body);

// ------------------------------------------------------- the scenes ----

const hero = $('[data-hero]');
const P = Object.fromEntries($$('[data-plane]', hero).map((el) => [el.dataset.plane, el]));
const batch = $('[data-batch]');
const bstage = $('.batch__stage', batch);
const clockEl = $('[data-clock]', batch);
const items = $$('.batch__item[data-id]', batch).map((el) => ({ el, ready: MENU_BY_ID[el.dataset.id].ready }));

const readP = (el) => parseFloat(el.style.getPropertyValue('--sc-p')) || 0;
const near = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -innerHeight * 0.5 && r.top < innerHeight * 1.5; };
const ease = (t) => 1 - Math.pow(1 - t, 2);

let ptr = { x: 0, y: 0, tx: 0, ty: 0 };
if (!reduce) {
  addEventListener('pointermove', (e) => {
    if (!fine.matches) return;
    ptr.tx = (e.clientX / innerWidth) * 2 - 1;
    ptr.ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
}

function heroFrame(p) {
  const vh = innerHeight / 100;
  const e = reduce ? 0 : ease(p);
  const mx = ptr.x, my = ptr.y;
  const t = (x, y, extra = '') => `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${extra}`;
  P.far.style.transform = t(mx * -6, -2 * vh * e + my * -4, `scale(${(1.04 + 0.08 * e).toFixed(4)})`);
  P.glow.style.opacity = (0.72 + 0.28 * e).toFixed(3);
  // The wordmark sits just under the bar, so it may only drift a little before
  // it would run into the bar's own mark.
  P.mark.style.transform = t(mx * -10, -(innerWidth > 860 ? 3.5 : 1.2) * vh * e + my * -6);
  P.mark.style.opacity = (1 - clamp((p - 0.6) / 0.4) * 0.6).toFixed(3);
  P.subject.style.transform = t(mx * -16, -13 * vh * e + my * -8, `scale(${(1 + 0.05 * e).toFixed(4)})`);
  P.dust.style.transform = t(mx * -22, (-4 + 18 * e) * vh);
  P.dust.style.opacity = (0.5 * (1 - 0.6 * e)).toFixed(3);
  P.near.style.transform = t(mx * -36, (14 - 46 * e) * vh + my * -12, `rotate(${(-7 + 5 * e).toFixed(2)}deg)`);
  P.veil.style.opacity = reduce ? '0' : (clamp((p - 0.7) / 0.3) * 0.8).toFixed(3);
}

// The oven clock. Silence until p = 0.12, then 4:30am to 7:40am.
const C0 = 4 * 60 + 30, C1 = 7 * 60 + 40, Q0 = 0.12, Q1 = 0.86;
let lastMinute = -1;
function batchFrame(p) {
  const t = p <= Q0 ? C0 : p >= Q1 ? C1 : C0 + (C1 - C0) * ((p - Q0) / (Q1 - Q0));
  const minute = Math.floor(t);
  let landed = 0;
  for (const it of items) {
    const land = clamp((t - it.ready) / 9);
    const steam = it.ready <= t ? clamp((t - it.ready) / 6) * (1 - clamp((t - it.ready - 8) / 24)) : 0;
    it.el.style.setProperty('--land', land.toFixed(3));
    it.el.style.setProperty('--steam', steam.toFixed(3));
    if (land > 0.5) landed++;
  }
  bstage.style.setProperty('--heat', clamp((t - 300) / 130).toFixed(3));
  bstage.style.setProperty('--sun', clamp((t - 415) / 40).toFixed(3));
  if (minute !== lastMinute) {
    lastMinute = minute;
    clockEl.textContent = fmtTime(minute).replace(/am|pm/, '');
    bstage.setAttribute('data-sc-verify-state', `${clockEl.textContent}|${landed}`);
  }
}

let heroP = -1, batchP = -1;
function frame() {
  ptr.x += (ptr.tx - ptr.x) * 0.08;
  ptr.y += (ptr.ty - ptr.y) * 0.08;
  const moving = Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > 0.002;
  if (near(hero)) {
    const p = readP(hero);
    if (p !== heroP || moving) { heroP = p; heroFrame(p); }
  }
  if (near(batch)) {
    const p = readP(batch);
    if (p !== batchP) { batchP = p; batchFrame(p); }
  }
  requestAnimationFrame(frame);
}
heroFrame(0);
batchFrame(0);
requestAnimationFrame(frame);

// ---------------------------------------------------------- basket -----

const BASKET_KEY = 'lima-pagi-basket';
let basket = {};
try { basket = JSON.parse(localStorage.getItem(BASKET_KEY)) || {}; } catch { basket = {}; }
for (const id of Object.keys(basket)) if (!MENU_BY_ID[id] || !(basket[id] > 0)) delete basket[id];
const saveBasket = () => { try { localStorage.setItem(BASKET_KEY, JSON.stringify(basket)); } catch { /* private window */ } };
const basketIds = () => MENU.filter((m) => basket[m.id]).map((m) => m.id);

const rows = Object.fromEntries($$('.item').map((el) => [el.dataset.id, el]));
const indexLinks = Object.fromEntries($$('[data-index] a').map((a) => [a.dataset.id, a]));
const form = $('[data-form]');
const done = $('[data-done]');
const barOrder = $('[data-bar-order]');
const range = $('[data-time]');

$('[data-menu]').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = btn.closest('.item').dataset.id;
  const q = basket[id] || 0;
  setQty(id, btn.hasAttribute('data-inc') ? q + 1 : q - 1);
});

function setQty(id, q) {
  q = clamp(q, 0, BAKERY.maxPerItem);
  if (q) basket[id] = q; else delete basket[id];
  saveBasket();
  showError('items', '');
  render();
}

function render() {
  let count = 0, total = 0;
  for (const m of MENU) {
    const q = basket[m.id] || 0;
    const row = rows[m.id];
    $('output', row).textContent = q;
    $('[data-dec]', row).disabled = q === 0;
    $('[data-inc]', row).disabled = q >= BAKERY.maxPerItem;
    row.toggleAttribute('data-in-basket', q > 0);
    $('[data-n]', indexLinks[m.id]).textContent = q ? `×${q}` : '';
    count += q; total += q * m.price;
  }

  const lines = MENU.filter((m) => basket[m.id]);
  $('[data-lines]').innerHTML = lines.map((m) => `<li><span class="q">${basket[m.id]}×</span><span>${esc(m.name)}</span><span>${fmtRM(basket[m.id] * m.price)}</span></li>`).join('');
  $('[data-empty]').hidden = lines.length > 0;
  $('[data-total]').textContent = fmtRM(total);
  $('[data-count]').textContent = count ? `${count} item${count > 1 ? 's' : ''}` : 'Nothing yet';

  if (count) {
    barOrder.innerHTML = `Your order <span class="num">· ${count}</span>`;
    barOrder.href = '#order';
    barOrder.setAttribute('data-has-items', '');
  } else {
    barOrder.textContent = 'Order for pickup';
    barOrder.href = '#menu';
    barOrder.removeAttribute('data-has-items');
  }

  // Follow the earliest workable time until the visitor picks one themselves.
  const earliest = earliestPickup(basketIds());
  if (!timeTouched && Number(range.value) < earliest) range.value = String(earliest);
  renderPickup();
}

// ------------------------------------------------------ pickup clock ---

const dates = pickupDates();
let chosenDate = dates[0] ? dates[0].date : '';
$('[data-days]').innerHTML = dates.slice(0, 5).map((d, i) => `
  <label class="day"><input type="radio" name="day" value="${d.date}" ${i === 0 ? 'checked' : ''}><span>${i === 0 ? 'Tomorrow, ' : ''}${d.label}</span></label>`).join('');
// "Tomorrow" is only true before the 9pm cut-off.
if (dates[0] && dates[0].date !== pickupDatesTomorrow()) $('.day span').textContent = dates[0].label;
function pickupDatesTomorrow() {
  const d = new Date(Date.now() + BAKERY.timezoneOffsetMinutes * 60000 + 86400000);
  return d.toISOString().slice(0, 10);
}
$('[data-days]').addEventListener('change', (e) => { chosenDate = e.target.value; showError('date', ''); });

let timeTouched = false;
range.addEventListener('input', () => { timeTouched = true; showError('time', ''); renderPickup(); });

function dawnFor(t) {
  if (t <= 390) return 0;
  if (t <= 445) return ((t - 390) / 55) * 0.55;
  return clamp(0.55 + ((t - 445) / 95) * 0.45);
}

function renderPickup() {
  const t = Number(range.value);
  const label = fmtTime(t);
  $('[data-time-out]').textContent = label;
  range.setAttribute('aria-valuetext', label);
  document.documentElement.style.setProperty('--dawn', dawnFor(t).toFixed(3));

  const ids = basketIds();
  const mini = $('[data-mini]');
  const status = $('[data-time-status]');
  const submit = $('[data-submit]');
  if (!ids.length) {
    mini.innerHTML = '<li class="mini__empty">Your things will sit here.</li>';
    status.textContent = "Add something and see what's out by then.";
    status.removeAttribute('data-late');
    submit.disabled = false;
    submit.textContent = 'Place order';
    return;
  }
  mini.innerHTML = ids.map((id) => {
    const m = MENU_BY_ID[id];
    const out = m.ready <= t;
    return `<li class="${out ? 'is-out' : 'is-oven'}"><img src="${src(m, 420)}" alt=""><span class="t">${out ? 'out ' : ''}${fmtTime(m.ready).replace(/am|pm/, '')}</span>${basket[id] > 1 ? `<span class="x">×${basket[id]}</span>` : ''}</li>`;
  }).join('');

  const late = ids.map((id) => MENU_BY_ID[id]).filter((m) => m.ready > t);
  const earliest = earliestPickup(ids);
  if (late.length) {
    const names = listJoin(late.map((m) => m.phrase));
    status.innerHTML = `At ${label} your ${esc(names)} ${late.length > 1 ? 'are' : 'is'} still in the oven. <button type="button" class="snap" data-snap>Collect at ${fmtTime(earliest)}</button>`;
    status.setAttribute('data-late', '');
    submit.disabled = true;
    submit.textContent = `Pick ${fmtTime(earliest)} or later`;
  } else {
    status.textContent = ids.length === 1 ? `It's out of the oven by ${label}.` : `All of it is out of the oven by ${label}.`;
    status.removeAttribute('data-late');
    submit.disabled = false;
    submit.textContent = 'Place order';
  }
}

$('[data-pickup]').addEventListener('click', (e) => {
  if (!e.target.closest('[data-snap]')) return;
  range.value = String(earliestPickup(basketIds()));
  timeTouched = true;
  renderPickup();
  range.focus();
});

// ----------------------------------------------------------- submit ----

function showError(field, msg) {
  const el = $(`[data-error="${field}"]`);
  if (el) el.textContent = msg || '';
  const input = { name: '#f-name', phone: '#f-phone', notes: '#f-notes' }[field];
  if (input) $(input).setAttribute('aria-invalid', msg ? 'true' : 'false');
}

for (const [field, sel] of [['name', '#f-name'], ['phone', '#f-phone'], ['notes', '#f-notes']]) {
  $(sel).addEventListener('input', () => showError(field, ''));
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (form.elements.namedItem('website').value) return; // a bot filled the hidden field
  const input = {
    items: basketIds().map((id) => ({ id, qty: basket[id] })),
    date: chosenDate,
    time: hhmm(Number(range.value)),
    name: $('#f-name').value,
    phone: $('#f-phone').value,
    notes: $('#f-notes').value,
  };
  ['items', 'date', 'time', 'name', 'phone', 'notes', 'form'].forEach((f) => showError(f, ''));
  const check = checkOrder(input);
  if (!check.ok) return showErrors(check.errors);

  const submit = $('[data-submit]');
  submit.disabled = true;
  submit.textContent = 'Placing your order';
  const r = await placeOrder(input);
  submit.disabled = false;
  submit.textContent = 'Place order';
  if (!r.ok) {
    if (r.errors) return showErrors(r.errors);
    return showError('form', r.error || 'Something went wrong. Please try again.');
  }

  const o = r.order;
  $('[data-done-code]').textContent = o.code;
  $('[data-done-when]').textContent = `Collect ${fmtDate(o.date)} at ${fmtTime(check.order.time)}. ${fmtRM(check.order.total)}, pay at the counter.`;
  $('[data-done-mode]').textContent = MODE === 'demo'
    ? 'Demo mode: this order is saved in this browser only. Open the staff order list on this computer to see it arrive.'
    : "We'll WhatsApp you when it's ready.";
  basket = {};
  saveBasket();
  form.reset();
  timeTouched = false;
  range.value = '420';
  $('.day input').checked = true;
  chosenDate = dates[0] ? dates[0].date : '';
  render();
  form.hidden = true;
  done.hidden = false;
  done.focus();
});

function showErrors(errors) {
  let first = null;
  for (const [f, msg] of Object.entries(errors)) {
    showError(f, msg);
    if (!first) first = f;
  }
  const target = { name: '#f-name', phone: '#f-phone', notes: '#f-notes', time: '#pickup-time', date: '.day input', items: '[data-menu] [data-inc]' }[first];
  if (target) $(target).focus();
}

$('[data-again]').addEventListener('click', () => {
  done.hidden = true;
  form.hidden = false;
  $('#order').scrollIntoView({ block: 'start' });
  $('[data-menu] [data-inc]').focus({ preventScroll: true });
});

// ------------------------------------------------------------ index ----

const io = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    for (const a of Object.values(indexLinks)) a.removeAttribute('aria-current');
    const a = indexLinks[en.target.dataset.id];
    a.setAttribute('aria-current', 'true');
    const strip = a.closest('[data-index]');
    if (strip.scrollWidth > strip.clientWidth) {
      strip.scrollTo({ left: a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
    }
  }
}, { rootMargin: '-42% 0px -52% 0px' });
Object.values(rows).forEach((r) => io.observe(r));

render();
