// Contract tests for the Identity and Difference module: the overlap model's mathematics, the pages' IA, equation numbering and cross-references, and the no-JS figure state.
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MODULE_DIR = path.join(ROOT, 'modules', 'identity-and-difference');
const model = require(path.join(MODULE_DIR, 'overlap-model.js'));

const close = (a, b, tol, msg) => assert(Math.abs(a - b) < tol, `${msg}: ${a} vs ${b}`);
const read = (rel) => fs.readFileSync(path.join(MODULE_DIR, rel), 'utf8');

// ── Model: Theorem 1 and Lemma 1 on the continuous examples ──────────────
for (const shape of ['gaussian', 'bounded']) {
  for (const d of [0, 0.5, 1, 2.2, 3, 3.6, 5]) {
    const eta = model.overlap(shape, d);
    close(eta, model.numericOverlap(shape, d), 1e-5, `Closed-form overlap must match numeric integration (${shape}, d=${d})`);
    close(model.totalVariation(shape, d), 1 - eta, 1e-12, 'Lemma 1: overlap is one minus total variation');
    for (let t = -4; t <= 9; t += 0.25) {
      assert(model.errors(shape, d, t).total >= eta - 1e-7, `Theorem 1: total error below overlap (${shape}, d=${d}, t=${t})`);
    }
    close(model.errors(shape, d, model.optimalThreshold(d)).total, eta, 1e-7, `Theorem 1: the crossing point attains the overlap (${shape}, d=${d})`);
  }
}
close(model.overlap('gaussian', 0), 1, 1e-7, 'Identical classes overlap completely');
close(model.errors('gaussian', 0, 0.7).total, 1, 1e-7, 'Identical classes: every boundary has total error 1');
close(model.overlap('gaussian', 2.2), 0.2713, 1e-4, 'Normal overlap at d=2.2 must match the quoted 0.271');
assert(model.overlap('gaussian', 10) > 0, 'Normal classes overlap at every finite separation');
const gap = 2 * model.TRIANGLE_HALF_WIDTH;
assert.strictEqual(model.overlap('bounded', gap), 0, 'Bounded classes stop overlapping at separation 2w');
assert.strictEqual(model.errors('bounded', gap + 0.2, gap / 2 + 0.1).total, 0, 'Proposition 1: disjoint classes admit a perfect boundary');
assert(model.overlap('bounded', gap - 0.2) > 0, 'Bounded classes overlap just below separation 2w');

// The explorer steps separation by tenths. Every midpoint must be selectable.
for (const shape of ['gaussian', 'bounded']) {
  for (let i = 0; i <= 60; i++) {
    const d = i / 10;
    const t = model.optimalThreshold(d);
    assert(model.isOptimalThreshold(shape, d, t));
    close(model.errors(shape, d, t).equalPriorRisk, model.overlap(shape, d) / 2, 1e-12, 'Bayes risk at midpoint');
    assert(model.isOptimalThreshold(shape, 0, t), 'Every threshold minimises risk for identical laws');
  }
}
assert(model.isOptimalThreshold('bounded', 5, 2) && model.isOptimalThreshold('bounded', 5, 3));
assert(!model.isOptimalThreshold('bounded', 5, 1.95));
assert(!model.isOptimalThreshold('bounded', 4, 2.05));
assert(!model.isOptimalThreshold('gaussian', 6, 3.05), 'Matching rounded percentages do not imply optimality');
assert(model.errors('gaussian', 6, -3).admitted > 0, 'A thin tail still has positive probability');

