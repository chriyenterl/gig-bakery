// Walnut Bakery, Christmas ("the wreath and the deck"): page code for index.html.
// Builds the wreath, the deck, the message try-out, the pickup days and the order
// sheet from js/season.js; drives the motion from the scroll; same order system
// (rules.js + store.js) as the staff list and the server.

import { SEASON, MENU, MENU_BY_ID } from './season.js';
import { fmtRM, fmtDate, pickupDates, checkOrder, isOpen, slotLabel, localNow } from './rules.js';
import { placeOrder, MODE } from './store.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const A = 'assets/xmas/';
const cut = (m, w) => `${A}${m.img}-${w}.webp`;
const photo = (m, w) => `${A}photo-${m.img}-${w}.webp`;
const photoH = (m) => (m.img === 'yule-log' || m.img === 'santa' || m.img === 'tiramisu' ? 1200 : 1313);
const hAt = (m, w) => Math.round((m.h * w) / m.w);
const plaqueVars = (m) => `--px:${m.plaque.x}%;--py:${m.plaque.y}%;--pw:${m.plaque.w}%;--pr:${m.plaque.r}deg`;
const ICON = {
  minus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
};
const N = MENU.length;

// ------------------------------------------------------------- build ----

$('[data-wreath]').innerHTML = MENU.map((m, i) => `
  <li data-w="${i}"><button type="button" data-open-detail="${m.id}" aria-label="${esc(m.name)}, ${fmtRM(m.price)}. See it up close"><img src="${cut(m, 440)}" srcset="${cut(m, 440)} 440w, ${cut(m, 900)} 900w" sizes="(max-width: 860px) 140px, 320px" width="440" height="${hAt(m, 440)}" alt="" decoding="async"></button></li>`).join('');

const TONES = ['paper', 'oat', 'walnut'];
$('[data-deck]').innerHTML = MENU.map((m, i) => `
  <li class="dcard" data-card="${i}" data-tone="${TONES[i % 3]}" style="--i:${i}">
    <article class="dcard__in" aria-labelledby="dc-${m.id}">
      <button class="dcard__photo" type="button" data-open-detail="${m.id}" aria-label="See the ${esc(m.name)} up close"><img src="${photo(m, 1200)}" srcset="${photo(m, 700)} 700w, ${photo(m, 1200)} 1200w" sizes="(max-width: 860px) 92vw, 50vw" width="1200" height="${photoH(m)}" alt="" ${i ? 'loading="lazy"' : ''} decoding="async"></button>
      <div class="dcard__body">
        <p class="dcard__size">${esc(m.size)}</p>
        <div class="dcard__mid">
          <h3 class="dcard__name" id="dc-${m.id}">${esc(m.name)}</h3>
          <p class="dcard__what">${esc(m.what)}</p>
        </div>
        <div class="dcard__foot">
          <p class="dcard__price">${fmtRM(m.price)}</p>
          <div class="dcard__actions">
            <button class="btn btn--primary" type="button" data-add="${m.id}" data-closed-hide>Add to pre-order</button>
            <button class="link" type="button" data-write="${m.id}">Write a message <span aria-hidden="true">→</span></button>
          </div>
        </div>
      </div>
    </article>
  </li>`).join('');

$('[data-try-cakes]').innerHTML = MENU.map((m) => `
  <button type="button" role="radio" aria-checked="false" data-try="${m.id}" aria-label="${esc(m.name)}"><img src="${cut(m, 440)}" width="440" height="${hAt(m, 440)}" alt="" loading="lazy"></button>`).join('');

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
  $('.open__closed').textContent = SEASON.closedNote;
  $('.sheet__closedline').textContent = SEASON.closedNote;
  $('.bar__order').firstChild.textContent = 'Christmas cakes';
}

