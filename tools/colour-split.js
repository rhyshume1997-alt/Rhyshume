'use strict';
// Measures how the home page's colours split by area, against the 60/30/10 rule.
// Photos, screenshots and films are left out: they carry their own colours.
// Run: node tools/colour-split.js [url]   (needs Playwright and a local server)
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://localhost:8123/';
(async function () {
  const b = await chromium.launch();
  for (const w of [1280, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    await p.goto(url);
    await p.addStyleTag({ content: 'img,video{object-position:-9999px 0!important;background:#f0f!important}.callbar{display:none!important}.masthead{position:static!important}' });
    const shot = (await p.screenshot({ fullPage: true })).toString('base64');
    const n = await p.evaluate(async function (d) {
      const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode();
      const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0);
      const px = c.getImageData(0, 0, i.width, i.height).data; const n = { white: 0, black: 0, red: 0 };
      for (let k = 0; k < px.length; k += 4) {
        const r = px[k], g = px[k + 1], u = px[k + 2];
        if (r > 200 && u > 200 && g < 90) continue;
        if (r > 140 && r - u > 80 && r - g > 80) n.red++; else if (r + g + u > 420) n.white++; else n.black++;
      }
      return n;
    }, shot);
    const t = n.white + n.black + n.red;
    console.log(w + 'px: ' + Object.keys(n).map(function (k) { return k + ' ' + (100 * n[k] / t).toFixed(1) + '%'; }).join(', '));
    await p.close();
  }
  await b.close();
})();
