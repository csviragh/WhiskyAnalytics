import { FLAVORS, attrValue, whiskies } from './data.js';
import { esc, fmt } from './format.js';
import { mountScatter } from './scatter.js';
import { openWhisky, setAgeNamedOnly, setBarrel, state } from './state.js';

function pick(pred) {
  return whiskies
    .map((w, index) => ({ w, index }))
    .filter(({ w }) => pred(w.name))
    .sort((a, b) => b.w.score - a.w.score || a.w.name.localeCompare(b.w.name, 'en'));
}

function maxFlavor(flavor) {
  const index = FLAVORS.indexOf(flavor);
  const max = Math.max(...whiskies.map((w) => w.flavors[index]));
  return whiskies
    .map((w, index) => ({ w, index }))
    .filter(({ w }) => w.flavors[index] === max)
    .sort((a, b) => a.w.age - b.w.age || a.w.name.localeCompare(b.w.name, 'en'));
}

function topAlcohol(n) {
  return whiskies
    .map((w, index) => ({ w, index }))
    .sort((a, b) => b.w.alcohol - a.w.alcohol || a.w.name.localeCompare(b.w.name, 'en'))
    .slice(0, n);
}

function col(label, cell) {
  return { label, cell };
}

function flavorCols(names) {
  return names.map((name) => col(name, (w) => fmt(attrValue(w, name))));
}

const scoreCol = col('Score', (w) => fmt(w.score));
const ageCol = col('Age', (w) => fmt(w.age));
const abvCol = col('Alcohol', (w) => fmt(w.alcohol));

