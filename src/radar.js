const MAIN = { size: 800, cx: 400, cy: 400, r: 214, labelR: 258 };

function angleAt(index, count = 16) {
  return -Math.PI / 2 + (index * 2 * Math.PI) / count;
}

function coords(index, value, geom, count = 16) {
  const t = Math.max(0, Math.min(5, Number(value))) / 5;
  const angle = angleAt(index, count);
  return [
    geom.cx + Math.cos(angle) * geom.r * t,
    geom.cy + Math.sin(angle) * geom.r * t,
  ];
}

function pointsAttr(values, geom) {
  return values
    .map((value, index) => coords(index, value, geom).map((n) => n.toFixed(1)).join(','))
    .join(' ');
}

function sectorPath(index, geom) {
  const half = Math.PI / 16;
  const angle = angleAt(index);
  const a0 = angle - half;
  const a1 = angle + half;
  const x0 = geom.cx + Math.cos(a0) * geom.r;
  const y0 = geom.cy + Math.sin(a0) * geom.r;
  const x1 = geom.cx + Math.cos(a1) * geom.r;
  const y1 = geom.cy + Math.sin(a1) * geom.r;
  return `M ${geom.cx} ${geom.cy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${geom.r} ${geom.r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
}

function textAnchor(angle) {
  const c = Math.cos(angle);
  if (c > 0.4) return 'start';
  if (c < -0.4) return 'end';
  return 'middle';
}

export function mainRadarSvg({ bottle, target, flavors, name }) {
  const g = MAIN;
  const rings = [1, 2, 3, 4, 5]
    .map((value) => `<circle class="ring" cx="${g.cx}" cy="${g.cy}" r="${(g.r * value) / 5}"></circle>`)
    .join('');
  const ringLabels = [1, 2, 3, 4, 5]
    .map((value) => {
      const radius = (g.r * value) / 5;
      const angle = -Math.PI / 2 + 0.16;
      const x = g.cx + Math.cos(angle) * radius;
      const y = g.cy + Math.sin(angle) * radius;
      return `<text class="ring-label" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${value}</text>`;
    })
    .join('');
  const spokes = flavors
    .map((_, index) => {
      const [x, y] = coords(index, 5, g);
      return `<line class="spoke" data-spoke="${index}" x1="${g.cx}" y1="${g.cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"></line>`;
    })
    .join('');
  const labels = flavors
    .map((flavor, index) => {
      const angle = angleAt(index);
      const x = g.cx + Math.cos(angle) * g.labelR;
      const y = g.cy + Math.sin(angle) * g.labelR;
      return `<text class="axis-label" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${textAnchor(angle)}" dominant-baseline="middle">${flavor}</text>`;
    })
    .join('');
  const sectors = flavors
    .map((_, index) => `<path class="sector" data-sector="${index}" d="${sectorPath(index, g)}"></path>`)
    .join('');
  const handles = target
    .map((value, index) => {
      const [x, y] = coords(index, value, g);
      const p = `${x.toFixed(1)} ${y.toFixed(1)}`;
      return `<circle class="handle-hit" data-handle="${index}" cx="${p.split(' ')[0]}" cy="${p.split(' ')[1]}" r="18"></circle>
        <circle class="handle" data-handle="${index}" cx="${p.split(' ')[0]}" cy="${p.split(' ')[1]}" r="7"></circle>`;
    })
    .join('');

  return `<svg id="radar" class="radar" viewBox="0 0 ${g.size} ${g.size}" role="group" aria-label="Flavor spider for ${name}. Filled shape is the bottle. Dashed line is your target. Click or drag a spoke to change the target.">
    <title>Flavor spider for ${name}</title>
    ${rings}
    ${spokes}
    <polygon class="poly-bottle" points="${pointsAttr(bottle, g)}" data-values="${bottle.join(',')}"></polygon>
    <polygon class="poly-target" points="${pointsAttr(target, g)}" data-values="${target.map((v) => Number(v).toFixed(1)).join(',')}"></polygon>
    ${sectors}
    ${handles}
    ${ringLabels}
    ${labels}
  </svg>`;
}

export function miniRadarSvg(bottle, target) {
  const geom = { cx: 48, cy: 48, r: 40 };
  const rings = [1, 3, 5]
    .map((value) => `<circle class="ring" cx="48" cy="48" r="${(40 * value) / 5}"></circle>`)
    .join('');
  return `<svg class="mini" viewBox="0 0 96 96" aria-hidden="true">
    ${rings}
    <polygon class="poly-bottle" points="${pointsAttr(bottle, geom)}"></polygon>
    <polygon class="poly-target" points="${pointsAttr(target, geom)}"></polygon>
  </svg>`;
}

export function applyRadar(svg, { bottle, target }) {
  const bottlePoly = svg.querySelector('.poly-bottle');
  const targetPoly = svg.querySelector('.poly-target');
  bottlePoly.setAttribute('points', pointsAttr(bottle, MAIN));
  targetPoly.setAttribute('points', pointsAttr(target, MAIN));
  bottlePoly.dataset.values = bottle.join(',');
  targetPoly.dataset.values = target.map((value) => Number(value).toFixed(1)).join(',');
  svg.dataset.bottle = bottle.join(',');
  svg.dataset.target = target.map((value) => Number(value).toFixed(1)).join(',');
  target.forEach((value, index) => {
    const [x, y] = coords(index, value, MAIN);
    svg.querySelectorAll(`[data-handle="${index}"]`).forEach((el) => {
      el.setAttribute('cx', x.toFixed(1));
      el.setAttribute('cy', y.toFixed(1));
    });
  });
}

export function valueOnAxis(svg, clientX, clientY, index) {
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const matrix = svg.getScreenCTM();
  if (!matrix) return 3;
  const local = point.matrixTransform(matrix.inverse());
  const angle = angleAt(index);
  const dx = local.x - MAIN.cx;
  const dy = local.y - MAIN.cy;
  const projection = dx * Math.cos(angle) + dy * Math.sin(angle);
  return (projection / MAIN.r) * 5;
}
