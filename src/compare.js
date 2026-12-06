import { FLAVORS, whiskies } from './data.js';
import { esc, fmt } from './format.js';
import { applyBottleRadar, bottleRadarSvg } from './radar.js';
import { setCompareBottle, setProfileMode, state } from './state.js';

function picks(side, selected) {
  return whiskies
    .map(
      (item, index) => `
        <button type="button" class="pick" data-side="${side}" data-id="${index}" data-name="${esc(item.name)}" aria-selected="${index === selected}">
          ${esc(item.name)}
        </button>`,
    )
    .join('');
}

function pane(side, index) {
  const whisky = whiskies[index];
  const letter = side === 'b' ? 'B' : 'A';
  return `
    <section class="compare-pane" data-side="${side}" aria-label="Bottle ${letter}">
      <header class="compare-head">
        <h2 id="compare-name-${side}">${esc(whisky.name)}</h2>
        <p class="compare-meta" id="compare-meta-${side}" title="Age is the number in the source sheet. Names that do not state an age are often stored as 3.">Score ${fmt(whisky.score)} · Price ${fmt(whisky.price)} · Age ${fmt(whisky.age)}</p>
      </header>
      <div class="compare-chart">
        ${bottleRadarSvg({
          id: `compare-radar-${side}`,
          bottle: whisky.flavors,
          flavors: FLAVORS,
          name: esc(whisky.name),
        })}
      </div>
      <label class="search">
        <span class="sr">Search bottle ${letter}</span>
        <input id="compare-search-${side}" type="search" placeholder="Search ${whiskies.length} names" autocomplete="off" />
      </label>
      <div id="compare-list-${side}" class="whisky-list" role="listbox" aria-label="Bottle ${letter}">
        <p id="compare-empty-${side}" class="quiet" hidden>No name matches.</p>
        ${picks(side, index)}
      </div>
    </section>`;
}

export function compareView() {
  return `
    <div class="barrel">
      <div class="barrel-inner compare-wrap">
        <div class="compare-toolbar">
          <button type="button" id="btn-match">Back to match</button>
          <p class="quiet">Two bottles on the 16 flavor axes. These charts are the tasting scores, not your match target.</p>
        </div>
        <div class="compare-pair">
          ${pane('a', state.compareA)}
          ${pane('b', state.compareB)}
        </div>
      </div>
    </div>`;
}

export function updateCompareSide(side) {
  const index = side === 'b' ? state.compareB : state.compareA;
  const whisky = whiskies[index];
  if (!whisky) return;
  const name = document.getElementById(`compare-name-${side}`);
  if (name) name.textContent = whisky.name;
  const meta = document.getElementById(`compare-meta-${side}`);
  if (meta) meta.textContent = `Score ${fmt(whisky.score)} · Price ${fmt(whisky.price)} · Age ${fmt(whisky.age)}`;
  const svg = document.getElementById(`compare-radar-${side}`);
  if (svg) {
    applyBottleRadar(svg, whisky.flavors);
    svg.setAttribute('aria-label', `Flavor spider for ${whisky.name}`);
    const title = svg.querySelector('title');
    if (title) title.textContent = `Flavor spider for ${whisky.name}`;
  }
  document.querySelectorAll(`#compare-list-${side} .pick`).forEach((button) => {
    const on = Number(button.dataset.id) === index;
    button.setAttribute('aria-selected', on ? 'true' : 'false');
    if (on) button.scrollIntoView({ block: 'nearest' });
  });
}

export function bindCompare() {
  document.getElementById('btn-match').addEventListener('click', () => setProfileMode('match'));
  for (const side of ['a', 'b']) {
    const list = document.getElementById(`compare-list-${side}`);
    const search = document.getElementById(`compare-search-${side}`);
    const empty = document.getElementById(`compare-empty-${side}`);
    list.addEventListener('click', (event) => {
      const button = event.target.closest('[data-id]');
      if (!button || button.dataset.side !== side) return;
      setCompareBottle(side, Number(button.dataset.id));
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
  }
}
