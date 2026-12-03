// Lima Pagi Christmas page code: builds the table and the order sheet from
// js/season.js, runs the bespoke scenes off the engine's --sc-p, and runs the
// order sheet with its signature: your message, piped on the plaque.

import { SEASON, MENU, MENU_BY_ID } from './season.js';
import { fmtRM, fmtDate, pickupDates, checkOrder, isOpen, slotLabel } from './rules.js';
import { placeOrder, MODE } from './store.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const src = (m, w) => `assets/xmas/${m.img}-${w}.webp`;
const hAt = (m, w) => Math.round((m.h * w) / m.w);
const ICON = {
  minus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
};
// How large each cut-out stands on the table, so a log reads long and a tall
// cake reads tall instead of every photo filling the same box.
const TABLE_SCALE = { ribbon: 1, reindeer: 0.78, yulelog: 0.98, santa: 0.86, redvelvet: 0.92, tiramisu: 0.86 };
const plaqueVars = (m) => `--px:${m.plaque.x}%;--py:${m.plaque.y}%;--pw:${m.plaque.w}%;--pr:${m.plaque.r}deg`;

// ------------------------------------------------------------ build ----

$('.table__end').insertAdjacentHTML('beforebegin', MENU.map((m) => `
  <article class="tcake" data-id="${m.id}" style="--s:${TABLE_SCALE[m.id] || 0.9}">
    <figure class="tcake__fig"><span class="shadow" aria-hidden="true"></span><img src="${src(m, 900)}" width="900" height="${m.h}" alt="${esc(m.name)}" loading="lazy" decoding="async"></figure>
    <div class="tcake__label">
      <h3 class="tcake__name">${esc(m.name)}</h3>
      <p class="tcake__meta">${esc(m.size)} · <strong>${fmtRM(m.price)}</strong></p>
      <button class="cta cta--small tcake__add" type="button" data-add="${m.id}" data-closed-hide>Add to pre-order</button>
    </div>
  </article>`).join(''));

$('[data-pick]').innerHTML = MENU.map((m) => `
  <li data-id="${m.id}">
    <img src="${src(m, 440)}" width="440" height="${hAt(m, 440)}" alt="" loading="lazy">
    <div><p class="pick__name">${esc(m.name)}</p><p class="pick__meta">${esc(m.size)} · ${fmtRM(m.price)}</p></div>
    <div class="qty" role="group" aria-label="${esc(m.name)}, how many">
      <button type="button" data-dec aria-label="One fewer ${esc(m.name)}">${ICON.minus}</button>
      <output aria-live="polite">0</output>
      <button type="button" data-inc aria-label="One more ${esc(m.name)}">${ICON.plus}</button>
    </div>
  </li>`).join('');

// Closed after the deadline: the page still shows the cakes, the ordering goes.
const open = isOpen() && pickupDates().length > 0;
if (!open) {
  $$('[data-closed-hide]').forEach((el) => { el.hidden = true; });
  $$('[data-closed-show]').forEach((el) => { el.hidden = false; });
  $('.hero__closed').textContent = SEASON.closedNote;
  $('.sheet__closedline').textContent = SEASON.closedNote;
  $('.bar__order').firstChild.textContent = 'Pre-orders closed';
}

window.ScrollCraft.mount(document.body);

// ------------------------------------------------------- the scenes ----

const hero = $('[data-hero]');
const H = Object.fromEntries($$('[data-plane]', hero).map((el) => [el.dataset.plane, el]));
const table = $('[data-table]');
const tstage = $('.table__stage', table);
const T = Object.fromEntries($$('[data-plane]', table).map((el) => [el.dataset.plane, el]));
const rail = $('[data-rail]', table);
const plaqueAct = $('[data-plaque-act]');
const demoText = $('[data-demo-text]');
const DEMO = 'Merry Christmas, Mak';
demoText.style.setProperty('--len', Math.max(DEMO.length, 10));

const readP = (el) => parseFloat(el.style.getPropertyValue('--sc-p')) || 0;
const nearView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -innerHeight * 0.5 && r.top < innerHeight * 1.5; };
const ease = (t) => 1 - Math.pow(1 - t, 2);
const tr = (x, y, extra = '') => `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${extra}`;

