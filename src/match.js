/** Euclidean distance on flavor vectors only. */
export function euclidean(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

export function closestWhiskies(whiskies, target, k = 5) {
  return whiskies
    .map((whisky, index) => ({
      index,
      whisky,
      distance: euclidean(whisky.flavors, target),
    }))
    .sort(
      (a, b) =>
        a.distance - b.distance ||
        a.whisky.name.localeCompare(b.whisky.name, 'en'),
    )
    .slice(0, k);
}

export function flavorDeltas(bottle, target, names, limit = 4) {
  const rows = names
    .map((name, i) => {
      const delta = Math.round((bottle[i] - target[i]) * 10) / 10;
      return {
        name,
        bottle: bottle[i],
        target: target[i],
        delta,
      };
    })
    .filter((row) => row.delta !== 0);

  rows.sort(
    (a, b) =>
      Math.abs(b.delta) - Math.abs(a.delta) ||
      a.name.localeCompare(b.name, 'en'),
  );
  return rows.slice(0, limit);
}
