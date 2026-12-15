// Renders the identity-and-difference article figure (test, classifier ROC, generator panels) as static SVG at the default strictness.
'use strict';

const model = require('../../js/identity-difference-model');

const MARKER = '{{identity-difference-figure}}';
const pct = (n) => (n * 100).toFixed(1) + '%';

function text(x, y, cls, content, extra) {
  return '<text x="' + x + '" y="' + y + '" class="' + cls + '"' + (extra ? ' ' + extra : '') + '>' + content + '</text>';
}

function line(x1, y1, x2, y2, cls, extra) {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" class="' + cls + '"' + (extra ? ' ' + extra : '') + ' />';
}

function svg(id, viewBox, title, desc, body) {
  return '<svg class="idd-svg" viewBox="' + viewBox + '" role="img" aria-labelledby="' + id + '-title ' + id + '-desc">\n'
    + '      <title id="' + id + '-title">' + title + '</title>\n'
    + '      <desc id="' + id + '-desc">' + desc + '</desc>\n'
    + body.map((b) => '      ' + b).join('\n') + '\n'
    + '    </svg>';
}

function densityAxis() {
  const D = model.DENSITY;
  return line(D.left, D.base, D.right, D.base, 'idd-axis');
}

function testPanel(s) {
  const g = model.testGeometry(s);
  const D = model.DENSITY;
  const peakY = model.dy(model.normalPdf(0, 0, 1));
  const halfY = model.dy(model.normalPdf(1, 0, 1));
  const xa = model.dx(model.MU_A);
  const xb = model.dx(model.MU_B);
  const body = [
    '<path d="' + g.alphaArea + '" class="idd-area idd-area--alpha" data-idd="alpha-area" />',
    '<path d="' + g.betaArea + '" class="idd-area idd-area--beta" data-idd="beta-area" />',
    '<path d="' + model.curvePath(model.MU_A, model.SIGMA) + '" class="idd-curve" />',
    '<path d="' + model.curvePath(model.MU_B, model.SIGMA) + '" class="idd-curve idd-curve--b" />',
    densityAxis(),
    line(g.thresholdX, peakY - 2, g.thresholdX, D.base, 'idd-threshold', 'data-idd="threshold"'),
    line(xa, peakY - 12, xb, peakY - 12, 'idd-measure'),
    line(xa, peakY - 17, xa, peakY - 7, 'idd-measure'),
    line(xb, peakY - 17, xb, peakY - 7, 'idd-measure'),
    text((xa + xb) / 2, peakY - 18, 'idd-note idd-anchor-mid', 'between: Δμ'),
    line(model.dx(-1), halfY, xa, halfY, 'idd-measure'),
    text(model.dx(-1) - 6, halfY + 4, 'idd-note idd-anchor-end', 'within: σ'),
    text(xa, D.base + 18, 'idd-label idd-anchor-mid', 'H₀ (A)'),
    text(xb, D.base + 18, 'idd-label idd-anchor-mid', 'H₁ (B)')
  ];
  return svg('idd-test', '0 0 540 176',
    'Hypothesis test: two overlapping distributions and a threshold',
    'Two bell curves, H0 and H1, overlap. A vertical threshold separates them. The tail of H0 beyond the threshold is the type I error rate alpha; the tail of H1 before it is the type II error rate beta. Moving the threshold right shrinks alpha and grows beta.',
    body);
}

