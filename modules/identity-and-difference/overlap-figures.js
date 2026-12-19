// Drives the Identity and Difference module figures: the overlap explorer (separation, threshold, density shape) and the four-point decision rule picker.
'use strict';

(function initOverlapFigures() {
  const model = window.IDENTITY_DIFFERENCE_OVERLAP;
  if (!model) return;

  function pct(n) {
    if (n > 0 && n < 0.0005) return '<0.1%';
    if (n < 1 && n > 0.9995) return '>99.9%';
    return (n * 100).toFixed(1) + '%';
  }

  function initExplorer(root) {
    const controls = root.querySelector('[data-iddm-controls]');
    const separation = root.querySelector('[data-iddm-input="separation"]');
    const boundary = root.querySelector('[data-iddm-input="boundary"]');
    const optimal = root.querySelector('[data-iddm-action="optimal"]');
    const shapeButtons = Array.from(root.querySelectorAll('[data-iddm-shape]'));
    if (!controls || !separation || !boundary || !optimal || !shapeButtons.length) return;

    const el = (key) => root.querySelector('[data-iddm="' + key + '"]');
    const out = (key) => root.querySelector('[data-iddm-out="' + key + '"]');
    let shapeId = 'gaussian';

    function render() {
      const d = Number(separation.value);
      const t = Number(boundary.value);
      const g = model.geometry(shapeId, d, t);
      const err = model.errors(shapeId, d, t);
      const eta = model.overlap(shapeId, d);

      el('curve-a').setAttribute('d', g.curveA);
      el('curve-b').setAttribute('d', g.curveB);
      el('overlap').setAttribute('d', g.overlapArea);
      el('missed').setAttribute('d', g.missedArea);
      el('admitted').setAttribute('d', g.admittedArea);
      el('threshold').setAttribute('x1', g.thresholdX);
      el('threshold').setAttribute('x2', g.thresholdX);
      el('label-a').setAttribute('x', g.centreAX);
      el('label-b').setAttribute('x', g.centreBX);

      out('separation').textContent = d.toFixed(1);
      out('boundary').textContent = t.toFixed(2).replace(/(\.\d)0$/, '$1');
      out('missed').textContent = pct(err.missed);
      out('admitted').textContent = pct(err.admitted);
      out('total').textContent = pct(err.total);
      out('risk').textContent = pct(err.equalPriorRisk);
      out('eta').textContent = pct(eta);

      const optimalHere = model.isOptimalThreshold(shapeId, d, t);
      let verdict;
      if (d === 0) {
        verdict = 'Identical distributions. Every threshold gives an error probability of 50% with equal priors.';
      } else if (eta === 0) {
        verdict = optimalHere
          ? 'This threshold separates the sources perfectly.'
          : 'The distributions have zero overlap. The midpoint gives zero errors.';
      } else if (optimalHere) {
        verdict = 'The midpoint minimises the sum of the two rates.';
      } else {
        verdict = 'The sum exceeds the minimum. Moving the threshold to the midpoint reduces it.';
      }
      out('verdict').textContent = verdict;
    }

    shapeButtons.forEach((button) => {
      button.addEventListener('click', () => {
        shapeId = button.getAttribute('data-iddm-shape');
        shapeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        render();
      });
    });
    separation.addEventListener('input', render);
    boundary.addEventListener('input', render);
    optimal.addEventListener('click', () => {
      boundary.value = String(model.optimalThreshold(Number(separation.value)));
      render();
    });

    controls.hidden = false;
    render();
  }

  function initPicker(root) {
    const buttons = Array.from(root.querySelectorAll('[data-iddm-point]'));
    const controls = root.querySelector('[data-iddm-controls]');
    if (!buttons.length || !controls) return;

    const out = (key) => root.querySelector('[data-iddm-out="' + key + '"]');
    const cell = (row, point) => root.querySelector('[data-iddm-cell="' + row + '-' + point + '"]');
    const eta = model.discreteOverlap();

    function render() {
      const region = buttons.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('data-iddm-point'));
      const err = model.discreteErrors(region);
      model.POINTS.forEach((point) => {
        const inR = region.includes(point);
        cell('p0', point).classList.toggle('iddm-cell--missed', !inR && model.DISCRETE.P0[point] > 0);
        cell('p1', point).classList.toggle('iddm-cell--admitted', inR && model.DISCRETE.P1[point] > 0);
      });
      out('region').textContent = region.length ? '{' + region.join(', ') + '}' : '∅';
      out('missed').textContent = err.missed.toFixed(1);
      out('admitted').textContent = err.admitted.toFixed(1);
      out('total').textContent = err.total.toFixed(1);
      out('risk').textContent = err.equalPriorRisk.toFixed(2);
      out('verdict').textContent = Math.abs(err.total - eta) < 1e-9
        ? 'The sum equals the overlap of ' + eta.toFixed(1) + '.'
        : 'The sum exceeds the minimum of ' + eta.toFixed(1) + ' by ' + (err.total - eta).toFixed(1) + '.';
    }

    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
        render();
      });
    });

    controls.hidden = false;
    render();
  }

  document.querySelectorAll('[data-iddm-explorer]').forEach(initExplorer);
  document.querySelectorAll('[data-iddm-picker]').forEach(initPicker);
}());
