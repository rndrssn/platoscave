// Static SVG figures for the LVHSC article: demand × capacity quadrant, retention cost per change, and handoff queue timeline.
'use strict';

const r = (n) => Math.round(n * 10) / 10;

function figure(id, title, desc, viewBox, svgBody, caption) {
  return '<figure class="lvhsc-figure" data-lvhsc-figure="' + id + '">\n'
    + '  <svg class="lvhsc-svg" viewBox="' + viewBox + '" role="img" aria-labelledby="' + id + '-title ' + id + '-desc">\n'
    + '    <title id="' + id + '-title">' + title + '</title>\n'
    + '    <desc id="' + id + '-desc">' + desc + '</desc>\n'
    + svgBody.map((line) => '    ' + line).join('\n') + '\n'
    + '  </svg>\n'
    + '  <figcaption>' + caption + '</figcaption>\n'
    + '</figure>';
}

function text(x, y, cls, content) {
  return '<text x="' + r(x) + '" y="' + r(y) + '" class="' + cls + '">' + content + '</text>';
}

function demandCapacityQuadrant() {
  const x0 = 70;
  const y0 = 20;
  const w = 400;
  const h = 340;
  const midX = x0 + w / 2;
  const midY = y0 + h / 2;
  const cells = [
    { x: x0, y: y0, cls: 'lvhsc-cell', lines: ['Unmet need', 'demand > capacity'] },
    { x: midX, y: y0, cls: 'lvhsc-cell', lines: ['Justified investment', 'if outcomes repay it'] },
    { x: x0, y: midY, cls: 'lvhsc-cell lvhsc-cell--lvhsc', lines: ['Economical stability', 'small and sufficient'] },
    { x: midX, y: midY, cls: 'lvhsc-cell lvhsc-cell--lvhsc lvhsc-cell--excess', lines: ['Excess commitment', 'unless service value', 'or shared use repays it'] }
  ];
  const body = [];
  cells.forEach((cell) => {
    body.push('<rect x="' + cell.x + '" y="' + cell.y + '" width="' + (w / 2) + '" height="' + (h / 2) + '" class="' + cell.cls + '" />');
    cell.lines.forEach((line, i) => {
      body.push(text(cell.x + w / 4, cell.y + h / 4 - 8 + i * 20, i === 0 ? 'lvhsc-label lvhsc-label--strong lvhsc-anchor-mid' : 'lvhsc-label lvhsc-anchor-mid', line));
    });
  });
  body.push('<line x1="' + x0 + '" y1="' + (y0 + h) + '" x2="' + (x0 + w) + '" y2="' + (y0 + h) + '" class="lvhsc-axis" />');
  body.push('<line x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + (y0 + h) + '" class="lvhsc-axis" />');
  body.push(text(x0 + w / 2, y0 + h + 30, 'lvhsc-axis-label lvhsc-anchor-mid', 'Change capacity retained →'));
  body.push('<text x="' + (x0 - 40) + '" y="' + (y0 + h / 2) + '" class="lvhsc-axis-label lvhsc-anchor-mid" transform="rotate(-90 ' + (x0 - 40) + ' ' + (y0 + h / 2) + ')">Warranted change demand →</text>');
  body.push(text(x0 + 8, y0 + h + 30, 'lvhsc-tick', 'low'));
  body.push(text(x0 + w - 8, y0 + h + 30, 'lvhsc-tick lvhsc-anchor-end', 'high'));
  body.push(text(x0 + w + 12, midY + h / 4, 'lvhsc-bracket-label', 'LVHSC'));
  body.push('<line x1="' + (x0 + w + 6) + '" y1="' + (midY + 4) + '" x2="' + (x0 + w + 6) + '" y2="' + (y0 + h - 4) + '" class="lvhsc-bracket" />');
  return figure(
    'lvhsc-quadrant',
    'Warranted change demand against retained change capacity',
    'A two-by-two grid. Low demand with low retained capacity is economical stability. Low demand with high retained capacity is excess commitment unless continuing service value or shared use repays it. High demand with low capacity is unmet need. High demand with high capacity is justified investment if outcomes repay it. The low-demand row is the LVHSC condition.',
    '0 0 540 400',
    body,
    'Delivered change alone cannot place a product on this grid. A product delivering three changes a quarter sits bottom-left if it needs three, and top-left if it needs thirty.'
  );
}

function retentionCostCurve() {
  const x0 = 70;
  const y0 = 20;
  const w = 400;
  const h = 260;
  const maxDemand = 20;
  const maxCost = 20;
  const valuePerChange = 5;
  const totalBurden = 40;
  const unavoidableBurden = 12;
  const px = (d) => x0 + (d / maxDemand) * w;
  const py = (c) => y0 + h - (c / maxCost) * h;
  const curve = (burden) => {
    const start = burden / maxCost;
    const pts = [];
    for (let i = 0; i <= 60; i += 1) {
      const d = start + ((maxDemand - start) * i) / 60;
      pts.push(r(px(d)) + ',' + r(py(burden / d)));
    }
    return pts;
  };
  const total = curve(totalBurden);
  const unavoidable = curve(unavoidableBurden);
  const gap = 'M' + total.join(' L') + ' L' + unavoidable.slice().reverse().join(' L') + ' Z';
  const crossing = totalBurden / valuePerChange;
  const body = [
    '<path d="' + gap + '" class="lvhsc-gap" />',
    '<polyline points="' + total.join(' ') + '" class="lvhsc-curve" />',
    '<polyline points="' + unavoidable.join(' ') + '" class="lvhsc-curve lvhsc-curve--floor" />',
    '<line x1="' + x0 + '" y1="' + r(py(valuePerChange)) + '" x2="' + (x0 + w) + '" y2="' + r(py(valuePerChange)) + '" class="lvhsc-value-line" />',
    '<line x1="' + r(px(crossing)) + '" y1="' + r(py(valuePerChange)) + '" x2="' + r(px(crossing)) + '" y2="' + (y0 + h) + '" class="lvhsc-guide" />',
    '<line x1="' + x0 + '" y1="' + (y0 + h) + '" x2="' + (x0 + w) + '" y2="' + (y0 + h) + '" class="lvhsc-axis" />',
    '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + (y0 + h) + '" class="lvhsc-axis" />',
    text(px(crossing), y0 + h + 18, 'lvhsc-tick lvhsc-anchor-mid', 'break-even'),
    text(x0 + w / 2, y0 + h + 40, 'lvhsc-axis-label lvhsc-anchor-mid', 'Warranted changes supported per quarter →'),
    '<text x="' + (x0 - 40) + '" y="' + (y0 + h / 2) + '" class="lvhsc-axis-label lvhsc-anchor-mid" transform="rotate(-90 ' + (x0 - 40) + ' ' + (y0 + h / 2) + ')">Cost per change →</text>'
  ];
  const ly = y0 + h + 72;
  const col2 = x0 + 275;
  const line = (x, y, cls) => '<line x1="' + x + '" y1="' + (y - 4) + '" x2="' + (x + 24) + '" y2="' + (y - 4) + '" class="' + cls + '" />';
  const legend = [
    { x: x0, y: ly, swatch: line(x0, ly, 'lvhsc-curve'), label: 'Retention burden per change' },
    { x: col2, y: ly, swatch: line(col2, ly, 'lvhsc-curve lvhsc-curve--floor'), label: 'Unavoidable share' },
    { x: x0, y: ly + 24, swatch: line(x0, ly + 24, 'lvhsc-value-line'), label: 'Value enabled per change' },
    { x: col2, y: ly + 24, swatch: '<rect x="' + col2 + '" y="' + (ly + 13) + '" width="24" height="14" class="lvhsc-gap" />', label: 'Avoidable share' }
  ];
  legend.forEach((item) => {
    body.push(item.swatch);
    body.push(text(item.x + 32, item.y, 'lvhsc-label', item.label));
  });
  return figure(
    'lvhsc-retention',
    'Retention burden per change falls as supported demand rises',
    'A falling curve shows retention burden per change against warranted changes per quarter. A lower curve shows the unavoidable share of that burden; the shaded gap between them is avoidable. A flat line marks the value each change enables. Left of the break-even point, enabling change alone does not repay the capability.',
    '0 0 530 400',
    body,
    'Illustrative, not to scale. Left of break-even, a capability kept to make change cheaper does not repay itself through change; it needs continuing service value or shared use. Proposition 1 asks how large the shaded, avoidable share really is.'
  );
}

function handoffTimeline() {
  const x0 = 130;
  const y0 = 20;
  const w = 380;
  const laneH = 44;
  const days = 30;
  const px = (d) => x0 + (d / days) * w;
  const lanes = ['Product team', 'Platform team', 'Validation'];
  const segments = [
    { lane: 0, from: 0, to: 0.5, kind: 'work' },
    { lane: 1, from: 0.5, to: 8.5, kind: 'wait', label: 'platform queue' },
    { lane: 1, from: 8.5, to: 9, kind: 'work' },
    { lane: 2, from: 9, to: 19, kind: 'wait', label: 'validation queue' },
    { lane: 2, from: 19, to: 19.5, kind: 'work' },
    { lane: 0, from: 19.5, to: 29.5, kind: 'wait', label: 'release window' },
    { lane: 0, from: 29.5, to: 30, kind: 'work' }
  ];
  const body = [];
  lanes.forEach((lane, i) => {
    const y = y0 + i * laneH;
    body.push('<rect x="' + x0 + '" y="' + y + '" width="' + w + '" height="' + laneH + '" class="lvhsc-lane' + (i % 2 ? ' lvhsc-lane--alt' : '') + '" />');
    body.push(text(x0 - 10, y + laneH / 2 + 5, 'lvhsc-label lvhsc-anchor-end', lane));
  });
  segments.forEach((s) => {
    const y = y0 + s.lane * laneH + (s.kind === 'work' ? 8 : 15);
    const height = s.kind === 'work' ? laneH - 16 : laneH - 30;
    body.push('<rect x="' + r(px(s.from)) + '" y="' + y + '" width="' + r(px(s.to) - px(s.from)) + '" height="' + height + '" class="' + (s.kind === 'work' ? 'lvhsc-work' : 'lvhsc-wait') + '" />');
    if (s.label) body.push(text((px(s.from) + px(s.to)) / 2, y0 + s.lane * laneH + laneH - 4, 'lvhsc-tick lvhsc-anchor-mid', s.label));
  });
  const axisY = y0 + lanes.length * laneH;
  body.push('<line x1="' + x0 + '" y1="' + axisY + '" x2="' + (x0 + w) + '" y2="' + axisY + '" class="lvhsc-axis" />');
  for (let week = 0; week <= 6; week += 1) {
    const x = px(week * 5);
    body.push('<line x1="' + r(x) + '" y1="' + axisY + '" x2="' + r(x) + '" y2="' + (axisY + 5) + '" class="lvhsc-axis" />');
    body.push(text(x, axisY + 20, 'lvhsc-tick lvhsc-anchor-mid', week === 0 ? '0' : week + ' wk'));
  }
  const legendY = axisY + 48;
  body.push('<rect x="' + x0 + '" y="' + (legendY - 11) + '" width="14" height="14" class="lvhsc-work" />');
  body.push(text(x0 + 22, legendY + 1, 'lvhsc-label', 'Productive work: 2 days'));
  body.push('<rect x="' + (x0 + 230) + '" y="' + (legendY - 7) + '" width="14" height="6" class="lvhsc-wait" />');
  body.push(text(x0 + 252, legendY + 1, 'lvhsc-label', 'Waiting: 28 days'));
  return figure(
    'lvhsc-handoff',
    'Two days of work spread over six weeks of elapsed time',
    'A timeline across three teams: product, platform, and validation. Four half-day blocks of productive work total two days. Between them the change waits eight days in the platform queue, ten days in the validation queue, and ten days for a release window, for thirty working days in all.',
    '0 0 540 230',
    body,
    'Illustrative. Each team is busy throughout; the delay belongs to the change, not to idle people. Removing one boundary shortens this only if the receiving team can absorb the work without a new queue of its own.'
  );
}

const FIGURES = {
  '{{lvhsc-quadrant}}': demandCapacityQuadrant,
  '{{lvhsc-retention}}': retentionCostCurve,
  '{{lvhsc-handoff}}': handoffTimeline
};

function insertLvhscFigures(htmlBody) {
  let out = htmlBody;
  Object.keys(FIGURES).forEach((marker) => {
    const paragraph = '<p>' + marker + '</p>';
    if (!out.includes(paragraph)) throw new Error('Missing LVHSC figure marker ' + marker);
    out = out.replace(paragraph, FIGURES[marker]());
  });
  return out;
}

module.exports = { insertLvhscFigures, FIGURE_MARKERS: Object.keys(FIGURES) };
