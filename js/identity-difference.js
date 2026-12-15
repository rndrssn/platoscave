// Drives the identity-and-difference figure: one strictness slider updates the test threshold, ROC operating point and generator temperature.
'use strict';

(function initIdentityDifferenceFigure() {
  const root = document.querySelector('[data-idd-figure]');
  const model = window.IDENTITY_DIFFERENCE_MODEL;
  if (!root || !model) return;

  const control = root.querySelector('[data-idd-control]');
  const input = root.querySelector('#idd-strictness');
  if (!control || !input) return;

  const el = (key) => root.querySelector('[data-idd="' + key + '"]');
  const out = (key) => root.querySelector('[data-idd-out="' + key + '"]');
  const shapes = {
    threshold: el('threshold'),
    alphaArea: el('alpha-area'),
    betaArea: el('beta-area'),
    rocPoint: el('roc-point'),
    generated: el('generated'),
    missedLeft: el('missed-left'),
    missedRight: el('missed-right'),
    spillLeft: el('spill-left'),
    spillRight: el('spill-right')
  };
  const outputs = {
    alpha: out('alpha'),
    beta: out('beta'),
    fpr: out('fpr'),
    tpr: out('tpr'),
    temperature: out('temperature'),
    precision: out('precision'),
    recall: out('recall'),
    samples: out('samples'),
    sampleNote: out('sample-note')
  };
  const pct = (n) => (n * 100).toFixed(1) + '%';

  function render() {
    const s = Number(input.value) / 100;
    const m = model.metrics(s);
    const test = model.testGeometry(s);
    const gen = model.generatorGeometry(s);
    const point = model.rocPoint(s);

    shapes.threshold.setAttribute('x1', test.thresholdX);
    shapes.threshold.setAttribute('x2', test.thresholdX);
    shapes.alphaArea.setAttribute('d', test.alphaArea);
    shapes.betaArea.setAttribute('d', test.betaArea);
    shapes.rocPoint.setAttribute('cx', point.x);
    shapes.rocPoint.setAttribute('cy', point.y);
    shapes.generated.setAttribute('d', gen.generatedCurve);
    shapes.missedLeft.setAttribute('d', gen.missedLeft);
    shapes.missedRight.setAttribute('d', gen.missedRight);
    shapes.spillLeft.setAttribute('d', gen.spillLeft);
    shapes.spillRight.setAttribute('d', gen.spillRight);

    outputs.alpha.textContent = pct(m.alpha);
    outputs.beta.textContent = pct(m.beta);
    outputs.fpr.textContent = pct(m.falsePositiveRate);
    outputs.tpr.textContent = pct(m.truePositiveRate);
    outputs.temperature.textContent = m.temperature.toFixed(2);
    outputs.precision.textContent = pct(m.precision);
    outputs.recall.textContent = pct(m.recall);
    const sample = model.samples(s);
    outputs.samples.textContent = sample.names.join(' · ');
    outputs.sampleNote.textContent = '(' + sample.note + ')';

    input.setAttribute('aria-valuetext',
      'Type I error ' + pct(m.alpha) + ', type II error ' + pct(m.beta)
      + ', generator precision ' + pct(m.precision) + ', recall ' + pct(m.recall)
      + ', sample cat names ' + sample.names.join(', '));
  }

  control.hidden = false;
  input.addEventListener('input', render);
  render();
})();
