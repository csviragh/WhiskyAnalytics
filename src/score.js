import { SCORE_ATTRS, attrAxisLabel, attrDomain, attrTicks, attrValue, whiskies } from './data.js';
import { esc } from './format.js';
import { mountScatter } from './scatter.js';
import { state, toggleScoreAttr } from './state.js';

function chips() {
  const flavor = SCORE_ATTRS.slice(0, 16)
    .map(
      (attr) =>
        `<button type="button" class="chip" data-attr="${esc(attr)}" aria-pressed="${state.scoreAttrs.includes(attr)}">${esc(attr)}</button>`,
    )
    .join('');
  const bottle = ['Alcohol', 'Price', 'Age']
    .map(
      (attr) =>
        `<button type="button" class="chip" data-attr="${esc(attr)}" aria-pressed="${state.scoreAttrs.includes(attr)}">${esc(attr)}</button>`,
    )
    .join('');
  return `<span class="chip-label">Flavor</span>${flavor}<span class="chip-label">Bottle</span>${bottle}`;
}

export function scoreView() {
  const panels = state.scoreAttrs.length
    ? state.scoreAttrs.map((attr) => `<div class="card" data-panel="${esc(attr)}"></div>`).join('')
    : '<p class="empty">Select at least one attribute. Each selection gets its own panel.</p>';

  return `
    <div class="barrel">
      <div class="barrel-inner scroll-view">
        <h2>Score</h2>
        <p class="lede">Each selected attribute is plotted against the tasting score. Score stays on the horizontal axis. Several attributes stay in separate panels so the chart does not become one pile of lines.</p>
        <div class="chips" id="score-chips">${chips()}</div>
        <p class="quiet">Vertical scales are not shared. Flavor runs 1–5, alcohol is percent, price is the sheet’s price, and age is the sheet’s age in years. Dots that share a spot are nudged apart; the readout uses the real values.</p>
        <div class="scatter-grid" id="scatter-grid">${panels}</div>
      </div>
    </div>`;
}

export function bindScore() {
  const chipsEl = document.getElementById('score-chips');
  if (!chipsEl) return;
  chipsEl.addEventListener('click', (event) => {
    const button = event.target.closest('[data-attr]');
    if (!button) return;
    toggleScoreAttr(button.dataset.attr);
  });

  state.scoreAttrs.forEach((attr) => {
    const host = document.querySelector(`[data-panel="${CSS.escape(attr)}"]`);
    if (!host) return;
    mountScatter(host, {
      title: `${attr} against score`,
      points: whiskies.map((whisky) => ({
        name: whisky.name,
        x: whisky.score,
        y: attrValue(whisky, attr),
      })),
      xDomain: [0.7, 5.3],
      yDomain: attrDomain(attr),
      xLabel: 'Score',
      yLabel: attrAxisLabel(attr),
      xTicks: [1, 2, 3, 4, 5],
      yTicks: attrTicks(attr),
      describe: (point) => `${point.name} — score ${point.x}, ${attr} ${point.y}`,
    });
  });
}