function rocPanel(s) {
  const R = model.ROC;
  const pt = model.rocPoint(s);
  const right = R.left + R.size;
  const bottom = R.top + R.size;
  const body = [
    '<rect x="' + R.left + '" y="' + R.top + '" width="' + R.size + '" height="' + R.size + '" class="idd-frame" />',
    line(R.left, bottom, right, R.top, 'idd-chance'),
    '<path d="' + model.rocPath(model.BETTER_SEPARATION) + '" class="idd-roc idd-roc--better" />',
    '<path d="' + model.rocPath(model.MU_B - model.MU_A) + '" class="idd-roc" />',
    '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="6" class="idd-roc-point" data-idd="roc-point" />',
    text(R.left + R.size / 2, bottom + 22, 'idd-note idd-anchor-mid', 'false-positive rate →'),
    '<text x="' + (R.left - 14) + '" y="' + (R.top + R.size / 2) + '" class="idd-note idd-anchor-mid" transform="rotate(-90 ' + (R.left - 14) + ' ' + (R.top + R.size / 2) + ')">true-positive rate →</text>',
    text(right + 30, R.top + 24, 'idd-label', 'd′ = 3.6  better features'),
    line(right + 30, R.top + 32, right + 54, R.top + 32, 'idd-roc idd-roc--better'),
    text(right + 30, R.top + 64, 'idd-label', 'd′ = 2.2  these features'),
    line(right + 30, R.top + 72, right + 54, R.top + 72, 'idd-roc'),
    text(right + 30, R.top + 112, 'idd-note', 'The threshold moves the'),
    text(right + 30, R.top + 130, 'idd-note', 'point along its curve.'),
    text(right + 30, R.top + 152, 'idd-note', 'Only better features'),
    text(right + 30, R.top + 170, 'idd-note', 'move the curve.')
  ];
  return svg('idd-roc', '0 0 540 216',
    'Classifier: the operating point on a ROC curve',
    'A ROC curve plots true-positive rate against false-positive rate for every threshold. A dot marks the current threshold. A second, higher curve shows a classifier with better-separated features, where both errors can fall at once. The diagonal is chance.',
    body);
}

function generatorPanel(s) {
  const g = model.generatorGeometry(s);
  const D = model.DENSITY;
  const support = model.SUPPORT_Z * model.SIGMA;
  const body = [
    '<path d="' + g.missedLeft + '" class="idd-area idd-area--missed" data-idd="missed-left" />',
    '<path d="' + g.missedRight + '" class="idd-area idd-area--missed" data-idd="missed-right" />',
    '<path d="' + g.spillLeft + '" class="idd-area idd-area--spill" data-idd="spill-left" />',
    '<path d="' + g.spillRight + '" class="idd-area idd-area--spill" data-idd="spill-right" />',
    '<path d="' + model.curvePath(model.MU_B, model.SIGMA) + '" class="idd-curve idd-curve--ghost" />',
    '<path d="' + model.curvePath(model.MU_A, model.SIGMA) + '" class="idd-curve" />',
    '<path d="' + g.generatedCurve + '" class="idd-curve idd-curve--generated" data-idd="generated" />',
    densityAxis(),
    line(model.dx(-support), D.top, model.dx(-support), D.base, 'idd-support'),
    line(model.dx(support), D.top, model.dx(support), D.base, 'idd-support'),
    text(model.dx(model.MU_A), D.base + 18, 'idd-label idd-anchor-mid', 'class A: real'),
    text(model.dx(model.MU_B) + 40, D.base + 18, 'idd-label idd-label--ghost idd-anchor-mid', 'class B')
  ];
  return svg('idd-gen', '0 0 540 176',
    'Generator: matching a class distribution at different temperatures',
    'The real distribution of class A is shown with a dashed generated distribution of the same centre. At low temperature the generated curve is narrow and misses the real tails: difference is eliminated. At high temperature it is wide and spills past the class boundary toward class B: identity dissolves.',
    body);
}

function readout(items) {
  return '<p class="idd-readout">' + items.map((item) => '<span class="idd-readout-item">'
    + (item.swatch ? '<span class="idd-swatch idd-swatch--' + item.swatch + '" aria-hidden="true"></span>' : '')
    + item.label + ' <strong data-idd-out="' + item.key + '">' + item.value + '</strong></span>').join('') + '</p>';
}

