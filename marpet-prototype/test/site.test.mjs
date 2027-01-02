// Checks on the built site. Run after `node build.mjs`:  node --test test/site.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { validateContent } from '../content/schema.mjs';

const SITE = new URL('../site/', import.meta.url);
const read = (f) => readFileSync(new URL(f, SITE), 'utf8');
const json = (f) => JSON.parse(readFileSync(new URL('../content/' + f + '.json', import.meta.url), 'utf8'));
const pages = readdirSync(SITE).filter((f) => f.endsWith('.html'));
const services = json('services'), projects = json('projects'), team = json('team'), company = json('company'), linkedin = json('linkedin');
const DEV = new Set(['shot-list.html', 'media-test.html', 'dev-notes.html', 'material-test.html', 'phone-test.html']);

test('content files are valid', () => {
  assert.deepEqual(validateContent({ company, services, projects, team, linkedin, dims: json('image-dims') }), []);
});

test('the content check catches a bad entry', () => {
  const bad = [{ ...projects[0], service: 'no-such-service', hero: 'missing.jpg' }];
  const out = validateContent({ company, services, projects: bad, team, linkedin, dims: json('image-dims') });
  assert.equal(out.length, 2);
});

test('every required page is built', () => {
  const want = ['index.html', 'services.html', 'work.html', 'about.html', 'team.html', 'contact.html', 'privacy.html', '404.html',
    ...services.map((s) => `service-${s.slug}.html`), ...projects.map((p) => `project-${p.slug}.html`)];
  for (const f of want) assert.ok(pages.includes(f), f + ' is missing');
  assert.equal(pages.length, want.length + DEV.size, 'unexpected pages: ' + pages.filter((p) => !want.includes(p) && !DEV.has(p)).join(', '));
});

