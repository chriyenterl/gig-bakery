// Walnut Bakery, Christmas: page code. Builds the six, the message try-out and the
// order sheet from js/season.js; drives the scroll wipes off the engine's --sc-p;
// runs the countdown, the cake close-up and the order sheet with the piped plaque.

import { SEASON, MENU, MENU_BY_ID } from './season.js';
import { fmtRM, fmtDate, pickupDates, checkOrder, isOpen, slotLabel, localNow } from './rules.js';
import { placeOrder, MODE } from './store.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cut = (m, w) => `assets/xmas/${m.img}-${w}.webp`;
const photo = (m, w) => `assets/xmas/photo-${m.img}-${w}.webp`;
const hAt = (m, w) => Math.round((m.h * w) / m.w);
const plaqueVars = (m) => `--px:${m.plaque.x}%;--py:${m.plaque.y}%;--pw:${m.plaque.w}%;--pr:${m.plaque.r}deg`;
const ICON = {
  minus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
};

// ------------------------------------------------------------- build ----

$('[data-six-cards]').innerHTML = MENU.map((m, i) => `
  <article class="scard" data-card="${i}" data-id="${m.id}" aria-labelledby="scard-${m.id}">
    <h3 class="scard__name" id="scard-${m.id}">${esc(m.name)}</h3>
    <p class="scard__meta">${esc(m.size)} · <strong>${fmtRM(m.price)}</strong></p>
    <p class="scard__what">${esc(m.what)}</p>
    <div class="scard__actions">
      <button class="btn btn--primary" type="button" data-add="${m.id}" data-closed-hide>Add to pre-order</button>
      <button class="link" type="button" data-open-detail="${m.id}">See it up close <span aria-hidden="true">→</span></button>
    </div>
  </article>`).join('');

$('[data-six-frame]').innerHTML = MENU.map((m, i) => `
  <figure class="six__photo" data-photo="${i}"><img src="${photo(m, 1200)}" srcset="${photo(m, 700)} 700w, ${photo(m, 1200)} 1200w" sizes="(max-width: 860px) 92vw, 46vw" width="1200" height="${m.img === 'yule-log' || m.img === 'santa' || m.img === 'tiramisu' ? 1200 : 1313}" alt="${esc(m.name)}" ${i ? 'loading="lazy"' : ''} decoding="async"></figure>`).join('') +
  '<button class="six__open" type="button" data-open-active aria-label="See this cake up close"></button>';

$('[data-six-index]').innerHTML = MENU.map((m, i) => `
  <li><button type="button" data-goto="${i}" aria-label="${esc(m.name)}, ${fmtRM(m.price)}"><span class="n">${esc(m.name)}</span><span class="p">${fmtRM(m.price)}</span></button></li>`).join('');

$('[data-try-cakes]').innerHTML = MENU.map((m) => `
  <button class="try__cake" type="button" role="radio" aria-checked="false" data-try="${m.id}" aria-label="${esc(m.name)}"><img src="${cut(m, 440)}" width="440" height="${hAt(m, 440)}" alt="" loading="lazy"></button>`).join('');

$('[data-pick]').innerHTML = MENU.map((m) => `
  <li data-id="${m.id}">
    <img src="${cut(m, 440)}" width="440" height="${hAt(m, 440)}" alt="" loading="lazy">
    <div><p class="pick__name">${esc(m.name)}</p><p class="pick__meta">${esc(m.size)} · ${fmtRM(m.price)}</p></div>
    <div class="qty" role="group" aria-label="${esc(m.name)}, how many">
      <button type="button" data-dec aria-label="One fewer ${esc(m.name)}">${ICON.minus}</button>
      <output aria-live="polite">0</output>
      <button type="button" data-inc aria-label="One more ${esc(m.name)}">${ICON.plus}</button>
    </div>
  </li>`).join('');

