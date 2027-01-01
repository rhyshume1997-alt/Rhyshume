'use strict';

// Run with: node --test
// The redesigned home page and the engineering page it hands off to.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = function (p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); };
const text = function (html) { return html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' '); };
const BOOKING = 'https://calendar.google.com/calendar/appointments/AcZssZ35nSQ_2lobUifPsul__TiweHpPV1aRWuWbssQ=';
const BANNED = /\b(whole|lands|quiet|quietly|proper)\b/i;

const home = read('index.html');
const css = read('front.css');
const js = read('front.js');

const flat = text(home).replace(/&rsquo;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('home page: the headline, one main button and the ways to get in touch', function () {
  assert.strictEqual((home.match(/<h1/g) || []).length, 1);
  assert.ok(flat.includes("You're good at what you do. Let's make sure the right people find you, not just the loudest marketers."));
  assert.ok(!/found on google|number one/i.test(home.match(/<section class="hero"[\s\S]*?<\/section>/)[0]), 'no found on Google claim in the opening');
  const hero = home.match(/<section class="hero"[\s\S]*?<\/section>/)[0];
  assert.ok(hero.includes('Rhys Hume, Glasgow developer and growth partner') && hero.includes('No sales call, no rankings guarantees, no lock-in, and no automated message goes out until you approve it.'));
  assert.ok(hero.includes('<a class="btn" href="#teardown">Send me a 3-minute website teardown</a>') && (hero.match(/class="btn/g) || []).length === 1, 'one main button, to the teardown form');
  assert.strictEqual((hero.match(/<a /g) || []).length, 1, 'nothing competes with the one button');
  ['You deal with me', 'The right clients come first', 'You get the last say'].forEach(function (h) { assert.ok(home.includes('<h3>' + h + '</h3>'), h); });
  assert.ok(/<a [^>]*href="\/contact#preview"[^>]*>See a free preview of your new homepage<\/a>/.test(home.match(/<section class="band pricing paper"[\s\S]*?<\/section>/)[0]) && !/<a class="btn[^>]*href="\/contact#preview"/.test(home), 'the preview is a link further down, not a button');
  const asks = home.match(/<a [^>]*>(Send me a 3-minute website teardown|Free teardown)<\/a>/g);
  assert.ok(asks.length >= 6);
  asks.forEach(function (a) { assert.ok(a.includes('href="#teardown"'), a); });
  assert.ok(!/business-review|See how your business compares/.test(home), 'no link to or copy about an automated review tool');
  assert.ok(home.includes(BOOKING) && !/<a class="btn[^"]*"[^>]*>Book a free 20-minute chat/.test(home), 'the chat stays as a small link');
  assert.ok(home.includes('href="tel:+447908041480"') && home.includes('href="mailto:rhys@rhyshume.co.uk"'));
  assert.ok(home.includes('<title>Websites, automation and SEO for small businesses | Rhys Hume, Glasgow</title>'));
  const d = home.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(d.length <= 160 && /Glasgow/.test(d) && /working across the UK/.test(d) && /Free 3-minute website teardown/.test(d), 'description');
  ['og:description', 'twitter:description'].forEach(function (k) { assert.ok(home.includes('="' + k + '" content="' + d + '"'), k); });
  assert.ok(home.includes('<link rel="canonical" href="https://www.rhyshume.co.uk/">'));
});

test('home page: the four ways enquiries get lost come straight after the opening, before any service', function () {
  const at = ['class="hero"', 'id="problems"', 'id="teardown"', 'id="work"', 'class="build-band"', 'id="pricing"', 'id="found"', 'id="monthly-growth"', 'id="concepts"'].map(function (x) { return home.indexOf(x); });
  assert.ok(at[0] > 0); at.reduce(function (a, b) { assert.ok(b > a, at.join()); return b; });
  const s = home.match(/<section class="band problems"[\s\S]*?<\/section>/)[0];
  assert.deepStrictEqual(s.match(/<h3>[^<]*/g), ['<h3>The right customers can&rsquo;t find you', '<h3>Your site loses people on a phone', '<h3>Enquiries go cold', '<h3>Too many people to chase']);
  assert.ok(s.includes('You don&rsquo;t need to fix everything at once. Start with the part that&rsquo;s actually costing you work.'));
  assert.ok(!/<a |£/.test(s), 'a service or a price');
});

test('home page: the teardown form asks for a name, an email and a website, and goes to the same handler', function () {
  const s = home.match(/<section class="band teardown paper" id="teardown"[\s\S]*?<\/section>/)[0];
  assert.ok(s.includes('<form class="form" action="/api/contact" method="POST"') && s.includes('<input type="hidden" name="form" value="teardown">'));
  const need = (s.match(/<(?:input|textarea)[^>]* required>/g) || []).map(function (f) { return f.match(/ name="([^"]+)"/)[1]; });
  assert.deepStrictEqual(need, ['name', 'email', 'website']);
  assert.ok(s.includes('frustrating you most right now? <span class="opt">(optional)</span>'));
  assert.ok(s.includes('data-sitekey="0x4AAAAAAF7ONWeir1MBB-v7" data-action="contact"') && s.includes('<script src="/form-check.js" defer></script>') && s.includes('<noscript>'));
  ['sent', 'not-sent', 'check-failed'].forEach(function (id) { assert.ok(s.includes('id="' + id + '"'), id); });
  assert.ok(s.includes('No sales call, no jargon, and you keep the fixes whether you hire me or not.') && s.includes('href="/contact#preview"'));
  const ids = home.match(/ id="[^"]+"/g); assert.strictEqual(new Set(ids).size, ids.length, 'the same id twice');
});

test('home page: five menu items, and every page that left the menu is in the footer', function () {
  const nav = home.match(/<nav class="site-nav"[\s\S]*?<\/nav>/)[0];
  assert.deepStrictEqual((nav.match(/<a [^>]*>[^<]*/g) || []).map(function (a) { return a.replace(/<[^>]*>/, ''); }), ['Work', 'Pricing', 'Monthly Growth', 'About', 'Send me a 3-minute website teardown']);
  const foot = home.split('<footer')[1];
  ['/websites', '/seo-and-ai-visibility', '/automation', '/engineering', '/website-concepts/', '/automation-demos', '/about', '/contact', '/privacy'].forEach(function (h) { assert.ok(foot.includes('href="' + h + '"'), h); });
  (home.match(/href="#([^"]+)"/g) || []).forEach(function (h) { assert.ok(home.includes('id="' + h.slice(7, -1) + '"'), h + ' goes nowhere'); });
});

test('home page: three ways to start, each with the live price and a real place to go', function () {
  const s = home.match(/<section class="band start paper"[\s\S]*?<\/section>/)[0];
  assert.deepStrictEqual(s.match(/<h3>[^<]*/g), ['<h3>Fix what&rsquo;s broken', '<h3>Build the enquiry or booking system', '<h3>Ongoing growth']);
  ['Site Rescue, from £350', 'Websites from £1,200. With lead automation, up to £2,500', '£400 to £750 a month'].forEach(function (p) { assert.ok(s.includes(p), p); });
  assert.ok(!/class="btn/.test(s), 'no extra button');
  const lb = read('local-business.html');
  (s.match(/href="\/local-business#([a-z-]+)"/g) || []).forEach(function (h) { assert.ok(lb.includes('id="' + h.split('#')[1]), h); });
  assert.ok(home.indexOf('id="work"') < home.indexOf('id="concepts"'), 'real work comes before the made-up concepts');
});

test('home page: the before and after strip is a native range input, says what each side is and links to no Marpet site', function () {
  const s = home.match(/<figure class="ba"[\s\S]*?<\/figure>/)[0];
  assert.ok(/<input type="range"[^>]*aria-label="[^"]+"/.test(s));
  assert.ok(s.includes('Before: current site') && s.includes('After: new build, launching soon'));
  assert.ok(/<img[^>]*marpet-fabrications\.jpg[^>]*alt="[^"]{20,}/.test(s) && /<img[^>]*marpet-new-build\.jpg[^>]*alt="[^"]{20,}/.test(s));
  assert.ok(!/href=/.test(s) && !/marpet\.co\.uk|vercel\.app/.test(home));
  assert.ok(!/coming soon/i.test(home), 'no coming soon wording next to the launching soon label');
  assert.ok(/prefers-reduced-motion: no-preference\) \{\s*html\.js \.ba-stage/.test(css), 'side by side unless motion is allowed and the script is on');
});

test('home page: real work names each business, in the words Rhys chose', function () {
  const w = home.match(/<section class="band work"[\s\S]*?<\/section>/)[0];
  ['Marpet Fabrications, Glasgow', 'JNR Engineering, Hamilton', 'Jack O&rsquo;Beers and Deli, Milngavie', 'Tolra, my own software'].forEach(function (n) { assert.ok(w.includes('>' + n + '</h3>'), n); });
  assert.ok(flat.includes('A fully customised e-commerce site'));
  assert.ok(!/family firm/i.test(flat));
  ['/work/jnr-engineering', '/work/jack-obeers', '/tolra', 'https://tolra.co.uk', 'https://www.rdhcoaching.com'].forEach(function (h) { assert.ok(w.includes('href="' + h + '"'), h); });
});

test('home page: three price tiers, monthly growth and the extras', function () {
  ['Site Rescue From £350', 'Trade & Business Website From £1,200', 'Website + Lead Automation Up to £2,500 max', 'Bespoke builds start from £3,800.', "I'm not VAT registered, so no VAT is added.",
    'Ongoing Marketing & Content £400 to £750 a month', 'Care plan From £35 a month', 'Google profile and SEO From £150', 'Drafted replies and review requests From £200', 'are from £120'].forEach(function (p) { assert.ok(flat.includes(p), p); });
  const pricing = home.match(/<section class="band pricing paper"[\s\S]*?<\/section>/)[0];
  assert.strictEqual((pricing.match(/class="btn/g) || []).length, 1, 'one button in the pricing');
  assert.ok(/<a class="go" href="\/local-business#enquiry">Ask about Monthly Growth<\/a>/.test(home) && read('local-business.html').includes('<option>Ongoing marketing and content</option>'));
  assert.ok(!/2,200|£60 a month/.test(home));
  assert.ok(home.includes('Nobody can guarantee rankings in Google or AI tools, so I won&rsquo;t. What I can do is make sure your information is complete, accurate and easy to find, and that&rsquo;s the bit you control.'));
});

test('home page: one-off projects and Monthly Growth are kept apart, and each says where it stops', function () {
  const one = home.match(/<section class="band pricing paper"[\s\S]*?<\/section>/)[0];
  const month = home.match(/<section[^>]*id="monthly-growth"[\s\S]*?<\/section>/)[0];
  assert.ok(one.includes('One-off projects') && one.includes('It finishes when I hand it over and walk you through it.') && one.includes('Care plan') && !/£400/.test(one));
  ['£400', 'Bespoke software builds', 'Major site redesigns', 'Paid advertising spend'].forEach(function (x) { assert.ok(month.includes(x), x); });
  assert.ok(!/£35|£150|£200|£350|£1,200|£2,500|£3,800/.test(month), 'a one-off price under Monthly Growth');
});

test('home page: how you get found on Google, in short answers with no promise of a ranking', function () {
  const f = home.match(/<section[^>]*id="found"[\s\S]*?<\/section>/)[0];
  assert.strictEqual((f.match(/<h3/g) || []).length, 3);
  (f.match(/<\/h3>\s*<p>([\s\S]*?)<\/p>/g) || []).forEach(function (p) { const n = (p.match(/[.?!](?=\s|<)/g) || []).length; assert.ok(n >= 2 && n <= 3, n + ' sentences: ' + p); });
  assert.ok(f.includes('Nobody can force a number one ranking overnight.') && f.includes('Gemini and ChatGPT'));
  assert.ok(home.indexOf('id="work"') < home.indexOf('class="build-band"'), 'real work comes before the first made-up demo');
  assert.ok(home.includes('not the kinds of business I usually work with'));
});

test('home page: the prices match the local business page', function () {
  const lb = read('local-business.html');
  ['from £350', 'from £1,200', 'up to £2,500 max', 'from £3,800', 'from £35 a month', 'from £150', 'from £120', 'from £200'].forEach(function (p) {
    assert.ok(lb.includes(p), p + ' not on the local business page');
    assert.ok(flat.toLowerCase().includes(p.toLowerCase()), p + ' not on the home page');
  });
});

test('home page: three steps, the JNR result line and the engineering tile', function () {
  ['<h3>Start</h3>', '<h3>Agree</h3>', '<h3>Build and test</h3>', '<h3>Hand over</h3>'].forEach(function (h) { assert.ok(home.includes(h), h); });
  assert.ok(home.includes('href="/work/jnr-engineering"'));
  assert.ok(/href="\/engineering">See the engineering page<\/a>/.test(home));
});

test('home page: Tolra says pilot and register interest, with no price and no buy button', function () {
  assert.ok(home.includes('Tolra is in pilot at JNR Engineering and Marpet Fabrications.'));
  assert.ok(home.includes('Register interest'));
  const t = flat;
  const at = t.indexOf('Tolra is in pilot at JNR Engineering and Marpet Fabrications');
  assert.ok(at > 0, 'the engineering tile names Tolra');
  const around = t.slice(Math.max(0, at - 200), t.indexOf('See what Tolra does', at));
  assert.ok(!/£|buy|subscribe|per month|a month/i.test(around), 'price or buy wording near Tolra');
});

test('home page: validation is one of the four things I do, and is linked from the footer too (Rev 2 positioning)', function () {
  assert.ok(home.includes('regulated medical device settings'), 'validation background is stated on the home page');
  assert.ok(home.split('<footer')[1].includes('href="/csv"'));
});

test('home page: no tools talk, no AI automation wording', function () {
  const t = text(home);
  assert.ok(!/AI automation|ai listing/i.test(t), 'banned selling words');
  assert.ok(!/Resend|Turnstile|Vercel|Supabase|Make\.com|Zapier/i.test(t), 'a tool is named');
});

test('home page: copy rules', function () {
  assert.ok(!/[—–]|&[mn]dash;/.test(home + css + js), 'em or en dash');
  const t = text(home).replace(/Good(?= morning)/g, '');
  assert.ok(!BANNED.test(t), 'banned word: ' + (t.match(BANNED) || [])[0]);
  assert.ok(!/rhyshume1997@gmail\.com/.test(home));
});

test('home page: the design rules hold in the stylesheet', function () {
  assert.ok(!/gradient/i.test(css), 'a gradient');
  assert.ok(!/backdrop-filter|blur\(/i.test(css), 'blur or glass');
  assert.ok(!/text-shadow|box-shadow|drop-shadow/i.test(css), 'a glow or shadow');
  assert.ok(!/#000(000)?\b|#fff(fff)?\b|\bblack\b|\bwhite\b/i.test(css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/white-space/g, '')), 'pure black or white');
  assert.ok(!/border-radius:\s*(999|50%|9{2,}px|[2-9]\d(px|rem))/i.test(css), 'round or pill shapes');
  assert.ok(!/transition:\s*all/i.test(css));
  assert.ok(!/ease-in\b|ease-in-out|\bbounce|cubic-bezier\(0\.\d+,\s*-/i.test(css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/ease-out/g, '')), 'a non ease-out curve');
  css.match(/transition:[^;]+;/g).forEach(function (t) {
    t.replace(/^transition:/, '').split(/,(?![^(]*\))/).forEach(function (part) { assert.ok(/^\s*(transform|opacity|visibility|background-color|color|--p)\b/.test(part), 'transition that moves the layout: ' + part.trim()); });
  });
  ['Host Grotesk'].forEach(function (f) { assert.ok(css.includes('font-family: "' + f + '"'), f); });
  assert.ok(/prefers-reduced-motion/.test(css) && /prefers-reduced-motion/.test(js));
  assert.ok(/@media \(hover: hover\) and \(pointer: fine\)/.test(css));
});

test('home page: the sticky call bar is there for phones and the page is not hidden without the script', function () {
  assert.ok(home.includes('class="callbar"'));
  assert.ok(/\.callbar\s*\{\s*display:\s*none/.test(css));
  assert.ok(/max-width:\s*47\.99rem[\s\S]*\.callbar/.test(css));
  assert.ok(/viewport-fit=cover/.test(home));
  assert.ok(/env\(safe-area-inset-bottom/.test(css));
  assert.ok(!/class="[^"]*rv/.test(home), 'nothing waits for a scroll to appear');
});

test('the fonts the home page asks for exist', function () {
  ['fonts/host-grotesk-latin.woff2', 'fonts/HOST-GROTESK-OFL.txt'].forEach(function (f) {
    assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  });
});

test('engineering page: carries the old pitch, with Tolra in pilot, no validation outside the footer and the menu', function () {
  const e = read('engineering.html');
  assert.ok(e.includes('<link rel="canonical" href="https://www.rhyshume.co.uk/engineering">'));
  assert.ok(!/noindex/i.test(e));
  assert.ok(e.includes('<h1>Business systems built with control, traceability and the people using them in mind</h1>'), 'business review brief headline');
  assert.ok(e.includes('in pilot at JNR Engineering and Marpet Fabrications'));
  assert.ok(e.includes('Register interest'));
  assert.ok(e.includes(BOOKING));
  const nav = e.match(/<nav class="site-nav"[\s\S]*?<\/nav>/)[0];
  assert.ok(!/csv/.test(nav), 'validation in the menu');
  assert.ok(!/two working shops/.test(e));
  assert.ok(e.includes('Marpet Fabrications, a sister company to JNR Engineering: new build launching soon.'));
  assert.ok(!/<h3 id="tolra">[\s\S]{0,400}£/.test(e), 'a price in the Tolra block');
  const sitemap = read('sitemap.xml');
  assert.ok(sitemap.includes('https://www.rhyshume.co.uk/engineering</loc>'));
  assert.ok(read('llms.txt').includes('https://www.rhyshume.co.uk/engineering'));
});

test('pages that speak as Rhys use contractions, not the stiff forms', function () {
  ['index.html', 'about.html', 'contact.html', 'local-business.html', 'websites.html', 'automation.html', 'automation-demos/index.html', 'engineering.html', 'seo-and-ai-visibility.html', 'tolra.html', 'csv.html', 'privacy.html', 'upgrade.html', 'work/jnr-engineering.html', 'work/jack-obeers.html'].forEach(function (f) {
    const stiff = text(read(f)).match(/.{0,40}\b(?:do not|does not|did not|is not|are not|cannot|will not|would not|have not|has not|I am(?= [a-z])|I will)\b.{0,30}/i);
    assert.ok(!stiff, f + ': ' + (stiff || [])[0]);
  });
});

test('home page: three colours only, black, polar white and one poppy red accent', function () {
  assert.ok(/--polar: #eef3f5;/.test(css) && /--charcoal: #131416;/.test(css) && /--signal: #cb3a37;/.test(css));
  assert.ok(!/yellow handle|orange handle|#ffc21c|#ff5a1f/i.test(home.replace(/aria-label="[^"]*"/g, '') + css), 'an old accent');
  const lum = function (h) { const c = [1, 3, 5].map(function (i) { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = function (a, b) { const x = [lum(a), lum(b)].sort(function (m, n) { return n - m; }); return (x[0] + 0.05) / (x[1] + 0.05); };
  [['#fafcfc', '#cb3a37'], ['#40464d', '#eef3f5'], ['#c6cdd1', '#131416'], ['#c6cdd1', '#202225']].forEach(function (p) { assert.ok(ratio(p[0], p[1]) >= 4.5, p.join(' on ') + ' is hard to read'); });
});

test('home page: the name box and the red line are extras, and nothing typed is sent or stored', function () {
  assert.ok(/<label for="who">/.test(home) && /<input id="who" type="text" maxlength="34"/.test(home));
  assert.ok(home.includes('What you type stays on this page.') && home.includes('The businesses are made up and the pictures are stock photos.'));
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML/.test(js + read('line.js')), 'the page sends, stores or writes markup');
  assert.strictEqual((home.match(/<p class="stop">/g) || []).length, 5);
  const line = read('line.js');
  assert.ok(home.includes('<script src="/line.js" defer></script>'));
  assert.ok(/prefers-reduced-motion/.test(line) && /aria-hidden/.test(line), 'drawn still for reduced motion, and hidden from screen readers');
});

test('home page: the opening never hides the words, plays once the pictures are in, and stands still for reduced motion', function () {
  const hero = home.slice(home.indexOf('<section class="hero"'), home.indexOf('<section class="band problems"'));
  assert.ok(/<div class="open" id="open" aria-hidden="true">/.test(hero), 'the pictures are decoration');
  assert.ok(hero.includes('The pictures up here are stock photos.'), 'the pictures are owned up to');
  assert.ok(!/images\/concepts\/|website-concepts\/video/.test(home), 'only real photos and footage on the home page');
  ['wide', 'narrow'].forEach(function (s) { ['mp4', 'webm'].forEach(function (e) { assert.ok(fs.statSync(path.join(ROOT, 'images/home/sparks-' + s + '.' + e)).size < 1.5e6, s + e); }); });
  assert.ok(/<video id="film" muted playsinline preload="none"/.test(hero) && !/<video[^>]* (loop|autoplay)/.test(hero), 'the film waits for the script and plays through once');
  (hero.match(/(?:src|srcset)="\/[^"]+"/g) || []).forEach(function (m) { const f = m.split('"')[1].slice(1); assert.ok(fs.existsSync(path.join(ROOT, f)), f); });
  const calmOff = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference) {\n  html.js .open-main'));
  assert.ok(calmOff.length > 100 && !/html\.js \.open-main \{ opacity: 0/.test(css.slice(0, css.length - calmOff.length)), 'the picture is only held back when motion is welcome');
  assert.ok(!/animation[^;]*infinite/.test(css), 'something moves for ever');
  assert.ok(!/\.hero(-copy| h1)[^{]*\{[^}]*opacity/.test(css), 'the words wait for the motion');
  assert.ok(/#open[\s\S]*!calm\.matches/.test(js));
});
