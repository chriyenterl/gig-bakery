# Walnut Bakery: Christmas cake pre-orders

**Now: the Christmas season** (pre-order until 23 Dec, collect 23 to 26 Dec). The everyday
bakery page is kept as git tag `everyday-v1`; the first Walnut Christmas design (photo wipes,
slogan ribbon) as git tag `walnut-v3`; the cakes-in-a-wreath design as git tag `walnut-wreath`.
The old preview address `new/` now forwards to the main page.

A scroll-driven ordering website for Walnut Bakery, built with the ScrollCraft skill and styled
with tasteskill (minimal, warm browns, the bakery's own logo). It started as the sample
bakery "Lima Pagi".
Customers pick bread and pastry, choose a pickup day and time, and place the order.
Staff see orders on `orders.html` as **New → Ready → Collected**, with a "to bake" count
for the day and a WhatsApp button to tell the customer it's ready. Payment happens at the
counter; nothing is charged online.

| Page | What it is |
|---|---|
| `index.html` | The Christmas page (`css/walnut.css`, `js/walnut.js`): "the shop window": the Ribbon Vanilla in an arched window over a soft, warm photo ground, the logo flying into the bar as you scroll; the slogan on two ribbons tied across the page that slide with the scroll; the cakes as a dealt deck of cards over a glow of each cake; a message you finish as a sentence, piped live on a cake standing out of an arched window; the four pickup days as calendar pages (tap one to start the order); over a dark photograph, the slogan word by word, with a live countdown. Ordering is a sheet over the page; each cake opens up close |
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
changes, the deadline). With `E2E=1` and the site served on port 4500 it then runs
`server/tests/e2e.mjs`, which drives the real page and staff list in Chrome against that local server.

ScrollCraft's own checker (`shoot.mjs`) was run at 1440×900, 1280×720, 390×844 and with
reduced motion: no dead scroll, no contrast failures, no console errors.

## Files

- `BRIEF-christmas.md`: this season's design brief. `BRIEF-everyday.md`: the everyday page's.
- `assets/xmas/`: web-sized cut-outs. The original photos (`christmas-photos/`) and
  `src-assets/` are not uploaded.
- `scrollcraft.js`, `scrollcraft.css`: the ScrollCraft engine, unedited
