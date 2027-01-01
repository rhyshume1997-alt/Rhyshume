'use strict';

// Run with: node --test
// Checks on the static pages: the local business page, the menu, the sitemap, and that the hidden
// client workbook and client portal pages stay out of public lists and stay noindex.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = function (p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); };

const HIDDEN = ['w-82503121e7fdf54e', 'c-09b37e50c043baaa', 'c-3e9a41b7d20f58c6'];
const PAGE = 'local-business.html';
const BANNED = /\b(whole|lands|quiet|quietly|proper)\b/i;

function htmlFiles(dir, out) {
  fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).forEach(function (e) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) { if (!/^(\.git|node_modules|test|docs|api|fonts|images|for)$/.test(e.name)) htmlFiles(rel, out); }
    else if (e.name.endsWith('.html')) out.push(rel);
  });
  return out;
}
function visibleText(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ');
}
const publicPages = htmlFiles('.', []).filter(function (f) { return !HIDDEN.some(function (h) { return f.startsWith(h); }); });

test('the new page has a title, a description under 161 characters and a canonical address', function () {
  const html = read(PAGE);
  assert.match(html, /<title>[^<]{10,70}<\/title>/);
  const d = html.match(/<meta name="description" content="([^"]+)"/);
  assert.ok(d, 'meta description missing');
  assert.ok(d[1].length <= 160, 'description is ' + d[1].length + ' characters');
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.rhyshume\.co\.uk\/local-business">/);
  assert.ok(!/noindex/i.test(html), 'the new page must be indexable');
});

test('the new page is in the sitemap and llms.txt, and the hidden pages are not', function () {
  const sitemap = read('sitemap.xml');
  const llms = read('llms.txt');
  assert.ok(sitemap.includes('https://www.rhyshume.co.uk/local-business</loc>'));
  assert.ok(llms.includes('https://www.rhyshume.co.uk/local-business'));
  HIDDEN.forEach(function (h) {
    assert.ok(!sitemap.includes(h), h + ' is in the sitemap');
    assert.ok(!llms.includes(h), h + ' is in llms.txt');
  });
});

test('the hidden pages are not linked from any public page, and are still noindex', function () {
  publicPages.forEach(function (f) {
    const html = read(f);
    HIDDEN.forEach(function (h) { assert.ok(!html.split('<a href="/w-82503121e7fdf54e/" rel="nofollow">Client login</a>').join('').includes(h), h + ' is linked from ' + f); });
  });
  HIDDEN.forEach(function (h) {
    assert.match(read(path.join(h, 'index.html')), /<meta name="robots" content="noindex,nofollow,noarchive">/);
  });
  const vercel = JSON.parse(read('vercel.json'));
  HIDDEN.forEach(function (h) {
    const rule = vercel.headers.find(function (r) { return r.source.indexOf(h) !== -1; });
    assert.ok(rule && rule.headers.some(function (x) { return x.key === 'X-Robots-Tag' && /noindex/.test(x.value); }), h + ' lost its X-Robots-Tag');
  });
});

test('every public page with the main menu links to the new pages (business review: the small business page moved to the footer)', function () {
  publicPages.filter(function (f) { return read(f).includes('<nav class="nav"'); }).forEach(function (f) {
    const nav = read(f).match(/<nav class="nav"[\s\S]*?<\/nav>/)[0];
    assert.ok(nav.includes('<a href="/seo-and-ai-visibility"') && nav.includes('<a href="/websites"'), f + ' menu links are missing');
    assert.ok(read(f).split('<footer')[1].includes('<li><a href="/local-business">Websites for small businesses</a></li>'), f + ' footer link to the small business page');
  });
});

test('the home page links to the engineering page and the grants page, and the grants page links back', function () {
  const home = read('index.html');
  assert.ok(home.includes('href="/engineering"'));
  assert.ok(home.includes('href="/council-digital-grants"'));
  assert.ok(read('council-digital-grants/index.html').includes('href="/local-business"'));
});

test('the new page has all the sections, the listed prices and no good, better, best names', function () {
  const html = read(PAGE);
  ['id="proof"', 'id="services"', 'id="how"', 'id="grants"', 'id="about"', 'id="faq"', 'id="enquiry"'].forEach(function (id) {
    assert.ok(html.includes(id), id + ' missing');
  });
  [
    ['Site Rescue', 'from £350'], ['Trade &amp; Business Website', 'from £1,200'], ['Website \\+ Lead Automation', 'up to £2,500 max'], ['Bespoke builds', 'from £3,800'], ['Care plans', 'from £35 a month'], ['Filming', 'from £200'],
    ['Google search set up', 'from £150'], ['Online listings and structured data', 'from £120'],
    ['Automation and AI set up', 'from £200'], ['Domain and email set up', 'from £60']
  ].forEach(function (p) {
    assert.ok(new RegExp(p[0] + '<span class="status">' + p[1] + '</span>').test(html), p.join(' ') + ' missing');
  });
  assert.ok(!/\b(good|better|best)\b/i.test(visibleText(html).replace(/Good(?= morning)/g, '')), 'tier names found');
  assert.ok(html.includes('No one can guarantee rankings in Google or AI tools. What I can do is make sure your information is complete, accurate and easy to find, which is the part you control.'));
  assert.ok(!/AI tools, I make sure/.test(html), 'comma splice is back');
  assert.ok(!/AI visibility/i.test(html.replace(/<a href="\/seo-and-ai-visibility">[^<]*<\/a>/g, '').replace(/<(nav|footer)[\s\S]*?<\/\1>/g, '')), 'AI visibility selling copy (links to the SEO page are allowed)');
});

