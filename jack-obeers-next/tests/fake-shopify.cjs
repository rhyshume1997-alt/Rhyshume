// A stand-in for the Shopify Storefront API, for tests only. Serves products with cursor pagination, stock numbers
// (quantityAvailable) and created dates. Never used by the live site.
const http = require('http');
const P = [];
let lastCart = null;
let vid = 1000;
const day = 86400000;
function add(title, type, vendor, tags, price, o = {}) {
  P.push({
    handle: o.handle || 'p' + P.length, title, description: o.desc || '', productType: type, vendor, tags, featuredImage: null,
    createdAt: new Date(Date.now() - (o.ageDays ?? 400) * day).toISOString(),
    variants: { nodes: [{ id: 'gid://shopify/ProductVariant/' + (vid++), title: 'Default', availableForSale: o.avail !== false, price: { amount: price.toFixed(2) }, quantityAvailable: 'qty' in o ? o.qty : 40 }] },
  });
}
add('VAULT CITY RASPBERRY SOUR 440ML ABV 4.5%', 'Beer', 'Vault City', ['Sour'], 4.5, { ageDays: 6, qty: 3, desc: 'Written in Shopify: tart raspberry, brewed in Glasgow.' });
add('VAULT CITY IRON BREW SOUR 440ML ABV 4.0%', 'Beer', 'Vault City', ['Sour'], 4.5, { ageDays: 9 });
add('OTHERWORLD BLOSSOM NEIPA 440ML ABV 6.2%', 'Beer', 'Otherworld', ['IPA'], 5.2, { qty: 5 });
add('ILKLEY JOSHUA JANE 500ML ABV 3.7%', 'Beer', 'Ilkley', ['Ale'], 3.9);
add('TWO TOWNS DOWN THESE STREETS 440ML ABV 4.6%', 'Beer', 'Two Towns Down', ['Pale Ale', 'Ale'], 4.1);
add('SVYTURYS EKSTRA PREMIUM LAGER 500ML ABV 5.0%', 'Beer', 'Svyturys', ['Lager'], 2.9, { qty: 6 });
add('AMITY WATERPISTOL 440ML ABV 4.6%', 'Beer', 'Amity', ['Pale Ale'], 4.2, { ageDays: 3 });
add('OTHERWORLD BA NYX 330ML ABV 9.0%', 'Beer', 'Otherworld', ['Porter'], 7.5, { ageDays: 12 });
add('MIDNIGHT STOUT 440ML ABV 6.0%', 'Beer', 'Dark Co', ['Stout'], 4.4);
add('SOLD OUT LAGER ABV 4.0%', 'Beer', 'Gone', ['Lager'], 3.0, { avail: false, qty: 0 });
for (let i = 0; i < 30; i++) add(`FILLER BEER ${i + 1} ${['LAGER', 'IPA', 'SOUR', 'STOUT'][i % 4]} 440ML ABV 4.${i % 9}%`, 'Beer', 'Filler Brewery', [['Lager', 'IPA', 'Sour', 'Stout'][i % 4]], 3 + (i % 5) * 0.5);
for (let i = 0; i < 6; i++) add(`ORCHARD CIDER ${i + 1} 500ML ABV 4.${i}%`, 'Hard Cider', 'Orchard Co', ['Cider'], 3.6);
for (let i = 0; i < 6; i++) add(`${['Rioja Red', 'Pinot Grigio', 'Prosecco'][i % 3]} Wine ${i + 1}`, 'Wine', 'Vineyard', [], 9 + i);
add('Award-winning pork pie', 'Deli', 'Jack O’Beers', [], 3.5);
add('Salami beer sticks', 'Deli', 'Jack O’Beers', [], 2.5);
add('Beer hamper', 'Hamper', 'Jack O’Beers', [], 40);
add('Deli hamper', 'Hamper', 'Jack O’Beers', [], 35);
for (let i = 0; i < 3; i++) add(`Tasting Night ${i + 1}`, 'Event Tickets', 'Jack O’Beers', ['date:2031-0' + (1 + i) + '-14', 'time:19:00'], 12.5, { desc: 'An evening of beer.' });
add('Draught Club: The Regular', 'Subscription Services', 'Jack O’Beers', [], 24.99);
// A keezer deposit: product type "Keezer", priced at the 50% deposit on £1,495 (the owners set it up from Owners > Keezer sales).
add('Two-tap keezer (deposit)', 'Keezer', 'Jack O’Beers', [], 747.5, { handle: 'two-tap-keezer', qty: null });
// The extras on a keezer order (product type "Keezer Extra"), each at 50% of its price, as the live site sets them up.
{
  const ex = [['Delivery: Local delivery – up to 10 miles', 79], ['Delivery: Local delivery – over 10 to 20 miles', 119], ['Delivery: Local delivery – over 20 to 30 miles', 159], ['Delivery: Standard mainland UK delivery', 179], ['Delivery: London and Cornwall', 209], ['Delivery: Scottish Highlands and remote mainland areas', 229], ['Professional installation', 49], ['Essential Care – 1 year', 89], ['Essential Care – 3 years', 239], ['Premium Care – 1 year', 199], ['Premium Care – 3 years', 549]];
  P.push({
    handle: 'keezer-order-extras', title: 'Keezer order extras (deposit)', description: '', productType: 'Keezer Extra', vendor: 'Jack O’Beers', tags: [], featuredImage: null,
    createdAt: new Date(Date.now() - 400 * day).toISOString(),
    variants: { nodes: ex.map(([t, pr]) => ({ id: 'gid://shopify/ProductVariant/' + (vid++), title: t, availableForSale: true, price: { amount: (pr / 2).toFixed(2) }, quantityAvailable: null })) },
  });
}
// A gift voucher: a Shopify gift card, one variant per amount (the owners start it at £16, £32, £48, £64 and £80).
P.push({
  handle: 'gift-voucher', title: 'Gift Voucher', description: '', productType: 'Gift Voucher', vendor: 'Jack O’Beers', tags: [], featuredImage: null,
  createdAt: new Date(Date.now() - 400 * day).toISOString(),
  variants: { nodes: [16, 32, 48, 64, 80].map((a) => ({ id: 'gid://shopify/ProductVariant/' + (vid++), title: '£' + a, availableForSale: true, price: { amount: a.toFixed(2) }, quantityAvailable: null })) },
});
// Draught products with size variants, only when FAKE_SIZES=1 (the test run sets it), so the default fake and the screenshots stay as they were.
// The first has 250ml, 500ml and 1 litre (the 250ml must never be offered online). The second has its 500ml sold out.
if (process.env.FAKE_SIZES) {
  const sized = (title, sizes) => P.push({
    handle: 'p' + P.length, title, description: '', productType: 'Beer', vendor: 'Size Test', tags: ['Lager'], featuredImage: null,
    createdAt: new Date(Date.now() - 400 * day).toISOString(),
    variants: { nodes: sizes.map(([t, price, avail, qty]) => ({ id: 'gid://shopify/ProductVariant/' + (vid++), title: t, availableForSale: avail, price: { amount: price.toFixed(2) }, quantityAvailable: qty })) },
  });
  sized('SIZE TEST DRAUGHT LAGER ABV 4.2%', [['250ml', 3, true, 7], ['500ml', 5.5, true, 7], ['1 litre', 9, true, 7]]);
  sized('SIZE TEST HALF SOLD OUT ABV 4.0%', [['500ml', 5.5, false, 0], ['1 litre', 9, true, 7]]);
  // Edge cases seen in the real shop's audit: an event with no date (a left-over sample), an expired event, a product with no variants
  // (Shopify can return one), and a product with no description, ABV, vendor, tags or image.
  add('Undated Sample Event', 'Event Tickets', 'Jack O’Beers', [], 0);
  add('Expired Test Night', 'Event Tickets', 'Jack O’Beers', ['date:2020-01-01', 'time:19:00'], 10);
  P.push({ handle: 'p' + P.length, title: 'EDGE NO VARIANTS ABV 4.0%', description: '', productType: 'Beer', vendor: '', tags: [], featuredImage: null, createdAt: new Date(Date.now() - 400 * day).toISOString(), variants: { nodes: [] } });
  add('EDGE NO INFO', 'Beer', '', [], 3.2);
  // Stock cases: Shopify gives no figure (null) for a product it does not track, and can give 0 or a negative number for one that is out
  // but still allowed to sell. A stock figure of null must never turn into "plenty", and a sold-out product must stay sold out.
  // Product types that are beer styles with none of the older keywords in them, and look-alikes that must stay out.
  add('GUBERNIJA PILSNER 500ML ABV 4.8%', 'Pilsner', 'Gubernija', [], 3.2);
  add('ILKLEY BLONDE 500ML ABV 4.0%', 'Blonde', 'Ilkley', [], 3.6);
  add('JOSHUA JANE BITTER 500ML ABV 3.7%', 'Bitter', 'Ilkley', [], 3.9);
  add('COCKTAIL BITTERS 100ML', 'Cocktail Bitters', 'Bar Co', [], 8.5);
  add('JACK O BEERS TOTE BAG', 'Merchandise', 'Jack O’Beers', [], 12);
  add('STOCK UNKNOWN AVAILABLE ABV 4.0%', 'Beer', 'Stock Test', ['Lager'], 4, { qty: null });
  add('STOCK UNKNOWN SOLD OUT ABV 4.0%', 'Beer', 'Stock Test', ['Lager'], 4, { qty: null, avail: false });
  add('STOCK ZERO ALLOWED ABV 4.0%', 'Beer', 'Stock Test', ['Lager'], 4, { qty: 0 });
  add('STOCK NEGATIVE ALLOWED ABV 4.0%', 'Beer', 'Stock Test', ['Lager'], 4, { qty: -2 });
}
// The "this-week" blog Michael writes updates in. Dates are in 2031 so the fixtures never go out of date, and the test sets the browser clock.
const BLOG = [
  { id: 'gid://shopify/Article/1', title: 'Fixture update: tasting night', excerpt: 'A fixture, not a real update. Come and try five beers.', content: '', publishedAt: '2030-12-30T10:00:00Z', tags: ['tasting', 'events', 'from:2031-01-13', 'to:2031-01-19'], image: null },
  { id: 'gid://shopify/Article/2', title: 'Fixture update: new on tap', excerpt: '', content: '<p>A <b>fixture</b> body with markup &amp; no excerpt.</p>', publishedAt: '2031-01-20T09:00:00Z', tags: ['on-tap', 'product:p0'], image: { url: 'http://localhost:4470/fixture.png', altText: 'Fixture picture' } },
  { id: 'gid://shopify/Article/3', title: 'Fixture update: no dates, published long ago', excerpt: 'Should never show.', content: '', publishedAt: '2020-03-02T09:00:00Z', tags: [], image: null },
];
// Hampers with the real Shopify handles, added LAST so every earlier product keeps its p0, p1... handle. Used by the hamper choices tests.
add('Beer Hamper, any 4 beers', 'Hamper', 'Jack O’Beers', [], 30, { handle: 'beer-hamper-any-4-beers', qty: null });
add('Wine and Deli Hamper', 'Hamper', 'Jack O’Beers', [], 40, { handle: 'wine-and-deli-hamper', qty: null });
add('Hamper Wrapping Service', 'Hamper', 'Jack O’Beers', [], 3.5, { handle: 'hamper-wrapping-service', qty: null });
add('Test Christmas Hamper', 'Hamper', 'Jack O’Beers', ['until:2099-12-31', 'christmas'], 50, { handle: 'test-christmas-hamper', qty: null });
add('Little Christmas Treat', 'Hamper', 'Jack O’Beers', ['until:2099-12-31', 'christmas'], 30, { handle: 'little-christmas-treat', qty: null });
add('Old Christmas Hamper', 'Hamper', 'Jack O’Beers', ['until:2020-12-31', 'christmas'], 50, { handle: 'old-christmas-hamper', qty: null });
// Santa lunch tickets, as set up in the real shop (8 Dec 2026): three products, each with a variant per day and time. The "Full" one has its
// 1:45pm on the 20th sold out, to prove a full slot is refused. "no-minimum" is the Shopify tag that exempts a product from the 35 pound minimum.
const SANTA_DAYS = ['Sunday 13 December', 'Sunday 20 December'], SANTA_TIMES = ['12pm to 1:15pm', '1:45pm to 3pm'];
for (const [title, handle, price] of [['Santa Visit (under 3s)', 'santa-visit-under-3s', 5.95], ["Kids' Christmas Lunch with Santa (ages 3+)", 'kids-christmas-lunch-with-santa', 12.95], ["Parents' Christmas Lunch Deal", 'parents-christmas-lunch-deal', 10.95]]) {
  P.push({ handle, title, description: '', productType: 'Santa Lunch', vendor: 'Jack O’Beers', tags: [], featuredImage: null, createdAt: new Date(Date.now() - 400 * day).toISOString(),
    variants: { nodes: SANTA_DAYS.flatMap((d) => SANTA_TIMES.map((t) => ({ id: 'gid://shopify/ProductVariant/' + (vid++), title: d + ' / ' + t, availableForSale: !(handle === 'santa-visit-under-3s' && d.includes('20') && t.startsWith('1:45')), price: { amount: price.toFixed(2) }, quantityAvailable: null }))) } });
}
add('Test No Minimum Item', 'Deli', 'Jack O’Beers', ['no-minimum'], 12, { handle: 'test-no-minimum', qty: null });
http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    if (req.method === 'GET' && req.url === '/__last-cart') { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(lastCart)); return; }
    // A stand-in for Cloudflare's Turnstile check, so form tests can run offline (a test sets TURNSTILE_VERIFY_URL to this address).
    // postcodes.io stand-in for keezer delivery bands (coordinates are approximate test values)
    if (req.method === 'GET' && req.url.startsWith('/postcodes/')) {
      const PC = {
        G628PG: { postcode: 'G62 8PG', outcode: 'G62', latitude: 55.9405, longitude: -4.317, country: 'Scotland', region: null, admin_district: 'East Dunbartonshire', admin_county: null },
        G11XX: { postcode: 'G1 1XX', outcode: 'G1', latitude: 55.8609, longitude: -4.2514, country: 'Scotland', region: null, admin_district: 'Glasgow City', admin_county: null },
        PA169XX: { postcode: 'PA16 9XX', outcode: 'PA16', latitude: 55.948, longitude: -4.764, country: 'Scotland', region: null, admin_district: 'Inverclyde', admin_county: null },
        EH11XX: { postcode: 'EH1 1XX', outcode: 'EH1', latitude: 55.9533, longitude: -3.1883, country: 'Scotland', region: null, admin_district: 'City of Edinburgh', admin_county: null },
        IV11XX: { postcode: 'IV1 1XX', outcode: 'IV1', latitude: 57.4778, longitude: -4.2247, country: 'Scotland', region: null, admin_district: 'Highland', admin_county: null },
        SW1A1AA: { postcode: 'SW1A 1AA', outcode: 'SW1A', latitude: 51.501, longitude: -0.1416, country: 'England', region: 'London', admin_district: 'Westminster', admin_county: null },
        HS11XX: { postcode: 'HS1 1XX', outcode: 'HS1', latitude: 58.209, longitude: -6.388, country: 'Scotland', region: null, admin_district: 'Na h-Eileanan Siar', admin_county: null },
      };
      const r = PC[decodeURIComponent(req.url.slice(11)).toUpperCase().replace(/\s+/g, '')];
      res.statusCode = r ? 200 : 404; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(r ? { status: 200, result: r } : { status: 404 })); return;
    }
    if (req.url === '/turnstile-verify') { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ success: true })); return; }
    let q = {}; try { q = JSON.parse(body); } catch (e) {}
    // Shopify's cartCreate, as the site's checkout route calls it. The lines are kept so a test can read back what was handed over.
    if (/cartCreate/.test(q.query || '')) {
      lastCart = { lines: (q.variables && q.variables.lines) || [], attributes: (q.variables && q.variables.attributes) || [], discountCodes: (q.variables && q.variables.discountCodes) || [], giftCardCodes: (q.variables && q.variables.giftCardCodes) || [] };
      res.setHeader('Content-Type', 'application/json');
      // a quantity of 17 makes this fake answer with an insecure address, to prove the route will not send a customer to one
      const insecure = lastCart.lines.some((l) => l.quantity === 17);
      res.end(JSON.stringify({ data: { cartCreate: { cart: { checkoutUrl: (insecure ? 'http://' : 'https://') + 'shop.test/checkouts/fake-' + lastCart.lines.length }, userErrors: [] } } }));
      return;
    }
    if (/blog\(/.test(q.query || '')) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ data: { blog: q.variables && q.variables.handle === 'this-week' ? { articles: { nodes: BLOG } } : null } })); return; }
    const start = q.variables && q.variables.cursor ? Number(q.variables.cursor) : 0;
    const slice = P.slice(start, start + 100);
    const end = start + slice.length;
    const wantsStock = /quantityAvailable/.test(q.query || '');
    const nodes = slice.map((p) => wantsStock ? { variants: { nodes: p.variants.nodes.map((v) => ({ id: v.id, quantityAvailable: v.quantityAvailable })) } }
      : { ...p, variants: { nodes: p.variants.nodes.map(({ quantityAvailable, ...v }) => v) } });
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ data: { products: { pageInfo: { hasNextPage: end < P.length, endCursor: String(end) }, nodes } } }));
  });
}).listen(Number(process.env.FAKE_SHOPIFY_PORT || 4470), () => console.log('fake shopify up, products:', P.length));
