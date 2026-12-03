# Lima Pagi: a sample bakery ordering site

A scroll-driven ordering website for an invented bakery, built with the ScrollCraft skill.
Customers pick bread and pastry, choose a pickup day and time, and place the order.
Staff see orders on `orders.html` as **New → Ready → Collected**, with a "to bake" count
for the day and a WhatsApp button to tell the customer it's ready. Payment happens at the
counter; nothing is charged online.

| Page | What it is |
|---|---|
| `index.html` | The customer site: the loaf in front of the oven, the 4am fire, the shelf that fills as the clock runs, then the menu and the order docket |
| `orders.html` | The staff order list (passcode sign-in when it runs on the server) |
| `credits.html` | Photo and video credits |

## Two ways it runs

- **Demo mode**: `config.js` has an empty `apiUrl`. Orders are saved in the visitor's
  own browser, so the order page and the staff list can be tried on one computer.
- **Online** (now, at https://chriyenterl.github.io/gig-bakery/): a free Cloudflare Worker (`server/worker.js`) with a D1 database stores the
  orders. Put its address in `config.js` and add the site's address to `ALLOWED_ORIGINS`
  in `server/wrangler.toml`. The staff passcode is a Cloudflare secret
  (`wrangler secret put STAFF_PASSCODE`), never a file.

The menu, prices and bake times live in **one** file, `js/menu.js`. The order rules
(pickup days, the 9pm cut-off, "is it out of the oven by then") live in `js/rules.js`.
The website, the demo and the server all use those same two files.

## Try it on this computer

```bash
node ~/.claude/skills/scroll-craft/scripts/serve.mjs --root . --port 4500
```

Then open http://127.0.0.1:4500.

## Checks

```bash
PATH=~/.gig-tools/node/bin:$PATH WRANGLER=~/.gig-tools/wrangler/node_modules/.bin/wrangler sh server/tests/run.sh
```

Runs the server locally against a throwaway database (13 checks: pricing, pickup times,
bot field, sign-in, lockout, status changes). `server/tests/e2e.mjs` drives the real page
and staff list in Chrome against a local server.

ScrollCraft's own checker (`shoot.mjs`) was run at 1440×900, 390×844, 360×640 and with
reduced motion: no dead scroll, the clip keeps moving, all text over photos and video
clears 4.5:1.

## Files

- `BRIEF.md`: the design brief (grammar, feeling curve, peak, signature move)
- `assets/`: web images and the two video encodes. `src-assets/` (originals) is not committed.
- `scrollcraft.js`, `scrollcraft.css`: the ScrollCraft engine, unedited