// After the deadline the page still shows the cakes; the ordering goes.
const open = isOpen() && pickupDates().length > 0;
if (!open) {
  $$('[data-closed-hide]').forEach((el) => { el.hidden = true; });
  $$('[data-closed-show]').forEach((el) => { el.hidden = false; });
  $('.hero__closed').textContent = SEASON.closedNote;
  $('.sheet__closedline').textContent = SEASON.closedNote;
  $('.bar__order').firstChild.textContent = 'Christmas cakes';
}

// The countdown is real: days left until the deadline in season.js.
(function countdown() {
  // Calendar days in the bakery's own time: on 10 Dec, 23 Dec is 13 days away.
  const days = Math.round((Date.parse(SEASON.orderUntil.slice(0, 10)) - Date.parse(localNow().date)) / 86400000);
  let notice, close;
  if (!open) { notice = SEASON.closedNote; close = 'Christmas pre-orders are closed'; }
  else if (days <= 0) { notice = 'Christmas pre-orders close <strong>tonight at 11:59pm</strong>. Collect 23 to 26 December.'; close = 'Pre-orders close <strong>tonight</strong>'; }
  else if (days === 1) { notice = 'Christmas pre-orders close <strong>tomorrow</strong>, 23 December. Collect 23 to 26 December.'; close = 'Pre-orders close <strong>tomorrow</strong>, 23 December'; }
  else { notice = `Christmas pre-orders close in <strong>${days} days</strong>, on 23 December. Collect 23 to 26 December.`; close = `Pre-orders close in <strong>${days} days</strong>, on 23 December`; }
  $('[data-notice-text]').innerHTML = notice;
  $('[data-countdown]').innerHTML = close;
})();

window.ScrollCraft.mount(document.body);

// The hero enters once.
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('entered')));

// --------------------------------------------------------- the scenes ---

const hero = $('[data-hero]');
const heroImg = $('[data-hero-photo] img');
const six = $('[data-six]');
const sixStage = $('.six__stage', six);
const photos = $$('[data-photo]', six);
const cards = $$('[data-card]', six);
const gotos = $$('[data-goto]', six);
const messageAct = $('#message');
const readP = (el) => parseFloat(el.style.getPropertyValue('--sc-p')) || 0;
const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -innerHeight * 0.3 && r.top < innerHeight * 1.3; };

// Six photographs, five wipes. Each wipe takes the second half of its slot, so
// every cake holds still for a while before the next one wipes up over it.
const N = MENU.length, START = 0.05, END = 0.95, SEG = (END - START) / (N - 1);
const wipeFrom = (i) => START + (i - 1) * SEG + SEG * 0.45;
const wipeTo = (i) => wipeFrom(i) + SEG * 0.55;
const holdAt = (i) => (i === 0 ? START / 2 + wipeFrom(1) / 2 - 0.12 : clamp((wipeTo(i) + (i < N - 1 ? wipeFrom(i + 1) : 1)) / 2));
let active = -1;

function sixFrame(p) {
  const w = [1];
  for (let i = 1; i < N; i++) w[i] = reduce ? (p >= (wipeFrom(i) + wipeTo(i)) / 2 ? 1 : 0) : ease(clamp((p - wipeFrom(i)) / (wipeTo(i) - wipeFrom(i))));
  let now = 0;
  for (let i = 0; i < N; i++) {
    photos[i].style.setProperty('--w', (w[i] * 100).toFixed(2));
    const inAmt = w[i], outAmt = i < N - 1 ? w[i + 1] : 0;
    cards[i].style.clipPath = `inset(0 ${((1 - inAmt) * 100).toFixed(2)}% 0 ${(outAmt * 100).toFixed(2)}%)`;
    cards[i].toggleAttribute('inert', !(inAmt > 0.5 && outAmt < 0.5));
    if (w[i] >= 0.5) now = i;
  }
  for (let i = 0; i < N; i++) {
    const from = i === 0 ? 0 : wipeTo(i), to = i < N - 1 ? wipeFrom(i + 1) : 1;
    gotos[i].style.setProperty('--fill', (i < now ? 1 : i > now ? 0 : clamp((p - from) / (to - from))).toFixed(3));
  }
  if (now !== active) {
    active = now;
    gotos.forEach((b, i) => b.setAttribute('aria-current', i === now ? 'true' : 'false'));
  }
  sixStage.setAttribute('data-sc-verify-state', `${now}|${Math.round(w[Math.min(now + 1, N - 1)] * 20)}`);
}