const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
if (!reduce) addEventListener('pointermove', (e) => {
  if (!fine.matches) return;
  ptr.tx = (e.clientX / innerWidth) * 2 - 1;
  ptr.ty = (e.clientY / innerHeight) * 2 - 1;
}, { passive: true });

function heroFrame(p) {
  const vh = innerHeight / 100;
  const e = reduce ? 0 : ease(p);
  const { x: mx, y: my } = ptr;
  H.far.style.transform = tr(mx * -6, -2 * vh * e + my * -3, `scale(${(1.05 + 0.06 * e).toFixed(4)})`);
  H.lights.style.transform = tr(mx * -10, -5 * vh * e);
  H.title.style.transform = tr(mx * -8, -4 * vh * e + my * -4);
  H.cake.style.transform = tr(mx * -14, -9 * vh * e + my * -6, `scale(${(1 + 0.07 * e).toFixed(4)})`);
  H.near.style.transform = tr(mx * -28 - 3 * vh * e, -26 * vh * e, `scale(${(1 + 0.18 * e).toFixed(4)})`);
  H.veil.style.opacity = reduce ? '0' : (clamp((p - 0.72) / 0.28) * 0.85).toFixed(3);
}

let travel = 0;
const measure = () => { travel = Math.max(0, rail.scrollWidth - innerWidth) * 1.03; };
addEventListener('resize', measure);
document.fonts && document.fonts.ready.then(measure);

function tableFrame(p) {
  const vw = innerWidth / 100;
  tstage.style.setProperty('--up', (reduce ? 1 : clamp(p / 0.1)).toFixed(3));
  if (reduce) return;
  T.tfar.style.transform = tr(-p * 6 * vw, 0);
  T.tlights.style.transform = tr(-p * 14 * vw, 0);
  T.tnear.style.transform = tr(-p * travel * 1.45 + 30 * vw, 0);
}

let demoLen = -1;
function plaqueFrame(p) {
  const n = reduce ? DEMO.length : Math.round(clamp((p - 0.28) / 0.3) * DEMO.length);
  if (n !== demoLen) { demoLen = n; demoText.textContent = DEMO.slice(0, n); }
}

let hp = -1, tp = -1, pp = -1;
function frame() {
  ptr.x += (ptr.tx - ptr.x) * 0.08;
  ptr.y += (ptr.ty - ptr.y) * 0.08;
  const moving = Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > 0.002;
  if (nearView(hero)) { const p = readP(hero); if (p !== hp || moving) { hp = p; heroFrame(p); } }
  if (nearView(table)) { const p = readP(table); if (p !== tp) { tp = p; tableFrame(p); } }
  if (nearView(plaqueAct)) { const p = readP(plaqueAct); if (p !== pp) { pp = p; plaqueFrame(p); } }
  requestAnimationFrame(frame);
}
measure();
heroFrame(0);
tableFrame(0);
requestAnimationFrame(frame);

// Keyboard: the table is a pinned sideways rail, so a focused button can sit
// off screen. Park the act at the progress that brings its cake to the middle.
rail.addEventListener('focusin', (e) => {
  const card = e.target.closest('.tcake, .table__lead, .table__end');
  if (!card || !travel) return;
  const centre = card.offsetLeft + card.offsetWidth / 2;
  const p = clamp((centre - innerWidth / 2) / travel);
  const top = table.getBoundingClientRect().top + scrollY;
  const span = table.offsetHeight - innerHeight;
  scrollTo({ top: top + p * span, behavior: 'instant' });
});

// ------------------------------------------------------------ basket ---

const KEY = `lima-${SEASON.id}-basket`;
let basket = {};
try { basket = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { basket = {}; }
for (const id of Object.keys(basket)) {
  const b = basket[id];
  if (!MENU_BY_ID[id] || !b || !(b.qty > 0)) delete basket[id];
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(basket)); } catch { /* private window */ } };
const ids = () => MENU.filter((m) => basket[m.id]).map((m) => m.id);

function setQty(id, q) {
  q = clamp(q, 0, SEASON.maxPerItem);
  if (q) basket[id] = { qty: q, msg: (basket[id] && basket[id].msg) || '' };
  else delete basket[id];
  if (previewId === id && !q) previewId = null;
  save();
  showError('items', '');
  render();
}

const sheet = $('[data-sheet]');
const form = $('[data-form]');
const done = $('[data-done]');
let previewId = null;

