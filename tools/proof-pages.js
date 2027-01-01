#!/usr/bin/env node
'use strict';

// Build per-prospect proof pages under /for/<slug>-<id>/.
// Usage: node tools/proof-pages.js tools/proof-pages/examples.json
// Also accepts a CSV with the same fields. Needs ffmpeg on the PATH to compress screenshots.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const HOST = 'https://www.rhyshume.co.uk';
const PHONE_TEL = '+447908041480';
const PHONE_WA = '447908041480';
const EMAIL = 'rhyshume1997@gmail.com';
const BOOKING = 'https://calendar.google.com/calendar/appointments/AcZssZ35nSQ_2lobUifPsul__TiweHpPV1aRWuWbssQ=';
const MAX_BYTES = 150 * 1024;
const DASH = /[\u2012\u2013\u2014\u2015]/;
const BANNED = /AI receptionist|BuildAiHere|buildai\.here/i;

function usage() {
  console.error('Usage: node tools/proof-pages.js <prospects.json|prospects.csv> [--out <dir>] [--index <file>]');
  process.exit(1);
}

function parseArgs(argv) {
  const args = { input: null, out: ROOT, index: path.join(ROOT, 'tools/proof-pages/index.json') };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') args.out = path.resolve(argv[++i]);
    else if (a === '--index') args.index = path.resolve(argv[++i]);
    else if (a.startsWith('-')) usage();
    else if (!args.input) args.input = path.resolve(a);
    else usage();
  }
  if (!args.input) usage();
  return args;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  if (!rows.length) return [];
  const headers = rows[0].map(function (h) { return h.trim(); });
  return rows.slice(1).filter(function (r) { return r.some(function (v) { return String(v).trim(); }); }).map(function (r) {
    const obj = {};
    headers.forEach(function (h, i) { obj[h] = r[i] == null ? '' : String(r[i]).trim(); });
    return obj;
  });
}

