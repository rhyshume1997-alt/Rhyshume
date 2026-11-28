'use strict';
// Static checks on the built pages. Run: node --test tests/static.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const SITE = path.join(__dirname, '..', 'site');
const DOCS = path.join(__dirname, '..', 'docs');
const ORIGIN = 'https://www.weddingcrechescotland.example';
const read = (p) => fs.readFileSync(path.join(SITE, p), 'utf8');

const PAGES = {
  'index.html': '/',
  'our-childcare/index.html': '/our-childcare/',
  'enquire/index.html': '/enquire/',
  'privacy/index.html': '/privacy/'
};
const ALL = Object.keys(PAGES).concat(['404.html']);

const visible = (html) => html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#39;|&rsquo;/g, "'")
  .replace(/\s+/g, ' ');
const attr = (html, re) => { const m = html.match(re); return m ? m[1] : null; };

test('every indexable page has a unique title and description of a sensible length', () => {
  const titles = new Set(); const descs = new Set();
  for (const f of Object.keys(PAGES)) {
    const h = read(f);
    const t = attr(h, /<title>([^<]+)<\/title>/);
    const d = attr(h, /<meta name="description" content="([^"]+)"/);
    assert.ok(t && t.length >= 25 && t.length <= 65, `${f} title length ${t && t.length}`);
    assert.ok(d && d.length >= 90 && d.length <= 160, `${f} description length ${d && d.length}`);
    assert.ok(!titles.has(t), `${f} repeats a title`); titles.add(t);
    assert.ok(!descs.has(d), `${f} repeats a description`); descs.add(d);
  }
});

test('canonical, Open Graph and Twitter tags point at the right address', () => {
  for (const [f, p] of Object.entries(PAGES)) {
    const h = read(f);
    assert.strictEqual(attr(h, /<link rel="canonical" href="([^"]+)"/), ORIGIN + p, f);
    assert.strictEqual(attr(h, /<meta property="og:url" content="([^"]+)"/), ORIGIN + p, f);
    for (const k of ['og:title', 'og:description', 'og:image', 'og:image:alt', 'og:locale', 'og:site_name']) {
      assert.ok(new RegExp(`<meta property="${k}" content="[^"]+"`).test(h), `${f} missing ${k}`);
    }
    assert.match(h, /<meta name="twitter:card" content="summary_large_image">/);
    assert.match(h, /<html lang="en-GB">/);
  }
  assert.ok(fs.existsSync(path.join(SITE, 'assets/img/og-default.jpg')));
});

test('each page has exactly one h1 and a skip link to main', () => {
  for (const f of ALL) {
    const h = read(f);
    assert.strictEqual((h.match(/<h1[\s>]/g) || []).length, 1, `${f} h1 count`);
    assert.match(h, /<a class="skip-link" href="#main">/);
    assert.match(h, /<main id="main"/);
  }
});

test('structured data parses and only states facts we hold', () => {
  for (const f of Object.keys(PAGES)) {
    const blocks = [...read(f).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    for (const b of blocks) {
      const data = JSON.parse(b);
      const s = JSON.stringify(data);
      // address, phone, prices, ratings and reviews are unverified, so they must not appear
      assert.ok(!/"(address|telephone|priceRange|aggregateRating|review|openingHours)"/.test(s), `${f} structured data claims something unverified`);
    }
  }
  assert.match(read('index.html'), /"@type": "Organization"/);
  assert.match(read('our-childcare/index.html'), /"@type": "Service"/);
});

test('sitemap lists every indexable page and robots points to it', () => {
  const sm = read('sitemap.xml');
  for (const p of Object.values(PAGES)) assert.ok(sm.includes(`<loc>${ORIGIN}${p}</loc>`), `sitemap missing ${p}`);
  assert.ok(!sm.includes('404'), '404 in sitemap');
  assert.match(read('robots.txt'), new RegExp(`Sitemap: ${ORIGIN.replace(/\./g, '\\.')}/sitemap\\.xml`));
});

test('every internal link and asset resolves to a file', () => {
  for (const f of ALL) {
    const h = read(f);
    for (const m of h.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
      let p = m[1];
      if (p.endsWith('/')) p += 'index.html';
      assert.ok(fs.existsSync(path.join(SITE, p)), `${f} links to missing ${m[1]}`);
    }
    for (const m of h.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(new RegExp(`id="${m[1]}"`).test(h), `${f} links to missing anchor #${m[1]}`);
    }
  }
});

test('no third-party requests: fonts and scripts are self-hosted', () => {
  for (const f of ALL) {
    const h = read(f);
    for (const m of h.matchAll(/<(?:script|link|img|iframe)[^>]+(?:src|href)="(https?:[^"]+)"/g)) {
      assert.ok(m[1].startsWith(ORIGIN) && /rel="canonical"/.test(m[0]), `${f} loads ${m[1]}`);
    }
  }
});

