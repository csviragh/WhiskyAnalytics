import { FLAVORS, whiskies } from './data.js';
import { esc, fmt, fmtDelta, fmtDist, fmtFixed } from './format.js';
import { closestWhiskies, flavorDeltas } from './match.js';
import { applyRadar, mainRadarSvg, miniRadarSvg, valueOnAxis } from './radar.js';
import { selectWhisky, setTargetAll, setTargetAxis, state } from './state.js';

function gaugesHtml(bottle, target) {
  return FLAVORS.map(
    (name, index) => `
      <label class="gauge">
        <span class="g-name">${esc(name)}</span>
        <span class="g-bottle" id="bottle-axis-${index}">${fmt(bottle[index])}</span>
        <input id="gauge-${index}" data-axis="${index}" type="number" min="1" max="5" step="0.1" inputmode="decimal" value="${target[index].toFixed(1)}" aria-label="${esc(name)} target" />
      </label>`,
  ).join('');
}

function matchesHtml() {
  const rows = closestWhiskies(whiskies, state.target, 5);
  return rows
    .map((row, rank) => {
      const deltas = flavorDeltas(row.whisky.flavors, state.target, FLAVORS, 4);
      const showing = row.index === state.selected;
      const deltaHtml = deltas.length
        ? deltas
            .map(
              (delta) =>
                `<li>${esc(delta.name)} ${fmt(delta.bottle)} vs ${fmt(delta.target)} (${fmtDelta(delta.delta)})</li>`,
            )
            .join('')
        : '<li>Same flavor vector as your target.</li>';
      return `
        <article class="match${showing ? ' showing' : ''}" data-distance="${row.distance.toFixed(4)}" data-name="${esc(row.whisky.name)}">
          <header>
            <span class="rank">${rank + 1}</span>
            <h3>${esc(row.whisky.name)}</h3>
            <span class="distance">${fmtDist(row.distance)}</span>
          </header>
          <p class="match-meta">Score ${fmt(row.whisky.score)} · Price ${fmt(row.whisky.price)}</p>
          <div class="match-body">
            ${miniRadarSvg(row.whisky.flavors, state.target)}
            <ul>${deltaHtml}</ul>
          </div>
          <button type="button" data-pick="${row.index}" ${showing ? 'disabled' : ''}>${showing ? 'On the chart' : 'Show this whisky'}</button>
        </article>`;
    })
    .join('');
}

export function profileView() {
  const whisky = whiskies[state.selected];
  const picks = whiskies
    .map(
      (item, index) => `
        <button type="button" class="pick" data-id="${index}" data-name="${esc(item.name)}" aria-selected="${index === state.selected}">
          ${esc(item.name)}
        </button>`,
    )
    .join('');

  return `
    <div class="barrel">
      <div class="barrel-inner profile">
        <aside class="picker col">
          <h2 id="bottle-name">${esc(whisky.name)}</h2>
          <dl class="stats">
            <div><dt>Alcohol</dt><dd id="stat-alcohol">${fmt(whisky.alcohol)}%</dd></div>
            <div><dt>Price</dt><dd id="stat-price">${fmt(whisky.price)}</dd></div>
            <div><dt>Score</dt><dd id="stat-score">${fmt(whisky.score)}</dd></div>
            <div><dt>Age</dt><dd id="stat-age" title="Age is the number in the source sheet. Names that do not state an age are often stored as 3.">${fmt(whisky.age)}</dd></div>
            <div class="wide"><dt>Normalized price</dt><dd id="stat-norm">${fmtFixed(whisky.normalizedPrice, 2)}</dd></div>
          </dl>
          <label class="search">
            <span class="sr">Search whiskies</span>
            <input id="whisky-search" type="search" placeholder="Search ${whiskies.length} names" autocomplete="off" />
          </label>
          <p id="search-empty" class="quiet" hidden>No name matches.</p>
          <div id="whisky-list" class="whisky-list" role="listbox" aria-label="Whiskies">${picks}</div>
        </aside>
        <section class="stage col" aria-label="Flavor spider">
          <div class="legend-row">
            <span class="key bottle-key">Selected bottle</span>
            <span class="key target-key">Your target</span>
            <button type="button" id="btn-copy">Set target from this bottle</button>
            <button type="button" id="btn-reset">Reset target to 3</button>
          </div>
          <p id="drag-readout" class="quiet">Click or drag a spoke. The target starts at 3 on every axis. Matching uses those 16 numbers only.</p>
          <div class="radar-slot">
          ${mainRadarSvg({
            bottle: whisky.flavors,
            target: state.target,
            flavors: FLAVORS,
            name: esc(whisky.name),
          })}
          </div>
        </section>
        <aside class="matches col" aria-label="Closest whiskies">
          <h2>Closest five</h2>
          <p class="quiet">Euclidean distance on the 16 flavor axes. Price, alcohol, score, and age are not used.</p>
          <div id="match-list">${matchesHtml()}</div>
        </aside>
        <div class="gauges" id="gauges">
          <p class="gauge-note">Amber number is the bottle. The field is your target.</p>
          ${gaugesHtml(whisky.flavors, state.target)}
        </div>
      </div>
    </div>`;
}

function renderMatches() {
  const list = document.getElementById('match-list');
  if (list) list.innerHTML = matchesHtml();
}

