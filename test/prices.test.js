'use strict';

// Run with: node --test
// One price list for the site. If a price changes, change it here and everywhere this test points at.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = function (f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); };
const PRICES = ['350', '1,200', '2,500', '3,800', '10', '35', '150', '120', '200', '60', '400', '750'];
// Council grant limits, not my prices. Only the pages about grants may show them.
const GRANTS = { 'council-digital-grants/index.html': ['2,500', '20,000'], 'insights/council-grants-for-websites-and-automation-near-glasgow.html': ['2,500', '20,000'] };
const SKIP = /^(\.git|\.claude|node_modules|test|docs|tools|images|fonts|preview|website-concepts|w-|c-)/;

function pages(dir, out) {
  fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).forEach(function (e) {
    const p = path.posix.join(dir, e.name);
    if (SKIP.test(p)) return;
    if (e.isDirectory()) pages(p, out); else if (/\.(html|txt)$/.test(e.name)) out.push(p);
  });
  return out;
}

test('prices: every public page only uses prices from the one list', function () {
  const files = pages('.', []);
  assert.ok(files.length > 15);
  files.forEach(function (f) {
    (read(f).match(/(?:£|&pound;)\s?[\d,]*\d/g) || []).forEach(function (m) {
      const n = m.replace(/£|&pound;|\s/g, '');
      assert.ok((GRANTS[f] || PRICES).includes(n), f + ' shows £' + n);
    });
  });
});

test('prices: each offer has the same price on every page that lists it', function () {
  const flat = function (f) { return read(f).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' '); };
  const home = flat('index.html'), lb = flat('local-business.html'), eng = flat('engineering.html'), web = flat('websites.html'), llms = read('llms.txt');
  assert.ok(/Site Rescue From £350/.test(home) && /Site Rescue from £350/.test(lb) && /Site Rescue is from £350/.test(web) && /Site Rescue \([^)]*\) is from £350/.test(llms), 'Site Rescue');
  assert.ok(/Trade & Business Website From £1,200/.test(home) && /Trade & Business Website from £1,200/.test(lb) && /Trade & Business Website from £1,200/.test(eng) && /Trade & Business Website is from £1,200/.test(web) && /Trade & Business Website from £1,200/.test(llms), 'Trade & Business Website');
  assert.ok(/Website \+ Lead Automation Up to £2,500 max/.test(home) && [lb, eng, web, llms].every(function (t) { return /Website \+ Lead Automation (is )?up to £2,500 max/.test(t); }), 'Website + Lead Automation');
  assert.ok(/Bespoke builds start from £3,800/.test(home) && /Bespoke builds from £3,800/.test(lb) && /Bespoke build from £3,800/.test(eng) && /Bespoke builds start from £3,800/.test(llms), 'Bespoke builds');
  assert.ok([home, lb].every(function (t) { return /Ongoing Marketing & Content £400 to £750 a month/.test(t); }) && /Ongoing Marketing & Content is £400 to £750 a month/.test(llms), 'Ongoing Marketing & Content');
  assert.ok(/Hosting £10 a month/.test(home) && /Hosting £10 a month/.test(lb) && /Hosting is £10 a month/.test(web) && /hosting is £10 a month/.test(llms), 'Hosting');
});

test('prices: the workbook starts from the same prices as the site', function () {
  const wb = read('w-82503121e7fdf54e/index.html');
  const book = wb.slice(wb.indexOf('function defaultPB()'), wb.indexOf('const PB_NEW'));
  [['rescue', 'Site Rescue', '350'], ['tradesite', 'Trade & Business Website', '1200'], ['leadsite', 'Website + Lead Automation', '2500'], ['bespoke', 'Bespoke build', '3800'], ['tcare', 'Website care plan', '35'], ['tgoogle', 'Google profile set up', '150'], ['tauto', 'Automatic replies and review requests', '200']].forEach(function (p) {
    const line = book.split('\n').find(function (l) { return l.includes("pbl('" + p[0] + "', '" + p[1] + "'"); });
    assert.ok(line && line.includes("'" + p[2] + "')"), p[1] + ' is not £' + p[2] + ' in the workbook');
  });
  assert.ok(!/'(1500|2200|60)'\)/.test(book), 'an old price is still in the workbook');
});