// The four pickup days, set large. Each one opens the order with that day chosen.
const available = new Set(pickupDates().map((d) => d.date));
$('[data-days-big]').innerHTML = SEASON.pickupDays.map((d, i) => {
  const [y, mo, day] = d.split('-').map(Number);
  const wd = new Date(Date.UTC(y, mo - 1, day)).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
  const ok = open && available.has(d);
  const go = ok ? 'Pre-order for this day <span aria-hidden="true">→</span>' : open ? 'Too late to pre-order' : 'Pre-orders are closed';
  return `<li style="--d:${i}"><button class="day" type="button" data-day="${d}"${ok ? '' : ' aria-disabled="true"'} aria-label="${day} December, ${wd}. ${ok ? 'Pre-order for this day' : open ? 'Too late to pre-order' : 'Pre-orders are closed'}"><span class="days__n" aria-hidden="true">${day}</span><span class="days__d" aria-hidden="true">${wd}</span><span class="days__go" aria-hidden="true">${go}</span></button></li>`;
}).join('');

// The countdown is real: days left until the deadline in season.js.
(function countdown() {
  const days = Math.round((Date.parse(SEASON.orderUntil.slice(0, 10)) - Date.parse(localNow().date)) / 86400000);
  let notice, close;
  if (!open) { notice = 'Christmas pre-orders are closed'; close = notice; }
  else if (days <= 0) { notice = 'Pre-orders close <strong>tonight at 11:59pm</strong>'; close = 'Pre-orders close <strong>tonight</strong>'; }
  else if (days === 1) { notice = 'Pre-orders close <strong>tomorrow</strong>'; close = 'Pre-orders close <strong>tomorrow</strong>, 23 December'; }
  else { notice = `Pre-orders close in <strong>${days} days</strong>`; close = `Pre-orders close in <strong>${days} days</strong>, on 23 December`; }
  $('[data-notice-text]').innerHTML = notice;
  $('[data-countdown]').innerHTML = close;
})();

// The slogan, split into words that rise from behind their own edge.
const sloganWords = [];
(function splitSlogan() {
  const walk = (node) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const part of n.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(document.createTextNode(part)); continue; }
          const w = document.createElement('span');
          w.className = 'sw';
          const inner = document.createElement('span');
          inner.textContent = part;
          w.append(inner);
          frag.append(w);
          sloganWords.push(inner);
        }
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    }
  };
  walk($('[data-slogan]'));
})();

window.ScrollCraft.mount(document.body);
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('entered')));

// --------------------------------------------------------- the scenes ---

const root = document.documentElement;
const bar = $('[data-bar]');
const barLogo = $('[data-bar-logo]');
const hero = $('[data-hero]');
const heroStage = $('.open__stage', hero);
const ring = $('[data-ring]');
const wreathItems = $$('[data-w]');
const heroLogo = $('[data-hero-logo]');
const heroCopy = $('[data-hero-copy]');
const heroReveal = $('[data-hero-reveal]');
const deckList = $('[data-deck]');
const cards = $$('[data-card]');
const cardIns = cards.map((c) => $('.dcard__in', c));
const messageAct = $('#message');
const closeAct = $('.close');
const closeLate = $$('[data-close-late]');
const readP = (el) => parseFloat(el.style.getPropertyValue('--sc-p')) || 0;
const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -innerHeight * 0.2 && r.top < innerHeight * 1.2; };
const pinP = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };

// THE OPENING. Six cakes in a ring round the logo. They are dealt out from the
// middle on load and turn slowly; scrolling turns the ring open (it grows past the
// edges of the screen) while the logo flies up into the bar and the dates come up.
let G = null;
function heroMeasure() {
  const st = heroStage.getBoundingClientRect(), r = ring.getBoundingClientRect(), bl = barLogo.getBoundingClientRect();
  const S = r.width;
  G = {
    cx: r.left - st.left + S / 2, cy: r.top - st.top + S / 2,
    R: S * 0.355, cake: S * 0.27, logoW: S * 0.4,
    tx: bl.left, ty: bl.top, tw: bl.width,
  };
  G.logoH = (G.logoW * 584) / 720;
  wreathItems.forEach((li) => { li.style.width = li.style.height = G.cake.toFixed(1) + 'px'; });
  heroLogo.style.width = G.logoW.toFixed(1) + 'px';
}
const t0 = performance.now();
let spin = 0, px = 0, py = 0, tpx = 0, tpy = 0, logoLanded = false;
if (finePointer && !reduce) {
  heroStage.addEventListener('pointermove', (e) => {
    tpx = (e.clientX / innerWidth) * 2 - 1;
    tpy = (e.clientY / innerHeight) * 2 - 1;
  });
  heroStage.addEventListener('pointerleave', () => { tpx = 0; tpy = 0; });
}
function heroFrame(now, dt) {
  if (!G) heroMeasure();
  const p = pinP(hero);
  const k = reduce ? 0 : ease(clamp((p - 0.03) / 0.85));
  const kl = reduce ? 0 : ease(clamp((p - 0.03) / 0.62));
  const t = now - t0;
  if (!reduce) spin += dt * 0.0035;
  px += (tpx - px) * 0.06;
  py += (tpy - py) * 0.06;

  // The ring.
  for (let i = 0; i < N; i++) {
    const e = reduce ? 1 : easeOut(clamp((t - 250 - i * 110) / 1000));
    const theta = ((-90 + i * 60 + spin + k * 120 - (1 - e) * 50) * Math.PI) / 180;
    const R = G.R * e * (1 + 2.1 * k * k);
    const depth = 0.6 + ((i * 37) % 10) / 20;
    const x = G.cx + Math.cos(theta) * R + px * 16 * depth;
    const y = G.cy + Math.sin(theta) * R + py * 12 * depth;
    const s = (0.35 + 0.65 * e) * (1 + 0.75 * k);
    const tilt = Math.sin(theta + i) * 7 * (1 - k) + (1 - e) * -30;
    const li = wreathItems[i];
    li.style.transform = `translate3d(${(x - G.cake / 2).toFixed(1)}px, ${(y - G.cake / 2).toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${s.toFixed(3)})`;
    li.style.opacity = (e * (1 - clamp((k - 0.62) / 0.3))).toFixed(3);
  }

  // The logo: from the middle of the ring to the bar.
  const le = reduce ? 1 : easeOut(clamp((t - 100) / 1100));
  const sc = lerp(1, G.tw / G.logoW, kl) * (0.85 + 0.15 * le);
  const lw = G.logoW * sc, lh = G.logoH * sc;
  const x0 = G.cx - lw / 2 - px * 6, y0 = G.cy - lh / 2 - py * 5;
  const lx = lerp(x0, G.tx, kl), ly = lerp(y0, G.ty, kl);
  heroLogo.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
  const landed = kl >= 0.995 || hero.getBoundingClientRect().bottom <= 0;
  heroLogo.style.opacity = landed ? '0' : le.toFixed(3);
  if (landed !== logoLanded) { logoLanded = landed; barLogo.style.opacity = landed ? '1' : '0'; }

  // The words step back; the dates come up in the middle of the open ring.
  const fade = clamp(k * 2.6);
  heroCopy.style.opacity = (1 - fade).toFixed(3);
  heroCopy.style.transform = `translateY(${(-fade * 40).toFixed(1)}px)`;
  heroCopy.toggleAttribute('inert', fade > 0.6);
  const rv = clamp((k - 0.38) / 0.32);
  heroReveal.style.opacity = rv.toFixed(3);
  heroReveal.style.transform = `scale(${(0.9 + 0.1 * easeOut(rv)).toFixed(4)})`;
  heroStage.setAttribute('data-sc-verify-state', String(Math.round(k * 24)));
}