function render() {
  let count = 0, total = 0;
  for (const m of MENU) {
    const q = basket[m.id] ? basket[m.id].qty : 0;
    const li = $(`[data-pick] li[data-id="${m.id}"]`);
    $('output', li).textContent = q;
    $('[data-dec]', li).disabled = q === 0;
    $('[data-inc]', li).disabled = q >= SEASON.maxPerItem;
    const add = $(`[data-add="${m.id}"]`);
    if (add) {
      add.textContent = q ? `In your order · ${q}` : 'Add to pre-order';
      add.toggleAttribute('data-in-order', q > 0);
    }
    count += q; total += q * m.price;
  }
  $('[data-bar-count]').textContent = count ? String(count) : '';
  $('[data-total]').textContent = fmtRM(total);
  $('[data-empty]').hidden = count > 0;
  renderLines();
  renderPreview();
}

// Lines are rebuilt only when the set of cakes changes, so typing in a
// message field never loses focus.
let lineKey = '';
function renderLines() {
  const list = ids();
  const key = list.map((id) => id + ':' + basket[id].qty).join(',');
  if (key === lineKey) return;
  lineKey = key;
  const focused = document.activeElement && document.activeElement.dataset.msg;
  previewHome.after(previewFig); // take the preview out before the lines are replaced
  $('[data-lines]').innerHTML = list.map((id) => {
    const m = MENU_BY_ID[id], b = basket[id];
    return `<li class="line" data-id="${id}">
      <div class="line__top"><span class="line__q">${b.qty}×</span><span>${esc(m.name)}</span><span>${fmtRM(m.price * b.qty)}</span></div>
      <label class="line__msg"><span class="sr-only">Message on the ${esc(m.name)} board</span>
        <input class="field__input" data-msg="${id}" maxlength="${SEASON.messageMax}" placeholder="Message on the board (optional)" value="${esc(b.msg || '')}" autocomplete="off">
        <span class="line__count" data-count-for="${id}">${(b.msg || '').length}/${SEASON.messageMax}</span>
      </label>
    </li>`;
  }).join('');
  if (focused) { const el = $(`[data-msg="${focused}"]`); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
}

// The preview lives under whichever cake's message is being written, so the
// plaque is always right beside the words, on a phone as much as on a desktop.
const previewFig = $('[data-preview]');
const previewHome = $('[data-lines]');
function renderPreview() {
  const list = ids();
  const fig = previewFig;
  if (!list.length) { fig.hidden = true; previewHome.after(fig); return; }
  const id = previewId && basket[previewId] ? previewId : list[0];
  const m = MENU_BY_ID[id];
  fig.hidden = false;
  const line = $(`.line[data-id="${id}"]`);
  if (line && fig.parentElement !== line) line.append(fig);
  const cake = $('[data-preview-cake]');
  cake.setAttribute('style', plaqueVars(m));
  const img = $('[data-preview-img]');
  if (img.dataset.id !== id) { img.src = src(m, 900); img.width = 900; img.height = m.h; img.alt = m.name; img.dataset.id = id; }
  const msg = basket[id].msg || '';
  const text = $('[data-preview-text]');
  text.textContent = msg;
  text.style.setProperty('--len', Math.max(msg.length, 10));
  $('[data-preview-cap]').textContent = msg ? `On the ${m.name} board` : `Type a message for the ${m.name} and it appears here`;
}

$('[data-pick]').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = btn.closest('li').dataset.id;
  const q = basket[id] ? basket[id].qty : 0;
  if (btn.hasAttribute('data-inc')) previewId = id;
  setQty(id, btn.hasAttribute('data-inc') ? q + 1 : q - 1);
});

$('[data-lines]').addEventListener('input', (e) => {
  const id = e.target.dataset.msg;
  if (!id || !basket[id]) return;
  // Kept as typed (spaces and all) so the cursor never jumps; rules.js cleans
  // it when the order is checked.
  basket[id].msg = e.target.value.slice(0, SEASON.messageMax);
  $(`[data-count-for="${id}"]`).textContent = `${basket[id].msg.length}/${SEASON.messageMax}`;
  previewId = id;
  save();
  renderPreview();
});
$('[data-lines]').addEventListener('focusin', (e) => {
  const id = e.target.dataset && e.target.dataset.msg;
  if (id) { previewId = id; renderPreview(); }
});

