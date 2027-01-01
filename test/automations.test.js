'use strict';

// Run with: node --test
// The add-on automations menu for trades and local businesses.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = function (p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); };
const text = function (html) { return html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' '); };
const PAGE = 'automations.html';
const BANNED = /\b(whole|lands|quiet|quietly|proper)\b/i;

test('the automations page has a title, a description under 161 characters and a canonical address', function () {
  const html = read(PAGE);
  assert.match(html, /<title>[^<]{10,70}<\/title>/);
  const d = html.match(/<meta name="description" content="([^"]+)"/);
  assert.ok(d, 'meta description missing');
  assert.ok(d[1].length <= 160, 'description is ' + d[1].length + ' characters');
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.rhyshume\.co\.uk\/automations">/);
  assert.ok(!/noindex/i.test(html), 'the automations page must be indexable');
});

test('the automations page lists every add-on, the bundle line and a contact call to action', function () {
  const html = read(PAGE);
  const visible = text(html);
  [
    'Booking system',
    'Missed call replies',
    'Quote form with photos',
    'Google review requests',
    'Invoice chaser',
    'Job update texts',
    'Intelligence Receptionist',
    'Google listing check',
    'Old quote follow-ups',
    'Review reply drafting',
    'WhatsApp draft replies',
    'Local town pages'
  ].forEach(function (name) { assert.ok(html.includes(name), name + ' missing'); });
  [
    'from £250 setup. Optional £20 a month for text reminders.',
    '£150 setup plus £30 a month, includes 100 texts',
    'from £150 setup, no monthly fee',
    '£100 setup plus £30 a month, includes 100 texts',
    'from £150 setup. Optional £20 a month for texts.',
    '£100 setup plus £30 a month, includes 100 texts',
    '£250 setup plus from £99 a month, includes 200 minutes',
    'Free. Optional full audit £100, taken off the price if you go ahead.',
    '£20 a month, no setup',
    'from £150 setup, no monthly fee. A fuller version is priced on request.',
    '£100 a page or 5 for £400',
    'Extra texts £10 per 50. Monthly fees are separate from hosting and the care plan.',
    'Website + Lead Automation',
    'up to £2,500 max',
    'You run it all from your phone',
    'Booksy',
    'you’d see a demonstration before you commit to anything',
    'Opt-outs are respected'
  ].forEach(function (p) { assert.ok(visible.includes(p) || html.includes(p), p + ' missing'); });
  assert.ok(!/Price on request/.test(html), 'old price on request labels');
  assert.ok(!/£15 a month/.test(html), 'old review request monthly price');
  assert.ok(!/AI receptionist/i.test(html), 'old receptionist label');
  assert.ok(!/7-day trial|free 7-day|\btrial\b/i.test(html), 'trial promise still present');
  assert.ok(!/Intelligence Receptionist[\s\S]{0,80}AI|AI[\s\S]{0,40}Intelligence Receptionist/.test(html), 'AI used in the receptionist label');
  assert.ok(html.includes('href="/contact"'), 'contact call to action');
  assert.ok(html.includes('href="tel:+447908041480"'));
  assert.ok(visible.includes("I'm not VAT registered") || visible.includes('I’m not VAT registered'));
});

test('nothing on the service pages says a message sends itself: a person approves every reply and follow-up', function () {
  const html = read(PAGE);
  assert.ok(text(html).includes('nothing goes out until you approve it'), 'the rule is stated above the menu');
  const items = html.match(/<ul class="svc">[\s\S]*?<\/ul>/)[0].split('<li>').slice(1);
  ['Missed call replies', 'Google review requests', 'Invoice chaser', 'Job update texts', 'Intelligence Receptionist', 'Old quote follow-ups', 'Review reply drafting', 'WhatsApp draft replies', 'Booking system'].forEach(function (n) {
    const li = items.find(function (i) { return i.includes('</span>' + n + '<'); });
    assert.ok(li && /approve/.test(li), n + ' does not say who approves it');
  });
  assert.ok(items.find(function (i) { return i.includes('Intelligence Receptionist'); }).includes('Proposed service.'), 'the receptionist is a proposed service');
  [PAGE, 'index.html', 'local-business.html', 'engineering.html', 'automation.html', 'insights/what-small-business-automation-costs.html', 'llms.txt'].forEach(function (f) {
    const bad = read(f).match(/text[- ]back|24\/7|auto-reply|instant (?:reply|replies)|acknowledged automatically|go(?:es)? out automatically|gets a text straight away/i);
    assert.ok(!bad, f + ': ' + (bad || [])[0]);
  });
});

test('Tolra is in pilot at JNR Engineering and Marpet Fabrications wherever its status is given', function () {
  ['tolra.html', 'engineering.html', 'index.html', 'llms.txt'].forEach(function (f) {
    assert.ok(/in pilot at JNR Engineering and Marpet Fabrications/i.test(read(f)), f);
    assert.ok(!/with a Glasgow shop/i.test(read(f)), f + ' has the old pilot line');
  });
});

test('the automations page is in the sitemap, llms.txt and the public footers', function () {
  assert.ok(read('sitemap.xml').includes('https://www.rhyshume.co.uk/automations</loc>'));
  assert.ok(read('llms.txt').includes('https://www.rhyshume.co.uk/automations'));
  ['index.html', 'automation.html', 'automations.html', 'contact.html', 'about.html'].forEach(function (f) {
    assert.ok(read(f).includes('href="/automations"'), f + ' is missing the automations link');
  });
});

test('copy rules on the automations page: no em or en dashes, no banned words, no BuildAiHere', function () {
  const html = read(PAGE);
  const visible = text(html);
  assert.ok(!/[—–]|&[mn]dash;/.test(html), 'em or en dash');
  assert.ok(!BANNED.test(visible), 'banned word: ' + (visible.match(BANNED) || [])[0]);
  assert.ok(!/BuildAiHere|buildai\.here/i.test(html), 'BuildAiHere mentioned');
  const stiff = visible.match(/.{0,40}\b(?:do not|does not|did not|is not|are not|cannot|will not|would not|have not|has not|I am(?= [a-z])|I will)\b.{0,30}/i);
  assert.ok(!stiff, 'stiff wording: ' + (stiff || [])[0]);
});
