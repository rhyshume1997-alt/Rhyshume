// Launch gate. Exits non-zero while anything prototype-only or unconfirmed is still in the site.
// It is EXPECTED to fail on the prototype. Run: node tests/launch-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const SITE = path.join(__dirname, '..', 'site');
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(html|js|xml|txt)$/.test(e.name)) files.push(p); } })(SITE);
const CHECKS = [
  [/data-prototype/, 'prototype-only element or noindex tag still present'],
  [/data-verify=/, 'claim still awaiting client confirmation'],
  [/weddingcrechescotland\.example/, 'placeholder domain or email'],
  [/simulateSend|simulate=failure/, 'enquiry sending is still simulated'],
  [/provider: 'debug'/, 'analytics still in debug mode'],
  [/prototype\.js/, 'prototype script still loaded'],
];
let problems = 0;
for (const [re, why] of CHECKS) {
  const hits = files.filter((f) => re.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(SITE, f));
  if (hits.length) { problems++; console.log(`NOT READY  ${why}: ${hits.join(', ')}`); }
  else console.log(`ready      ${why.replace(/still /, '').replace(/^/, 'no ')}`);
}
console.log(problems ? `\n${problems} launch blockers. This is expected while the site is a prototype.` : '\nNo launch blockers found.');
process.exit(problems ? 1 : 0);
