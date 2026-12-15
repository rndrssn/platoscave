// Contract tests for the identity-and-difference article, its interactive figure and the shared model.
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SLUG = 'identity-and-difference';

const build = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'build-notes.js')], { cwd: ROOT, encoding: 'utf8' });
assert.strictEqual(build.status, 0, `Article build failed:\n${build.stdout}\n${build.stderr}`);

const html = fs.readFileSync(path.join(ROOT, 'articles', SLUG, 'index.html'), 'utf8');
const script = fs.readFileSync(path.join(ROOT, 'js', 'identity-difference.js'), 'utf8');
const model = require(path.join(ROOT, 'js', 'identity-difference-model.js'));
const { MARKERS } = require(path.join(ROOT, 'scripts', 'lib', 'identity-difference-figure.js'));

assert(html.includes('../../css/pages/identity-difference.css'), 'Article must load its figure styles');
assert(html.includes('../../js/identity-difference-model.js'), 'Article must load the shared model');
assert(html.includes('../../js/identity-difference.js'), 'Article must load the figure controller');
assert(html.indexOf('identity-difference-model.js') < html.indexOf('identity-difference.js"'), 'Model must load before the controller');
MARKERS.forEach((marker) => assert(!html.includes(marker), `Marker ${marker} must not leak into generated HTML`));

assert(html.includes('data-idd-figure'), 'Figure root must render');
assert(/data-idd-control hidden/.test(html), 'Slider must stay hidden until JavaScript enables it');
for (const id of ['idd-test', 'idd-roc', 'idd-gen']) {
  assert(html.includes(`aria-labelledby="${id}-title ${id}-desc"`), `Panel ${id} must be labelled by its title and description`);
}
for (const key of ['alpha', 'beta', 'fpr', 'tpr', 'temperature', 'precision', 'recall', 'samples', 'sample-note']) {
  assert(html.includes(`data-idd-out="${key}"`), `Static readout ${key} must render without JavaScript`);
}
assert(html.includes('class="idd-table"'), 'Comparison table must render');
assert(!/<svg[\s\S]*?style="/.test(html), 'Figure must not use inline style attributes (blocked by CSP)');
assert(!/\.innerHTML\s*=/.test(script), 'Figure controller must not write HTML through innerHTML');

const close = (a, b, tol, msg) => assert(Math.abs(a - b) < tol, `${msg}: ${a} vs ${b}`);
close(model.normalCdf(1.96, 0, 1), 0.975, 1e-4, 'normalCdf must match the standard normal');
const mid = model.metrics(0.5);
close(mid.alpha, mid.beta, 1e-9, 'Midpoint threshold must equalise type I and type II error');
close(mid.temperature, 1, 1e-9, 'Midpoint temperature must match the real spread');
close(mid.precision, mid.recall, 1e-9, 'Matched temperature must equalise precision and recall');
const strict = model.metrics(1);
const lenient = model.metrics(0);
assert(strict.alpha < lenient.alpha && strict.beta > lenient.beta, 'Strictness must trade type I for type II error');
assert(strict.precision > lenient.precision && strict.recall < lenient.recall, 'Strictness must trade recall for precision');

assert.deepStrictEqual(model.samples(0.5).names, ['Mittens', 'Biscuit', 'Juniper'], 'Matched temperature must show varied cat names');
assert(new Set(model.samples(1).names).size === 1, 'Strictest setting must show collapsed, repeated names');
assert(model.samples(0).names.includes('Buddy the Labrador'), 'Most lenient setting must drift into class B');
assert(html.includes('<th scope="row">Example</th>'), 'Comparison table must include the example row');

console.log('PASS: tests/test-identity-difference-article-contract.js');
