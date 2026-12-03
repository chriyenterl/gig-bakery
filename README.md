# Walnut Bakery: Christmas cake pre-orders

**Now: the Christmas season** (pre-order until 23 Dec, collect 23 to 26 Dec). The everyday
bakery page is kept as git tag `everyday-v1`.

A scroll-driven ordering website for Walnut Bakery, built with the ScrollCraft skill and styled
with tasteskill (minimal, warm browns, the bakery's own logo). It started as the sample
bakery "Lima Pagi".
Customers pick bread and pastry, choose a pickup day and time, and place the order.
Staff see orders on `orders.html` as **New → Ready → Collected**, with a "to bake" count
for the day and a WhatsApp button to tell the customer it's ready. Payment happens at the
counter; nothing is charged online.

| Page | What it is |
|---|---|
| `index.html` | The Christmas page: the hero photograph wipes in; the six cakes wipe up one over another as you scroll (tap a name to jump); type a message and see it piped on a plaque; collecting; the deadline with a live countdown. Ordering is a sheet over the page; each cake opens up close |
| `orders.html` | The staff order list (passcode sign-in when it runs on the server) |
| `credits.html` | Photo and video credits |

## Two ways it runs

- **Demo mode**: `config.js` has an empty `apiUrl`. Orders are saved in the visitor's
  own browser, so the order page and the staff list can be tried on one computer.
- **Online** (now, at https://chriyenterl.github.io/gig-bakery/): a free Cloudflare Worker (`server/worker.js`) with a D1 database stores the
  orders. Put its address in `config.js` and add the site's address to `ALLOWED_ORIGINS`
  in `server/wrangler.toml`. The staff passcode is a Cloudflare secret
  (`wrangler secret put STAFF_PASSCODE`), never a file.

**Everything seasonal is in one file, `js/season.js`**: the cakes, sizes, prices, pickup
days, time slots and the order deadline. The order rules are in `js/rules.js`. The website,
the demo, the staff list and the server all use those same two files, so changing a price
or a date there changes it everywhere (publish the site and redeploy the server).
After the deadline the order sheet closes by itself and the page shows `closedNote`.

## Try it on this computer

```bash
node ~/.claude/skills/scroll-craft/scripts/serve.mjs --root . --port 4500
```

Then open http://127.0.0.1:4500.

## Checks

```bash
PATH=~/.gig-tools/node/bin:$PATH WRANGLER=~/.gig-tools/wrangler/node_modules/.bin/wrangler sh server/tests/run.sh
```

Runs the server locally against a throwaway database with a fixed test date (14 checks:
pricing, pickup days and slots, plaque messages, bot field, sign-in, lockout, status
changes, the deadline). `server/tests/e2e.mjs` drives the real page
and staff list in Chrome against a local server.

ScrollCraft's own checker (`shoot.mjs`) was run at 1440×900, 390×844, 360×640 and with
reduced motion: no dead scroll, all text over the photos clears 4.5:1.

## Files

- `BRIEF-christmas.md`: this season's design brief. `BRIEF-everyday.md`: the everyday page's.
- `assets/xmas/`: web-sized cut-outs. The original photos (`christmas-photos/`) and
  `src-assets/` are not uploaded.
- `scrollcraft.js`, `scrollcraft.css`: the ScrollCraft engine, unedited