for (const f of pages) {
  test(`${f}: document basics`, () => {
    const h = read(f);
    assert.match(h, /<html lang="en-GB">/);
    assert.match(h, /<meta name="robots" content="noindex,nofollow,noarchive">/, 'development build must not be indexable');
    assert.match(h, /<title>[^<]{5,90}<\/title>/);
    const desc = h.match(/<meta name="description" content="([^"]*)">/);
    assert.ok(desc && desc[1].length >= 20 && desc[1].length <= 165, 'description length');
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, 'exactly one h1');
    assert.equal((h.match(/<main id="main">/g) || []).length, 1);
    assert.match(h, /<a class="skip" href="#main">/);
    assert.match(h, /<nav class="nav" id="nav" aria-label="Main">/);
  });

  test(`${f}: links and assets resolve`, () => {
    const h = read(f);
    for (const m of h.matchAll(/(?:href|src|poster|data-model|data-hdri)="([^"#?]+)[^"]*"/g)) {
      const u = m[1];
      if (/^(https?:|mailto:|tel:|data:)/.test(u)) continue;
      assert.ok(existsSync(new URL(u, SITE)), `${u} does not exist`);
    }
    assert.doesNotMatch(h, /storyboard\.html|concept-b\.html|hero\.js|gsap/);
  });

  test(`${f}: images have alt text and sizes`, () => {
    for (const m of read(f).matchAll(/<img\b[^>]*>/g)) {
      assert.match(m[0], /\balt="/, 'missing alt: ' + m[0].slice(0, 80));
      if (!/class="thumb"|member__photo/.test(m[0])) assert.match(m[0], /\bwidth="\d+" height="\d+"/, 'missing size: ' + m[0].slice(0, 80));
    }
  });
}

test('nothing is invented: team, LinkedIn and projects stay marked until content is supplied', () => {
  const t = read('team.html');
  assert.equal((t.match(/Name to be supplied/g) || []).length, team.filter((m) => !m.name).length);
  if (!company.linkedin && !linkedin.profileUrl) assert.doesNotMatch(read('index.html'), /href="https:\/\/[a-z.]*linkedin\.com/);
  for (const p of projects.filter((x) => !x.client)) assert.doesNotMatch(read(`project-${p.slug}.html`), /<dt>Client<\/dt>/, 'no client is named without approval');
  for (const f of pages) assert.doesNotMatch(read(f), /testimonial|ISO ?9001|accredited|award-winning/i, f + ' contains an unverified claim');
});

test('director decisions of 17 November 2026 are reflected', () => {
  const about = read('about.html'), home = read('index.html'), contact = read('contact.html');
  assert.match(about, /incorporated in 1997/); assert.doesNotMatch(about + home, /early 80/);
  assert.match(home, /sister company/); assert.match(read('services.html'), /Sister company: <a href="https:\/\/jnrengineering\.co\.uk\/"/);
  assert.match(contact, /Fullarton Road/); assert.doesNotMatch(contact, /Fullerton/);
  assert.match(contact, /google\.com\/maps\/search/); assert.match(contact, /Fax 0141 641 7118/);
  assert.match(home, /SC172812/);
  for (const c of company.customers) assert.ok(home.includes(c), c);
  for (const s of services) { const h = read(`service-${s.slug}.html`); assert.ok(s.capability.length >= 3); for (const c of s.capability) assert.ok(h.includes(c), s.slug + ': ' + c); }
  const privacy = read('privacy.html');
  for (const h of ['Who we are', 'What we collect', 'Why we use it', 'Who sees it', 'How long we keep it', 'Your rights']) assert.ok(privacy.includes(`<h2>${h}</h2>`), h);
  for (const f of pages.filter((x) => !DEV.has(x) && !['index.html', 'contact.html'].includes(x))) assert.doesNotMatch(read(f), /class="confirm"/, f + ' still carries a to-confirm flag');
});

test('enquiry form: fields, labels, honeypot and status region', () => {
  const h = read('contact.html');
  for (const n of ['name', 'company', 'email', 'tel', 'service', 'message', 'website', 'ts']) assert.match(h, new RegExp(`name="${n}"`), n);
  for (const id of ['f-name', 'f-email', 'f-tel', 'f-service', 'f-msg', 'f-company']) assert.match(h, new RegExp(`<label for="${id}">`), 'label for ' + id);
  assert.match(h, /id="enquiry-status"[^>]*role="status"/);
  assert.match(h, /data-error-summary role="alert"/);
  assert.doesNotMatch(h, /type="file"|enctype="multipart/);
  assert.match(h, /method="post"/);
  if (!company.enquiryEndpoint) { assert.doesNotMatch(h, /<form[^>]*\saction=/); assert.match(h, /Not connected/); }
});

test('service options on the form match the server list', async () => {
  const { SERVICES } = await import('../api/enquiry.js');
  const opts = [...read('contact.html').matchAll(/<option>([^<]+)<\/option>/g)].map((m) => m[1]);
  assert.deepEqual(opts, SERVICES);
});

test('JNR and Marpet enquiry routes stay separate', () => {
  for (const f of pages) {
    const h = read(f);
    assert.doesNotMatch(h, /jnrengineering[^"]*\/quote/, 'no link into the JNR quote form');
    for (const m of h.matchAll(/href="https:\/\/jnrengineering\.co\.uk[^"]*"[^>]*>/g)) assert.match(m[0], /target="_blank" rel="noopener"/);
  }
});

test('old addresses all have a redirect target', () => {
  const r = JSON.parse(read('redirects.json'));
  const old = ['index', 'about', 'services', 'contact', 'conveyor-belts', 'production-lines', 'pipework', 'access-platform', 'catering', 'dentistry', 'generalfabrication'];
  for (const o of old) assert.ok(r.some((x) => x.from === `/${o}.html`), o);
});

test('the shipped 3D bundle is the minified one and stays under budget', () => {
  const size = readFileSync(new URL('assets/viewer.min.js', SITE)).length;
  assert.ok(size < 900_000, 'viewer bundle is ' + size + ' bytes');
  assert.ok(readFileSync(new URL('assets/render/conveyor.glb', SITE)).length < 1_600_000);
  assert.match(read('material-test.html'), /data-model="assets\/render\/conveyor\.glb"/);   // the 3D model stays available on the test pages
});

test('homepage: the Rev 4 steel artwork is branding only, and every photograph shown as work is a genuine Marpet photograph', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /viewer\.min\.js|data-model=/);
  // the generated artwork lives in assets/rev4 and is used on the homepage only, never as a project photograph
  for (const f of pages.filter((p) => p !== 'index.html')) assert.doesNotMatch(read(f), /assets\/rev4\//, f + ' must not use the Rev 4 concept artwork');
  // the project photographs (the conveyor rail under them is decorative artwork, outside the track)
  const work = html.slice(html.indexOf('<div class="r4-track"'), html.indexOf('<div class="r4-rail"'));
  const svc = html.slice(html.indexOf('<section class="r4-svc"'), html.indexOf('</section>', html.indexOf('<section class="r4-svc"')));
  assert.doesNotMatch(work + svc, /assets\/rev4\//, 'gallery and services show Marpet photographs only');
  const marpet = new Set(readdirSync(new URL('assets/img/', SITE)).filter((f) => /\.(jpe?g|png)$/i.test(f)).map((f) => f.replace(/\.\w+$/, '')));
  const shown = [...(work + svc).matchAll(/(?:src|href|data-src)="assets\/img\/true\/([^"]+)\.webp"/g)].map((m) => m[1]);
  assert.ok(shown.length >= 20);
  for (const s of shown) assert.ok(marpet.has(s), s + ' is a Marpet photograph');
  // the hero emblem and the opening stills
  assert.match(html, /<div class="r4-hero__art" aria-hidden="true"><picture>.*assets\/rev4\/logo\.webp/);
  assert.match(html, /<h1 id="hero-title">/);
});

test('homepage: all projects on the rail, all seven services through the mark, and the enquiry routes kept', () => {
  const html = read('index.html');
  const projects = JSON.parse(readFileSync(new URL('../content/projects.json', import.meta.url), 'utf8'));
  const list = Array.isArray(projects) ? projects : projects.projects;
  const cards = [...html.matchAll(/<li class="r4-card">/g)].length;
  assert.equal(cards, list.length, 'every project is on the rail');
  for (const p of list) assert.match(html, new RegExp(`href="project-${p.slug}\\.html"`), p.slug + ' links to its page');
  assert.equal([...html.matchAll(/<a class="r4-card__img" href="assets\/img\/true\/[^"]+\.webp" data-lightbox/g)].length, list.length, 'each photograph opens in the viewer');
  assert.match(html, /data-r4-prev[^>]*>Previous</); assert.match(html, /data-r4-next[^>]*>Next project</);
  const items = [...html.matchAll(/<a href="(service-[a-z-]+\.html)" data-r4-item/g)].map((m) => m[1]);
  assert.equal(items.length, 7);
  for (const u of items) assert.ok(existsSync(new URL(u, SITE)), u);
  // the mask is cut from the company's own symbol paths
  const svg = readFileSync(new URL('assets/img/logo-traced.svg', SITE), 'utf8');
  const firstFive = [...svg.matchAll(/<path d="([^"]+)"/g)].slice(0, 5).map((m) => m[1]);
  for (const d of firstFive) assert.ok(html.includes(`<path d="${d}"`), 'symbol path used in the mask');
  assert.equal([...html.matchAll(/<clipPath id="r4p\d">/g)].length, 4);
  // enquiries: the live form route, the phone and the email on the nameplate
  const plate = html.slice(html.indexOf('<section class="r4-contact"'), html.indexOf('</section>', html.indexOf('<section class="r4-contact"')));
  assert.match(plate, /href="tel:\+?\d+"/); assert.match(plate, /href="mailto:[^"]+@[^"]+"/);
  assert.match(plate, /<a class="r4-under r4-plate__cta" href="contact\.html#enquiry"[^>]*>Request a quote</);
  assert.match(html, /class="btn btn--primary header-cta" href="contact\.html#enquiry"|class="[^"]*header-cta[^"]*" href="contact\.html#enquiry"/);
  for (const n of ['services.html', 'work.html', 'about.html', 'team.html', 'contact.html']) assert.match(html, new RegExp(`<nav class="nav"[\\s\\S]*href="${n}"[\\s\\S]*</nav>`), n + ' in the navigation');
  assert.doesNotMatch(html, /mailto:[^"]*\?subject/, 'no demonstration mailto quote link');
});

test('every video on the site is a registered media slot, and stock footage carries its source and licence', () => {
  const m = JSON.parse(readFileSync(new URL('../content/media.json', import.meta.url), 'utf8'));
  const registered = new Map(Object.values(m.slots).filter((s) => s.video).map((s) => [s.video, s]));
  for (const f of pages.filter((p) => p !== 'media-test.html')) {
    for (const [, src] of read(f).matchAll(/data-src="assets\/([^"]+\.mp4)"/g)) {
      const s = registered.get(src);
      assert.ok(s, `${f}: ${src} is a media slot`);
      assert.ok(!s.stock || (s.stock.source && s.stock.licence), `${src}: stock footage records its source and licence`);
    }
  }
});

test('media slots: every slot is in the shot list, and footage shows only where a video file is named', () => {
  const m = JSON.parse(readFileSync(new URL('../content/media.json', import.meta.url), 'utf8'));
  const list = read('shot-list.html');
  for (const [id, s] of Object.entries(m.slots)) {
    assert.ok(list.includes(`<code>${id}</code>`), id + ' is in the shot list');
    if (!s.video) for (const f of pages) assert.doesNotMatch(read(f), new RegExp(`<video[^>]*data-slot="${id}"`), `${id} has no footage, so ${f} shows its still`);
  }
  // no generated or invented footage anywhere: the only video file is the labelled test pattern, used only on the test page
  for (const f of pages.filter((p) => p !== 'media-test.html')) assert.doesNotMatch(read(f), /test-pattern/, f);
});