// ── Model: the four-point example ────────────────────────────────────────
close(model.discreteOverlap(), 0.4, 1e-12, 'Four-point overlap is 0.4');
const regions = model.allRegions();
assert.strictEqual(regions.length, 16, 'Four points have 16 boundaries');
const totals = regions.map((r) => ({ r: r.join(''), total: model.discreteErrors(r).total }));
totals.forEach(({ r, total }) => assert(total >= 0.4 - 1e-12, `Theorem 1 on four points: {${r}} has total ${total}`));
const minimisers = totals.filter(({ total }) => Math.abs(total - 0.4) < 1e-12).map(({ r }) => r);
assert.deepStrictEqual(minimisers, ['ab'], 'Only R* = {a, b} attains the overlap');
const tv = Math.max(...regions.map((r) => Math.abs(
  r.reduce((s, p) => s + model.DISCRETE.P0[p], 0) - r.reduce((s, p) => s + model.DISCRETE.P1[p], 0)
)));
close(tv, 0.6, 1e-12, 'Four-point total variation is 0.6');
const risk = (r, priorA) => {
  const err = model.discreteErrors(r);
  return priorA * err.missed + (1 - priorA) * err.admitted;
};
close(Math.min(...regions.map(r => risk(r, 1 / 3))), 1 / 6, 1e-12, 'Unequal priors in the gauge example');
close(risk(['a'], 1 / 3), 1 / 6, 1e-12, 'Only reading a favours A with prior 1/3');
const reversed = model.discreteErrors(['c', 'd']);
close(reversed.total, 1.6, 1e-12, 'A sum of conditional rates can exceed one');
close(reversed.equalPriorRisk, 0.8, 1e-12, 'The same rule has equal-prior error probability 0.8');
const pointMassTv = Math.max(...regions.map((r) => Math.abs((r.includes('a') ? 1 : 0) - r.reduce((s, p) => s + model.DISCRETE.P0[p], 0))));
close(pointMassTv, 0.5, 1e-12, 'Corollary 2 check: a generator collapsed to a is 0.5 from class A');
assert(pointMassTv >= model.discreteOverlap(), 'Corollary 2: TV(Q, P0) >= overlap');

// Corollary 1 figures quoted on the Derivation page must be true lower bounds.
const half = model.overlap('gaussian', 2.2) / 2;
const atLeastOne = (n) => 1 - Math.pow(1 - half, n);
assert(atLeastOne(5) > 0.5 && atLeastOne(20) > 0.94 && atLeastOne(100) > 0.99999, 'Corollary 1 figures must hold');

// Separation to infinity (Limits): figures quoted on the page, from tails that keep their relative accuracy.
const sci = (n) => n.toExponential(1);
assert.strictEqual(sci(model.overlap('gaussian', 5)), '1.2e-2', 'Normal overlap at d=5');
assert.strictEqual(sci(model.overlap('gaussian', 10)), '5.7e-7', 'Normal overlap at d=10');
assert.strictEqual(sci(model.overlap('gaussian', 20)), '1.5e-23', 'Normal overlap at d=20');
for (const d of [10, 20, 40]) {
  close(model.normalOverlapAsymptotic(d) / model.overlap('gaussian', d), 1, 4 / (d * d) + 1e-3, `Normal tail asymptotic must converge (d=${d})`);
}
for (const d of [2.2, 5, 10, 20]) {
  close(model.overlap('cauchy', d), 1 - (2 / Math.PI) * Math.atan(d / 2), 1e-12, `Cauchy overlap closed form (d=${d})`);
  assert(model.overlap('cauchy', d) > model.overlap('gaussian', d), 'Heavy tails overlap more at the same separation');
}
assert.deepStrictEqual([2.2, 5, 10, 20].map((d) => model.overlap('cauchy', d).toFixed(3)), ['0.470', '0.242', '0.126', '0.063'], 'Cauchy table values');
close(model.overlap('cauchy', 1e6) * Math.PI * 1e6 / 4, 1, 1e-6, 'Cauchy overlap decays like 4 / (pi d)');
assert.strictEqual(Math.round(2 / model.overlap('gaussian', 10) / 1e5) / 10, 3.5, 'One error in about 3.5 million cases at d=10');
for (const d of [1, 3, 6, 12]) {
  const tailBound = 2 * model.shapeOf('cauchy').upperTail(d / 2, 0);
  assert(model.overlap('cauchy', d) <= tailBound + 1e-12, `Bound (27) for Cauchy (d=${d})`);
  assert(model.overlap('gaussian', d) <= 2 * model.shapeOf('gaussian').upperTail(d / 2, 0) + 1e-12, `Bound (27) for normal (d=${d})`);
}

