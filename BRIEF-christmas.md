# Lima Pagi Christmas: brief

**Self-authored under explicit creative delegation**, on the owner's own photos.
On 2026-12-03 the owner asked to make the bakery site "specifically for Christmas cakes this
Christmas season, then maybe change as the season goes", sent six cake photos, and chose:
keep the Lima Pagi sample name; sample names and prices; pickup **23 to 26 December**;
"pre order till 23rd Dec. 24th onwards ready made cakes available at outlets while stock lasts".

Read as rules (authored where the answer left a gap):
- Pre-orders are open until **23 Dec, 11:59pm** (Malaysia time). From 24 Dec the order sheet
  closes by itself and the page says ready-made cakes are at the outlets while stock lasts.
- A pickup day must be at least **one day after** the order (authored: cakes need a day).
- Pickup slots 10am to 6pm in two-hour windows (authored). Pay when you collect.
- Everything seasonal lives in `js/season.js`. The everyday page is kept as git tag `everyday-v1`.

## The eight topics (authored)

1. **Vibe**: a lantern-lit table on Christmas Eve. Warm, generous, a little old-fashioned.
   References: the owner's own photographs (one consistent set: wood table, lanterns, plaid,
   pine, fairy lights); a cake box tied with baker's twine; a handwritten gift tag.
2. **Journey**: the ribbon cake on the table; the slow pass down the whole table of six;
   your own words piped onto a plaque; the deadline and the button.
3. **Energy**: soft open, the biggest movement in the middle (the table), quiet and personal
   after it, a firm close.
4. **Feeling and the moment**: see the curve. The moment: *the camera slid down a candle-lit
   table past all six cakes.*
5. **The thing no other site does**: you type the message for the cake board and watch it
   appear, piped, on a chocolate plaque on that cake.
6. **Range**: warm and festive, not minimal. Deep pine, ivory, one gold accent. Red stays in
   the photographs.
7. **World**: distinct scenes.
8. **Assets**: the owner's six photos, cut out with Apple Vision; background lights and a
   pine-and-berries branch cropped from the same photos. Nothing generated, nothing paid.

## Grammar: Filmic one-shot

A seasonal launch with one arc: it is Christmas, here are the six, order before the 23rd.
The visitor should feel carried, not navigating. Why the others lost:
- *Gallery*: the everyday page already is one (fingerprint gate), and six cakes are few
  enough to show as one moving scene rather than an index.
- *Chaptered editorial*: nothing long-form to read.
- *Live surface*: the product is cake.
- *Continuous world*: needs generated footage.
- *Typographic poster*: cake sells on photographs.
- *Split stage*: no two-sided argument.
- *Rhythmic cutlist*: Christmas Eve is slow, not a pulse.

Ordering is a **sheet that opens over the page** (a dialog), not page chrome, so the page
itself stays one shot with one entry point: the bar's "Pre-order" button.

## Feeling curve

```
1  Warmth     the ribbon cake on the table, lights soft behind, the title tucked behind the cake   (pin, layered planes)
   -- authored silence: the table act opens dark, lights fading up --
2  Delight    a slow slide down a candle-lit table past all six cakes, branches sweeping by       (pan + depth)  PEAK
3  Intimacy   "Merry Christmas, Mak" pipes itself onto a chocolate plaque                         (flow + reveal, bespoke)
4  Resolve    the date, the deadline, one button, holding                                          (pin, spotlight, magnet)
```

**Peak**: *"the camera slid all the way down a candle-lit table past every cake."* Act 2,
largest span (3.6).

**It's the site where** you type your message and see it piped onto your cake's chocolate plaque.

## Signature move

**Your message, piped.** In the order sheet each cake line has a board message (up to 24
characters). As you type, the cake you are writing for appears with a dark chocolate plaque
and your words in white-chocolate script on it. Act 3 shows the same plaque writing a sample
message on scroll, so the order sheet answers what the page promised.

## Palette and type

Pine `#0F201B`, surface `#173029`, ivory `#F7F1E6`, tinted soft ink `#B9C7BF`, one accent
gold `#E9B85C` with ink `#1E1405`. Fraunces (display; its italic is the plaque script) and
Geist (text). Serif because this is a heritage, once-a-year occasion, not because serif
means premium.

## Fingerprint gate against `lima-pagi`

| Dimension | lima-pagi | lima-pagi-christmas | Differs |
|---|---|---|---|
| Grammar | Gallery | Filmic one-shot | yes |
| Nav | object index by oven time | wordmark + one Pre-order button that opens the sheet | yes |
| Hero | loaf before an oven, planes drift | cake on a table, rack focus, title behind the cake | partly (both layered) |
| Act shape | pin > scrub > pin > flow, 4 acts, 9.4vh | pin > pan > flow > pin, 4 acts | yes |
| Close | sticky docket beside the menu | pinned close, spotlight, magnetic CTA, order in a sheet | yes |
| Signature | pickup oven clock | message piped on a plaque | yes |

Five of six differ. Passes.


## Update, 4 December 2026: Walnut Bakery, minimal and warm

