// Guards the lockdown of the five runtime tool scripts.
// Inputs: the repo files. Outputs: pass/fail. Must not change: the scripts have to stay under api/_lib, never in a folder the site serves as static files.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SCRIPTS = ['preview.js', 'concept-rich.js', 'brand.js', 'evidence.js', 'preview-measure.js'];

test('the five runtime tool scripts live under api/_lib/tools, not in the public tools/ folder', () => {
  for (const f of SCRIPTS) {
    assert.ok(fs.existsSync(path.join(ROOT, 'api/_lib/tools', f)), f + ' must be in api/_lib/tools');
    assert.ok(!fs.existsSync(path.join(ROOT, 'tools', f)), 'tools/' + f + ' would be served publicly');
  }
});

test('both live API functions load the scripts from api/_lib/tools and the engines still load', () => {
  for (const api of ['api/owner-build.js', 'api/upgrade-live.js']) {
    const src = fs.readFileSync(path.join(ROOT, api), 'utf8');
    assert.match(src, /require\('\.\/_lib\/tools\/preview'\)/, api);
    assert.match(src, /require\('\.\/_lib\/tools\/concept-rich'\)/, api);
    assert.ok(!/require\('\.\.\/tools\//.test(src), api + ' still reaches into tools/');
  }
  for (const f of SCRIPTS.filter((s) => s !== 'preview-measure.js')) assert.doesNotThrow(() => require('../api/_lib/tools/' + f), f);
});

test('the generator still writes into the repo-root /preview folder', () => {
  const src = fs.readFileSync(path.join(ROOT, 'api/_lib/tools/preview.js'), 'utf8');
  assert.match(src, /const ROOT = path\.join\(__dirname, '\.\.', '\.\.', '\.\.'\);/);
  assert.ok(fs.existsSync(path.join(ROOT, 'preview')));
});

test('the Build preview Action runs the moved generator', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/preview.yml'), 'utf8');
  assert.ok(yml.includes('node api/_lib/tools/preview.js'));
  assert.ok(!yml.includes('node tools/preview.js'));
});
