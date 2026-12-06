import { FLAVORS, whiskies } from './data.js';
import { esc, fmt, fmtDelta, fmtDist, fmtFixed } from './format.js';
import { closestWhiskies, flavorDeltas } from './match.js';
import { applyRadar, mainRadarSvg, miniRadarSvg, valueOnAxis } from './radar.js';
import { clearTargetAxis, selectWhisky, setParkedTarget, setProfileMode, setTargetAll, setTargetAxis, toggleTargetAxis, state } from './state.js';

function axisOn(index) {
  return state.targetOn[index] !== false;
}

function gaugesHtml(bottle, target) {
  return FLAVORS.map((name, index) => {
    const on = axisOn(index);
    return `
      <div class="gauge${on ? '' : ' off'}" data-gauge="${index}">
        <span class="g-name"><span class="g-name-text">${esc(name)}</span><button type="button" class="g-clear" data-clear-axis="${index}" aria-pressed="${on ? 'false' : 'true'}" aria-label="${on ? `Ignore ${esc(name)}` : `Count ${esc(name)} again`}">${on ? '×' : 'any'}</button></span>
        <span class="g-bottle" id="bottle-axis-${index}">${fmt(bottle[index])}</span>
        <input id="gauge-${index}" data-axis="${index}" type="number" min="1" max="5" step="0.1" inputmode="decimal" value="${target[index].toFixed(1)}" aria-label="${esc(name)} target" />
      </div>`;
  }).join('');
}

function matchNote() {
  const ignored = FLAVORS.filter((_, index) => !axisOn(index));
  if (ignored.length === 0) {
    return 'Euclidean distance on all 16 flavor axes. Price, alcohol, score, and age are not used.';
  }
  if (ignored.length === FLAVORS.length) {
    return 'Every flavor is any, so flavor does not narrow the list. Names are alphabetical.';
  }
  return `Euclidean distance on ${FLAVORS.length - ignored.length} flavor axes. Any: ${ignored.join(', ')}. Those flavors do not pull the list.`;
}