test('copy rules: no em or en dashes, British spelling of key words', () => {
  const sources = ALL.map((f) => [f, visible(read(f))]);
  // for scripts, only the user-facing strings: quoted text containing a space
  const strings = (js) => (js.match(/'(?:[^'\\\n]|\\.)* (?:[^'\\\n]|\\.)*'/g) || []).join(' ');
  sources.push(['enquire.js', strings(read('assets/js/enquire.js'))]);
  sources.push(['analytics.js', strings(read('assets/js/analytics.js'))]);
  if (fs.existsSync(path.join(DOCS, 'COPY.md'))) sources.push(['COPY.md', fs.readFileSync(path.join(DOCS, 'COPY.md'), 'utf8')]);
  for (const [f, t] of sources) {
    assert.ok(!/[\u2014\u2013]/.test(t), `${f} contains an em or en dash`);
    assert.ok(!/\b(personalized|organize|color|favor|center)\b/i.test(t), `${f} uses US spelling`);
  }
});

test('important content is in the initial HTML, not injected', () => {
  const home = visible(read('index.html'));
  for (const s of ['Every little guest deserves a place.', 'The Little Guest Experience', 'A table of their own',
    'The Speeches', 'The Evening', 'Little moments, kept', 'Does an enquiry reserve our date?', 'Kindly reply']) {
    assert.ok(home.includes(s), `home is missing "${s}"`);
  }
  const cc = visible(read('our-childcare/index.html'));
  for (const s of ['A wedding nanny', 'A wedding crèche', 'Weddings across Scotland', 'A price built around your day']) {
    assert.ok(cc.includes(s), `our childcare is missing "${s}"`);
  }
});

test('the seating board is a complete tab set', () => {
  const h = read('index.html');
  const tabs = [...h.matchAll(/role="tab" id="([^"]+)" aria-controls="([^"]+)"/g)];
  assert.strictEqual(tabs.length, 6);
  for (const [, id, panel] of tabs) {
    assert.match(h, new RegExp(`id="${panel}" aria-labelledby="${id}"`));
  }
  assert.strictEqual((h.match(/aria-selected="true"/g) || []).length, 1);
});

test('every form control has a label, and required fields are marked', () => {
  const h = read('enquire/index.html');
  for (const m of h.matchAll(/<(input|select|textarea)([^>]*)>/g)) {
    const a = m[2];
    if (/type="checkbox"/.test(a)) continue; // wrapped in <label class="check">
    const id = attr(a, /id="([^"]+)"/);
    assert.ok(id, 'control without id: ' + m[0]);
    assert.match(h, new RegExp(`<label for="${id}"`), `no label for #${id}`);
  }
  for (const id of ['date', 'venue', 'children', 'name', 'email']) {
    assert.match(h, new RegExp(`id="${id}"[^>]*required`), `${id} should be required`);
  }
  assert.match(h, /doesn't reserve your date or confirm a booking/);
});

test('the enquiry form asks for no payment, account or medical details', () => {
  const h = read('enquire/index.html');
  assert.ok(!/(card number|password|sort code|date of birth|medical condition)/i.test(visible(h)));
  assert.ok(!/name="(password|card|dob|medical)/.test(h));
});

test('analytics code only passes whitelisted, non-personal properties', () => {
  const a = read('assets/js/analytics.js');
  const allowed = attr(a, /ALLOWED_PROPS = \[([^\]]+)\]/);
  for (const bad of ['name', 'email', 'phone', 'venue', 'date', 'message']) {
    assert.ok(!new RegExp(`'${bad}'`).test(allowed), `analytics allows ${bad}`);
  }
  const e = read('assets/js/enquire.js');
  for (const m of e.matchAll(/track\('([a-z_]+)', \{([^}]*)\}/g)) {
    assert.ok(!/elements\.|\.value/.test(m[2]), `${m[1]} sends a form value`);
  }
});

test('every claim awaiting confirmation is marked, and none are empty', () => {
  for (const f of ALL) {
    for (const m of read(f).matchAll(/data-verify="([^"]*)"/g)) assert.ok(m[1].trim().length > 8, `${f} has an empty data-verify`);
  }
  // the free proposal is the headline incentive and must stay flagged until approved
  const flagged = (read('index.html').match(/data-verify="Free personalised proposal[^"]*"/g) || []).length;
  assert.ok(flagged >= 2, 'free proposal mentions on the home page must be flagged');
});

test('font licences ship with the fonts', () => {
  assert.ok(fs.existsSync(path.join(SITE, 'assets/fonts/PINYON-SCRIPT-OFL.txt')));
  assert.ok(fs.existsSync(path.join(SITE, 'assets/fonts/DM-SANS-OFL.txt')));
});
