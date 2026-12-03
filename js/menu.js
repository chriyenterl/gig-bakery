// The one source of truth for what Lima Pagi sells. Used by the page, the demo
// store and the server (server/worker.js imports this file), so a price or a
// bake time only ever changes here.
//
// Lima Pagi is a SAMPLE bakery: names, prices and times are invented for the demo.

export const BAKERY = {
  name: 'Lima Pagi',
  timezoneOffsetMinutes: 8 * 60,   // Malaysia, UTC+8, no daylight saving
  orderCutoff: 21 * 60,            // orders for tomorrow close at 9:00pm
  pickupOpen: 6 * 60 + 30,         // 6:30am
  pickupClose: 11 * 60,            // 11:00am
  pickupStep: 10,                  // minutes
  closedWeekdays: [1],             // Monday (0 = Sunday)
  daysAhead: 6,                    // how many open days can be booked
  maxPerItem: 20,
  maxItems: 60,
};

// phrase = how the item reads mid-sentence ("your milk loaf is still in the oven").
// ready = minutes after midnight when it comes out of the oven (or is sliced).
// price = sen (RM 1.00 = 100).
export const MENU = [
  { id: 'sourdough', phrase: 'country sourdough',  name: 'Country sourdough', what: 'Wild yeast, long cold ferment. Whole loaf.',      ready: 5 * 60 + 10, price: 1800, img: 'loaf',       w: 960, h: 714 },
  { id: 'croissant', phrase: 'butter croissant',  name: 'Butter croissant',  what: 'Laminated by hand, baked dark.',                  ready: 5 * 60 + 50, price: 750,  img: 'croissant',  w: 960, h: 330 },
  { id: 'milkloaf', phrase: 'milk loaf',   name: 'Milk loaf',         what: 'Soft roti susu, tangzhong method. Whole loaf.',   ready: 6 * 60 + 10, price: 1400, img: 'milkloaf',   w: 960, h: 607 },
  { id: 'eggtart', phrase: 'egg tart',    name: 'Egg tart',          what: 'Puff pastry, caramelised custard.',               ready: 6 * 60 + 30, price: 450,  img: 'tart',       w: 960, h: 574 },
  { id: 'gularoll', phrase: 'Gula Melaka roll',   name: 'Gula Melaka roll',  what: 'Cinnamon and palm sugar, cream cheese glaze.',    ready: 6 * 60 + 50, price: 800,  img: 'roll',       w: 960, h: 648 },
  { id: 'baguette', phrase: 'baguette',   name: 'Baguette',          what: 'Crackling crust, sold whole.',                    ready: 7 * 60 + 10, price: 700,  img: 'baguette',   w: 960, h: 378 },
  { id: 'cheesecake', phrase: 'burnt cheesecake', name: 'Burnt cheesecake',  what: 'Baked last night, sliced when we open. Per slice.', ready: 7 * 60 + 30, price: 1200, img: 'cheesecake', w: 960, h: 790 },
];

export const MENU_BY_ID = Object.fromEntries(MENU.map((m) => [m.id, m]));