function renderFigure() {
  const s = model.DEFAULT_STRICTNESS;
  const m = model.metrics(s);
  const sample = model.samples(s);
  const panel = (n, title, svgHtml, readoutHtml) => '  <div class="idd-panel">\n'
    + '    <p class="idd-panel-title"><span class="idd-panel-number">' + n + '</span> ' + title + '</p>\n'
    + '    ' + svgHtml + '\n'
    + '    ' + readoutHtml + '\n'
    + '  </div>';
  return '<figure class="idd-figure" data-idd-figure>\n'
    + '  <div class="idd-control" data-idd-control hidden>\n'
    + '    <label class="idd-control-label" for="idd-strictness">Strictness</label>\n'
    + '    <div class="idd-control-row">\n'
    + '      <span class="idd-control-end">lenient</span>\n'
    + '      <input id="idd-strictness" class="idd-range" type="range" min="0" max="100" step="1" value="' + Math.round(s * 100) + '" />\n'
    + '      <span class="idd-control-end">strict</span>\n'
    + '    </div>\n'
    + '    <p class="idd-control-note">One setting drives all three panels: the test&#39;s threshold, the classifier&#39;s operating point, and the generator&#39;s temperature.</p>\n'
    + '  </div>\n'
    + panel(1, 'Test: where to put the threshold', testPanel(s), readout([
      { swatch: 'alpha', label: 'Type I error α', key: 'alpha', value: pct(m.alpha) },
      { swatch: 'beta', label: 'Type II error β', key: 'beta', value: pct(m.beta) }
    ])) + '\n'
    + panel(2, 'Classifier: one point on a fixed trade-off curve', rocPanel(s), readout([
      { label: 'False positives', key: 'fpr', value: pct(m.falsePositiveRate) },
      { label: 'True positives', key: 'tpr', value: pct(m.truePositiveRate) }
    ])) + '\n'
    + panel(3, 'Generator: how far samples may vary', generatorPanel(s), readout([
      { label: 'Temperature τ', key: 'temperature', value: m.temperature.toFixed(2) },
      { swatch: 'spill', label: 'Precision (identity kept)', key: 'precision', value: pct(m.precision) },
      { swatch: 'missed', label: 'Recall (difference kept)', key: 'recall', value: pct(m.recall) }
    ]) + '\n    <p class="idd-readout idd-samples">Asked for cat names: <strong data-idd-out="samples">' + sample.names.join(' · ') + '</strong> <span data-idd-out="sample-note">(' + sample.note + ')</span></p>') + '\n'
    + '  <figcaption>The same two overlapping classes, read three ways. Moving toward strict lowers false positives, raises false negatives, and narrows the generator; moving toward lenient does the reverse. No setting removes both errors: that requires better-separated features, the higher ROC curve. Precision and recall in panel 3 are simplified: the share of generated samples inside the real class&#39;s 95% region, and the share of the real class inside the generator&#39;s. The cat names are illustrative, not model output.</figcaption>\n'
    + '</figure>';
}

const TABLE_MARKER = '{{identity-difference-table}}';
const TABLE_ROWS = [
  ['Direction', 'Data to decision', 'Instance to identity', 'Identity to instance'],
  ['Too strict', 'Type II: real effects missed', 'False negatives: unusual members rejected', 'Difference eliminated: low recall, collapse'],
  ['Too lenient', 'Type I: noise read as effect', 'False positives: look-alikes admitted', 'Identity dissolved: low precision, drift'],
  ['The knob', 'Threshold, α', 'Decision threshold', 'Temperature, truncation, guidance'],
  ['Example', 'Drug trial: shelving a drug that works (II) vs approving one that does not (I)', 'Spam filter: a real invoice lost to spam vs phishing let through', 'Asked for cat names: “Whiskers, Whiskers, Whiskers” (too strict) vs “Mittens, Qwzx, Buddy the Labrador” (too lenient)'],
  ['What moves the curve', 'Larger effect or sample', 'Better features (higher d′)', 'Better representation of the class']
];

function renderTable() {
  return '<div class="idd-table-wrap">\n'
    + '  <table class="idd-table">\n'
    + '    <caption>One trade-off in three settings</caption>\n'
    + '    <thead><tr><td></td><th scope="col">Test</th><th scope="col">Classifier</th><th scope="col">Generator</th></tr></thead>\n'
    + '    <tbody>\n'
    + TABLE_ROWS.map((row) => '      <tr><th scope="row">' + row[0] + '</th>' + row.slice(1).map((cell) => '<td>' + cell + '</td>').join('') + '</tr>').join('\n') + '\n'
    + '    </tbody>\n'
    + '  </table>\n'
    + '</div>';
}

function replaceMarker(htmlBody, marker, html) {
  const paragraph = '<p>' + marker + '</p>';
  if (!htmlBody.includes(paragraph)) throw new Error('Missing identity-difference marker ' + marker);
  return htmlBody.replace(paragraph, html);
}

function insertIdentityDifferenceFigure(htmlBody) {
  return replaceMarker(replaceMarker(htmlBody, MARKER, renderFigure()), TABLE_MARKER, renderTable());
}

module.exports = { insertIdentityDifferenceFigure, MARKERS: [MARKER, TABLE_MARKER] };