// THE DECK. Each card is sticky a little lower than the one before. As it rises it
// straightens from a tilt, like a card being dealt; the one underneath settles back.
let stickTop = [];
const measureDeck = () => { stickTop = cards.map((c) => parseFloat(getComputedStyle(c).top) || 0); };
function deckFrame() {
  if (!stickTop.length) measureDeck();
  const vh = innerHeight;
  const land = cards.map((c, i) => clamp(1 - (c.getBoundingClientRect().top - stickTop[i]) / Math.max(1, vh - stickTop[i])));
  for (let i = 0; i < N; i++) {
    const e = ease(land[i]);
    const under = i < N - 1 ? land[i + 1] : 0;
    const under2 = i < N - 2 ? land[i + 2] : 0;
    const dir = i % 2 ? 1 : -1;
    const rot = reduce ? 0 : (1 - e) * 6 * dir;
    const tx = reduce ? 0 : (1 - e) * 5 * dir;
    const s = reduce ? 1 : 1 - 0.05 * under - 0.03 * under2;
    cardIns[i].style.transform = `translateX(${tx.toFixed(2)}vw) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`;
    cardIns[i].style.setProperty('--dim', (0.4 * under).toFixed(3));
    cards[i].toggleAttribute('inert', under > 0.5);
  }
}
// The cards' resting places: the deck list starts at its own top; each card is one
// card height plus its gap further down.
function goToCard(i, smooth = !reduce) {
  const first = cards[0];
  const gap = parseFloat(getComputedStyle(first).marginBottom) || 0;
  const listTop = deckList.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(deckList).paddingTop || 0);
  const top = listTop + i * (first.offsetHeight + gap) - (stickTop[i] || 0);
  scrollTo({ top, behavior: smooth ? 'smooth' : 'instant' });
}

// The message demo pipes itself on as the section scrolls by, until you type.
const DEMO = 'Merry Christmas, Mak';
let typed = false;
function messageFrame(p) {
  if (typed) return;
  const n = reduce ? DEMO.length : Math.round(clamp((p - 0.22) / 0.25) * DEMO.length);
  setTryText(DEMO.slice(0, n));
}

// THE DAYS rise in one after another when they come into view.
const daysList = $('[data-days-big]');
new IntersectionObserver((entries, io) => {
  if (entries.some((en) => en.isIntersecting)) { daysList.classList.add('is-in'); io.disconnect(); }
}, { threshold: 0.25 }).observe(daysList);

