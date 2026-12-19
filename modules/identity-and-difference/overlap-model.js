// Computes overlap, boundary error rates and SVG paths for the Identity and Difference module figures, shared by the pages and the tests.
'use strict';

(function exposeOverlapModel(scope) {
  const X_MIN = -4.5;
  const X_MAX = 8.5;
  // Half-width of the bounded (triangular) classes. Their overlap vanishes once the separation reaches 2 * TRIANGLE_HALF_WIDTH.
  const TRIANGLE_HALF_WIDTH = 2;
  const PLOT = { left: 30, right: 520, base: 150, top: 16, yMax: 0.55 };

  // Numerical Recipes erfcc: fractional error below 1.2e-7 everywhere, so far tails keep their relative accuracy where 1 - cdf would cancel to noise.
  function erfc(x) {
    if (x === 0) return 1;
    const z = Math.abs(x);
    const t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }

  const gaussian = {
    id: 'gaussian',
    pdf(x, mu) {
      const z = x - mu;
      return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
    },
    cdf(x, mu) {
      return 0.5 * erfc((mu - x) / Math.SQRT2);
    },
    upperTail(x, mu) {
      return 0.5 * erfc((x - mu) / Math.SQRT2);
    }
  };

  // Standard Cauchy: the heavy-tailed contrast on the Limits page; its overlap decays like 1/d rather than e^(-d^2/8).
  const cauchy = {
    id: 'cauchy',
    pdf(x, mu) {
      const z = x - mu;
      return 1 / (Math.PI * (1 + z * z));
    },
    cdf(x, mu) {
      return 0.5 + Math.atan(x - mu) / Math.PI;
    },
    upperTail(x, mu) {
      return Math.atan2(1, x - mu) / Math.PI;
    }
  };

  const triangular = {
    id: 'bounded',
    pdf(x, mu) {
      const w = TRIANGLE_HALF_WIDTH;
      const z = Math.abs(x - mu);
      return z >= w ? 0 : (w - z) / (w * w);
    },
    cdf(x, mu) {
      const w = TRIANGLE_HALF_WIDTH;
      const z = x - mu;
      if (z <= -w) return 0;
      if (z >= w) return 1;
      if (z <= 0) return ((w + z) * (w + z)) / (2 * w * w);
      return 1 - ((w - z) * (w - z)) / (2 * w * w);
    }
  };

  const SHAPES = { gaussian, bounded: triangular, cauchy };

  function shapeOf(id) {
    return SHAPES[id] || gaussian;
  }

  // Class A is centred at 0, class B at the separation d. The decision region R = (-inf, t] is labelled A.
  function errors(shapeId, separation, threshold) {
    const shape = shapeOf(shapeId);
    const missed = shape.upperTail ? shape.upperTail(threshold, 0) : 1 - shape.cdf(threshold, 0);
    const admitted = shape.cdf(threshold, separation);
    return { missed, admitted, total: missed + admitted, equalPriorRisk: (missed + admitted) / 2 };
  }

  // For two copies of one symmetric unimodal shape the densities cross at d/2, so the overlap is twice one tail.
  function overlap(shapeId, separation) {
    const shape = shapeOf(shapeId);
    const tail = shape.upperTail ? shape.upperTail(separation / 2, 0) : 1 - shape.cdf(separation / 2, 0);
    return 2 * tail;
  }

  // Leading term of 2 * Phi(-d/2) as d grows, from Phi(-x) ~ phi(x) / x.
  function normalOverlapAsymptotic(separation) {
    return (4 / (separation * Math.sqrt(2 * Math.PI))) * Math.exp(-(separation * separation) / 8);
  }

  function totalVariation(shapeId, separation) {
    return 1 - overlap(shapeId, separation);
  }

  function optimalThreshold(separation) {
    return separation / 2;
  }

  // Identical laws tie everywhere. Separated triangles tie throughout the gap.
  function isOptimalThreshold(shapeId, separation, threshold) {
    if (separation === 0 || threshold === optimalThreshold(separation)) return true;
    return shapeId === 'bounded' && threshold >= TRIANGLE_HALF_WIDTH &&
      threshold <= separation - TRIANGLE_HALF_WIDTH;
  }

  // Midpoint rule over a wide window; used by the tests to confirm the closed form above.
  function numericOverlap(shapeId, separation, steps) {
    const shape = shapeOf(shapeId);
    const n = steps || 20000;
    const a = -12;
    const b = separation + 12;
    const h = (b - a) / n;
    let sum = 0;
    for (let i = 0; i < n; i += 1) {
      const x = a + (i + 0.5) * h;
      sum += Math.min(shape.pdf(x, 0), shape.pdf(x, separation));
    }
    return sum * h;
  }

  const round = (n) => Math.round(n * 10) / 10;
  const px = (x) => PLOT.left + ((x - X_MIN) / (X_MAX - X_MIN)) * (PLOT.right - PLOT.left);
  const py = (density) => PLOT.base - (Math.min(density, PLOT.yMax) / PLOT.yMax) * (PLOT.base - PLOT.top);

  function sampleXs(from, to, count) {
    const xs = [];
    for (let i = 0; i <= count; i += 1) xs.push(from + ((to - from) * i) / count);
    return xs;
  }

  function linePath(fn, from, to) {
    const a = Math.max(X_MIN, from);
    const b = Math.min(X_MAX, to);
    if (b <= a) return '';
    return 'M' + sampleXs(a, b, 200).map((x) => round(px(x)) + ',' + round(py(fn(x)))).join(' L');
  }

  function areaPath(fn, from, to) {
    const a = Math.max(X_MIN, from);
    const b = Math.min(X_MAX, to);
    if (b <= a) return '';
    const pts = [round(px(a)) + ',' + PLOT.base];
    sampleXs(a, b, 120).forEach((x) => pts.push(round(px(x)) + ',' + round(py(fn(x)))));
    pts.push(round(px(b)) + ',' + PLOT.base);
    return 'M' + pts.join(' L') + ' Z';
  }

  function geometry(shapeId, separation, threshold) {
    const shape = shapeOf(shapeId);
    const pA = (x) => shape.pdf(x, 0);
    const pB = (x) => shape.pdf(x, separation);
    return {
      curveA: linePath(pA, X_MIN, X_MAX),
      curveB: linePath(pB, X_MIN, X_MAX),
      overlapArea: areaPath((x) => Math.min(pA(x), pB(x)), X_MIN, X_MAX),
      missedArea: areaPath(pA, threshold, X_MAX),
      admittedArea: areaPath(pB, X_MIN, threshold),
      thresholdX: round(px(threshold)),
      centreAX: round(px(0)),
      centreBX: round(px(separation))
    };
  }

  // The four-point example used on the Setup and Derivation pages: X = {a, b, c, d}.
  const POINTS = ['a', 'b', 'c', 'd'];
  const DISCRETE = {
    P0: { a: 0.5, b: 0.3, c: 0.2, d: 0 },
    P1: { a: 0, b: 0.2, c: 0.3, d: 0.5 }
  };

  // R is the set of points labelled A; misses are A-mass outside R, admissions are B-mass inside R.
  function discreteErrors(region) {
    const inR = new Set(region);
    let missed = 0;
    let admitted = 0;
    POINTS.forEach((point) => {
      if (inR.has(point)) admitted += DISCRETE.P1[point];
      else missed += DISCRETE.P0[point];
    });
    return { missed, admitted, total: missed + admitted, equalPriorRisk: (missed + admitted) / 2 };
  }

  function discreteOverlap() {
    return POINTS.reduce((sum, point) => sum + Math.min(DISCRETE.P0[point], DISCRETE.P1[point]), 0);
  }

  function allRegions() {
    const regions = [];
    for (let mask = 0; mask < 1 << POINTS.length; mask += 1) {
      regions.push(POINTS.filter((_, i) => mask & (1 << i)));
    }
    return regions;
  }

  const model = {
    X_MIN, X_MAX, TRIANGLE_HALF_WIDTH, PLOT, POINTS, DISCRETE,
    shapeOf, errors, overlap, normalOverlapAsymptotic, totalVariation, optimalThreshold, isOptimalThreshold, numericOverlap,
    geometry, px, py, discreteErrors, discreteOverlap, allRegions
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = model;
  if (scope) scope.IDENTITY_DIFFERENCE_OVERLAP = model;
})(typeof window !== 'undefined' ? window : globalThis);
