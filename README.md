# WhiskyAnalytics

A static, single-page cellar dashboard for 132 whiskies. The earlier FastAPI app, its radar overlay, and the API have been removed. There is no backend. Tasting data is bundled in the page.

## Run

```bash
npm install
npm start
```

Open http://127.0.0.1:5173

`npm run build` writes a static site to `dist/`. `npm run preview` serves that build at http://127.0.0.1:4173.

## What’s on the page

Four tabs:

1. **Profile.** Pick a whisky and read its spider chart across 16 flavor axes. Click or drag a spoke, or edit the target fields, to describe a target profile. The five closest bottles update as the target changes. Distance is Euclidean and uses only the flavor axes. Choosing a match loads that bottle onto the chart and leaves the target in place.
2. **Score.** Choose any of the 16 flavors, plus alcohol, price, and age. Each selected attribute is drawn against score in its own panel. Hover or click a point for the bottle’s name.
3. **Distribution.** Histograms for price, alcohol, and each flavor. Flavor charts keep every score from 1 to 5, including empty scores.
4. **Maturation.** Short notes on cask types. A barrel opens the whiskies in this collection whose names match that story, plus the sheet’s scores. This is background, not a claim that a score proves a cask.

## Data

`src/data/whiskies.json` is the bundled sheet. Source decimals used a comma (`4,5` is 4.5, `0,24` is 0.24). Names are unchanged, including accents and the spellings Laphoraig, Glenfarclay, and Ardnamurcan.

Flavor axes, in order, scored 1–5: Sulphuric, Woody, Smoky, Spicy, Herbal, Winey, Nutty, Malty, Caramel, Floral, Grassy, Astringent, Leather, Fruity, Honey, Peaty. The sheet also has alcohol, price, normalized price, score, and age.

Age is the number stored in the sheet. Many bottles whose names state no age are stored as 3. The maturation tab says so.

Normalized price is shown on the profile. It is not used for similarity, the score charts, or the distributions.

## Layout

```
index.html
src/main.js
src/profile.js
src/score.js
src/distribution.js
src/maturation.js
src/data/whiskies.json
```