function goTo(i, smooth = !reduce) {
  const top = six.getBoundingClientRect().top + scrollY;
  const span = six.offsetHeight - innerHeight;
  scrollTo({ top: top + holdAt(i) * span, behavior: smooth ? 'smooth' : 'instant' });
}
$('[data-six-index]').addEventListener('click', (e) => { const b = e.target.closest('[data-goto]'); if (b) goTo(+b.dataset.goto); });
// Keyboard: a focused button in a card that is wiped away is brought on screen.
$('[data-six-cards]').addEventListener('focusin', (e) => { const c = e.target.closest('[data-card]'); if (c && +c.dataset.card !== active) goTo(+c.dataset.card, false); });

// The message demo pipes itself on as the section scrolls by, until you type.
const DEMO = 'Merry Christmas, Mak';
let typed = false;
function messageFrame(p) {
  if (typed) return;
  const n = reduce ? DEMO.length : Math.round(clamp((p - 0.25) / 0.3) * DEMO.length);
  setTryText(DEMO.slice(0, n), true);
}

let hp = -1, sp = -1, mp = -1;
function frame() {
  if (inView(hero)) { const p = readP(hero); if (p !== hp) { hp = p; if (!reduce) heroImg.style.transform = `scale(${(1 + 0.09 * clamp((p - 0.45) / 0.55)).toFixed(4)})`; } }
  if (inView(six)) { const p = readP(six); if (p !== sp) { sp = p; sixFrame(p); } }
  if (inView(messageAct)) { const p = readP(messageAct); if (p !== mp) { mp = p; messageFrame(p); } }
  requestAnimationFrame(frame);
}
sixFrame(0);
requestAnimationFrame(frame);

// -------------------------------------------------------- the try-out ---

let tryId = 'reindeer';
const tryInput = $('[data-try-input]');
function setTryCake(id) {
  tryId = id;
  const m = MENU_BY_ID[id];
  $('[data-try-cake]').setAttribute('style', plaqueVars(m));
  const img = $('[data-try-img]');
  img.src = cut(m, 900); img.height = m.h; img.alt = `${m.name} with a message plaque`;
  $$('[data-try]').forEach((b) => b.setAttribute('aria-checked', b.dataset.try === id ? 'true' : 'false'));
}
function setTryText(text) {
  const t = $('[data-try-text]');
  t.textContent = text;
  t.style.setProperty('--len', Math.max(text.length, 10));
  $('[data-try-count]').textContent = `${tryInput.value.length}/${SEASON.messageMax}`;
}
setTryCake(tryId);
tryInput.addEventListener('input', () => { typed = true; setTryText(tryInput.value || ''); });
$('[data-try-cakes]').addEventListener('click', (e) => { const b = e.target.closest('[data-try]'); if (b) setTryCake(b.dataset.try); });
$('[data-try-cakes]').addEventListener('keydown', (e) => {
  if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  const i = MENU.findIndex((m) => m.id === tryId), d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
  const next = MENU[(i + d + MENU.length) % MENU.length].id;
  setTryCake(next);
  $(`[data-try="${next}"]`).focus();
});
$('[data-try-add]').addEventListener('click', () => {
  const msg = (typed ? tryInput.value : '').slice(0, SEASON.messageMax);
  const q = basket[tryId] ? basket[tryId].qty : 0;
  basket[tryId] = { qty: q + 1, msg: msg || (basket[tryId] && basket[tryId].msg) || '' };
  previewId = tryId;
  save(); render(); openSheet();
});

