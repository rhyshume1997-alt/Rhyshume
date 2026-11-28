// Screenshots of every page at every test viewport.
// Usage: node tests/shoot.js [baseUrl] [outDir] [--only=home] [--widths=1440,390] [--full] [--review] [--consent]
// Defaults: http://localhost:4321, docs/screenshots, all pages, all widths, viewport-only shots.
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const args = process.argv.slice(2);
const flag = (n) => args.find((a) => a.startsWith('--' + n));
const pos = args.filter((a) => !a.startsWith('--'));
const base = pos[0] || 'http://localhost:4321';
const out = pos[1] || path.join(__dirname, '..', 'docs', 'screenshots');

const PAGES = {
  home: '/',
  childcare: '/our-childcare/',
  enquire: '/enquire/',
  privacy: '/privacy/',
  notfound: '/404.html'
};
const WIDTHS = { 360: 740, 390: 844, 768: 1024, 1440: 900, 1920: 1080 };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const only = flag('only') ? flag('only').split('=')[1].split(',') : Object.keys(PAGES);
  const widths = flag('widths') ? flag('widths').split('=')[1].split(',').map(Number) : Object.keys(WIDTHS).map(Number);
  const full = !!flag('full');
  const browser = await chromium.launch();
  for (const w of widths) {
    const ctx = await browser.newContext({ locale: 'en-GB', viewport: { width: w, height: WIDTHS[w] || 900 }, deviceScaleFactor: Number((flag('dpr') || '--dpr=1').split('=')[1]) });
    if (!flag('consent')) await ctx.addInitScript(() => { try { localStorage.setItem('wcs-consent-v1', 'denied'); } catch (e) {} });
    if (flag('review')) await ctx.addInitScript(() => { try { sessionStorage.setItem('wcs-review', '1'); } catch (e) {} });
    const page = await ctx.newPage();
    for (const key of only) {
      await page.goto(base + PAGES[key], { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      if (full) {
        // let lazy settling finish
        await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } window.scrollTo(0, 0); });
        await page.waitForTimeout(900);
      }
      const file = path.join(out, `${key}-${w}${full ? '-full' : ''}${flag('review') ? '-review' : ''}.jpg`);
      await page.screenshot({ path: file, fullPage: full, type: 'jpeg', quality: 82 });
      console.log(file);
    }
    await ctx.close();
  }
  await browser.close();
})();
