// THE SEASON. Everything that changes from season to season lives in this one
// file: the cakes, prices, pickup days, time slots and the order deadline.
// The website, the staff order list and the server all read it.
//
// Cake names, sizes and prices are SAMPLE values until the bakery confirms them.
// To change a price, edit it here (price is in sen: RM 1.00 = 100).

export const SEASON = {
  id: 'christmas-2026',
  name: 'Christmas',
  bakery: 'Walnut Bakery',
  codePrefix: 'WB',                            // order numbers look like WB-4821
  timezoneOffsetMinutes: 8 * 60,              // Malaysia, UTC+8

  orderUntil: '2026-12-23T23:59:59+08:00',    // pre-orders close at the end of 23 Dec
  leadDays: 1,                                 // collect at least one day after ordering
  pickupDays: ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'],
  slots: [
    { id: '10', start: 10 * 60, label: '10am to 12pm' },
    { id: '12', start: 12 * 60, label: '12 to 2pm' },
    { id: '14', start: 14 * 60, label: '2 to 4pm' },
    { id: '16', start: 16 * 60, label: '4 to 6pm' },
  ],

  maxPerItem: 10,
  maxItems: 20,
  messageMax: 24,                              // letters on the chocolate plaque

  closedNote: 'Christmas pre-orders are closed. From 24 December, ready-made Christmas cakes are at our outlets while stock lasts.',
};

// img = file name in assets/xmas/ (…-900.webp and …-440.webp).
// plaque = where the message plaque sits on the photo, in % of the cut-out:
// x, y = centre, w = width, r = tilt in degrees.
export const MENU = [
  {
    id: 'ribbon', name: 'Ribbon Vanilla', size: '1kg rectangle', price: 13800, img: 'ribbon', w: 900, h: 729,
    what: 'Vanilla bean sponge, Chantilly cream and strawberry jam, piped by hand and tied with satin ribbon.',
    plaque: { x: 50, y: 89, w: 44, r: -3 },
  },
  {
    id: 'reindeer', name: 'Golden Reindeer', size: '6 inch, 1kg', price: 12800, img: 'reindeer', w: 900, h: 1029,
    what: 'Hazelnut praline sponge, vanilla cream and a crunchy praline skirt.',
    plaque: { x: 50, y: 92, w: 44, r: 0 },
  },
  {
    id: 'yulelog', name: 'Chocolate Yule Log', size: '1kg log', price: 11800, img: 'yule-log', w: 900, h: 823,
    what: 'Dark chocolate sponge rolled with ganache and finished as bark, dusted with snow.',
    plaque: { x: 36, y: 88, w: 42, r: -2 },
  },
  {
    id: 'santa', name: 'Santa', size: '7 inch, 1.3kg', price: 14800, img: 'santa', w: 900, h: 915,
    what: 'Vanilla sponge, cream cheese frosting and shredded white chocolate, with a piped Santa on top.',
    plaque: { x: 50, y: 92, w: 44, r: 0 },
  },
  {
    id: 'redvelvet', name: 'Red Velvet Wreath', size: '7 inch, 1.3kg', price: 15800, img: 'red-velvet', w: 900, h: 730,
    what: 'Red velvet sponge, cream cheese frosting and a wreath of piped roses.',
    plaque: { x: 50, y: 90, w: 44, r: 0 },
  },
  {
    id: 'tiramisu', name: 'Christmas Tiramisu', size: '6 inch, 1kg', price: 12800, img: 'tiramisu', w: 900, h: 852,
    what: 'Coffee-soaked sponge, mascarpone cream and cocoa, with Santa and a candy cane on top.',
    plaque: { x: 50, y: 92, w: 44, r: 0 },
  },
];

export const MENU_BY_ID = Object.fromEntries(MENU.map((m) => [m.id, m]));
export const SLOT_BY_ID = Object.fromEntries(SEASON.slots.map((s) => [s.id, s]));
