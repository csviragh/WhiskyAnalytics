import { DIST_BOTTLE, FLAVORS, attrValue, whiskies } from './data.js';
import { esc, fmt } from './format.js';
import { openWhisky, setDistAttr, state } from './state.js';

function summarize(nums) {
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const mean = nums.reduce((sum, value) => sum + value, 0) / nums.length;
  return { min: sorted[0], max: sorted[sorted.length - 1], median, mean };
}

function niceStep(max) {
  if (max <= 5) return 1;
  const rough = max / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const err = rough / pow;
  if (err < 1.5) return pow;
  if (err < 3) return 2 * pow;
  if (err < 7) return 5 * pow;
  return 10 * pow;
}

function flavorBins(attr) {
  return [1, 2, 3, 4, 5].map((score) => {
    const names = whiskies.filter((whisky) => attrValue(whisky, attr) === score).map((whisky) => whisky.name);
    return { label: String(score), count: names.length, names };
  });
}

function priceBins() {
  const max = Math.max(...whiskies.map((whisky) => whisky.price));
  const bins = [];
  for (let start = 0; start <= max; start += 10) {
    const end = start + 10;
    const names = whiskies
      .filter((whisky) => whisky.price >= start && whisky.price < end)
      .map((whisky) => whisky.name);
    bins.push({ label: `${start}–${end}`, count: names.length, names });
  }
  return bins;
}

function alcoholBins() {
  const max = Math.max(...whiskies.map((whisky) => whisky.alcohol));
  const bins = [];
  for (let start = 40; start <= max + 1e-9; start += 2) {
    const end = start + 2;
    const last = end > max;
    const names = whiskies
      .filter((whisky) => whisky.alcohol >= start && (last ? whisky.alcohol <= max : whisky.alcohol < end))
      .map((whisky) => whisky.name);
    bins.push({ label: `${fmt(start)}–${fmt(end)}`, count: names.length, names });
  }
  return bins;
}

function binsFor(attr) {
  if (attr === 'Price') return priceBins();
  if (attr === 'Alcohol') return alcoholBins();
  return flavorBins(attr);
}

function captionFor(attr) {
  const values = whiskies.map((whisky) => attrValue(whisky, attr));
  const stats = summarize(values);
  const base = `${whiskies.length} whiskies. Min ${fmt(stats.min)}, median ${fmt(stats.median)}, mean ${fmt(stats.mean)}, max ${fmt(stats.max)}.`;
  if (attr === 'Price') {
    return `${base} Bands of 10. The sheet does not name a currency. A band runs from its left number up to, but not including, the next one.`;
  }
  if (attr === 'Alcohol') {
    return `${base} Bands of 2 percentage points. A value of 46 sits in 46–48. The last band includes the maximum.`;
  }
  return `${base} Every column from 1 to 5 is shown, including scores no bottle received. 1 is low and 5 is high.`;
}

const FLAVOR_COLORS = ['#ead7b4', '#e0b56a', '#d4924a', '#b86a32', '#7c3d18'];