// ---------------------------------------------------- one cake, close ---

const detail = $('[data-detail]');
let detailId = null;
function openDetail(id) {
  const m = MENU_BY_ID[id];
  detailId = id;
  const img = $('[data-detail-img]');
  img.src = photo(m, 1200); img.alt = m.name;
  $('[data-detail-name]').textContent = m.name;
  $('[data-detail-meta]').innerHTML = `${esc(m.size)} · <strong>${fmtRM(m.price)}</strong>`;
  $('[data-detail-what]').textContent = m.what;
  syncAddButtons();
  detail.showModal();
}
$('[data-detail-add]').addEventListener('click', () => addOne(detailId));
$('[data-detail-message]').addEventListener('click', () => {
  detail.close();
  setTryCake(detailId);
  $('#message').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  setTimeout(() => tryInput.focus({ preventScroll: true }), reduce ? 0 : 700);
});
$('[data-close-detail]').addEventListener('click', () => detail.close());
detail.addEventListener('click', (e) => { if (e.target === detail) detail.close(); });

// ------------------------------------------------------------- basket ---

const KEY = `walnut-${SEASON.id}-basket`;
let basket = {};
try { basket = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { basket = {}; }
for (const id of Object.keys(basket)) { const b = basket[id]; if (!MENU_BY_ID[id] || !b || !(b.qty > 0)) delete basket[id]; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(basket)); } catch { /* private window */ } };
const ids = () => MENU.filter((m) => basket[m.id]).map((m) => m.id);

function addOne(id) {
  previewId = id;
  setQty(id, (basket[id] ? basket[id].qty : 0) + 1);
}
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

function syncAddButtons() {
  $$('[data-add], [data-detail-add]').forEach((b) => {
    const id = b.dataset.add || detailId;
    const q = id && basket[id] ? basket[id].qty : 0;
    b.textContent = q ? `In your pre-order · ${q}` : 'Add to pre-order';
    b.toggleAttribute('data-in-order', q > 0);
  });
}

function render() {
  let count = 0, total = 0;
  for (const m of MENU) {
    const q = basket[m.id] ? basket[m.id].qty : 0;
    const li = $(`[data-pick] li[data-id="${m.id}"]`);
    $('output', li).textContent = q;
    $('[data-dec]', li).disabled = q === 0;
    $('[data-inc]', li).disabled = q >= SEASON.maxPerItem;
    count += q; total += q * m.price;
  }
  syncAddButtons();
  $('[data-bar-count]').textContent = count ? String(count) : '';
  $('[data-bar-count2]').textContent = count ? String(count) : '';
  $('[data-total]').textContent = fmtRM(total);
  $('[data-empty]').hidden = count > 0;
  renderLines();
  renderPreview();
}

// Lines are rebuilt only when the set of cakes changes, so typing a message
// never loses focus. The preview sits under the cake being written for.
const previewFig = $('[data-preview]');
const previewHome = $('[data-lines]');
let lineKey = '';
function renderLines() {
  const list = ids();
  const key = list.map((id) => id + ':' + basket[id].qty).join(',');
  if (key === lineKey) return;
  lineKey = key;
  const focused = document.activeElement && document.activeElement.dataset.msg;
  previewHome.after(previewFig);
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
function renderPreview() {
  const list = ids();
  const fig = previewFig;
  if (!list.length) { fig.hidden = true; previewHome.after(fig); return; }
  const id = previewId && basket[previewId] ? previewId : list[0];
  const m = MENU_BY_ID[id];
  fig.hidden = false;
  const line = $(`.line[data-id="${id}"]`);
  if (line && fig.parentElement !== line) line.append(fig);
  $('[data-preview-cake]').setAttribute('style', plaqueVars(m));
  const img = $('[data-preview-img]');
  if (img.dataset.id !== id) { img.src = cut(m, 900); img.width = 900; img.height = m.h; img.alt = m.name; img.dataset.id = id; }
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
  basket[id].msg = e.target.value.slice(0, SEASON.messageMax); // cleaned by rules.js when checked
  $(`[data-count-for="${id}"]`).textContent = `${basket[id].msg.length}/${SEASON.messageMax}`;
  previewId = id;
  save();
  renderPreview();
});
$('[data-lines]').addEventListener('focusin', (e) => { const id = e.target.dataset && e.target.dataset.msg; if (id) { previewId = id; renderPreview(); } });

