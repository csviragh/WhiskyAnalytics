/**
 * Euclidean distance on flavor vectors.
 * `active[i] === false` drops that axis out of the sum entirely.
 * Omitted or all-true `active` matches the full 16-axis distance.
 */
export function euclidean(a, b, active) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (active && !active[i]) continue;
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

export function closestWhiskies(whiskies, target, k = 5, active) {
  return whiskies
    .map((whisky, index) => ({
      index,
      whisky,
      distance: euclidean(whisky.flavors, target, active),
    }))
    .sort(
      (a, b) =>
        a.distance - b.distance ||
        a.whisky.name.localeCompare(b.whisky.name, 'en'),
    )
    .slice(0, k);
}

export function flavorDeltas(bottle, target, names, limit = 4, active) {
  const rows = names
    .map((name, i) => {
      if (active && !active[i]) return null;
      const delta = Math.round((bottle[i] - target[i]) * 10) / 10;
      return {
        name,
        bottle: bottle[i],
        target: target[i],
        delta,
      };
    })
    .filter((row) => row && row.delta !== 0);

  rows.sort(
    (a, b) =>
      Math.abs(b.delta) - Math.abs(a.delta) ||
      a.name.localeCompare(b.name, 'en'),
  );
  return rows.slice(0, limit);
}