function sheet(entries, columns) {
  if (!entries.length) {
    return '<p class="quiet">No bottle in this sheet has a name that matches.</p>';
  }
  const head = `<tr><th scope="col">Whisky</th>${columns.map((column) => `<th scope="col">${esc(column.label)}</th>`).join('')}</tr>`;
  const body = entries
    .map(
      ({ w, index }) => `
        <tr>
          <td><button type="button" data-open="${index}">${esc(w.name)}</button></td>
          ${columns.map((column) => `<td>${esc(column.cell(w))}</td>`).join('')}
        </tr>`,
    )
    .join('');
  return `<div class="sheet-wrap"><table class="sheet"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}

function group(heading, note, entries, columns) {
  return `
    <h3>${esc(heading)}</h3>
    ${note ? `<p>${note}</p>` : ''}
    ${sheet(entries, columns)}`;
}

const isSherry = (name) => /sherry|oloroso|amontillado|manzanilla|\bpx\b/i.test(name);
const isBourbonName = (name) => /bourbon/i.test(name);
const isScotchBourbon = (name) => isBourbonName(name) && /tomatin|lagg/i.test(name);

function statesAge(name) {
  return /\d+\s*years\b/i.test(name);
}

const TOPICS = [
  {
    id: 'ex-bourbon',
    title: 'Ex-bourbon',
    body() {
      return `
        <p>Most Scotch is filled into American oak barrels that already held bourbon. Bourbon itself has to use new charred oak, so those barrels still have vanilla, coconut, and light caramel to give. Char on the inside also sweetens the spirit and pulls at sulfur.</p>
        <p>A name that says bourbon is not one thing. Some rows are Scotch from a bourbon cask. Others are bourbon whiskey, which met that oak when it was new. The tables follow the wording of the name. Scores are the sheet’s tasting numbers, not proof of which cask was used.</p>
        ${group(
          'Scotch names that mention a bourbon cask',
          'Tomatin’s bourbon-and-sherry names are listed under sherry as well. Lagg Kilmory’s name says the casks were bourbon casks.',
          pick(isScotchBourbon),
          [scoreCol, ...flavorCols(['Woody', 'Caramel', 'Honey', 'Fruity'])],
        )}
        ${group(
          'Bourbon whiskey in the sheet',
          'These names say bourbon, so the oak was new. That is a different path from a Scotch that later used the emptied barrel. Jim Beam and Woodford Reserve are bourbon whiskeys whose names here omit the word, so they are not in the table. Jack Daniel’s is Tennessee whiskey, not bourbon.',
          pick((name) => isBourbonName(name) && !isScotchBourbon(name)),
          [scoreCol, ...flavorCols(['Malty', 'Caramel', 'Nutty', 'Woody'])],
        )}`;
    },
  },
  {
    id: 'sherry',
    title: 'Sherry',
    body() {
      return `
        <p>Sherry casks, often European oak, are the other standard vessel beside ex-bourbon. Oloroso is the usual one: dried fruit, walnut, spice, and a darker color. Amontillado and manzanilla are drier. PX, Pedro Ximénez, is the sweet, raisined end.</p>
        <p>Every row below is here because the name says sherry, oloroso, amontillado, manzanilla, or PX. A quiet winey score stays on the list. The name is the evidence, not a flavor template.</p>
        ${group(
          'Named sherry casks',
          'Sorted by the sheet’s score. The four flavor columns are the notes most often talked about with sherry. They are not a test the bottle has to pass.',
          pick(isSherry),
          [scoreCol, ...flavorCols(['Winey', 'Nutty', 'Fruity', 'Caramel'])],
        )}`;
    },
  },
  {
    id: 'port',
    title: 'Port',
    body() {
      return `
        <p>Port pipes are casks that held port, often used as a finish. They are associated with red fruit, berry sweetness, and a winey note.</p>
        <p>Port Charlotte is a distillery. That name is not a port-cask claim, and it is not listed here.</p>
        ${group(
          'Names that say a port cask',
          '',
          pick((name) => /port cask|ruby port/i.test(name)),
          [scoreCol, ...flavorCols(['Winey', 'Fruity', 'Honey', 'Caramel'])],
        )}`;
    },
  },
  {
    id: 'sauternes',
    title: 'Sauternes',
    body() {
      return `
        <p>Sauternes is a sweet Bordeaux. Casks that held it are associated with honey, candied fruit, and a golden color, usually as a finish rather than a full maturation.</p>
        ${group(
          'Names that say Sauternes',
          '',
          pick((name) => /sauternes/i.test(name)),
          [scoreCol, ...flavorCols(['Honey', 'Fruity', 'Winey', 'Caramel'])],
        )}`;
    },
  },
  {
    id: 'madeira',
    title: 'Madeira',
    body() {
      return `
        <p>Madeira is a fortified wine heated and oxidized while it ages. Casks are associated with nuttiness, caramelized fruit, and a dry tang, rather than fresh sherry sweetness.</p>
        <p>One bottle in this sheet spells the distillery Ardnamurcan. That spelling is kept as written. The other Madeira row uses Ardnamurchan.</p>
        ${group(
          'Names that say Madeira',
          '',
          pick((name) => /madeira/i.test(name)),
          [scoreCol, ...flavorCols(['Nutty', 'Caramel', 'Winey', 'Spicy'])],
        )}`;
    },
  },
  {
    id: 'wine',
    title: 'Wine',
    body() {
      return `
        <p>Table-wine and other fortified-wine casks are a wide group: Pinot Noir, Rioja, Burgundy, Marsala, Tokaji, Maury, and casks simply called wine. Red wine often adds berry fruit and tannin. Sweet wines push honey and dried fruit. They vary too much for one flavor template.</p>
        <p>Sauternes and Madeira have their own sections. Marsala, Tokaji, and Maury stay here: Marsala is a Sicilian fortified wine, Tokaji a Hungarian sweet wine, Maury a French vin doux naturel.</p>
        ${group(
          'Names that point at a wine cask',
          '',
          pick((name) => /pinot|rioja|burgundy|marsala|tokaji|maury|wine cask/i.test(name)),
          [scoreCol, ...flavorCols(['Winey', 'Fruity', 'Honey', 'Astringent'])],
        )}`;
    },
  },
  {
    id: 'rum',
    title: 'Rum',
    body() {
      return `
        <p>Rum casks are often American oak barrels that went on to hold rum. The usual addition is brown sugar, banana, and a heavier sweetness on top of the vanilla already in the wood.</p>
        <p>Teeling’s name says rum cask. The Balvenie 14 Years Caribbean Cask is that distillery’s name for a finish in casks seasoned with Caribbean rum. The sheet records the name and the scores, not a separate rum field.</p>
        ${group(
          'Names that point at rum',
          '',
          pick((name) => /rum cask|caribbean cask/i.test(name)),
          [scoreCol, ...flavorCols(['Caramel', 'Honey', 'Fruity', 'Nutty'])],
        )}`;
    },
  },
  {
    id: 'new-oak',
    title: 'New oak',
    body() {
      const rows = maxFlavor('Woody');
      const ages = rows.map(({ w }) => w.age);
      const woody = attrValue(rows[0].w, 'Woody');
      return `
        <p>New oak, also called virgin oak, has not held wine or spirit. Flavor arrives quickly: spice, coconut, tannin, and color. Bourbon has to be aged in new charred oak. Scotch rarely spends its whole life in virgin oak. A new-oak cask is usually one component, or a short finish.</p>
        <p>No name in this sheet says new oak or virgin oak. Glengoyne White Oak names the oak, not whether the cask was new. The Glenlivet Double Oak and Laphoraig Oak Select name oak without saying new, refill, or char. Bourbon whiskey, in the ex-bourbon section, is the clear new-oak case.</p>
        <p>These ${rows.length} bottles share the highest woody score in the sheet (${fmt(woody)}). Their ages in the sheet run from ${Math.min(...ages)} to ${Math.max(...ages)}. That is wood in the glass, not an identification of the cask. Ardbeg Corryvreckan’s age cell is 3, and the name states no age.</p>
        ${sheet(rows, [col('Woody', (w) => fmt(attrValue(w, 'Woody'))), ageCol, scoreCol, ...flavorCols(['Astringent', 'Spicy', 'Caramel'])])}`;
    },
  },
  {
    id: 'char-toast',
    title: 'Char and toast',
    body() {
      return `
        <p>Char is the burnt lining of a barrel. A heavier char cracks into an alligator pattern, binds some sulfur compounds, and leans toward vanilla, caramel, and a sweet smokiness. Toast is a lower heat. The wood browns but is not turned to charcoal, so baking spice, tannin, and coconut show more, and there is no char layer filtering the spirit.</p>
        <p>One name mentions a toasted barrel. None mention char. Char is still the usual lining of an ex-bourbon barrel, so that section is the practical companion. The numbers below are this bottle’s scores, not a general rule for toast.</p>
        ${group(
          'Named toasted barrel',
          '',
          pick((name) => /toast/i.test(name)),
          [scoreCol, ...flavorCols(['Woody', 'Nutty', 'Malty', 'Astringent'])],
        )}`;
    },
  },
  {
    id: 'first-fill',
    title: 'First-fill and refill',
    body() {
      return `
        <p>First-fill means the cask’s first use for this spirit after the seasoning liquid, such as bourbon, sherry, or wine. Color and flavor move faster. A refill has already matured whisky once, so the oak is quieter and the distillate has more room. Further refills can stay pale for a long time.</p>
        <p>One name says 1st fill. None say refill. A young first-fill wine cask can show the wine more than raw oak. That is what this row looks like. It is also listed under wine, because the name says Marsala. The age chart is the useful comparison for wood against time.</p>
        ${group(
          'Named first-fill',
          '',
          pick((name) => /1st fill|first[- ]fill/i.test(name)),
          [ageCol, scoreCol, ...flavorCols(['Woody', 'Winey', 'Fruity', 'Astringent'])],
        )}`;
    },
  },
  {
    id: 'cask-strength',
    title: 'Cask strength',
    body() {
      const top = topAlcohol(1)[0];
      return `
        <p>Cask strength means the whisky was not watered down to a standard bottling strength such as 40% or 43%. There is no single alcohol figure. It depends on the cask and the warehouse. The spirit often feels thicker, and the same flavors can taste more concentrated.</p>
        <p>The highest alcohol in this sheet is ${fmt(top.w.alcohol)}% on ${esc(top.w.name)}. Names that say cask strength or batch strength are listed first. Batch strength, on the Kilchoman row, is that bottler’s name for a batch at cask strength. The second table is simply the eight highest alcohol figures, whether or not the name makes the claim. A high number is not, by itself, proof of cask strength.</p>
        ${group(
          'Names that say cask strength or batch strength',
          '',
          pick((name) => /cask strength|batch strength/i.test(name)),
          [abvCol, scoreCol, ageCol],
        )}
        ${group(
          'Highest alcohol figures',
          '',
          topAlcohol(8),
          [abvCol, scoreCol, ageCol],
        )}`;
    },
  },
  {
    id: 'age-wood',
    title: 'Age and wood',
    body() {
      const named = whiskies.filter((w) => statesAge(w.name)).length;
      const points = whiskies
        .filter((w) => !state.ageNamedOnly || statesAge(w.name))
        .map((w) => ({ name: w.name, x: w.age, y: attrValue(w, 'Woody') }));
      return `
        <p>Age is time in wood, not a mark of quality. A warm warehouse, a small cask, or an active first-fill barrel can put more oak into a young whisky than a cool refill hogshead puts into an old one. When a distillery prints an age statement, it is the youngest whisky in the bottle.</p>
        <p>In this sheet, many bottles with no age in the name are stored as Age 3. Read that as the sheet’s number unless the name itself states an age. ${named} names state an age in years. The chart plots woody against that age cell. If age simply meant more wood, the dots would climb. They do not.</p>
        <label class="check">
          <input type="checkbox" id="age-named-only" ${state.ageNamedOnly ? 'checked' : ''} />
          Only bottles whose name states an age
        </label>
        <p class="quiet">Showing ${points.length} of ${whiskies.length}. Horizontal is the sheet’s age. Vertical is woody, from 1 to 5.</p>
        <div class="card" id="age-plot" data-count="${points.length}"></div>`;
    },
  },
];

function agePoints() {
  return whiskies
    .filter((w) => !state.ageNamedOnly || statesAge(w.name))
    .map((w) => ({ name: w.name, x: w.age, y: attrValue(w, 'Woody') }));
}

export function maturationView() {
  const topic = TOPICS.find((item) => item.id === state.barrel) || TOPICS[0];
  const staves = TOPICS.map(
    (item) =>
      `<button type="button" class="stave" data-barrel="${item.id}" aria-pressed="${item.id === topic.id}">${esc(item.title)}</button>`,
  ).join('');
  return `
    <div class="barrel">
      <div class="barrel-inner scroll-view">
        <div class="mature">
          <nav class="staves" aria-label="Barrel topics">${staves}</nav>
          <article class="mature-body">
            <p class="kicker">Maturation</p>
            <h2>${esc(topic.title)}</h2>
            ${topic.body()}
            <p class="quiet">Open a name to put that bottle on the profile chart. Your target profile is left as it is.</p>
          </article>
        </div>
      </div>
    </div>`;
}

export function bindMaturation() {
  const staves = document.querySelector('.staves');
  if (!staves) return;
  staves.addEventListener('click', (event) => {
    const button = event.target.closest('[data-barrel]');
    if (!button) return;
    setBarrel(button.dataset.barrel);
  });
  document.querySelector('.mature-body').addEventListener('click', (event) => {
    const button = event.target.closest('[data-open]');
    if (!button) return;
    openWhisky(Number(button.dataset.open));
  });
  const box = document.getElementById('age-named-only');
  if (box) {
    box.addEventListener('change', () => setAgeNamedOnly(box.checked));
  }
  const plot = document.getElementById('age-plot');
  if (plot) {
    mountScatter(plot, {
      title: 'Woody against age',
      points: agePoints(),
      xDomain: [0, 27],
      yDomain: [0.5, 5.5],
      xLabel: 'Age in the sheet',
      yLabel: 'Woody',
      xTicks: [0, 5, 10, 15, 20, 25],
      yTicks: [1, 2, 3, 4, 5],
      describe: (point) => `${point.name} — age ${point.x}, woody ${point.y}`,
    });
  }
}
