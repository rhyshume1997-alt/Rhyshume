// Browser checks: navigation, transitions, the enquiry form, three screen sizes and accessibility (axe-core).
// Needs Playwright with Chromium available.   node test/browser.cjs [--shots dir]
const { chromium, devices } = require('playwright');
const { spawn } = require('node:child_process');
const { readFileSync, readdirSync, mkdirSync } = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PORT = 4188, U = `http://localhost:${PORT}/`;
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const pages = readdirSync(path.join(ROOT, 'site')).filter((f) => f.endsWith('.html'));
const HEAVY = new Set(['material-test.html', 'phone-test.html']);   // four live 3D views: checked on desktop only
const SIZES = [['desktop', { viewport: { width: 1440, height: 900 } }], ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true }], ['mobile', { ...devices['Pixel 7'] }]];
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

let passed = 0; const failures = [];
const ok = (cond, name, detail = '') => { if (cond) passed++; else { failures.push(name + (detail ? ': ' + detail : '')); console.log('FAIL', name, detail); } };

async function main() {
  const server = spawn('node', ['serve.mjs', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  const browser = await chromium.launch({ args: ARGS });
  try {
    // ---- every page at three sizes: no script errors, no sideways scroll, accessibility ----
    for (const [size, opts] of SIZES) {
      const ctx = await browser.newContext({ ...opts, reducedMotion: 'reduce' });
      const p = await ctx.newPage(); const errs = [];
      p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|ERR_/.test(m.text())) errs.push(m.text()); });
      for (const f of pages) {
        if (HEAVY.has(f) && size !== 'desktop') continue;
        errs.length = 0;
        await p.goto(U + f, { waitUntil: 'load' });
        if (f === 'index.html') await p.waitForFunction(() => !document.documentElement.classList.contains('r4-pending'), null, { timeout: 90000 });
        else await p.waitForTimeout(250);
        ok(errs.length === 0, `${size} ${f}: no script errors`, errs.join(' | '));
        const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        ok(over <= 0, `${size} ${f}: no sideways scroll`, over + 'px');
        await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); });
        await p.addScriptTag({ content: AXE });
        const res = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }));
        const bad = res.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
        ok(bad.length === 0, `${size} ${f}: accessibility`, bad.map((v) => `${v.id} (${v.nodes.length}) ${v.nodes[0].target}`).join('; '));
        if (SHOTS && !HEAVY.has(f)) { mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `${size}-${f.replace('.html', '')}.jpg`), quality: 72, fullPage: f !== 'index.html', timeout: 120000 }).catch(() => {}); }
      }
      if (SHOTS) {   // homepage full length, with the hero as a still so the capture is quick
        await p.goto(U + 'index.html?static'); await p.waitForTimeout(400);
        await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
        await p.waitForTimeout(1600);
        await p.screenshot({ path: path.join(SHOTS, `${size}-index-full.jpg`), quality: 72, fullPage: true, timeout: 120000 }).catch(() => {});
      }
      await ctx.close();
    }

    // ---- desktop behaviour, motion on ----
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    await p.goto(U + 'index.html?intro=1');
    ok(await p.isVisible('.header-cta'), 'quote button is usable before the opening finishes');
    ok(await p.isVisible('.nav a[data-section=services]') && await p.isVisible('.nav a[data-section=team]') && await p.isVisible('.nav a[data-section=contact]'), 'navigation, including Team and Contact, is usable before the opening finishes');
    ok(await p.evaluate(() => document.querySelector('.r4-hero h1').textContent.replace(/\s+/g, ' ').includes('Metalwork made to fit')), 'the headline is live text in the page');
    await p.waitForSelector('[data-r4-skip]:not([hidden])', { timeout: 5000 });
    ok(await p.evaluate(() => document.querySelector('.r4-hero').classList.contains('is-playing') && getComputedStyle(document.querySelector('.r4-open')).display === 'block' && /weld/.test(getComputedStyle(document.querySelector('.r4-open__weld')).backgroundImage)), 'the opening starts on the weld close-up');
    ok(await p.evaluate(() => !document.querySelector('.r4-open canvas, .r4-open svg, .r4-open video, .r4-open img')), 'the opening is the two stills only: no drawn spark, no footage');
    await p.mouse.wheel(0, 500);
    ok(await p.waitForFunction(() => !document.querySelector('.r4-hero').classList.contains('is-playing') && scrollY > 100, null, { timeout: 3000 }).then(() => true, () => false), 'scrolling finishes the opening at once, and the page scrolls');
    ok(await p.evaluate(() => { const o = document.querySelector('.r4-open'); return getComputedStyle(o).display === 'none' && !o.getAttribute('style') && +getComputedStyle(document.querySelector('.r4-hero__text')).opacity === 1; }), 'the opening hands back a clean, finished hero');
    await p.goto(U + 'index.html?intro=1'); await p.waitForSelector('[data-r4-skip]:not([hidden])', { timeout: 5000 });
    await p.click('[data-r4-skip]');
    ok(await p.waitForFunction(() => !document.querySelector('.r4-hero').classList.contains('is-playing'), null, { timeout: 2000 }).then(() => true, () => false), 'Skip finishes the opening');
    await p.goto(U + 'index.html?intro=1'); await p.waitForSelector('[data-r4-skip]:not([hidden])', { timeout: 5000 });
    const tOpen = Date.now();
    ok(await p.waitForFunction(() => !document.querySelector('.r4-hero').classList.contains('is-playing'), null, { timeout: 8000 }).then(() => true, () => false) && Date.now() - tOpen < 5000, `left alone, the opening is brief (${((Date.now() - tOpen) / 1000).toFixed(1)}s)`);
    ok(await p.evaluate(() => { const a = document.querySelector('.r4-hero__art img').getBoundingClientRect(); return a.width >= innerWidth - 1 && a.top <= 1; }), 'the emblem fills the hero width when it settles');
    await p.goto(U + 'index.html');
    ok(await p.evaluate(() => !document.documentElement.classList.contains('r4-pending') && !document.querySelector('.r4-hero').classList.contains('is-playing')) && await p.isHidden('[data-r4-skip]'), 'the opening plays once per session');
    // slow connection: the weld still does not arrive in time, so the finished hero is used and nothing waits
    const slow = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await slow.route('**/rev4/weld.webp', async (r) => { await new Promise((s) => setTimeout(s, 2500)); r.continue().catch(() => {}); });
    await slow.goto(U + 'index.html?intro=1', { waitUntil: 'domcontentloaded' });
    ok(await slow.waitForFunction(() => !document.documentElement.classList.contains('r4-pending') && !document.querySelector('.r4-hero').classList.contains('is-playing'), null, { timeout: 2500 }).then(() => true, () => false), 'slow connection: the finished hero is shown instead of waiting');
    ok(await slow.isVisible('.r4-hero h1') && await slow.isVisible('.header-cta'), 'slow connection: headline and quote button are there');
    await slow.context().close();
    // typography
    ok(await p.evaluate(() => /^"?Archivo/.test(getComputedStyle(document.querySelector('.r4-hero h1')).fontFamily) && +getComputedStyle(document.querySelector('.r4-hero h1')).fontWeight < 600), 'Archivo at a medium weight for the headline');
    ok(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 0, 'no sideways scroll');
    // services: one photograph through the MF mark; hover and keyboard focus choose, the link still goes to the page
    ok(await p.evaluate(() => { const ims = [...document.querySelectorAll('.r4-mark image')]; const k = (i) => ['x', 'y', 'width', 'height', 'href'].map((a) => i.getAttribute(a)).join(); return ims.length === 4 && ims.every((i) => k(i) === k(ims[0])); }), 'the four pieces of the mark show one continuous photograph');
    await p.evaluate(() => document.querySelector('.r4-svc__grid').scrollIntoView({ block: 'center' })); await p.waitForTimeout(700);
    await p.hover('.r4-svc__list li:nth-child(3) a');
    ok(await p.waitForFunction(() => { const a = document.querySelector('.r4-svc__list li:nth-child(3) a'); return a.classList.contains('is-on') && document.querySelector('.r4-mark image').getAttribute('href') === a.dataset.src && document.querySelector('[data-r4-desc]').textContent === a.dataset.lead; }, null, { timeout: 3000 }).then(() => true, () => false), 'choosing a service brings in its photograph and description');
    ok(await p.evaluate(() => document.querySelector('[data-r4-link]').getAttribute('href') === document.querySelector('.r4-svc__list li:nth-child(3) a').getAttribute('href')), 'and its link');
    await p.focus('.r4-svc__list li:nth-child(5) a');
    ok(await p.waitForFunction(() => document.querySelector('.r4-svc__list li:nth-child(5) a').classList.contains('is-on'), null, { timeout: 3000 }).then(() => true, () => false), 'keyboard focus chooses too');
    const svcHref = await p.getAttribute('.r4-svc__list li:nth-child(5) a', 'href');
    await p.keyboard.press('Enter'); await p.waitForURL('**/' + svcHref, { timeout: 8000 });
    ok(p.url().endsWith(svcHref), 'Enter on a service opens its page');
    await p.goto(U + 'index.html');
    // gallery: previous and next, arrow keys, the viewer with focus return, and vertical scrolling stays free
    await p.evaluate(() => document.querySelector('.r4-work').scrollIntoView()); await p.waitForTimeout(600);
    ok(await p.isDisabled('[data-r4-prev]') && await p.isEnabled('[data-r4-next]'), 'gallery starts at the first project');
    await p.click('[data-r4-next]'); await p.waitForTimeout(900);
    const left1 = await p.evaluate(() => document.querySelector('[data-r4-track]').scrollLeft);
    ok(left1 > 100 && await p.isEnabled('[data-r4-prev]'), 'Next project moves along the rail');
    ok(/Project 2 of \d+/.test(await p.textContent('[data-r4-status]')), 'and says where it is');
    await p.focus('[data-r4-track]'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(900);
    ok(await p.evaluate(() => document.querySelector('[data-r4-track]').scrollLeft) > left1 + 100, 'arrow keys move along the rail');
    for (let i = 0; i < 14; i++) await p.click('[data-r4-next]', { timeout: 2000 }).catch(() => {});
    await p.waitForTimeout(900);
    ok(await p.isDisabled('[data-r4-next]') && await p.evaluate(() => { const t = document.querySelector('[data-r4-track]'), r = t.getBoundingClientRect(), last = [...t.querySelectorAll('.r4-card')].pop().getBoundingClientRect(); return last.right <= r.right + 1; }), 'every project can be reached, and Next stops at the last');
    const y0 = await p.evaluate(() => scrollY); await p.hover('[data-r4-track]'); await p.mouse.wheel(0, 400); await p.waitForTimeout(600);
    ok(await p.evaluate(() => scrollY) > y0 + 100, 'vertical scrolling over the gallery still scrolls the page');
    await p.evaluate(() => document.querySelector('.r4-work').scrollIntoView()); await p.waitForTimeout(300);
    const opener = await p.evaluate(() => { const a = [...document.querySelectorAll('.r4-card__img')].find((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }); a.id = 'r4-opener'; return a.getAttribute('aria-label'); });
    await p.click('#r4-opener');
    ok(await p.waitForFunction(() => document.querySelector('dialog.lb').open && document.querySelector('.lb__img').src.includes('/assets/img/true/'), null, { timeout: 3000 }).then(() => true, () => false), 'a project photograph opens in the viewer');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.querySelector('dialog.lb').open && document.activeElement.id === 'r4-opener'), 'closing the viewer returns focus to the photograph', opener);
    // a photograph that fails: it says so, and opens the project page instead of an empty viewer
    const bad = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
    const first = await (async () => { await bad.goto(U + 'index.html?static'); return bad.evaluate(() => document.querySelector('.r4-card img').getAttribute('src')); })();
    await bad.route('**/' + first, (r) => r.abort());
    await bad.goto(U + 'index.html?static'); await bad.evaluate(() => document.querySelector('.r4-work').scrollIntoView()); await bad.waitForTimeout(1200);
    ok(await bad.evaluate(() => { const a = document.querySelector('.r4-card__img'); return a.classList.contains('is-broken') && /^project-/.test(a.getAttribute('href')) && !a.hasAttribute('data-lightbox') && /unavailable/.test(a.getAttribute('aria-label')); }), 'a photograph that fails to load is labelled and links to its project');
    await bad.click('.r4-card__img.is-broken'); await bad.waitForURL('**/project-*.html', { timeout: 8000 }).catch(() => {});
    ok(/project-/.test(bad.url()), 'and opens the project page');
    await bad.context().close();
    // the nameplate: real contact links, and Request a quote goes to the enquiry form (nothing is sent)
    await p.evaluate(() => document.querySelector('.r4-contact').scrollIntoView({ block: 'center' })); await p.waitForTimeout(500);
    ok(await p.isVisible('.r4-plate__info a[href^="tel:"]') && await p.isVisible('.r4-plate__info a[href^="mailto:"]'), 'phone and email on the nameplate are real links');
    await p.click('.r4-plate__cta'); await p.waitForURL('**/contact.html#enquiry', { timeout: 8000 }).catch(() => {});
    ok(p.url().endsWith('contact.html#enquiry') && await p.isVisible('#enquiry form, form#enquiry, #enquiry'), 'Request a quote opens the enquiry form');
    // phones: the menu, a tap chooses a service without moving the page, a second tap opens it
    const m = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
    await m.goto(U + 'index.html?static');
    await m.tap('.menu-btn');
    ok(await m.isVisible('.nav a[data-section=team]') && (await m.getAttribute('.menu-btn', 'aria-expanded')) === 'true', 'phone menu opens with every destination');
    await m.keyboard.press('Escape');
    ok(await m.isHidden('.nav a[data-section=team]'), 'Escape closes the phone menu');
    await m.evaluate(() => document.querySelector('.r4-svc__list li:nth-child(6)').scrollIntoView({ block: 'center' })); await m.waitForTimeout(700);
    const my = await m.evaluate(() => scrollY);
    await m.tap('.r4-svc__list li:nth-child(6) a'); await m.waitForTimeout(700);
    ok(m.url().endsWith('index.html?static') && await m.evaluate(() => document.querySelector('.r4-svc__list li:nth-child(6) a').classList.contains('is-on')), 'a first tap chooses the service');
    ok(await m.evaluate((y) => Math.abs(scrollY - y) < 2 && (() => { const r = document.querySelector('.r4-mark').getBoundingClientRect(), d = document.querySelector('[data-r4-desc]').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && d.bottom <= innerHeight; })(), my), 'and its photograph and description stay in view without the page moving');
    const mHref = await m.getAttribute('.r4-svc__list li:nth-child(6) a', 'href');
    await m.tap('.r4-svc__list li:nth-child(6) a'); await m.waitForURL('**/' + mHref, { timeout: 8000 }).catch(() => {});
    ok(m.url().endsWith(mHref), 'a second tap opens the service page');
    await m.context().close();

    await p.goto(U + 'services.html'); await p.waitForTimeout(300);
    // services index: the steel sheet crosses, the photograph and details follow the choice
    await p.evaluate(() => document.querySelector('.svx').scrollIntoView({ block: 'center' })); await p.waitForTimeout(500);
    await p.hover('.svx__item:nth-child(3) a');
    ok(await p.waitForFunction(() => document.querySelector('.svx__slide[data-svx-slide="2"]').classList.contains('is-on') && document.querySelector('[data-svx-lead]').textContent.includes('pipework'), null, { timeout: 3000 }).then(() => true, () => false), 'choosing a service brings in its photograph and description');
    ok(await p.evaluate(() => document.querySelector('[data-svx-link]').getAttribute('href') === 'service-pipework.html'), 'and its link');
    await p.focus('.svx__item:nth-child(5) a');
    ok(await p.waitForFunction(() => document.querySelector('.svx__item:nth-child(5)').classList.contains('is-on'), null, { timeout: 3000 }).then(() => true, () => false), 'keyboard focus chooses too');

    await p.goto(U + 'services.html'); await p.waitForTimeout(300);
    await p.click('.svx__item:nth-child(3) a'); await p.waitForURL('**/service-pipework.html', { timeout: 8000 });
    ok((await p.textContent('h1')).includes('pipework'), 'plate opens its service page');
    ok(await p.evaluate(() => document.activeElement.tagName) === 'MAIN', 'focus moves to the new page');
    await p.waitForTimeout(900);
    await p.goBack(); await p.waitForTimeout(1500);
    ok(p.url().endsWith('services.html') && (await p.textContent('h1')) === 'Services', 'back returns to Services');
    await p.goForward(); await p.waitForTimeout(1500);
    ok(p.url().endsWith('service-pipework.html'), 'forward works');
    await p.click('.nav a[data-section=work]'); await p.waitForURL('**/work.html'); await p.waitForTimeout(900);
    ok((await p.getAttribute('.nav a[data-section=work]', 'aria-current')) === 'page', 'current page is marked in the menu');
    await p.click('[data-filter] button[value=pipework]');
    ok((await p.textContent('[data-filter-count]')).startsWith('1 project'), 'project filter works');
    ok(await p.locator('[data-filter-list] li:not([hidden])').count() === 1, 'filter hides other projects');
    await p.click('[data-filter] button[value=all]');
    await p.click('.ex__item a >> nth=0'); await p.waitForURL('**/project-*.html', { timeout: 8000 }); await p.waitForTimeout(900);
    ok(await p.isVisible('[data-frame-target] img'), 'project photograph opens its page');
    const direct = await ctx.newPage(); await direct.goto(U + 'project-process-pipework.html');
    ok((await direct.textContent('h1')) === 'Process pipework', 'project page works as a direct address'); await direct.close();

    // ---- enquiry form ----
    await p.goto(U + 'contact.html'); await p.waitForTimeout(300);
    await p.click('form button[type=submit]');
    ok(await p.isVisible('[data-error-summary]'), 'empty form shows an error summary');
    ok(await p.evaluate(() => document.activeElement.hasAttribute('data-error-summary')), 'error summary takes focus');
    ok(await p.locator('[data-error-summary] li').count() === 3, 'three required fields are reported');
    ok((await p.getAttribute('#f-email', 'aria-invalid')) === 'true', 'invalid field is marked');
    await p.click('[data-error-summary] li a >> nth=0');
    ok(await p.evaluate(() => document.activeElement.id) === 'f-name', 'summary links jump to the field');
    await p.fill('#f-name', 'Test Person'); await p.fill('#f-email', 'not-an-email'); await p.fill('#f-msg', 'A stainless steel table, 2 m by 1 m.');
    await p.click('form button[type=submit]');
    ok(await p.locator('[data-error-summary] li').count() === 1, 'only the bad email is reported');
    await p.fill('#f-email', 'test@example.co.uk'); await p.click('form button[type=submit]');
    ok(await p.isHidden('[data-error-summary]'), 'valid form clears the errors');
    const status = await p.textContent('#enquiry-status');
    ok(/Nothing has been sent yet/.test(status), 'with no sending service, the form says nothing was sent');
    ok((await p.getAttribute('#enquiry-status a', 'href')).startsWith('mailto:info@marpet.co.uk?subject='), 'and offers the enquiry by email');
    ok((await p.inputValue('input[name=ts]')).length > 10 && (await p.inputValue('#f-website')) === '', 'spam fields are in place');
    // ---- video sections (labelled test pattern on the test page; real footage drops into the same slots) ----
    await p.goto(U + 'index.html');
    await p.goto(U + 'media-test.html'); await p.waitForTimeout(300);
    const vstate = () => p.evaluate(() => [...document.querySelectorAll('video[data-video]')].map((v) => ({ mode: v.dataset.mode, src: !!v.getAttribute('src'), paused: v.paused, t: v.currentTime })));
    ok(await p.waitForFunction(() => { const v = document.querySelector('.page-head video[data-video]'); return v && !v.paused && v.currentTime > 0.2; }, null, { timeout: 15000 }).then(() => true, () => false), 'a looping video section plays while on screen');
    await p.evaluate(() => document.querySelectorAll('[data-film-band]')[1].scrollIntoView()); await p.waitForTimeout(1200);
    ok((await vstate())[0].paused, 'and pauses once it has left the screen');
    const scrubAt = async (f) => { await p.evaluate((f) => { const b = document.querySelectorAll('[data-film-band]')[1]; scrollTo(0, b.offsetTop - innerHeight + (innerHeight + b.offsetHeight) * f); }, f); await p.waitForTimeout(900); return p.evaluate(() => document.querySelectorAll('[data-film-band]')[1].querySelector('video').currentTime); };
    const t1 = await scrubAt(0.2), t2 = await scrubAt(0.8), t3 = await scrubAt(0.3);
    ok(t2 > t1 + 2 && t3 < t2 - 2, `scroll moves through a scrub video, both ways (${t1.toFixed(1)}s, ${t2.toFixed(1)}s, ${t3.toFixed(1)}s)`);
    ok((await vstate()).find((v) => v.mode === 'scrub').paused, 'a scrub video never plays by itself');
    await ctx.close();

    // ---- keyboard, reduced motion, no script ----
    const k = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })).newPage();
    await k.goto(U + 'services.html'); await k.keyboard.press('Tab');
    ok(await k.evaluate(() => document.activeElement.className) === 'skip', 'first Tab reaches the skip link');
    const t0 = Date.now(); await k.click('.nav a[data-section=about]'); await k.waitForURL('**/about.html');
    ok(Date.now() - t0 < 700, 'reduced motion: pages change without the transition');
    await k.goto(U + 'index.html?intro=1'); await k.waitForTimeout(600);
    ok(await k.evaluate(() => !document.documentElement.classList.contains('r4-pending') && !document.querySelector('.r4-hero').classList.contains('is-playing') && getComputedStyle(document.querySelector('.r4-open')).display === 'none') && await k.isHidden('[data-r4-skip]'), 'reduced motion: no opening, the finished emblem at once');
    ok(await k.evaluate(() => !document.querySelector('.has-motion') && getComputedStyle(document.querySelector('.r4-hero__art img')).transform === 'none' && +getComputedStyle(document.querySelector('.r4-mark__piece')).opacity === 1), 'reduced motion: the emblem and the mark stand still and complete');
    await k.evaluate(() => document.querySelector('.r4-svc__grid').scrollIntoView({ block: 'center' }));
    await k.focus('.r4-svc__list li:nth-child(2) a');
    ok(await k.evaluate(() => document.querySelector('.r4-svc__list li:nth-child(2) a').classList.contains('is-on')), 'reduced motion: services still change on focus');
    await k.goto(U + 'work.html');
    ok(await k.evaluate(() => [...document.querySelectorAll('.ex__img')].every((e) => getComputedStyle(e).clipPath === 'none')), 'reduced motion: project photographs show at once');
    await k.goto(U + 'media-test.html'); await k.waitForTimeout(1500);
    ok(await k.evaluate(() => [...document.querySelectorAll('video[data-video]')].every((v) => !v.getAttribute('src') && v.poster)), 'reduced motion: video sections show their still frame and download no footage');
    const n = await (await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false })).newPage();
    await n.goto(U + 'index.html');
    ok(await n.isVisible('.r4-hero h1') && await n.locator('.nav a').count() === 5 && await n.locator('.r4-card').count() >= 11, 'without scripts: copy, menu and every project are there');
    await n.click('.nav a >> nth=0'); ok(n.url().endsWith('services.html'), 'without scripts: links work');
    await n.goto(U + 'team.html'); ok(await n.isVisible('.member summary'), 'without scripts: team plates are there');
  } finally {
    await browser.close(); server.kill();
  }
  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) { console.log(failures.map((f) => ' - ' + f).join('\n')); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