test('the new page uses the existing form and the Turnstile box', function () {
  const html = read(PAGE);
  assert.ok(html.includes('action="/api/contact"'));
  assert.ok(html.includes('name="form" value="local"'));
  assert.ok(html.includes('class="cf-turnstile" data-sitekey="0x4AAAAAAF7ONWeir1MBB-v7" data-action="contact"'));
  assert.ok(html.includes('name="company_website"'));
  assert.ok(html.includes('/form-check.js'));
});

test('copy rules: no em dashes and none of the banned words on the new page or the grants page', function () {
  [PAGE, 'council-digital-grants/index.html'].forEach(function (f) {
    const text = visibleText(read(f));
    assert.ok(!/—/.test(read(f)), f + ' has an em dash');
    assert.ok(!BANNED.test(text), f + ' has a banned word: ' + (text.match(BANNED) || [])[0]);
  });
});

test('claim rules: no employer, no grant funded wording, no monthly fees on the grants page', function () {
  const page = visibleText(read(PAGE));
  assert.ok(!/terumo|day job|9 to 5|validation engineer|CSV engineer/i.test(page), 'employer or day job mentioned');
  [read(PAGE), read('council-digital-grants/index.html')].forEach(function (html) {
    const t = visibleText(html);
    assert.ok(!/grant[- ]funded|covered by the grant|funded by the grant/i.test(t), 'grant funded wording found');
  });
  const grants = visibleText(read('council-digital-grants/index.html'));
  assert.ok(!/a month|per month|monthly|care plan/i.test(grants), 'monthly fee wording on the grants page');
  assert.ok(!/logo/i.test(read('council-digital-grants/index.html').replace(/alt="[^"]*"/g, '')) );
});

test('the grants page lists only website, Google search set up, and domain and email as set up costs', function () {
  const html = read('council-digital-grants/index.html');
  const s = html.match(/<section class="clause[^"]*" id="projects"[\s\S]*?<\/section>/)[0];
  assert.strictEqual((s.match(/<li>/g) || []).length, 3);
  assert.ok(/<li>A website/.test(s) && /<li>Google search set up/.test(s) && /<li>Domain and email set up/.test(s));
  assert.ok(!/automation|e-commerce|CRM/i.test(s));
});

test('go-live fixes: no Marpet screenshot or coming soon note, button goes to the form, deposit line, footer', function () {
  const html = read(PAGE);
  assert.ok(!/marpet-fabrications/.test(html) && !/coming soon/i.test(html));
  assert.ok(!fs.existsSync(path.join(ROOT, 'images/marpet-fabrications-top.jpg')));
  assert.ok(html.includes('<a class="btn" href="/#teardown">Send me a 3-minute website teardown</a>'));
  assert.ok(html.includes('You pay a 50% deposit to start. If you’re applying for a grant, nothing is paid until your grant is approved. The timing is set out in your quote.'));
  publicPages.filter(function (f) { return read(f).includes('about-line'); }).forEach(function (f) {
    const h = read(f);
    assert.ok(h.includes('Websites, SEO and AI visibility, automation and business systems, from Glasgow.'), f + ' footer line');
    assert.ok(!h.includes('for engineering and manufacturing firms, from Glasgow'), f + ' old footer line');
    assert.ok(h.includes('<li><a href="/local-business">Websites for small businesses</a></li>'), f + ' footer link');
  });
});

test('the engineering page matches the home page prices and does not say Google search is included', function () {
  const h = read('engineering.html');
  assert.ok(h.includes('Trade &amp; Business Website <span class="status">from £1,200'));
  assert.ok(h.includes('Website + Lead Automation <span class="status">up to £2,500 max'));
  assert.ok(h.includes('Care plan <span class="status">from £35 a month'));
  assert.ok(!/2,200|£60 a month/.test(h));
  assert.ok(/A fast site on your own domain with a quote form that takes drawings\./.test(h));
  assert.ok(!/Trade &amp; Business Website[\s\S]{0,400}Google search set up/.test(h.replace(/<[^>]*>/g, ' ')));
});

test('no public page or llms.txt shows the old Gmail address', function () {
  publicPages.concat(['llms.txt']).forEach(function (f) {
    assert.ok(!read(f).includes('rhyshume1997@gmail.com'), f + ' still shows the old Gmail address');
  });
});

test('grants page keeps the three set up costs and the softer wording together', function () {
  const g = read('council-digital-grants/index.html');
  assert.ok(g.includes('Set up costs that may be eligible'));
  assert.ok(g.includes('Delivery planned around the claim deadline.'));
  assert.ok(g.includes('How it pays out depends on the scheme'));
  assert.ok(g.includes('href="/local-business"'));
});

test('grant pages say Rhys helps with the check, quote and application, and the council decides', function () {
  const help = 'I help you check whether your council grant fits, prepare the quote and project details in the format the council wants, and help you fill in and submit the application.';
  ['council-digital-grants/index.html', 'insights/council-grants-for-websites-and-automation-near-glasgow.html', 'llms.txt', 'engineering.html', 'local-business.html'].forEach(function (f) {
    const t = read(f).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    assert.ok(!/don't write or submit|do not write or submit|don’t write or submit/i.test(read(f)), f + ' still says Rhys does not write or submit');
    assert.ok(/grant decision is always the council/i.test(t) || /council's, with no promise of approval/i.test(t), f + ' missing the council decision line');
  });
  assert.ok(read('council-digital-grants/index.html').includes(help));
  assert.ok(read('insights/council-grants-for-websites-and-automation-near-glasgow.html').includes('I help you check whether your council grant fits.'));
  assert.ok(read('council-digital-grants/index.html').includes('I don’t promise approval.'));
});

test('sitemap pages: unique title and description, a matching canonical, and the FAQ schema says what the page says', function () {
  const seen = {};
  const plain = function (s) { return s.replace(/<[^>]*>/g, '').replace(/&rsquo;/g, '’').replace(/&amp;/g, '&').replace(/['’]/g, "'").replace(/\s+/g, ' ').trim(); };
  (read('sitemap.xml').match(/<loc>[^<]+/g)).forEach(function (l) {
    const url = l.slice(5), p = url.replace('https://www.rhyshume.co.uk', '').replace(/^\/|\/$/g, '');
    const f = [p + '.html', path.posix.join(p, 'index.html')].find(function (x) { return fs.existsSync(path.join(ROOT, x)); });
    const h = read(f);
    [h.match(/<title>([^<]*)/)[1], h.match(/name="description" content="([^"]*)/)[1]].forEach(function (v) { assert.ok(!seen[v], f + ' repeats ' + seen[v] + ': ' + v); seen[v] = f; });
    assert.ok(h.includes('<link rel="canonical" href="' + url + '">'), f + ' canonical');
    assert.ok(!/name="robots" content="[^"]*noindex/.test(h), f + ' is noindex but in the sitemap');
    if (f !== PAGE) return;
    const faq = JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'].find(function (n) { return n['@type'] === 'FAQPage'; });
    const body = plain(h.slice(h.indexOf('<main')));
    assert.ok(faq.mainEntity.length >= 10);
    faq.mainEntity.forEach(function (q) { assert.ok(body.includes(plain(q.name)) && body.includes(plain(q.acceptedAnswer.text)), q.name); });
  });
});

// ---------------------------------------------------------------- the skills we installed

test('skills-lock.json lists every installed skill, with a source and a hash, and keeps the earlier two', function () {
  const lock = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'skills-lock.json'), 'utf8'));
  const dirs = require('fs').readdirSync(require('path').join(__dirname, '..', '.claude', 'skills'), { withFileTypes: true }).filter(function (d) { return d.isDirectory(); }).map(function (d) { return d.name; });
  assert.deepStrictEqual(Object.keys(lock.skills).sort(), dirs.sort());
  ['animate', 'choreograph', 'mobile-native', 'break-ui', 'review-animations'].forEach(function (n) {
    assert.strictEqual(lock.skills[n].source, 'emilkowalski/skills');
    assert.strictEqual(lock.skills[n].sourceType, 'github');
    assert.strictEqual(lock.skills[n].skillPath, 'skills/' + n + '/SKILL.md');
  });
  assert.strictEqual(lock.skills['chrome-extensions'].source, 'GoogleChrome/modern-web-guidance');
  assert.strictEqual(lock.skills['modern-web-guidance'].computedHash, '9e69ce00dc314b64f6664031b70295ea46c7de93ac682c624808df6e48e08b66');
  Object.keys(lock.skills).forEach(function (n) {
    assert.match(lock.skills[n].computedHash, /^[0-9a-f]{64}$/, n);
    assert.ok(require('fs').existsSync(require('path').join(__dirname, '..', '.claude', 'skills', n, 'SKILL.md')), n + ' has a SKILL.md');
  });
});
