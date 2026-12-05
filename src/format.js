export function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function fmt(value) {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  const rounded = Math.round(Number(value) * 100) / 100;
  return String(rounded);
}

export function fmtFixed(value, digits) {
  return Number(value).toFixed(digits);
}

export function fmtDist(value) {
  return (Math.round(value * 100) / 100).toFixed(2);
}

export function fmtDelta(value) {
  const n = Math.round(value * 10) / 10;
  const body = Number.isInteger(n) ? String(n) : n.toFixed(1);
  return n > 0 ? `+${body}` : body;
}

/** Target points are 1–5, in tenths. */
export function clampTarget(value) {
  const n = Math.round(Number(value) * 10) / 10;
  if (!Number.isFinite(n)) return 1;
  return Math.min(5, Math.max(1, n));
}
