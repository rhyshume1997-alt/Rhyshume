'use strict';

// Proof page generator and the three EXAMPLE pages under /for/.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const read = function (p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); };
const DASH = /[\u2012\u2013\u2014\u2015]|&[mn]dash;/;
const BOOKING = 'https://calendar.google.com/calendar/appointments/AcZssZ35nSQ_2lobUifPsul__TiweHpPV1aRWuWbssQ=';
const EXAMPLES = [
  'for/example-roofing-glasgow-7k2m/index.html',
  'for/example-joinery-paisley-p4n8/index.html',
  'for/example-electrical-hamilton-w9c3/index.html'
];

function visible(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ');
}

test('example proof pages are noindex, marked EXAMPLE, and stay out of public lists', function () {
  EXAMPLES.forEach(function (f) {
    const html = read(f);
    assert.match(html, /<meta name="robots" content="noindex, nofollow, noarchive">/);
    assert.ok(html.includes('EXAMPLE. Made-up business for design review'), f);
    assert.ok(!DASH.test(html), f + ' has an em or en dash');
    assert.ok(!/BuildAiHere|buildai\.here|AI receptionist/i.test(html), f);
  });
  const sitemap = read('sitemap.xml');
  const llms = read('llms.txt');
  const robots = read('robots.txt');
  assert.ok(!/\/for\//.test(sitemap), 'proof pages must stay out of the sitemap');
  assert.ok(!/\/for\//.test(llms), 'proof pages must stay out of llms.txt');
  assert.ok(!/Disallow:\s*\/for/i.test(robots), 'robots.txt must not block /for/');
  ['index.html', 'about.html', 'contact.html', 'websites.html'].forEach(function (f) {
    assert.ok(!read(f).includes('/for/'), f + ' links to a proof page');
  });
});

test('example proof pages have the reply buttons and contact routes', function () {
  EXAMPLES.forEach(function (f) {
    const html = read(f);
    assert.ok(html.includes('https://wa.me/447908041480?text='), f + ' WhatsApp');
    assert.ok(html.includes('href="tel:+447908041480"'), f + ' Call');
    assert.ok(html.includes('sms:+447908041480?body='), f + ' Text');
    assert.ok(html.includes('mailto:rhyshume1997@gmail.com?subject='), f + ' email');
    assert.ok(html.includes(BOOKING), f + ' booking');
    assert.ok(/>WhatsApp</.test(html) && />Call Rhys</.test(html) && />Text Rhys</.test(html) && />Book 15 min/.test(html), f + ' button labels');
    assert.ok(html.includes('Your current website on a phone') && html.includes('Your current website on a computer'), f + ' screenshot labels');
    assert.ok(html.includes('/images/rhys.jpg'), f + ' photo');
    assert.ok(html.includes('This is an unofficial concept by Rhys Hume'), f + ' footer');
  });
  assert.ok(read(EXAMPLES[0]).includes('Yes, send me a preview'));
  assert.ok(read(EXAMPLES[0]).includes('may cover part of the cost'));
  assert.ok(read(EXAMPLES[0]).includes('North Lanarkshire Business Growth Fund'));
  assert.ok(read(EXAMPLES[1]).includes('Yes, I\'d like this'));
  assert.ok(read(EXAMPLES[1]).includes('One way it could look'));
  assert.ok(read(EXAMPLES[2]).includes('What I would fix'));
});

test('vercel sends a noindex header for /for/ and its images', function () {
  const vercel = JSON.parse(read('vercel.json'));
  const rule = vercel.headers.find(function (r) { return r.source === '/for/(.*)'; });
  assert.ok(rule, 'missing /for/ header rule');
  assert.ok(rule.headers.some(function (h) { return h.key === 'X-Robots-Tag' && /noindex/.test(h.value); }));
  assert.ok(rule.headers.some(function (h) { return h.key === 'Referrer-Policy' && /strict-origin-when-cross-origin/.test(h.value); }));
});

test('compressed screenshots stay under 150KB', function () {
  EXAMPLES.forEach(function (f) {
    const dir = path.join(ROOT, path.dirname(f));
    fs.readdirSync(dir).filter(function (n) { return n.endsWith('.webp'); }).forEach(function (n) {
      const size = fs.statSync(path.join(dir, n)).size;
      assert.ok(size > 0 && size <= 150 * 1024, n + ' is ' + size + ' bytes');
    });
  });
});

test('generator reads JSON and CSV, writes noindex pages, buttons, and an index, with no dashes in copy', function () {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'proof-pages-'));
  const jsonOut = path.join(tmp, 'json');
  const csvOut = path.join(tmp, 'csv');
  const jsonIndex = path.join(tmp, 'json-index.json');
  const csvIndex = path.join(tmp, 'csv-index.json');
  fs.mkdirSync(jsonOut);
  fs.mkdirSync(csvOut);

  const jsonRun = spawnSync(process.execPath, [
    path.join(ROOT, 'tools/proof-pages.js'),
    path.join(ROOT, 'tools/proof-pages/examples.json'),
    '--out', jsonOut,
    '--index', jsonIndex
  ], { encoding: 'utf8' });
  assert.strictEqual(jsonRun.status, 0, jsonRun.stderr || jsonRun.stdout);

  const csvRun = spawnSync(process.execPath, [
    path.join(ROOT, 'tools/proof-pages.js'),
    path.join(ROOT, 'tools/proof-pages/examples.csv'),
    '--out', csvOut,
    '--index', csvIndex
  ], { encoding: 'utf8' });
  assert.strictEqual(csvRun.status, 0, csvRun.stderr || csvRun.stdout);

  const index = JSON.parse(fs.readFileSync(jsonIndex, 'utf8'));
  assert.strictEqual(index.pages.length, 3);
  index.pages.forEach(function (row) {
    assert.match(row.url, /^https:\/\/www\.rhyshume\.co\.uk\/for\/[a-z0-9-]+\/$/);
    const html = fs.readFileSync(path.join(jsonOut, 'for', row.slug + '-' + row.id, 'index.html'), 'utf8');
    assert.match(html, /<meta name="robots" content="noindex, nofollow, noarchive">/);
    assert.ok(html.includes('https://wa.me/447908041480'));
    assert.ok(html.includes('tel:+447908041480'));
    assert.ok(html.includes('sms:+447908041480'));
    assert.ok(html.includes('mailto:rhyshume1997@gmail.com'));
    assert.ok(html.includes('Book 15 min'));
    assert.ok(!DASH.test(visible(html)), row.name + ' visible copy has a dash');
    assert.ok(!DASH.test(html), row.name + ' html has a dash');
  });

  const csvIndexData = JSON.parse(fs.readFileSync(csvIndex, 'utf8'));
  assert.strictEqual(csvIndexData.pages.length, 1);
  const csvHtml = fs.readFileSync(path.join(csvOut, 'for/example-roofing-glasgow-7k2m/index.html'), 'utf8');
  assert.ok(csvHtml.includes('EXAMPLE Roofing Glasgow'));
  assert.ok(!DASH.test(csvHtml));
});

test('generator rejects copy with an em dash', function () {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'proof-dash-'));
  const input = path.join(tmp, 'bad.json');
  fs.writeFileSync(input, JSON.stringify([{
    name: 'EXAMPLE Dash Ltd',
    town: 'Glasgow',
    trade: 'roofing',
    fault: 'The number cannot be tapped \u2014 on a phone.',
    screenshotDesktop: 'tools/proof-pages/examples/roofing-desktop.png',
    screenshotMobile: 'tools/proof-pages/examples/roofing-mobile.png',
    councilGrant: 'none',
    slug: 'example-dash-ltd',
    id: 'dash'
  }]));
  const run = spawnSync(process.execPath, [
    path.join(ROOT, 'tools/proof-pages.js'),
    input,
    '--out', tmp,
    '--index', path.join(tmp, 'index.json')
  ], { encoding: 'utf8' });
  assert.notStrictEqual(run.status, 0);
  assert.match(run.stderr, /dash/i);
});
