import { esc, fmt } from './format.js';

function hashName(name) {
  let h = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function localPoint(svg, clientX, clientY) {
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const local = point.matrixTransform(matrix.inverse());
  return { x: local.x, y: local.y };
}

export function mountScatter(host, options) {
  const {
    points,
    xDomain,
    yDomain,
    xLabel,
    yLabel,
    xTicks,
    yTicks,
    title,
    describe,
    width = 560,
    height = 320,
  } = options;

  const pad = { l: 54, r: 16, t: 12, b: 42 };
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const sx = (x) => pad.l + ((x - xDomain[0]) / (xDomain[1] - xDomain[0])) * innerW;
  const sy = (y) => pad.t + (1 - (y - yDomain[0]) / (yDomain[1] - yDomain[0])) * innerH;

  const placed = points.map((point, index) => {
    const h = hashName(point.name);
    const jx = ((h % 17) - 8) * 0.85;
    const jy = (((h >> 5) % 17) - 8) * 0.85;
    return {
      ...point,
      index,
      px: sx(point.x) + jx,
      py: sy(point.y) + jy,
    };
  });

  const grid = [
    ...yTicks.map((tick) => {
      const y = sy(tick);
      return `<line class="grid" x1="${pad.l}" y1="${y}" x2="${width - pad.r}" y2="${y}"></line>
        <text class="tick" x="${pad.l - 8}" y="${y + 4}" text-anchor="end">${fmt(tick)}</text>`;
    }),
    ...xTicks.map((tick) => {
      const x = sx(tick);
      return `<line class="grid" x1="${x}" y1="${pad.t}" x2="${x}" y2="${height - pad.b}"></line>
        <text class="tick" x="${x}" y="${height - pad.b + 18}" text-anchor="middle">${fmt(tick)}</text>`;
    }),
  ].join('');

  const dots = placed
    .map(
      (point) =>
        `<circle class="dot" data-i="${point.index}" cx="${point.px.toFixed(1)}" cy="${point.py.toFixed(1)}" r="4.5"></circle>`,
    )
    .join('');

  host.innerHTML = `
    <h3>${esc(title)}</h3>
    <svg viewBox="0 0 ${width} ${height}" class="plot" role="img" aria-label="${esc(title)}">
      ${grid}
      <line class="axis" x1="${pad.l}" y1="${height - pad.b}" x2="${width - pad.r}" y2="${height - pad.b}"></line>
      <line class="axis" x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${height - pad.b}"></line>
      <text class="axis-name" x="${(pad.l + width - pad.r) / 2}" y="${height - 6}" text-anchor="middle">${esc(xLabel)}</text>
      <text class="axis-name" x="16" y="${(pad.t + height - pad.b) / 2}" text-anchor="middle" transform="rotate(-90 16 ${(pad.t + height - pad.b) / 2})">${esc(yLabel)}</text>
      ${dots}
    </svg>
    <p class="readout">Hover or click a point.</p>
    <div class="tip" hidden></div>
  `;

  const svg = host.querySelector('svg');
  const readout = host.querySelector('.readout');
  const tip = host.querySelector('.tip');
  let pinned = null;

  function nearest(clientX, clientY) {
    const local = localPoint(svg, clientX, clientY);
    const hits = placed
      .map((point) => ({
        point,
        dist: Math.hypot(point.px - local.x, point.py - local.y),
      }))
      .filter((hit) => hit.dist < 16)
      .sort((a, b) => a.dist - b.dist);
    return hits;
  }

  function show(hits, clientX, clientY) {
    const primary = hits[0].point;
    const named = hits.slice(0, 3).map((hit) => describe(hit.point));
    const extra = hits.length - named.length;
    readout.textContent = named.join('   ') + (extra ? `   +${extra} more` : '');
    tip.hidden = false;
    tip.textContent = hits.slice(0, 4).map((hit) => hit.point.name).join(', ') + (hits.length > 4 ? ` +${hits.length - 4}` : '');
    tip.style.left = `${clientX + 14}px`;
    tip.style.top = `${clientY + 14}px`;
    svg.querySelectorAll('.dot').forEach((dot) => {
      dot.classList.toggle('hot', Number(dot.dataset.i) === primary.index);
    });
  }

  function clearHover() {
    tip.hidden = true;
    if (pinned == null) {
      readout.textContent = 'Hover or click a point.';
      svg.querySelectorAll('.dot').forEach((dot) => dot.classList.remove('hot', 'pinned'));
    }
  }

  svg.addEventListener('pointermove', (event) => {
    if (pinned != null) return;
    const hits = nearest(event.clientX, event.clientY);
    if (!hits.length) {
      clearHover();
      return;
    }
    show(hits, event.clientX, event.clientY);
  });

  svg.addEventListener('pointerleave', () => {
    if (pinned != null) {
      tip.hidden = true;
      return;
    }
    clearHover();
  });

  svg.addEventListener('click', (event) => {
    const hits = nearest(event.clientX, event.clientY);
    if (!hits.length) {
      pinned = null;
      clearHover();
      return;
    }
    const index = hits[0].point.index;
    if (pinned === index) {
      pinned = null;
      clearHover();
      return;
    }
    pinned = index;
    show(hits, event.clientX, event.clientY);
    svg.querySelectorAll('.dot').forEach((dot) => {
      dot.classList.toggle('pinned', Number(dot.dataset.i) === index);
    });
  });
}