function readProspects(file) {
  const raw = fs.readFileSync(file, 'utf8');
  if (file.toLowerCase().endsWith('.csv')) return parseCsv(raw);
  const data = JSON.parse(raw);
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.prospects)) return data.prospects;
  throw new Error('JSON must be an array of prospects, or an object with a prospects array.');
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function shortId(given) {
  if (given && /^[a-z0-9]{3,8}$/i.test(given)) return String(given).toLowerCase();
  const alphabet = 'abcdefghijkmnopqrstuvwxyz23456789';
  let out = '';
  const bytes = crypto.randomBytes(4);
  for (let i = 0; i < 4; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

function truthy(v) {
  return v === true || v === 'true' || v === '1' || v === 'yes';
}

function noneGrant(v) {
  const s = String(v == null ? '' : v).trim();
  return !s || /^(none|no|n\/a|-)$/i.test(s);
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function assertCopy(label, value) {
  const s = String(value == null ? '' : value);
  if (DASH.test(s)) throw new Error(label + ' contains an em or en dash.');
  if (BANNED.test(s)) throw new Error(label + ' contains banned wording.');
}

// Proof pages must never show a price. Drop cost lines and any £ amount,
// even when the input still has one.
function stripPrice(value) {
  let s = String(value == null ? '' : value);
  s = s.replace(/&pound;|&#163;|&#x0*a3;/gi, '£');
  s = s.replace(/\s+(?:from|for)\s+£\s*\d+(?:,\d{3})*(?:\.\d+)?/gi, '');
  s = s.replace(/£\s*\d+(?:,\d{3})*(?:\.\d+)?/g, '');
  s = s.replace(/[ \t]{2,}/g, ' ');
  s = s.replace(/ +([,.;:])/g, '$1');
  return s.trim();
}

function assertNoPrice(label, value) {
  const s = String(value == null ? '' : value);
  if (/£|&pound;|&#163;|&#x0*a3;/i.test(s)) {
    throw new Error(label + ' still contains a price.');
  }
}

function field(p, names) {
  for (let i = 0; i < names.length; i++) {
    if (p[names[i]] != null && String(p[names[i]]).trim() !== '') return String(p[names[i]]).trim();
  }
  return '';
}

function resolveFile(p) {
  if (!p) return '';
  if (path.isAbsolute(p) && fs.existsSync(p)) return p;
  const fromRoot = path.join(ROOT, p);
  if (fs.existsSync(fromRoot)) return fromRoot;
  const fromCwd = path.resolve(p);
  if (fs.existsSync(fromCwd)) return fromCwd;
  throw new Error('Missing file: ' + p);
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  if (r.status !== 0) {
    throw new Error((r.stderr || r.stdout || cmd + ' failed').trim());
  }
  return r.stdout;
}

function probeSize(file) {
  const out = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).trim();
  const parts = out.split(',');
  return { width: Number(parts[0]), height: Number(parts[1]) };
}

function compressOne(src, dest, maxWidth, maxHeight) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  let quality = 74;
  let width = maxWidth;
  for (let attempt = 0; attempt < 8; attempt++) {
    const filters = ['scale=' + width + ':-2:force_original_aspect_ratio=decrease'];
    if (maxHeight) filters.push('crop=iw:min(' + maxHeight + '\\,ih):0:0');
    run('ffmpeg', [
      '-y', '-i', src,
      '-vf', filters.join(','),
      '-c:v', 'libwebp',
      '-quality', String(quality),
      dest
    ]);
    const size = fs.statSync(dest).size;
    if (size <= MAX_BYTES) return probeSize(dest);
    if (quality > 42) quality -= 10;
    else width = Math.max(360, Math.round(width * 0.85));
  }
  const size = fs.statSync(dest).size;
  if (size > MAX_BYTES) throw new Error(path.basename(dest) + ' is ' + size + ' bytes, over the 150KB limit.');
  return probeSize(dest);
}

function compressShot(src, dir, base, maxWidth, maxHeight) {
  const full = path.join(dir, base + '.webp');
  const smallW = Math.min(400, maxWidth);
  const small = path.join(dir, base + '-' + smallW + '.webp');
  const fullSize = compressOne(src, full, maxWidth, maxHeight);
  const smallSize = compressOne(src, small, smallW, maxHeight ? Math.round(maxHeight * (smallW / maxWidth)) : 0);
  return {
    full: path.basename(full),
    small: path.basename(small),
    width: fullSize.width,
    height: fullSize.height,
    smallWidth: smallSize.width
  };
}

function waLink(text) {
  return 'https://wa.me/' + PHONE_WA + '?text=' + encodeURIComponent(text);
}
function smsLink(text) {
  return 'sms:' + PHONE_TEL + '?body=' + encodeURIComponent(text);
}
function mailLink(subject, body) {
  return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
}

function imgTag(shot, alt, opts) {
  const extra = [];
  if (opts && opts.priority) extra.push('fetchpriority="high"');
  if (opts && opts.lazy) extra.push('loading="lazy"');
  extra.push('decoding="async"');
  const sizes = (opts && opts.sizes) || '(min-width: 48rem) 65rem, 100vw';
  return '<img src="' + esc(shot.full) + '" srcset="' + esc(shot.small) + ' ' + shot.smallWidth + 'w, ' + esc(shot.full) + ' ' + shot.width + 'w" sizes="' + sizes + '" width="' + shot.width + '" height="' + shot.height + '" alt="' + esc(alt) + '" ' + extra.join(' ') + '>';
}

function buttons(p, preview) {
  const name = p.name;
  const yesText = preview
    ? 'Hi Rhys, yes, I like the preview for ' + name + '. What happens next?'
    : 'Hi Rhys, yes please send me a preview for ' + name + '.';
  const chatText = 'Hi Rhys, it\'s ' + name + '. I saw the page you made about our website.';
  const yesLabel = preview ? 'Yes, I\'d like this' : 'Yes, send me a preview';
  const mail = mailLink(
    preview ? 'I like the preview for ' + name : 'Preview for ' + name,
    yesText
  );
  return {
    yesLabel: yesLabel,
    yesMail: mail,
    yesWa: waLink(yesText),
    wa: waLink(chatText),
    sms: smsLink(chatText),
    grantWa: p.grantName ? waLink('Hi Rhys, can you help ' + name + ' check the ' + p.grantName + '?') : ''
  };
}

function render(p, assets, css) {
  const preview = Boolean(assets.preview);
  const b = buttons(p, preview);
  const example = p.example;
  const title = p.name + ' website note | Rhys Hume';
  const desc = 'A short note for ' + p.name + ' about one fault on the current website.';
  const faultOn = p.faultOn || 'both';
  const mobileNote = faultOn === 'computer' ? ' This fault shows on a computer. The phone view is here for comparison.' : '';
  const desktopNote = faultOn === 'phone' ? ' This fault shows on a phone. The computer view is here so you can compare.' : '';
  const grantBlock = p.grantName ? (
    '<section class="block" aria-labelledby="grant-h">' +
      '<h2 id="grant-h">A council grant may help</h2>' +
      '<div class="grant">' +
        '<p>' + esc(p.grantName) + ' may cover part of the cost of a digital project, such as booking or enquiry follow up. The council decides, and funding is not guaranteed.</p>' +
        (p.grantDeadline ? '<p>The deadline listed for this scheme is ' + esc(p.grantDeadline) + '. Dates can change, so check with the council.</p>' : '') +
        (p.grantUrl ? '<p><a href="' + esc(p.grantUrl) + '" target="_blank" rel="noopener">Official council page<span class="visually-hidden"> (opens in a new tab)</span></a>' + (p.grantChecked ? '. Information checked: ' + esc(p.grantChecked) : '') + '.</p>' : (p.grantChecked ? '<p>Information checked: ' + esc(p.grantChecked) + '.</p>' : '')) +
        '<p>I can help you check whether the grant fits, prepare the quote and project details, and help you fill in and submit the application. The council decides. I do not promise approval.</p>' +
        (b.grantWa ? '<p><a class="grant-ask" href="' + esc(b.grantWa) + '">Ask about the grant on WhatsApp</a></p>' : '') +
      '</div>' +
    '</section>'
  ) : '';

  const previewBlock = preview ? (
    '<section class="block" aria-labelledby="preview-h">' +
      '<h2 id="preview-h">Now, and one way it could look</h2>' +
      '<p>This is a concept by Rhys Hume, not a live site for ' + esc(p.name) + '.</p>' +
      '<div class="compare">' +
        '<div class="stage">' +
          '<figure class="shot"><a href="' + esc(assets.desktop.full) + '">' + imgTag(assets.desktop, 'Your current website on a computer', { lazy: true }) + '</a><figcaption><span class="device">Now</span></figcaption></figure>' +
          '<figure class="shot"><a href="' + esc(assets.preview.full) + '">' + imgTag(assets.preview, 'One way the homepage could look', { lazy: true }) + '</a><figcaption><span class="device">One way it could look</span></figcaption></figure>' +
        '</div>' +
      '</div>' +
      (p.previewUrl ? '<p class="hint"><a href="' + esc(p.previewUrl) + '">Open the full concept</a></p>' : '') +
    '</section>'
  ) : (
    '<section class="block" aria-labelledby="fix-h">' +
      '<h2 id="fix-h">What I would fix</h2>' +
      '<div class="fix">' +
        '<p>' + esc(p.fix) + '</p>' +
        '<p>If you want to see it, ask for a preview. I will make one for ' + esc(p.name) + ' rather than send a generic example.</p>' +
      '</div>' +
    '</section>'
  );

  function actionSet(id) {
    return (
      '<div class="actions' + (id === 'final-actions' ? ' row' : '') + '"' + (id ? ' id="' + id + '"' : '') + '>' +
        '<a class="btn" href="' + esc(b.yesMail) + '">' + esc(b.yesLabel) + '</a>' +
        '<a class="btn btn-alt" href="' + esc(b.wa) + '">WhatsApp</a>' +
        '<a class="btn btn-alt" href="tel:' + PHONE_TEL + '">Call Rhys</a>' +
        '<a class="btn btn-alt" href="' + esc(b.sms) + '">Text Rhys</a>' +
        (id === 'final-actions' ? '<a class="btn btn-alt" href="' + BOOKING + '" target="_blank" rel="noopener">Book 15 min<span class="visually-hidden"> (opens in a new tab)</span></a>' : '') +
      '</div>' +
      '<p class="hint"><a class="mail-alt" href="' + esc(b.yesWa) + '">Or say yes on WhatsApp</a></p>' +
      '<p class="number">On a computer, the number is <span>07908 041480</span>.</p>'
    );
  }

  return '<!DOCTYPE html>\n' +
    '<html lang="en-GB">\n' +
    '<head>\n' +
    '<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
    '<meta name="text-scale" content="scale">\n' +
    '<title>' + esc(title) + '</title>\n' +
    '<meta name="description" content="' + esc(desc) + '">\n' +
    '<meta name="robots" content="noindex, nofollow, noarchive">\n' +
    '<meta name="referrer" content="strict-origin-when-cross-origin">\n' +
    '<meta name="theme-color" content="#eef3f5">\n' +
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n' +
    '<link rel="preload" href="/fonts/host-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>\n' +
    '<link rel="preload" href="' + esc(assets.mobile.full) + '" as="image" fetchpriority="high">\n' +
    '<script>document.documentElement.classList.add("js")</script>\n' +
    '<style>\n' + css + '\n.visually-hidden{position:absolute;inline-size:1px;block-size:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n</style>\n' +
    '</head>\n' +
    '<body>\n' +
    '<a class="skip" href="#main">Skip to content</a>\n' +
    (example ? '<p class="example">EXAMPLE. Made-up business for design review. This is not a real prospect.</p>\n' : '') +
    '<header class="wrap mast">\n' +
    '  <a class="wordmark" href="https://www.rhyshume.co.uk/">Rhys Hume</a>\n' +
    '  <p class="place">Glasgow web design and automation</p>\n' +
    '</header>\n' +
    '<main id="main" class="wrap">\n' +
    '<div class="lead">\n' +
    '<section class="hero">\n' +
    '  <p class="made">Made for ' + esc(p.name) + (p.name.toLowerCase().indexOf(p.town.toLowerCase()) === -1 ? ', ' + esc(p.town) : '') + '</p>\n' +
    '  <h1>' + esc(p.fault) + '</h1>\n' +
    '  <p class="fault">Hello from Rhys. I made this page for ' + esc(p.name) + ' after looking at the current website.</p>\n' +
    '</section>\n' +
    '<figure class="shot phone mark">\n' +
    '  <a href="' + esc(assets.mobile.full) + '">' + imgTag(assets.mobile, 'Your current website on a phone, with the fault marked', { priority: true, sizes: '(min-width: 62rem) 22rem, 100vw' }) + '</a>\n' +
    '  <figcaption><span class="device">Your current website on a phone</span>. Checked ' + esc(p.checked) + '.' + mobileNote + ' Tap the picture to open it full size.</figcaption>\n' +
    '</figure>\n' +
    '</div>\n' +
    actionSet('first-actions') +
    '<figure class="shot">\n' +
    '  <a href="' + esc(assets.desktop.full) + '">' + imgTag(assets.desktop, 'Your current website on a computer', { lazy: true }) + '</a>\n' +
    '  <figcaption><span class="device">Your current website on a computer</span>. Checked ' + esc(p.checked) + '.' + desktopNote + ' Tap the picture to open it full size.</figcaption>\n' +
    '</figure>\n' +
    previewBlock +
    grantBlock +
    '<section class="final" aria-labelledby="final-h">\n' +
    '  <h2 id="final-h">If you want to take this further</h2>\n' +
    '  <p>Tap a button. Your phone or mail app will open with the message ready. You still press Send.</p>\n' +
    actionSet('final-actions') +
    '</section>\n' +
    '<section class="who-block" aria-labelledby="who-h">\n' +
    '  <h2 id="who-h">Who I am</h2>\n' +
    '  <div class="who">\n' +
    '    <img src="/images/rhys.jpg" width="120" height="150" alt="Rhys Hume, smiling, in glasses and a white shirt" loading="lazy" decoding="async">\n' +
    '    <div>\n' +
    '      <p>I am Rhys Hume, a web designer in Glasgow. I look at a current website, show the one thing that is getting in the way of enquiries, and fix it. You deal with me directly.</p>\n' +
    '    </div>\n' +
    '  </div>\n' +
    '</section>\n' +
    '</main>\n' +
    '<footer class="colophon">\n' +
    '  <div class="wrap">\n' +
    '    <p>Rhys Hume, 07908 041480</p>\n' +
    '    <p>This is an unofficial concept by Rhys Hume.</p>\n' +
    '    <p><a href="' + esc(mailLink('Please remove the page for ' + p.name, 'Hi Rhys, please remove the page you made for ' + p.name + '.')) + '">Ask for this page to be removed</a></p>\n' +
    '  </div>\n' +
    '</footer>\n' +
    '<nav class="sticky" aria-label="Quick reply">\n' +
    '  <a class="btn" href="' + esc(b.yesMail) + '">' + esc(b.yesLabel) + '</a>\n' +
    '  <a class="btn btn-alt" href="' + esc(b.wa) + '">WhatsApp</a>\n' +
    '</nav>\n' +
    '<script src="/for/proof.js" defer></script>\n' +
    '</body>\n' +
    '</html>\n';
}

function normalise(raw) {
  const name = field(raw, ['name']);
  const town = field(raw, ['town']);
  const trade = field(raw, ['trade']);
  const fault = field(raw, ['fault']);
  const slug = slugify(field(raw, ['slug']) || (name + '-' + town));
  if (!name || !town || !trade || !fault || !slug) {
    throw new Error('Each prospect needs name, town, trade, fault and slug.');
  }
  const p = {
    name: stripPrice(name),
    town: stripPrice(town),
    trade: stripPrice(trade),
    fault: stripPrice(fault),
    fix: stripPrice(field(raw, ['fix']) || 'I would fix this fault so it is easier for customers to enquire.'),
    screenshotDesktop: field(raw, ['screenshotDesktop', 'screenshot_desktop', 'desktop']),
    screenshotMobile: field(raw, ['screenshotMobile', 'screenshot_mobile', 'mobile']),
    preview: field(raw, ['preview', 'previewImage', 'preview_image']),
    previewUrl: field(raw, ['previewUrl', 'preview_url']),
    grantName: noneGrant(field(raw, ['councilGrant', 'council_grant', 'grant'])) ? '' : stripPrice(field(raw, ['councilGrant', 'council_grant', 'grant'])),
    grantUrl: field(raw, ['grantUrl', 'grant_url']),
    grantDeadline: stripPrice(field(raw, ['grantDeadline', 'grant_deadline'])),
    grantChecked: stripPrice(field(raw, ['grantChecked', 'grant_checked'])),
    slug: slug,
    id: shortId(field(raw, ['id', 'shortId', 'short_id'])),
    example: truthy(raw.example) || /^example\b/i.test(name),
    checked: stripPrice(field(raw, ['checked']) || new Date().toISOString().slice(0, 10)),
    faultOn: field(raw, ['faultOn', 'fault_on']) || 'both'
  };
  ['name', 'town', 'trade', 'fault', 'fix', 'grantName', 'grantDeadline', 'checked'].forEach(function (k) {
    assertCopy(k, p[k]);
    assertNoPrice(k, p[k]);
  });
  if (!p.screenshotDesktop || !p.screenshotMobile) throw new Error(p.name + ' needs desktop and mobile screenshot paths.');
  if (p.previewUrl && !/^https:\/\/www\.rhyshume\.co\.uk\//.test(p.previewUrl)) {
    throw new Error(p.name + ' preview URL must be on https://www.rhyshume.co.uk/');
  }
  p.folder = p.slug + '-' + p.id;
  p.url = HOST + '/for/' + p.folder + '/';
  return p;
}

function build(args) {
  const css = fs.readFileSync(path.join(__dirname, 'proof-pages/proof.css'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, 'proof-pages/proof.js'), 'utf8');
  const prospects = readProspects(args.input).map(normalise);
  const forDir = path.join(args.out, 'for');
  fs.mkdirSync(forDir, { recursive: true });
  fs.writeFileSync(path.join(forDir, 'proof.js'), js);
  fs.writeFileSync(path.join(forDir, 'proof.css'), css);

  const index = [];
  prospects.forEach(function (p) {
    const dir = path.join(forDir, p.folder);
    fs.mkdirSync(dir, { recursive: true });
    const assets = {
      mobile: compressShot(resolveFile(p.screenshotMobile), dir, 'mobile', 800, 1100),
      desktop: compressShot(resolveFile(p.screenshotDesktop), dir, 'desktop', 1200)
    };
    if (p.preview) assets.preview = compressShot(resolveFile(p.preview), dir, 'preview', 1200);
    const html = render(p, assets, css);
    assertCopy(p.folder + ' html', html.replace(/https?:\/\/[^\s"']+/g, ''));
    assertNoPrice(p.folder + ' html', html);
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    index.push({ name: p.name, town: p.town, trade: p.trade, slug: p.slug, id: p.id, url: p.url, example: p.example });
    console.log(p.name + ' -> ' + p.url);
  });

  fs.mkdirSync(path.dirname(args.index), { recursive: true });
  fs.writeFileSync(args.index, JSON.stringify({ generated: new Date().toISOString(), pages: index }, null, 2) + '\n');
  console.log('Index: ' + args.index);
  return index;
}

if (require.main === module) {
  try { build(parseArgs(process.argv)); }
  catch (err) { console.error(err.message || err); process.exit(1); }
}

module.exports = { build, parseCsv, parseArgs, normalise, readProspects, stripPrice, DASH, BANNED };
