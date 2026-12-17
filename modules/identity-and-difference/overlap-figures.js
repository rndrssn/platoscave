// Drives the Identity and Difference module figures: the overlap explorer (separation, boundary, class shape) and the four-point boundary picker.
'use strict';

(function initOverlapFigures() {
  const model = window.IDENTITY_DIFFERENCE_OVERLAP;
  if (!model) return;

  const pct = (n) => (n * 100).toFixed(1) + '%';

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
      out('boundary').textContent = t.toFixed(1);
      out('missed').textContent = pct(err.missed);
      out('admitted').textContent = pct(err.admitted);
      out('total').textContent = pct(err.total);
      out('eta').textContent = pct(eta);

      // Rounding can make total and eta print identically at the optimum; compare the printed values to choose the wording.
      let verdict;
      if (eta < 5e-4 && err.total < 5e-4) {
        verdict = 'No overlap, and this boundary makes no errors: a perfect boundary exists.';
      } else if (eta < 5e-4) {
        verdict = 'No overlap: a perfect boundary exists, but this one is misplaced.';
      } else if (pct(err.total) === pct(eta)) {
        verdict = 'This boundary reaches the minimum. No boundary does better than the overlap.';
      } else {
        verdict = 'Total error is above the overlap. Move the boundary to where the curves cross to reach the minimum.';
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
      out('verdict').textContent = Math.abs(err.total - eta) < 1e-9
        ? 'Minimum reached: total error equals the overlap η = 0.4.'
        : 'Total error exceeds η = 0.4 by ' + (err.total - eta).toFixed(1) + '.';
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
