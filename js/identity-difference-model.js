// Computes thresholds, error rates, ROC geometry and SVG paths for the identity-and-difference figure, shared by the build and the browser.
'use strict';

(function exposeIdentityDifferenceModel(scope) {
  const MU_A = 0;
  const MU_B = 2.2;
  const SIGMA = 1;
  const BETTER_SEPARATION = 3.6;
  const X_MIN = -4;
  const X_MAX = 6.5;
  const SUPPORT_Z = 1.96;
  const DEFAULT_STRICTNESS = 0.5;

  const DENSITY = { left: 30, right: 520, base: 150, top: 16, yMax: 0.85 };
  const ROC = { left: 70, top: 16, size: 170 };

  function normalPdf(x, mu, sigma) {
    const z = (x - mu) / sigma;
    return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
  }

  // Abramowitz & Stegun 7.1.26; accurate to about 1e-7, ample for a figure.
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const a = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * a);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
    return sign * y;
  }

  function normalCdf(x, mu, sigma) {
    return 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)));
  }

  function params(strictness) {
    const s = Math.min(1, Math.max(0, strictness));
    return {
      strictness: s,
      threshold: -1 + 4.2 * s,
      temperature: Math.pow(2, 1 - 2 * s)
    };
  }

  function metrics(strictness) {
    const p = params(strictness);
    const t = p.threshold;
    const tau = p.temperature;
    const alpha = 1 - normalCdf(t, MU_A, SIGMA);
    const beta = normalCdf(t, MU_B, SIGMA);
    const support = SUPPORT_Z * SIGMA;
    return {
      threshold: t,
      temperature: tau,
      alpha,
      beta,
      falsePositiveRate: alpha,
      truePositiveRate: 1 - beta,
      precision: normalCdf(support, MU_A, SIGMA * tau) - normalCdf(-support, MU_A, SIGMA * tau),
      recall: normalCdf(support * tau, MU_A, SIGMA) - normalCdf(-support * tau, MU_A, SIGMA)
    };
  }

  const round = (n) => Math.round(n * 10) / 10;
  const dx = (x) => DENSITY.left + ((x - X_MIN) / (X_MAX - X_MIN)) * (DENSITY.right - DENSITY.left);
  const dy = (density) => DENSITY.base - (Math.min(density, DENSITY.yMax) / DENSITY.yMax) * (DENSITY.base - DENSITY.top);

  function curvePath(mu, sigma) {
    const pts = [];
    for (let i = 0; i <= 160; i += 1) {
      const x = X_MIN + ((X_MAX - X_MIN) * i) / 160;
      pts.push(round(dx(x)) + ',' + round(dy(normalPdf(x, mu, sigma))));
    }
    return 'M' + pts.join(' L');
  }

  function areaPath(mu, sigma, from, to) {
    const a = Math.max(X_MIN, from);
    const b = Math.min(X_MAX, to);
    if (b <= a) return '';
    const pts = [round(dx(a)) + ',' + DENSITY.base];
    for (let i = 0; i <= 80; i += 1) {
      const x = a + ((b - a) * i) / 80;
      pts.push(round(dx(x)) + ',' + round(dy(normalPdf(x, mu, sigma))));
    }
    pts.push(round(dx(b)) + ',' + DENSITY.base);
    return 'M' + pts.join(' L') + ' Z';
  }

  function testGeometry(strictness) {
    const t = params(strictness).threshold;
    return {
      thresholdX: round(dx(t)),
      alphaArea: areaPath(MU_A, SIGMA, t, X_MAX),
      betaArea: areaPath(MU_B, SIGMA, X_MIN, t)
    };
  }

  function generatorGeometry(strictness) {
    const tau = params(strictness).temperature;
    const support = SUPPORT_Z * SIGMA;
    const reach = support * tau;
    return {
      generatedCurve: curvePath(MU_A, SIGMA * tau),
      missedLeft: areaPath(MU_A, SIGMA, X_MIN, -reach),
      missedRight: areaPath(MU_A, SIGMA, reach, X_MAX),
      spillLeft: areaPath(MU_A, SIGMA * tau, X_MIN, -support),
      spillRight: areaPath(MU_A, SIGMA * tau, support, X_MAX)
    };
  }

  // Illustrative names, not model output: they show the two failure modes in a form readers recognise.
  const SAMPLE_BANDS = [
    { below: 0.65, names: ['Whiskers', 'Whiskers', 'Whiskers'], note: 'collapsed: difference eliminated' },
    { below: 0.85, names: ['Whiskers', 'Mittens', 'Whiskers'], note: 'narrow: little variety' },
    { below: 1.25, names: ['Mittens', 'Biscuit', 'Juniper'], note: 'varied, and all cat names' },
    { below: 1.6, names: ['Juniper', 'Sir Pounce', 'Qwzx'], note: 'drifting: some names off the class' },
    { below: Infinity, names: ['Qwzx', 'Buddy the Labrador', 'Rex'], note: 'dissolved: dog names from class B' }
  ];

  function samples(strictness) {
    const tau = params(strictness).temperature;
    return SAMPLE_BANDS.find((band) => tau < band.below);
  }

  const rx = (fpr) => ROC.left + fpr * ROC.size;
  const ry = (tpr) => ROC.top + (1 - tpr) * ROC.size;

  function rocPath(separation) {
    const pts = [];
    for (let i = 0; i <= 120; i += 1) {
      const t = 8 - (16 * i) / 120;
      const fpr = 1 - normalCdf(t, 0, 1);
      const tpr = 1 - normalCdf(t, separation, 1);
      pts.push(round(rx(fpr)) + ',' + round(ry(tpr)));
    }
    return 'M' + pts.join(' L');
  }

  function rocPoint(strictness) {
    const m = metrics(strictness);
    return { x: round(rx(m.falsePositiveRate)), y: round(ry(m.truePositiveRate)) };
  }

  const model = {
    MU_A, MU_B, SIGMA, BETTER_SEPARATION, X_MIN, X_MAX, SUPPORT_Z, DEFAULT_STRICTNESS, DENSITY, ROC,
    normalPdf, normalCdf, params, metrics, samples, dx, dy, rx, ry,
    curvePath, areaPath, testGeometry, generatorGeometry, rocPath, rocPoint
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = model;
  if (scope) scope.IDENTITY_DIFFERENCE_MODEL = model;
})(typeof window !== 'undefined' ? window : globalThis);
