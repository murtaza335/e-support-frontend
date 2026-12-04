export const DASH = "—";

/** Whole seconds to "2d 3h", "4h 5m", "12m" or "30s". `null` means nothing to measure: a dash, never 0 (plan 7). */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return DASH;
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  if (d > 0) return h > 0 ? `${d}d ${h}h` : `${d}d`;
  if (h > 0) return mm > 0 ? `${h}h ${mm}m` : `${h}h`;
  return `${mm}m`;
}

/** A rate from 0 to 1 as a percentage. `null` is a dash. */
export function formatRate(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) return DASH;
  const pct = rate * 100;
  return `${Number.isInteger(pct) ? pct : pct.toFixed(1)}%`;
}

/** A plain number, or a dash for `null`. A real zero stays "0". */
export function formatCount(n: number | null | undefined): string {
  return n === null || n === undefined ? DASH : String(n);
}

/** An average rating such as 4.2, or a dash. */
export function formatScore(n: number | null | undefined): string {
  return n === null || n === undefined ? DASH : n.toFixed(1);
}
