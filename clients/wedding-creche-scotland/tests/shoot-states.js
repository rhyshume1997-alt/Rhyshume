// Screenshots of interactive states: form errors, thank you, failed send, consent notice, a selected seating card.
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4321';
const out = process.argv[3] || path.join(__dirname, '..', 'docs', 'screenshots');
async function fill(page) {
  const future = new Date(Date.now() + 200 * 864e5).toISOString().slice(0, 10);
  await page.fill('#date', future);
  await page.fill('#venue', 'Example House, Perthshire');
  await page.selectOption('#children', '6-10');
  await page.check('input[name="ages"][value="3-5"]');
  await page.fill('#name', 'Jamie Example');
  await page.fill('#email', 'jamie@example.com');
}
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale: 'en-GB' });
    await ctx.addInitScript(() => localStorage.setItem('wcs-consent-v1', 'denied'));
    const p = await ctx.newPage();
    const shot = (n) => p.screenshot({ path: path.join(out, `state-${n}-${w}.jpg`), type: 'jpeg', quality: 82 });
    await p.goto(base + '/enquire/', { waitUntil: 'networkidle' });
    await p.click('[data-submit]'); await p.waitForTimeout(200); await shot('enquire-errors');
    await p.goto(base + '/enquire/?simulate=failure', { waitUntil: 'networkidle' });
    await fill(p); await p.click('[data-submit]'); await p.waitForSelector('[data-send-error]:not([hidden])'); await shot('enquire-send-failed');
    await p.goto(base + '/enquire/', { waitUntil: 'networkidle' });
    await fill(p); await p.click('[data-submit]'); await p.waitForSelector('[data-thanks]:not([hidden])'); await p.waitForTimeout(500); await shot('enquire-thank-you');
    await p.goto(base + '/', { waitUntil: 'networkidle' });
    await p.click('#seat-table'); await p.waitForTimeout(500);
    await p.evaluate(() => window.scrollTo(0, document.getElementById('the-day').offsetTop + (innerWidth < 600 ? 700 : 150)));
    await p.waitForTimeout(300); await shot('seating-selected');
    await ctx.close();
    const c2 = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale: 'en-GB' });
    const p2 = await c2.newPage();
    await p2.goto(base + '/', { waitUntil: 'networkidle' }); await p2.waitForTimeout(1200);
    await p2.screenshot({ path: path.join(out, `state-consent-${w}.jpg`), type: 'jpeg', quality: 82 });
    await c2.close();
  }
  await b.close();
})();