function syncGauges() {
  state.target.forEach((value, index) => {
    const input = document.getElementById(`gauge-${index}`);
    if (!input || document.activeElement === input) return;
    const text = value.toFixed(1);
    if (input.value !== text) input.value = text;
  });
}

export function updateTargetView() {
  const svg = document.getElementById('radar');
  if (!svg) return;
  const whisky = whiskies[state.selected];
  applyRadar(svg, { bottle: whisky.flavors, target: state.target });
  syncGauges();
  renderMatches();
}

export function updateSelectionView() {
  const whisky = whiskies[state.selected];
  const name = document.getElementById('bottle-name');
  if (name) name.textContent = whisky.name;
  const alcohol = document.getElementById('stat-alcohol');
  const price = document.getElementById('stat-price');
  const score = document.getElementById('stat-score');
  const age = document.getElementById('stat-age');
  const norm = document.getElementById('stat-norm');
  if (alcohol) alcohol.textContent = `${fmt(whisky.alcohol)}%`;
  if (price) price.textContent = fmt(whisky.price);
  if (score) score.textContent = fmt(whisky.score);
  if (age) age.textContent = fmt(whisky.age);
  if (norm) norm.textContent = fmtFixed(whisky.normalizedPrice, 2);
  document.querySelectorAll('.pick').forEach((button) => {
    const on = Number(button.dataset.id) === state.selected;
    button.setAttribute('aria-selected', on ? 'true' : 'false');
    if (on) button.scrollIntoView({ block: 'nearest' });
  });
  whisky.flavors.forEach((value, index) => {
    const cell = document.getElementById(`bottle-axis-${index}`);
    if (cell) cell.textContent = fmt(value);
  });
  const svg = document.getElementById('radar');
  if (svg) {
    applyRadar(svg, { bottle: whisky.flavors, target: state.target });
    svg.setAttribute(
      'aria-label',
      `Flavor spider for ${whisky.name}. Filled shape is the bottle. Dashed line is your target. Click or drag a spoke to change the target.`,
    );
  }
  renderMatches();
}

export function bindProfile() {
  const list = document.getElementById('whisky-list');
  const search = document.getElementById('whisky-search');
  const empty = document.getElementById('search-empty');
  const svg = document.getElementById('radar');
  const gauges = document.getElementById('gauges');
  const matches = document.querySelector('.matches');
  const readout = document.getElementById('drag-readout');
  let drag = null;

  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-id]');
    if (!button) return;
    selectWhisky(Number(button.dataset.id));
  });

  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    let visible = 0;
    list.querySelectorAll('.pick').forEach((button) => {
      const show = !query || button.dataset.name.toLowerCase().includes(query);
      button.hidden = !show;
      if (show) visible += 1;
    });
    empty.hidden = visible !== 0;
  });

  matches.addEventListener('click', (event) => {
    const button = event.target.closest('[data-pick]');
    if (!button || button.disabled) return;
    selectWhisky(Number(button.dataset.pick));
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    setTargetAll(FLAVORS.map(() => 3));
    if (readout) readout.textContent = 'Target reset to 3 on every axis.';
  });

  document.getElementById('btn-copy').addEventListener('click', () => {
    setTargetAll(whiskies[state.selected].flavors);
    if (readout) readout.textContent = `Target copied from ${whiskies[state.selected].name}. The bottle on the chart stays as it is until you pick another.`;
  });

  gauges.addEventListener('input', (event) => {
    const input = event.target.closest('input[data-axis]');
    if (!input) return;
    if (input.value === '' || input.value === '.' || input.value === '-') return;
    const number = Number(input.value);
    if (!Number.isFinite(number)) return;
    setTargetAxis(Number(input.dataset.axis), number);
  });

  gauges.addEventListener('change', (event) => {
    const input = event.target.closest('input[data-axis]');
    if (!input) return;
    const index = Number(input.dataset.axis);
    if (input.value === '') setTargetAxis(index, 1);
    input.value = state.target[index].toFixed(1);
  });

  function setDragReadout(index) {
    if (!readout || index == null) return;
    readout.textContent = `${FLAVORS[index]} target ${state.target[index].toFixed(1)}.`;
  }

  svg.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('[data-handle]');
    const sector = event.target.closest('[data-sector]');
    const index = handle ? Number(handle.dataset.handle) : sector ? Number(sector.dataset.sector) : null;
    if (index == null) return;
    drag = index;
    svg.classList.add('dragging');
    svg.setPointerCapture(event.pointerId);
    setTargetAxis(index, valueOnAxis(svg, event.clientX, event.clientY, index));
    setDragReadout(index);
    svg.querySelectorAll('.spoke').forEach((line) => {
      line.classList.toggle('hot', Number(line.dataset.spoke) === index);
    });
    event.preventDefault();
  });

  svg.addEventListener('pointermove', (event) => {
    if (drag == null) return;
    setTargetAxis(drag, valueOnAxis(svg, event.clientX, event.clientY, drag));
    setDragReadout(drag);
  });

  function endDrag() {
    if (drag == null) return;
    drag = null;
    svg.classList.remove('dragging');
    svg.querySelectorAll('.spoke').forEach((line) => line.classList.remove('hot'));
  }

  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  const svgEl = document.getElementById('radar');
  if (svgEl) {
    svgEl.dataset.bottle = whiskies[state.selected].flavors.join(',');
    svgEl.dataset.target = state.target.map((value) => value.toFixed(1)).join(',');
  }
}