// THE CLOSE. The slogan's words rise from their edges as the band comes up; the
// countdown, the button and the footer follow once it has landed.
let counted = false;
function closeFrame() {
  const r = closeAct.getBoundingClientRect();
  const k = clamp(1 - r.top / innerHeight);
  const n = sloganWords.length;
  sloganWords.forEach((w, i) => {
    const v = reduce ? 1 : ease(clamp((k - 0.28 - i * 0.07) / 0.3));
    w.style.transform = `translateY(${((1 - v) * 160).toFixed(1)}%)`;
    w.style.opacity = v > 0 ? '1' : '0';
  });
  const late = reduce ? 1 : clamp((k - (0.28 + n * 0.07)) / 0.18);
  closeLate.forEach((el) => {
    el.style.opacity = late.toFixed(3);
    el.style.transform = `translateY(${((1 - late) * 18).toFixed(1)}px)`;
    el.toggleAttribute('inert', late < 0.5);
  });
  if (!counted && late > 0.6) { counted = true; countUp(); }
}
function countUp() {
  const strong = $('[data-countdown] strong');
  const m = strong && /^(\d+) days$/.exec(strong.textContent);
  if (!m || reduce) return;
  const to = +m[1], start = performance.now();
  const tick = (now) => {
    const t = clamp((now - start) / 1100);
    strong.textContent = `${Math.round(ease(t) * to)} days`;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// THE BAR is see-through over the brown opening and close, cream everywhere else.
let barDark = null;
function barFrame() {
  const bh = bar.offsetHeight;
  const hr = hero.getBoundingClientRect(), cr = closeAct.getBoundingClientRect();
  const dark = hr.bottom > bh * 0.5 || (cr.top < bh * 0.5 && cr.bottom > bh);
  if (dark !== barDark) { barDark = dark; bar.classList.toggle('is-dark', dark); }
}

addEventListener('resize', () => { G = null; stickTop = []; });
let mp = -1, lastT = performance.now();
function frame(now) {
  const dt = Math.min(64, now - lastT);
  lastT = now;
  if (inView(hero)) heroFrame(now, dt);
  else if (!logoLanded) { logoLanded = true; barLogo.style.opacity = '1'; }
  if (inView(deckList)) deckFrame();
  if (inView(messageAct)) { const p = readP(messageAct); if (p !== mp) { mp = p; messageFrame(p); } }
  if (inView(closeAct)) closeFrame();
  barFrame();
  requestAnimationFrame(frame);
}
barLogo.style.opacity = '0';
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
  $('[data-try-name]').textContent = m.name;
  $$('[data-try]').forEach((b) => b.setAttribute('aria-checked', b.dataset.try === id ? 'true' : 'false'));
}
function setTryText(text) {
  const t = $('[data-try-text]');
  t.textContent = text;
  t.style.setProperty('--len', Math.max(text.length, 10));
  $('[data-try-count]').textContent = `${tryInput.value.length}/${SEASON.messageMax}`;
}
setTryCake(tryId);
tryInput.addEventListener('input', () => {
  typed = true;
  setTryText(tryInput.value || '');
  if (!reduce) $('[data-try-cake] .plaque').animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
});
$('[data-try-cakes]').addEventListener('click', (e) => {
  const b = e.target.closest('[data-try]');
  if (!b) return;
  setTryCake(b.dataset.try);
  if (!reduce) $('[data-try-cake]').animate([{ transform: 'translateY(16px) rotate(-3deg)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
});
$('[data-try-cakes]').addEventListener('keydown', (e) => {
  if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  const i = MENU.findIndex((m) => m.id === tryId), d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
  const next = MENU[(i + d + N) % N].id;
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
function writeFor(id) {
  if (detail.open) detail.close();
  setTryCake(id);
  messageAct.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  setTimeout(() => tryInput.focus({ preventScroll: true }), reduce ? 0 : 800);
}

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
$('[data-detail-message]').addEventListener('click', () => writeFor(detailId));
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
  const wr = e.target.closest('[data-write]');
  if (wr) return writeFor(wr.dataset.write);
  const day = e.target.closest('[data-day]');
  if (day) { if (day.getAttribute('aria-disabled') !== 'true') { chooseDate(day.dataset.day); openSheet(); } return; }
  if (e.target.closest('[data-open-sheet]')) return openSheet();
  if (e.target.closest('[data-close-sheet]')) sheet.close();
});
// Keyboard: a focused control in a card that is covered by the next card brings it back.
deckList.addEventListener('focusin', (e) => {
  const c = e.target.closest('[data-card]');
  if (!c) return;
  const i = +c.dataset.card;
  if (i < N - 1 && cards[i + 1].getBoundingClientRect().top < innerHeight * 0.9) goToCard(i, false);
});

let opener = null;
function openSheet() {
  opener = document.activeElement;
  if (detail.open) detail.close();
  sheet.showModal();
  root.style.overflow = 'hidden';
  const first = !open ? $('.x', sheet) : ids().length ? $('[data-msg]') || $('#f-name') : $('[data-pick] [data-inc]');
  if (first) first.focus({ preventScroll: true });
}
sheet.addEventListener('close', () => {
  root.style.overflow = '';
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
function chooseDate(d) {
  const input = $(`[data-days] input[value="${d}"]`);
  if (!input) return;
  input.checked = true;
  chosenDate = d;
  showError('date', '');
}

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
['cakes', 'message', 'pickup'].forEach((id) => navIO.observe(document.getElementById(id)));

const actionbar = $('[data-actionbar]');
let heroBtnVisible = true, closeVisible = false;
const updateBar = () => actionbar.classList.toggle('is-on', open && !heroBtnVisible && !closeVisible);
new IntersectionObserver(([en]) => { heroBtnVisible = en.isIntersecting; updateBar(); }).observe($('.open__actions'));
new IntersectionObserver(([en]) => { closeVisible = en.isIntersecting; updateBar(); }, { threshold: 0.2 }).observe(closeAct);

render();
