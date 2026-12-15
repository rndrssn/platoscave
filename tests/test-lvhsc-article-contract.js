// Contract tests for the LVHSC article and its three static SVG figures.
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SLUG = 'lowvolumehighsoftware';

const build = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'build-notes.js')], { cwd: ROOT, encoding: 'utf8' });
assert.strictEqual(build.status, 0, `Article build failed:\n${build.stdout}\n${build.stderr}`);

const html = fs.readFileSync(path.join(ROOT, 'articles', SLUG, 'index.html'), 'utf8');
const { FIGURE_MARKERS } = require(path.join(ROOT, 'scripts', 'lib', 'lvhsc-figures.js'));

assert(html.includes('../../css/pages/lvhsc-article.css'), 'Article must load its figure styles');
for (const id of ['lvhsc-quadrant', 'lvhsc-retention', 'lvhsc-handoff']) {
  assert(html.includes(`data-lvhsc-figure="${id}"`), `Missing figure ${id}`);
  assert(html.includes(`aria-labelledby="${id}-title ${id}-desc"`), `Figure ${id} must be labelled by its title and description`);
}
assert.strictEqual((html.match(/<figcaption>/g) || []).length, 3, 'Each figure must carry a caption');
FIGURE_MARKERS.forEach((marker) => assert(!html.includes(marker), `Figure marker ${marker} must not leak into generated HTML`));
assert(!/<svg[\s\S]*?style="/.test(html), 'Figures must not use inline style attributes (blocked by CSP)');

console.log('PASS: tests/test-lvhsc-article-contract.js');