// ── Pages: IA, scripts and equations ─────────────────────────────────────
const PAGES = [
  { rel: 'index.html', number: '01', title: 'Overview', back: '../', katex: false, eqs: [] },
  { rel: 'setup/index.html', number: '02', title: 'Setup', back: '../../', katex: true, eqs: range(1, 7) },
  { rel: 'derivation/index.html', number: '03', title: 'Derivation', back: '../../', katex: true, eqs: range(8, 23) },
  { rel: 'limits/index.html', number: '04', title: 'Limits', back: '../../', katex: true, eqs: range(24, 29) }
];

function range(a, b) {
  const out = [];
  for (let i = a; i <= b; i += 1) out.push(i);
  return out;
}

const html = Object.fromEntries(PAGES.map((p) => [p.rel, read(p.rel)]));
const pageByDir = { '': 'index.html', setup: 'setup/index.html', derivation: 'derivation/index.html', limits: 'limits/index.html' };

for (const page of PAGES) {
  const src = html[page.rel];
  assert(new RegExp(`<a class="module-back-link" href="${page.back.replace(/\./g, '\\.')}" aria-label="Back to Catalogue"></a>`).test(src), `${page.rel}: back-link to the catalogue`);
  assert(/module-context-link"[^>]*>Identity and Difference</.test(src), `${page.rel}: module context link`);
  const active = src.match(/module-sub-nav-link--active" href="\.\/" aria-current="page"><span class="module-sub-nav-number">(\d\d)<\/span> ([^<]+)</g) || [];
  assert.strictEqual(active.length, 1, `${page.rel}: exactly one active sub-nav link`);
  assert(active[0].includes(`>${page.number}</span> ${page.title}<`), `${page.rel}: active link is ${page.number} ${page.title}`);
  assert(src.includes('css/pages/identity-difference-module.css'), `${page.rel}: loads module styles`);
  assert.strictEqual(src.includes('katex.min.js'), page.katex, `${page.rel}: KaTeX loaded only where equations are`);
  assert(!/\sstyle="/.test(src), `${page.rel}: no inline style attributes`);

  const ids = [...src.matchAll(/id="eq-(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepStrictEqual(ids, page.eqs, `${page.rel}: equations numbered ${page.eqs[0]}..${page.eqs[page.eqs.length - 1]} in order`);
  for (const n of ids) {
    assert(new RegExp(`id="eq-${n}"[^>]*data-formula="[^"]+">\\s*<span class="eq-number">\\(${n}\\)</span>`).test(src), `${page.rel}: equation ${n} has a formula and matching number`);
  }

  // Every equation reference must point at an equation that exists, with matching label text.
  for (const m of src.matchAll(/<a href="((?:\.\.\/)?(?:(setup|derivation|limits)\/)?)#eq-(\d+)" class="eq-ref">\((\d+)\)<\/a>/g)) {
    const [, prefix, dir, target, label] = m;
    assert.strictEqual(target, label, `${page.rel}: reference label (${label}) must match target eq-${target}`);
    const pageDir = page.rel.includes('/') ? page.rel.split('/')[0] : '';
    const targetRel = prefix ? pageByDir[dir || ''] : pageByDir[pageDir];
    assert(html[targetRel].includes(`id="eq-${target}"`), `${page.rel}: reference to eq-${target} must resolve in ${targetRel}`);
  }
}

// Cross-page section anchors used in prose must exist.
for (const page of PAGES) {
  for (const m of html[page.rel].matchAll(/href="(?:\.\.\/|\.\/)?(setup|derivation|limits)?\/?#([a-z0-9-]+)"/g)) {
    const [, dir, anchor] = m;
    if (anchor.startsWith('eq-')) continue;
    const pageDir = page.rel.includes('/') ? page.rel.split('/')[0] : '';
    const targetRel = pageByDir[dir === undefined ? (m[0].includes('../#') ? '' : pageDir) : dir];
    assert(html[targetRel].includes(`id="${anchor}"`), `${page.rel}: anchor #${anchor} must exist in ${targetRel}`);
  }
}

// ── Figures: scripts, controls and the no-JS default state ───────────────
const figureScript = read('overlap-figures.js');
assert(!/\.innerHTML\s*=/.test(figureScript), 'Figure controller must not write through innerHTML');

for (const rel of ['index.html', 'derivation/index.html']) {
  const src = html[rel];
  assert(src.indexOf('overlap-model.js') !== -1 && src.indexOf('overlap-model.js') < src.indexOf('overlap-figures.js'), `${rel}: model loads before the figure controller`);
  assert(/data-iddm-controls hidden/.test(src), `${rel}: controls stay hidden until JavaScript enables them`);
}

const overview = html['index.html'];
const geometry = model.geometry('gaussian', 2.2, 1.1);
const pathOf = (key) => (overview.match(new RegExp(`d="([^"]*)"[^>]*data-iddm="${key}"`)) || [])[1];
assert.strictEqual(pathOf('curve-a'), geometry.curveA, 'Static class A curve must match the model');
assert.strictEqual(pathOf('curve-b'), geometry.curveB, 'Static class B curve must match the model');
assert.strictEqual(pathOf('overlap'), geometry.overlapArea, 'Static overlap area must match the model');
assert.strictEqual(pathOf('missed'), geometry.missedArea, 'Static missed area must match the model');
assert.strictEqual(pathOf('admitted'), geometry.admittedArea, 'Static admitted area must match the model');
assert(overview.includes(`x1="${geometry.thresholdX}"`), 'Static boundary line must match the model');
assert(/id="iddm-separation"[^>]*value="2\.2"/.test(overview) && /id="iddm-boundary"[^>]*value="1\.1"/.test(overview), 'Sliders start at the state the static figure shows');

const pct = (n) => (n * 100).toFixed(1) + '%';
const defaults = model.errors('gaussian', 2.2, 1.1);
assert(/id="iddm-boundary"[^>]*step="0\.05"/.test(overview), 'Odd tenths of separation require half-tenth thresholds');
const outOf = (src, key) => (src.match(new RegExp(`data-iddm-out="${key}"[^>]*>([^<]*)<`)) || [])[1];
assert.strictEqual(outOf(overview, 'missed'), pct(defaults.missed), 'Static missed readout');
assert.strictEqual(outOf(overview, 'admitted'), pct(defaults.admitted), 'Static admitted readout');
assert.strictEqual(outOf(overview, 'total'), pct(defaults.total), 'Static total readout');
assert.strictEqual(outOf(overview, 'eta'), pct(model.overlap('gaussian', 2.2)), 'Static overlap readout');

assert.strictEqual(outOf(overview, 'risk'), pct(defaults.equalPriorRisk), 'Static equal-prior risk');

const derivation = html['derivation/index.html'];
const pressed = [...derivation.matchAll(/data-iddm-point="([a-d])" aria-pressed="(true|false)"/g)];
assert.deepStrictEqual(pressed.map((m) => m[1]), model.POINTS, 'Picker offers each of the four points');
const startRegion = pressed.filter((m) => m[2] === 'true').map((m) => m[1]);
const startErrors = model.discreteErrors(startRegion);
assert.strictEqual(outOf(derivation, 'risk'), startErrors.equalPriorRisk.toFixed(2), 'Static picker equal-prior risk');
assert.strictEqual(outOf(derivation, 'missed'), startErrors.missed.toFixed(1), 'Static picker missed readout');
assert.strictEqual(outOf(derivation, 'admitted'), startErrors.admitted.toFixed(1), 'Static picker admitted readout');
assert.strictEqual(outOf(derivation, 'total'), startErrors.total.toFixed(1), 'Static picker total readout');
for (const point of model.POINTS) {
  const inR = startRegion.includes(point);
  const missedCell = new RegExp(`data-iddm-cell="p0-${point}" class="iddm-cell--missed"`).test(derivation);
  const admittedCell = new RegExp(`data-iddm-cell="p1-${point}" class="iddm-cell--admitted"`).test(derivation);
  assert.strictEqual(missedCell, !inR && model.DISCRETE.P0[point] > 0, `Static picker highlights missed mass at ${point}`);
  assert.strictEqual(admittedCell, inR && model.DISCRETE.P1[point] > 0, `Static picker highlights admitted mass at ${point}`);
}

// ── Companion article links to the module ────────────────────────────────
const article = fs.readFileSync(path.join(ROOT, 'articles', 'identity-and-difference', 'index.html'), 'utf8');
assert(article.includes('href="../../modules/identity-and-difference/"'), 'Article must link to its formal companion module');

console.log('PASS: tests/test-identity-difference-module-contract.js');
