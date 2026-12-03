# Lima Pagi: brief

**Self-authored under explicit creative delegation.** On 2026-12-03 the owner asked for
"an ordering website for a bakery" made with ScrollCraft, then chose, in a four-question
card: *sample bakery*, *saved order list* (orders stored online, staff see New / Ready /
Collected), *"Yes, you decide"* on look and feel, and *free stock photos*. Everything
below that is not one of those four answers is my decision, marked as such.

Lima Pagi is a **sample** bakery. The name is Malay for "five in the morning". Its menu,
prices and bake times are invented for the demo and the page says so on its face.

## The eight topics

1. **Vibe in three to five words** (authored): *the bakery before dawn*. Quiet, warm,
   exact. References: the last hour before a market opens; a baker's handwritten order
   board; the light of a stone oven in a dark room.
2. **The journey** (authored): the loaf in front of the oven, then the fire at 4am, then
   the whole batch coming out in order, then the menu, then your order and your pickup
   time.
3. **Energy curve** (authored): calm open, heat in the second act, a held dark beat, the
   biggest moment in the middle (the shelf filling), calm and practical at the end.
4. **Feeling, stage by stage, and the one moment** (authored): see the feeling curve.
   The moment: *the clock ran from 4:30 to 7:30 and tomorrow's batch came out onto the
   shelf one by one.*
5. **One thing no other site does** (authored): your pickup time is a handle on the same
   oven clock. Drag it and you see which of *your* things will be out of the oven by then.
6. **How far from premium-minimal** (authored): low-key cinematic photography, but warm
   and practical rather than luxury. One accent, ember orange, on a night-blue ground.
   No cream-and-brass.
7. **One unbroken world or distinct scenes** (authored): distinct scenes. A continuous
   world would need generated footage and the owner chose free stock.
8. **Assets** (owner): free stock photos. Unsplash stills and one Pexels clip, all free
   licences, listed in CREDITS.md. Subjects cut out on this Mac with Apple Vision.

## Who it is for and what it must do

- **What and who** (authored): a neighbourhood bakery that bakes to pre-order. Customers
  order the night before and collect in the morning.
- **Believe by the end**: *what I order tonight comes out of the oven at a time I can
  see, and it will be waiting when I arrive.*
- **The one action**: place an order for pickup. Label: **Order for pickup**.
- **What happens to an order**: it is saved (on the server, or in this browser in demo
  mode). Staff see it on `orders.html` as New, mark it Ready, then Collected. Nothing is
  paid online: "Pay when you collect".

## Grammar: Gallery / catalog

The visitor's real question is "what is there, how much, and when is it ready", which is
the gallery's question. Every object gets the same label schema: **name, what it is,
ready time, price**. The nav is an index of objects by oven time, and it jumps.

Why the other seven lost:
- *Filmic one-shot*: ordering needs jumping and a list, not one carried argument.
- *Chaptered editorial*: there is no long-form substance to read.
- *Live surface*: the product is bread, not software. (The order docket is a working
  surface, but the page is not.)
- *Continuous world*: needs a generated flight; owner chose free stock.
- *Typographic poster*: food sells on photographs.
- *Split stage*: there is no two-sided argument.
- *Rhythmic cutlist*: a bakery at dawn is calm, not a pulse.

Deviation, stated: the gallery hero has "no separate title treatment". The ScrollCraft
standing hero preference asks for typography between depth planes, so the wordmark is set
large *behind* object one (the loaf). It is the collection's label header, not a claim.

## Feeling curve

```
1  Curiosity   a single loaf in front of a dark stone oven, flour hanging in the light   (pinned, layered planes)
2  Heat        the fire moves under your hand and a peel slides bread in at 4am           (scrub)
   -- authored silence: the next stage opens dark, empty shelf, clock at 4:30 --
3  Delight     the clock runs to 7:40 and the batch lands on the shelf, one by one       (pin + bespoke shelf)  PEAK
4  Appetite    each thing as a label you can add, with its ready time                    (flow + in, tilt)
5  Assurance   drag your pickup time, see what's out by then, place it, the docket holds (bespoke handle, closing hold)
```

**The peak**, as a visitor would say it: *"the clock ran from half four to half seven and
everything came out of the oven onto the shelf, one at a time."* Act 3. Largest span
(3.4 viewport-heights).

**It's the site where** you watch tomorrow's bread come out of the oven as you scroll,
then drag your pickup time and see exactly which of your things will be out.

**Authored silence**: the first ~12% of act 3 is a dark stage with an empty shelf and the
clock at 4:30. It is meant. It is not dead scroll.

## Score

| Beat | Device | Why |
|---|---|---|
| Object one (sourdough) | pin 1.7 + layered planes (page JS off `--sc-p`) | Depth from four independent planes, wordmark between them |
| 4am | scrub 2.2, dwell 0.3 | The fire under your hand is the one thing a still cannot do |
| The batch (PEAK) | pin 3.4 + bespoke shelf and clock | The page's biggest change, given the most room |
| Menu + order | flow + `in`, `tilt` on objects, sticky docket | Information, compressed; the docket is the inquiry plate |

Four acts, about 10 viewport-heights. Families: parallax/pin, scrub, pin+bespoke,
flow/in, pointer tilt. No family twice in a row. One scrub (gallery allows one).

## Signature move

**The pickup clock.** The docket carries a small shelf showing only the things in your
basket. A handle sets your pickup time (6:30 to 11:00). Anything not out of the oven by
then sits dark with an oven glow and the order cannot be placed for that time; the page
ground regrades from blue hour toward morning as you drag. Same clock as the peak, so the
ending replays the peak with your own order.

## Palette and type

Night `#0B0F17`, surface `#151B27`, bone ink `#F3EEE6`, tinted soft ink `#A9B0BE`, one
accent ember `#FF9A4D` with ink `#1A0E05`. Bricolage Grotesque (display) and Geist (text).

## Rules held

No invented statistics or counters. Prices and times are sample values, labelled as a
sample. No scroll cue, no section numbers, no em dashes, no gradient text.