document.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  if (add) return addOne(add.dataset.add);
  const det = e.target.closest('[data-open-detail]');
  if (det) return openDetail(det.dataset.openDetail);
  if (e.target.closest('[data-open-active]')) return openDetail(MENU[Math.max(0, active)].id);
  if (e.target.closest('[data-open-sheet]')) return openSheet();
  if (e.target.closest('[data-close-sheet]')) sheet.close();
});

let opener = null;
function openSheet() {
  opener = document.activeElement;
  if (detail.open) detail.close();
  sheet.showModal();
  document.documentElement.style.overflow = 'hidden';
  const first = !open ? $('.x', sheet) : ids().length ? $('[data-msg]') || $('#f-name') : $('[data-pick] [data-inc]');
  if (first) first.focus({ preventScroll: true });
}
sheet.addEventListener('close', () => {
  document.documentElement.style.overflow = '';
  if (!done.hidden) { done.hidden = true; form.hidden = false; }
  if (opener && opener.focus) opener.focus({ preventScroll: true });
});
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

// ------------------------------------------------------- day and time ---

const dates = pickupDates();
let chosenDate = '', chosenSlot = '';
$('[data-days]').innerHTML = dates.map((d) => `<label class="chip"><input type="radio" name="day" value="${d.date}"><span>${d.label}</span></label>`).join('');
$('[data-slots]').innerHTML = SEASON.slots.map((s) => `<label class="chip"><input type="radio" name="slot" value="${s.id}"><span>${s.label}</span></label>`).join('');
$('[data-days]').addEventListener('change', (e) => { chosenDate = e.target.value; showError('date', ''); });
$('[data-slots]').addEventListener('change', (e) => { chosenSlot = e.target.value; showError('slot', ''); });

// ------------------------------------------------------------- submit ---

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
    date: chosenDate, slot: chosenSlot,
    name: $('#f-name').value, phone: $('#f-phone').value, notes: $('#f-notes').value,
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
  basket = {}; previewId = null; save();
  form.reset(); chosenDate = ''; chosenSlot = '';
  render();
  form.hidden = true; done.hidden = false; done.focus();
});

// --------------------------------------------------- nav and phone bar ---

const navLinks = Object.fromEntries($$('.bar__nav a').map((a) => [a.getAttribute('href').slice(1), a]));
const navIO = new IntersectionObserver((entries) => {
  for (const en of entries) if (en.isIntersecting) {
    Object.values(navLinks).forEach((a) => a.removeAttribute('aria-current'));
    if (navLinks[en.target.id]) navLinks[en.target.id].setAttribute('aria-current', 'true');
  }
}, { rootMargin: '-45% 0px -50% 0px' });
['cakes', 'message', 'collect'].forEach((id) => navIO.observe(document.getElementById(id)));

const bar = $('[data-actionbar]');
let heroBtnVisible = true, closeVisible = false;
const updateBar = () => bar.classList.toggle('is-on', open && !heroBtnVisible && !closeVisible);
new IntersectionObserver(([en]) => { heroBtnVisible = en.isIntersecting; updateBar(); }).observe($('.hero__actions'));
new IntersectionObserver(([en]) => { closeVisible = en.isIntersecting; updateBar(); }, { threshold: 0.2 }).observe($('.close'));

render();
