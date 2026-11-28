// Browser checks with Playwright and axe-core.
// Start the site first (npm run serve), then: node tests/e2e.js [baseUrl]
// Playwright is the one preinstalled on the machine: run with NODE_PATH pointing at the global modules if needed.
'use strict';
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'http://localhost:4321';
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PAGES = ['/', '/our-childcare/', '/enquire/', '/privacy/', '/404.html'];
const WIDTHS = [360, 390, 768, 1440, 1920];
const results = [];
let failed = 0;

async function check(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail: detail || '' });
    console.log('ok   ', name, detail ? '· ' + detail : '');
  } catch (e) {
    failed++;
    results.push({ name, ok: false, detail: e.message });
    console.log('FAIL ', name, '·', e.message);
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext(Object.assign({ locale: 'en-GB', viewport: { width: 1440, height: 900 } }, opts));
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('keep-consent')) localStorage.setItem('wcs-consent-v1', 'denied'); } catch (e) {} });
  const page = await ctx.newPage();
  page._errors = [];
  page.on('pageerror', (e) => page._errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page._errors.push(m.text()); });
  return { ctx, page };
}

(async () => {
  const browser = await chromium.launch();

  // ---------- no sideways scroll, no console errors, at every width ----------
  for (const w of WIDTHS) {
    await check(`no horizontal overflow or errors at ${w}px`, async () => {
      const { ctx, page } = await newPage(browser, { viewport: { width: w, height: 900 } });
      const bad = [];
      for (const p of PAGES) {
        await page.goto(BASE + p, { waitUntil: 'networkidle' });
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (over > 0) bad.push(`${p} overflows by ${over}px`);
      }
      assert(!bad.length, bad.join('; '));
      assert(!page._errors.length, page._errors.join('; '));
      await ctx.close();
    });
  }

  // ---------- the welcome message and enquiry action are visible straight away ----------
  for (const [w, h] of [[360, 640], [390, 844], [1440, 900]]) {
    await check(`headline and enquiry button above the fold at ${w}x${h}`, async () => {
      const { ctx, page } = await newPage(browser, { viewport: { width: w, height: h } });
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      const r = await page.evaluate(() => {
        const h1 = document.querySelector('h1').getBoundingClientRect();
        const cta = document.querySelector('.sign-actions .btn').getBoundingClientRect();
        const op = getComputedStyle(document.querySelector('h1')).opacity;
        return { h1: h1.bottom, cta: cta.bottom, op };
      });
      assert(r.h1 <= h && r.cta <= h, `h1 bottom ${Math.round(r.h1)}, button bottom ${Math.round(r.cta)}, viewport ${h}`);
      assert(r.op === '1', 'headline is not fully visible on load');
      await ctx.close();
      return `button bottom at ${Math.round(r.cta)}px`;
    });
  }

  // ---------- seating board: keyboard ----------
  await check('seating cards work with the keyboard (arrows, Home, End)', async () => {
    const { ctx, page } = await newPage(browser);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.focus('#seat-ceremony');
    await page.keyboard.press('ArrowRight');
    assert(await page.getAttribute('#seat-drinks', 'aria-selected') === 'true', 'ArrowRight did not select the next card');
    assert(await page.evaluate(() => document.activeElement.id) === 'seat-drinks', 'focus did not move');
    assert(await page.isVisible('#panel-drinks') && !(await page.isVisible('#panel-ceremony')), 'panel did not switch');
    await page.keyboard.press('End');
    assert(await page.getAttribute('#seat-table', 'aria-selected') === 'true', 'End did not select the last card');
    await page.keyboard.press('ArrowRight');
    assert(await page.getAttribute('#seat-ceremony', 'aria-selected') === 'true', 'ArrowRight did not wrap');
    await page.keyboard.press('ArrowLeft');
    assert(await page.getAttribute('#seat-table', 'aria-selected') === 'true', 'ArrowLeft did not wrap back');
    await page.keyboard.press('Home');
    assert(await page.getAttribute('#seat-ceremony', 'aria-selected') === 'true', 'Home failed');
    // Tab moves out of the tab list into the panel, not to the next card
    await page.keyboard.press('Tab');
    assert(await page.evaluate(() => document.activeElement.id) === 'panel-ceremony', 'Tab should move into the open panel');
    const tabbable = await page.$$eval('[role="tab"]', (t) => t.filter((x) => x.tabIndex === 0).length);
    assert(tabbable === 1, 'only one card should be in the tab order');
    await ctx.close();
  });

  // ---------- seating board: touch ----------
  await check('seating cards work with a tap on a phone', async () => {
    const { ctx, page } = await newPage(browser, Object.assign({}, devices['iPhone 13'], { locale: 'en-GB' }));
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.tap('#seat-evening');
    assert(await page.getAttribute('#seat-evening', 'aria-selected') === 'true', 'tap did not select');
    assert(await page.isVisible('#panel-evening'), 'panel not shown');
    const inView = await page.evaluate(() => { const r = document.getElementById('panel-evening').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    assert(inView, 'the detail is not on screen after tapping');
    const size = await page.$eval('#seat-evening', (b) => { const r = b.getBoundingClientRect(); return [r.width, r.height]; });
    assert(size[0] >= 44 && size[1] >= 44, 'tap target smaller than 44px');
    await ctx.close();
  });

  // ---------- without JavaScript every moment is readable ----------
  await check('without JavaScript all six moments and the keepsakes are visible', async () => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto(BASE + '/');
    const shown = await page.$$eval('.seat-panel', (ps) => ps.filter((p) => p.getBoundingClientRect().height > 0).length);
    assert(shown === 6, `${shown} of 6 panels visible without JS`);
    const prints = await page.$$eval('.print', (ps) => ps.filter((p) => getComputedStyle(p).opacity === '1').length);
    assert(prints === 6, 'keepsakes hidden without JS');
    await ctx.close();
  });

  // ---------- reduced motion ----------
  await check('reduced motion: keepsakes are never hidden or held back', async () => {
    const { ctx, page } = await newPage(browser, { reducedMotion: 'reduce' });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const waiting = await page.$eval('[data-prints]', (el) => el.classList.contains('is-waiting'));
    assert(!waiting, 'prints are waiting for an animation under reduced motion');
    await page.click('#seat-speeches');
    const anim = await page.$eval('#panel-speeches', (el) => el.classList.contains('is-entering'));
    assert(!anim, 'panel animation ran under reduced motion');
    await ctx.close();
  });

  // ---------- keepsakes never stay hidden ----------
  await check('keepsakes are visible even if they never scroll into view', async () => {
    const { ctx, page } = await newPage(browser);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const op = await page.$$eval('.print', (ps) => ps.map((p) => getComputedStyle(p).opacity));
    assert(op.every((o) => o === '1'), 'a print is transparent before it is seen');
    await ctx.close();
  });

  // ---------- enquiry: validation ----------
  await check('empty enquiry shows a focused error summary with every problem', async () => {
    const { ctx, page } = await newPage(browser);
    await page.goto(BASE + '/enquire/', { waitUntil: 'networkidle' });
    await page.click('[data-submit]');
    assert(await page.isVisible('[data-error-summary]'), 'no error summary');
    assert(await page.evaluate(() => document.activeElement.hasAttribute('data-error-summary')), 'summary not focused');
    const n = await page.$$eval('[data-error-list] li', (l) => l.length);
    assert(n === 6, `${n} errors listed, expected 6`);
    assert(await page.getAttribute('#email', 'aria-invalid') === 'true', 'email not marked invalid');
    // clicking a summary link focuses the field
    await page.click('[data-error-list] li:nth-child(5) a');
    assert(await page.evaluate(() => document.activeElement.id) === 'name', 'summary link did not focus the field');
    // fixing a field clears its error
    await page.fill('#name', 'Sam Example');
    assert(!(await page.isVisible('#name-error')), 'error did not clear once fixed');
    await ctx.close();
  });

  await check('"not decided yet" boxes let couples skip the date and venue', async () => {
    const { ctx, page } = await newPage(browser);
    await page.goto(BASE + '/enquire/', { waitUntil: 'networkidle' });
    await page.check('input[name="date_unknown"]');
    assert(await page.isDisabled('#date'), 'date not disabled');
    assert(await page.isVisible('#date_rough'), 'rough date field not revealed');
    await page.check('input[name="venue_unknown"]');
    await page.selectOption('#children', 'unsure');
    await page.check('input[name="ages"][value="unsure"]');
    await page.fill('#name', 'Sam Example');
    await page.fill('#email', 'sam@example.com');
    await page.click('[data-submit]');
    await page.waitForSelector('[data-thanks]:not([hidden])', { timeout: 4000 });
    await ctx.close();
  });

  await check('past dates and malformed emails are caught kindly', async () => {
    const { ctx, page } = await newPage(browser);
    await page.goto(BASE + '/enquire/', { waitUntil: 'networkidle' });
    await page.fill('#date', '2020-06-12');
    await page.fill('#email', 'sam@example');
    await page.click('[data-submit]');
    const d = await page.textContent('#date-error');
    const e = await page.textContent('#email-error');
    assert(/already passed/.test(d), 'past date message: ' + d);
    assert(/like name@example\.com/.test(e), 'email message: ' + e);
    await ctx.close();
  });

  // ---------- enquiry: success, analytics privacy ----------
  async function fillValid(page) {
    const future = new Date(Date.now() + 200 * 864e5).toISOString().slice(0, 10);
    await page.fill('#date', future);
    await page.fill('#venue', 'Testhouse Estate, Perthshire');
    await page.check('input[name="moments"][value="evening"]');
    await page.selectOption('#children', '6-10');
    await page.check('input[name="ages"][value="3-5"]');
    await page.fill('#name', 'Alex Privatename');
    await page.fill('#email', 'alex.private@example.com');
    await page.fill('#phone', '07700 900123');
    await page.fill('#message', 'Secret note about our day');
  }

  await check('a valid enquiry shows the thank you card, focused, with next steps', async () => {
    const { ctx, page } = await newPage(browser);
    await ctx.addInitScript(() => { sessionStorage.setItem('keep-consent', '1'); localStorage.setItem('wcs-consent-v1', 'granted'); });
    await page.goto(BASE + '/enquire/', { waitUntil: 'networkidle' });
    await fillValid(page);
    await page.click('[data-submit]');
    assert(await page.textContent('[data-submit]') === 'Sending…', 'no sending state');
    await page.waitForSelector('[data-thanks]:not([hidden])', { timeout: 4000 });
    assert(await page.evaluate(() => document.activeElement.hasAttribute('data-thanks')), 'thank you card not focused');
    const t = await page.textContent('[data-thanks] h2');
    assert(t.trim() === 'Thank you, Alex', 'heading: ' + t);
    assert(await page.isHidden('[data-form-view]'), 'form still showing');
    const events = await page.evaluate(() => window.wcsEvents);
    const names = events.map((e) => e.event);
    for (const n of ['enquiry_start', 'enquiry_submit_attempt', 'enquiry_success']) assert(names.includes(n), 'missing event ' + n);
    const dump = JSON.stringify(events);
    for (const secret of ['Alex', 'Privatename', 'alex.private', '07700', 'Testhouse', 'Perthshire', 'Secret', '6-10', '3-5']) {
      assert(!dump.includes(secret), 'analytics received personal enquiry detail: ' + secret);
    }
    await ctx.close();
    return names.join(', ');
  });

  await check('a failed send keeps every answer and explains what to do', async () => {
    const { ctx, page } = await newPage(browser);
    await page.goto(BASE + '/enquire/?simulate=failure', { waitUntil: 'networkidle' });
    await fillValid(page);
    await page.click('[data-submit]');
    await page.waitForSelector('[data-send-error]:not([hidden])', { timeout: 4000 });
    assert(await page.evaluate(() => document.activeElement.hasAttribute('data-send-error')), 'error not focused');
    assert(await page.inputValue('#name') === 'Alex Privatename', 'answers were lost');
    assert(await page.isEnabled('[data-submit]'), 'button stuck disabled');
    assert(await page.isHidden('[data-thanks]'), 'thank you shown on failure');
    await ctx.close();
  });

  await check('a filled honeypot is quietly ignored', async () => {
    const { ctx, page } = await newPage(browser);
    await ctx.addInitScript(() => { sessionStorage.setItem('keep-consent', '1'); localStorage.setItem('wcs-consent-v1', 'granted'); });
    await page.goto(BASE + '/enquire/', { waitUntil: 'networkidle' });
    await page.evaluate(() => { document.getElementById('website').value = 'spam'; });
    await page.click('[data-submit]');
    assert(await page.isVisible('[data-thanks]'), 'bot did not get the thank you card');
    const names = await page.evaluate(() => window.wcsEvents.map((e) => e.event));
    assert(!names.includes('enquiry_success'), 'bot submission was counted as an enquiry');
    await ctx.close();
  });

  // ---------- consent ----------
  await check('no analytics events are recorded before consent, and they are after', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    assert(await page.isVisible('.consent'), 'consent notice not shown on first visit');
    await page.click('#seat-speeches');
    assert((await page.evaluate(() => window.wcsEvents.length)) === 0, 'event recorded before consent');
    await page.click('[data-consent="granted"]');
    assert(await page.isHidden('.consent'), 'notice did not close');
    const after = await page.evaluate(() => window.wcsEvents.map((e) => e.event));
    assert(after.includes('seating_card_select'), 'held event not released after consent');
    await page.reload({ waitUntil: 'networkidle' });
    assert(!(await page.isVisible('.consent')), 'notice came back after a choice');
    await page.click('[data-consent-open]');
    assert(await page.isVisible('.consent'), 'cookie settings link did not reopen the notice');
    await page.click('[data-consent="denied"]');
    await page.click('#seat-evening');
    const n = await page.evaluate(() => window.wcsEvents.filter((e) => e.props.moment === 'evening').length);
    assert(n === 0, 'event recorded after declining');
    await ctx.close();
  });

  // ---------- review toggle ----------
  await check('the review toggle outlines every claim that needs confirming', async () => {
    const { ctx, page } = await newPage(browser);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.check('[data-review-toggle]');
    assert(await page.evaluate(() => document.documentElement.classList.contains('review')), 'review class not set');
    const n = await page.$$eval('[data-verify]', (els) => els.length);
    await ctx.close();
    return `${n} marked items on the home page`;
  });

  // ---------- axe accessibility scans ----------
  for (const w of [390, 1440]) {
    for (const p of PAGES) {
      await check(`axe: no serious or critical issues on ${p} at ${w}px`, async () => {
        const { ctx, page } = await newPage(browser, { viewport: { width: w, height: 900 } });
        await page.goto(BASE + p, { waitUntil: 'networkidle' });
        await page.addScriptTag({ content: AXE });
        const r = await page.evaluate(async () => {
          const res = await window.axe.run(document, { resultTypes: ['violations'] });
          return res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes.slice(0, 2).map((x) => x.target.join(' ')) }));
        });
        const serious = r.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        assert(!serious.length, serious.map((v) => `${v.id} (${v.impact}) x${v.n}: ${v.t.join(', ')}`).join('; '));
        await ctx.close();
        return r.length ? 'minor: ' + r.map((v) => v.id).join(', ') : 'clean';
      });
    }
  }
  // and the enquiry page in its error and success states
  await check('axe: enquiry error and thank you states', async () => {
    const { ctx, page } = await newPage(browser, { viewport: { width: 390, height: 844 } });
    await page.goto(BASE + '/enquire/', { waitUntil: 'networkidle' });
    await page.addScriptTag({ content: AXE });
    await page.click('[data-submit]');
    let r = await page.evaluate(async () => (await window.axe.run()).violations.filter((v) => /serious|critical/.test(v.impact)).map((v) => v.id));
    assert(!r.length, 'error state: ' + r.join(', '));
    await fillValid(page);
    await page.click('[data-submit]');
    await page.waitForSelector('[data-thanks]:not([hidden])');
    r = await page.evaluate(async () => (await window.axe.run()).violations.filter((v) => /serious|critical/.test(v.impact)).map((v) => v.id));
    assert(!r.length, 'thank you state: ' + r.join(', '));
    await ctx.close();
  });

  await browser.close();
  const out = path.join(__dirname, '..', 'docs', 'e2e-results.json');
  fs.writeFileSync(out, JSON.stringify({ run: new Date().toISOString(), base: BASE, passed: results.length - failed, failed, results }, null, 2));
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