document.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  if (add) {
    const id = add.dataset.add;
    previewId = id;
    setQty(id, (basket[id] ? basket[id].qty : 0) + 1);
    return;
  }
  if (e.target.closest('[data-open-sheet]')) openSheet();
  if (e.target.closest('[data-close-sheet]')) sheet.close();
});

let opener = null;
function openSheet() {
  opener = document.activeElement;
  if (!done.hidden && form.hidden) { /* keep showing the confirmation */ }
  sheet.showModal();
  document.documentElement.style.overflow = 'hidden';
  const first = !open ? $('.sheet__x') : ids().length ? $('[data-msg]') || $('#f-name') : $('[data-pick] [data-inc]');
  if (first) first.focus({ preventScroll: true });
}
sheet.addEventListener('close', () => {
  document.documentElement.style.overflow = '';
  if (!done.hidden) { done.hidden = true; form.hidden = false; }
  if (opener && opener.focus) opener.focus({ preventScroll: true });
});
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); }); // click on the backdrop

// ------------------------------------------------------ day and time ---

const dates = pickupDates();
let chosenDate = '';
let chosenSlot = '';
$('[data-days]').innerHTML = dates.map((d) => `<label class="chip"><input type="radio" name="day" value="${d.date}"><span>${d.label}</span></label>`).join('');
$('[data-slots]').innerHTML = SEASON.slots.map((s) => `<label class="chip"><input type="radio" name="slot" value="${s.id}"><span>${s.label}</span></label>`).join('');
$('[data-days]').addEventListener('change', (e) => { chosenDate = e.target.value; showError('date', ''); });
$('[data-slots]').addEventListener('change', (e) => { chosenSlot = e.target.value; showError('slot', ''); });

// ------------------------------------------------------------ submit ---

const INPUT = { name: '#f-name', phone: '#f-phone', notes: '#f-notes' };
function showError(field, msg) {
  const el = $(`[data-error="${field}"]`);
  if (el) el.textContent = msg || '';
  if (INPUT[field]) $(INPUT[field]).setAttribute('aria-invalid', msg ? 'true' : 'false');
}
for (const [f, sel] of Object.entries(INPUT)) $(sel).addEventListener('input', () => showError(f, ''));

function showErrors(errors) {
  let first = null;
  for (const [f, msg] of Object.entries(errors)) { showError(f, msg); first = first || f; }
  const target = { name: '#f-name', phone: '#f-phone', notes: '#f-notes', date: '[data-days] input', slot: '[data-slots] input', items: '[data-pick] [data-inc]' }[first];
  if (target && $(target)) $(target).focus();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (form.elements.namedItem('website').value) return; // a bot filled the hidden field
  const input = {
    items: ids().map((id) => ({ id, qty: basket[id].qty, msg: basket[id].msg || '' })),
    date: chosenDate,
    slot: chosenSlot,
    name: $('#f-name').value,
    phone: $('#f-phone').value,
    notes: $('#f-notes').value,
  };
  ['items', 'date', 'slot', 'name', 'phone', 'notes', 'form'].forEach((f) => showError(f, ''));
  const check = checkOrder(input);
  if (!check.ok) return showErrors(check.errors);

  const submit = $('[data-submit]');
  submit.disabled = true;
  submit.textContent = 'Placing your pre-order';
  const r = await placeOrder(input);
  submit.disabled = false;
  submit.textContent = 'Place pre-order';
  if (!r.ok) return r.errors ? showErrors(r.errors) : showError('form', r.error || 'Something went wrong. Please try again.');

  const o = check.order;
  $('[data-done-code]').textContent = r.order.code;
  $('[data-done-when]').textContent = `Collect ${fmtDate(o.date)}, ${slotLabel(o.slot)}. ${fmtRM(o.total)}, pay at the counter.`;
  $('[data-done-mode]').textContent = MODE === 'demo'
    ? 'Demo mode: this pre-order is saved in this browser only. Open the staff order list on this computer to see it.'
    : "We'll WhatsApp you when it's ready.";
  basket = {};
  previewId = null;
  save();
  form.reset();
  chosenDate = ''; chosenSlot = '';
  render();
  form.hidden = true;
  done.hidden = false;
  done.focus();
});

render();