function drawHistogram(host, { bins, flavor }) {
  const width = 680;
  const height = flavor ? 380 : 340;
  const pad = { l: 48, r: 12, t: 26, b: flavor ? 72 : 64 };
  const max = Math.max(1, ...bins.map((bin) => bin.count));
  const step = niceStep(max);
  const yMax = Math.max(step, Math.ceil(max / step) * step);
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const slot = innerW / bins.length;
  const barW = slot * (flavor ? 0.62 : 0.7);

  const yTicks = [];
  for (let tick = 0; tick <= yMax; tick += step) yTicks.push(tick);

  const grid = yTicks
    .map((tick) => {
      const y = pad.t + innerH - (tick / yMax) * innerH;
      return `<line class="grid" x1="${pad.l}" y1="${y}" x2="${width - pad.r}" y2="${y}"></line>
        <text class="tick" x="${pad.l - 8}" y="${y + 4}" text-anchor="end">${tick}</text>`;
    })
    .join('');

  const bars = bins
    .map((bin, index) => {
      const h = (bin.count / yMax) * innerH;
      const x = pad.l + index * slot + (slot - barW) / 2;
      const y = pad.t + innerH - h;
      const color = flavor ? FLAVOR_COLORS[index] : '#c9843f';
      const labelY = height - (flavor ? 36 : 28);
      return `
        <rect class="hit" data-bin="${index}" x="${(pad.l + index * slot).toFixed(1)}" y="${pad.t}" width="${slot.toFixed(1)}" height="${innerH}"></rect>
        <rect class="bar" data-bin="${index}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(h, 0).toFixed(1)}" fill="${color}"></rect>
        <text class="count" x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle">${bin.count}</text>
        <text class="bin-label" x="${(x + barW / 2).toFixed(1)}" y="${labelY}" text-anchor="middle">${esc(bin.label)}</text>`;
    })
    .join('');

  const scaleNote = flavor
    ? `<text class="scale-note" x="${width / 2}" y="${height - 10}" text-anchor="middle">1 low  ·  5 high</text>`
    : '';

  host.innerHTML = `
    <svg class="hist${flavor ? ' flavor' : ''}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Histogram">
      ${grid}
      <line class="axis" x1="${pad.l}" y1="${pad.t + innerH}" x2="${width - pad.r}" y2="${pad.t + innerH}"></line>
      <text class="axis-name" x="14" y="${pad.t + innerH / 2}" text-anchor="middle" transform="rotate(-90 14 ${pad.t + innerH / 2})">Whiskies</text>
      ${bars}
      ${scaleNote}
    </svg>`;

  host.querySelectorAll('[data-bin]').forEach((el) => {
    el.addEventListener('click', () => {
      const index = Number(el.dataset.bin);
      host.querySelectorAll('.bar').forEach((bar) => bar.classList.toggle('on', Number(bar.dataset.bin) === index));
      showNames(bins[index]);
    });
  });
}

function showNames(bin) {
  const el = document.getElementById('dist-names');
  if (!el) return;
  if (!bin.names.length) {
    el.innerHTML = `<p class="quiet">No whiskies in ${esc(bin.label)}.</p>`;
    return;
  }
  const buttons = bin.names
    .map((name) => {
      const index = whiskies.findIndex((whisky) => whisky.name === name);
      return `<button type="button" data-open="${index}">${esc(name)}</button>`;
    })
    .join('');
  el.innerHTML = `<p class="quiet">${bin.count} in ${esc(bin.label)}. Open one on the profile chart.</p><div class="name-cloud">${buttons}</div>`;
}

function navButton(attr) {
  const on = state.distAttr === attr;
  return `<button type="button" data-dist="${esc(attr)}" aria-pressed="${on}">${esc(attr)}</button>`;
}

export function distributionView() {
  const attr = state.distAttr;
  return `
    <div class="barrel">
      <div class="barrel-inner scroll-view">
        <div class="dist">
          <nav class="dist-nav" aria-label="Attributes">
            <p class="nav-label">Bottle</p>
            ${DIST_BOTTLE.map(navButton).join('')}
            <p class="nav-label">Flavor, 1 to 5</p>
            ${FLAVORS.map(navButton).join('')}
          </nav>
          <section class="dist-stage">
            <h2 id="dist-title">${esc(attr)}</h2>
            <p class="quiet" id="dist-caption">${captionFor(attr)}</p>
            <div id="dist-chart"></div>
            <div id="dist-names"></div>
          </section>
        </div>
      </div>
    </div>`;
}

export function bindDistribution() {
  const nav = document.querySelector('.dist-nav');
  if (!nav) return;
  nav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-dist]');
    if (!button) return;
    setDistAttr(button.dataset.dist);
  });
  const chart = document.getElementById('dist-chart');
  drawHistogram(chart, {
    bins: binsFor(state.distAttr),
    flavor: FLAVORS.includes(state.distAttr),
  });
  document.querySelector('.dist-stage').addEventListener('click', (event) => {
    const button = event.target.closest('[data-open]');
    if (!button) return;
    openWhisky(Number(button.dataset.open));
  });
}
