// Color scale shared by the map and its legend (no Leaflet import: safe on the server).

// Light to dark emerald; one color per quantile of the year's values.
export const STEPS = ["#d1fae5", "#a7f3d0", "#6ee7b7", "#34d399", "#10b981", "#059669", "#047857", "#065f46"];
export const NO_DATA = "#e5e7eb";

/** Values at the 1/8, 2/8, ... quantiles: each color holds as many countries. */
export function quantileBreaks(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return STEPS.slice(1).map((_, i) => sorted[Math.floor(((i + 1) * sorted.length) / STEPS.length)]);
}

export function colorOf(value: number | undefined, breaks: number[]) {
  if (value === undefined) return NO_DATA;
  const index = breaks.findIndex((b) => value < b);
  return STEPS[index === -1 ? STEPS.length - 1 : index];
}

export function formatValue(value: number) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}