The owner named the bakery (**Walnut Bakery**, logo supplied, slogan "Just One... Not
Enough!"), pointed at preciousbake.com.my as a reference for feel (not copied), and asked
for "a more minimalist, brown tones, warm and homey feel ... interactive with scroll and
wipe movements", using tasteskill.

- **Look (tasteskill, place/bakery):** oat ground `#F4EDE4`, walnut ink `#3A2620`, the
  logo's brown `#845A50` as the one accent (checked with `start.mjs brand`), Fraunces light
  with Figtree (the pairing tasteskill deals a bakery), flat grounds, square photographs,
  hairlines, one button style, the hover layer (buttons step and press, links draw their
  underline, photographs zoom 1.03). The owner's full photographs now lead; cut-outs are
  kept for the plaque.
- **Movement:** the hero photograph wipes up on load and pushes in on scroll; **the six**
  (pinned, the peak) wipe up one over another with their name and price wiping across
  beside them, an index that fills as you go and jumps on tap; the message try-out pipes a
  sample as you scroll until you type; the collecting photograph wipes open; the close is a
  walnut band with the white logo and a live countdown.
- **Interactive:** tap a cake for a close-up; type your own message on any cake and add it
  straight to the order; the order sheet as before.
- Prices and sizes are still sample values (said in the footer) until the bakery confirms.

## Update, 4 December 2026 (later): more movement

The owner asked to "make it more interesting and cool with the movements".
- **Hero** is now pinned: the headline rises word by word on load; the photograph wipes
  up into its frame, then opens out from its frame to the whole screen as you scroll while
  the words step aside.
- **The six** wipe in five different shapes (up, from the side, a circle, a diagonal,
  down) while the cake underneath eases back and dims; the old name lifts away and the
  new one wipes in.
- **A ribbon of the six names** (with their cut-outs) slides with the scroll, two rows in
  opposite directions, leaning with the scroll's speed and drifting slowly on its own.
- **The close** opens as a walnut circle from the middle of the screen; the words come up
  once it has filled; the days to the deadline count up; a little snow falls.
- **Small touches:** the plaque gives a small bump as each letter is typed; the
  collecting rows come in one after another.
- Reduced motion: no opening, no ribbon movement, no snow, no circle; everything static
  and readable.
- 4 Dec, later: the moving ribbon now carries the bakery's own line, "Just one... not
  enough!", with a cake between each repeat (the owner's request). Tasteskill gate round 2:
  real findings fixed (contrast 7:1 on body text, content visible with scripts off, the
  countdown moved into the hero, grid lines, section heights, focus ring); five waived
  (moving slogan x2, the sample-prices note, the pinned six as the page's moment).

## Design 2, "the wreath and the deck" (4 Dec 2026)

Owner asked: "give me a totally new web design. use walnut bakery name, logo and tagline and colours".
Built as a separate page at `new/` (live design at `/` untouched until the owner picks one).
Files: `new/index.html`, `css/walnut-new.css`, `js/walnut-new.js`; same season.js, rules.js, store.js, staff list and server.

- Opening (pinned): the six cakes in a wreath round the white logo on the logo's brown. They are dealt out
  on load and turn slowly (and lean with the pointer). Scrolling opens the ring past the screen edges, the
  logo flies up into the bar, and "Order by 23 December. Collect 23 to 26 December." comes up in the middle.
- The cakes: a deck of six cards (cream, oat, deep walnut) that land on one another, each straightening
  from a tilt; the one underneath settles back and dims.
- Your message: a sentence you finish, "Pipe ___ on my Golden Reindeer", piped live on the plaque.
- Pickup: 23, 24, 25, 26 set huge; tapping a day opens the order with that day chosen.
- Close: "Just one… not enough!" huge, word by word, then the countdown, button and footer.
- Type: Bricolage Grotesque (condensed, heavy) + Figtree. Checked at 1440×900, 1280×720, 390×844 and
  with reduced motion (ScrollCraft shoot: no dead scroll, no contrast failures); demo order placed on desktop and phone and
  seen on the staff list.

**4 Dec 2026, later: the owner chose this design ("Use the new one").** It is now `index.html`
(`css/walnut.css`, `js/walnut.js`); `new/` forwards to the main page; the previous design is git tag
`walnut-v3`. `css/christmas.css` stays for `orders.html` and `credits.html`.

## Design 3, "the shop window" (4 Dec 2026, evening)

The owner: the wreath page felt "a bit too plain"; wanted pictures in the background and "a bit of a
design", did not like the cakes moving round the logo, and liked the moving tagline ribbon from
`walnut-v3`. So, on the same page and order system:
- Opening: the logo's brown over a soft, blurred photo of the bakery's own Christmas table; the Ribbon
  Vanilla in an arched window (wipes up on load) with a thin frame and a round "from RM 118" sticker
  that turns as you scroll; the logo large over the words, flying into the bar as you scroll.
- The ribbon: "Just one… not enough!" with a cake between repeats, on two bands crossing like the
  ribbon on a cake box, sliding with the scroll and leaning with its speed (the `walnut-v3` motion).
- The cakes: the deck of cards (paper, tan, oat) over a blurred glow of the cake on top.
- The message: on cream; the cake stands out of an arched window holding its own glow.
- Pickup: the four days as calendar pages over a soft oat glow.
- Close: the slogan over a darkened photograph of the Yule Log table.
The blurred glows (`assets/xmas/glow-*.webp`) are made from the owner's photos in Chrome (`lab/make-glow.mjs`, kept out of the repo).
The wreath design is git tag `walnut-wreath`.