function matchesHtml() {
  const rows = closestWhiskies(whiskies, state.target, 5, state.targetOn);
  return rows
    .map((row, rank) => {
      const deltas = flavorDeltas(row.whisky.flavors, state.target, FLAVORS, 4, state.targetOn);
      const showing = row.index === state.selected;
      const deltaHtml = deltas.length
        ? deltas
            .map(
              (delta) =>
                `<li>${esc(delta.name)} ${fmt(delta.bottle)} vs ${fmt(delta.target)} (${fmtDelta(delta.delta)})</li>`,
            )
            .join('')
        : '<li>Same on the axes that count.</li>';
      return `
        <article class="match${showing ? ' showing' : ''}" data-distance="${row.distance.toFixed(4)}" data-name="${esc(row.whisky.name)}">
          <header>
            <span class="rank">${rank + 1}</span>
            <h3>${esc(row.whisky.name)}</h3>
            <span class="distance">${fmtDist(row.distance)}</span>
          </header>
          <p class="match-meta">Score ${fmt(row.whisky.score)} · Price ${fmt(row.whisky.price)}</p>
          <div class="match-body">
            ${miniRadarSvg(row.whisky.flavors, state.target, state.targetOn)}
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
            <button type="button" id="btn-compare">Compare two bottles</button>
          </div>
          <p id="drag-readout" class="quiet">Click or drag a spoke. The target starts at 3 on every axis. Click that point again, or ×, to ignore a flavor. Any means that axis does not affect the match.</p>
          <div class="radar-slot">
          ${mainRadarSvg({
            bottle: whisky.flavors,
            target: state.target,
            active: state.targetOn,
            flavors: FLAVORS,
            name: esc(whisky.name),
          })}
          </div>
        </section>
        <aside class="matches col" aria-label="Closest whiskies">
          <h2>Closest five</h2>
          <p class="quiet" id="match-note">${matchNote()}</p>
          <div id="match-list">${matchesHtml()}</div>
        </aside>
        <div class="gauges" id="gauges">
          <p class="gauge-note">Amber number is the bottle. The field is your target. × sets that flavor to any.</p>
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
    const gauge = document.querySelector(`[data-gauge="${index}"]`);
    const on = axisOn(index);
    if (gauge) gauge.classList.toggle('off', !on);
    const button = gauge?.querySelector('.g-clear');
    if (button) {
      button.textContent = on ? '×' : 'any';
      button.setAttribute('aria-pressed', on ? 'false' : 'true');
      button.setAttribute('aria-label', on ? `Ignore ${FLAVORS[index]}` : `Count ${FLAVORS[index]} again`);
    }
    const input = document.getElementById(`gauge-${index}`);
    if (!input || document.activeElement === input) return;
    const text = value.toFixed(1);
    if (input.value !== text) input.value = text;
  });
}

function syncMatchNote() {
  const note = document.getElementById('match-note');
  if (note) note.textContent = matchNote();
}

export function updateTargetView() {
  const svg = document.getElementById('radar');
  if (!svg) return;
  const whisky = whiskies[state.selected];
  applyRadar(svg, { bottle: whisky.flavors, target: state.target, active: state.targetOn });
  syncGauges();
  syncMatchNote();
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
    applyRadar(svg, { bottle: whisky.flavors, target: state.target, active: state.targetOn });
    svg.setAttribute(
      'aria-label',
      `Flavor spider for ${whisky.name}. Filled shape is the bottle. Dashed line is your target. Click or drag a spoke to set a target. Click the target point, or the flavor name, to ignore that axis.`,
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
    if (readout) readout.textContent = 'Target reset to 3 on every axis. All 16 count.';
  });

  document.getElementById('btn-compare').addEventListener('click', () => setProfileMode('compare'));

  document.getElementById('btn-copy').addEventListener('click', () => {
    setTargetAll(whiskies[state.selected].flavors);
    if (readout) readout.textContent = `Target copied from ${whiskies[state.selected].name}. All 16 axes count. The bottle on the chart stays as it is until you pick another.`;
  });

  gauges.addEventListener('click', (event) => {
    const button = event.target.closest('[data-clear-axis]');
    if (!button) return;
    const index = Number(button.dataset.clearAxis);
    toggleTargetAxis(index);
    setAxisReadout(index);
  });

  gauges.addEventListener('input', (event) => {
    const input = event.target.closest('input[data-axis]');
    if (!input) return;
    if (input.value === '' || input.value === '.' || input.value === '-') return;
    const number = Number(input.value);
    if (!Number.isFinite(number)) return;
    const index = Number(input.dataset.axis);
    if (axisOn(index)) setTargetAxis(index, number);
    else setParkedTarget(index, number);
  });

  gauges.addEventListener('change', (event) => {
    const input = event.target.closest('input[data-axis]');
    if (!input) return;
    const index = Number(input.dataset.axis);
    if (input.value === '') {
      if (axisOn(index)) setTargetAxis(index, 1);
      else setParkedTarget(index, 1);
    }
    input.value = state.target[index].toFixed(1);
  });

  function setAxisReadout(index) {
    if (!readout || index == null) return;
    if (!axisOn(index)) {
      readout.textContent = `${FLAVORS[index]} is any. That flavor does not affect the five closest bottles.`;
      return;
    }
    readout.textContent = `${FLAVORS[index]} target ${state.target[index].toFixed(1)}.`;
  }

  svg.addEventListener('pointerdown', (event) => {
    const clear = event.target.closest('[data-clear-axis]');
    if (clear) {
      const index = Number(clear.dataset.clearAxis);
      toggleTargetAxis(index);
      setAxisReadout(index);
      event.preventDefault();
      return;
    }
    const handle = event.target.closest('[data-handle]');
    const sector = event.target.closest('[data-sector]');
    const index = handle ? Number(handle.dataset.handle) : sector ? Number(sector.dataset.sector) : null;
    if (index == null) return;
    drag = {
      index,
      x: event.clientX,
      y: event.clientY,
      moved: !handle,
      fromHandle: Boolean(handle),
    };
    svg.classList.add('dragging');
    svg.setPointerCapture(event.pointerId);
    if (!handle) {
      setTargetAxis(index, valueOnAxis(svg, event.clientX, event.clientY, index));
      setAxisReadout(index);
    }
    svg.querySelectorAll('.spoke').forEach((line) => {
      line.classList.toggle('hot', Number(line.dataset.spoke) === index);
    });
    event.preventDefault();
  });

  svg.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && dx * dx + dy * dy < 25) return;
    drag.moved = true;
    setTargetAxis(drag.index, valueOnAxis(svg, event.clientX, event.clientY, drag.index));
    setAxisReadout(drag.index);
  });

  function endDrag() {
    if (!drag) return;
    const finished = drag;
    drag = null;
    svg.classList.remove('dragging');
    svg.querySelectorAll('.spoke').forEach((line) => line.classList.remove('hot'));
    if (finished.fromHandle && !finished.moved) {
      clearTargetAxis(finished.index);
      setAxisReadout(finished.index);
    }
  }

  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  const svgEl = document.getElementById('radar');
  if (svgEl) {
    svgEl.dataset.bottle = whiskies[state.selected].flavors.join(',');
    svgEl.dataset.target = state.target.map((value) => value.toFixed(1)).join(',');
    svgEl.dataset.active = state.targetOn.map((on) => (on ? '1' : '0')).join(',');
  }
}
