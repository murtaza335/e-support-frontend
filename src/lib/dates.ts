import { formatDistanceToNow } from "date-fns";

const pad = (n: number) => String(n).padStart(2, "0");

/** "+05:00" style offset of the local zone at `d`. */
export function localOffset(d: Date): string {
  const mins = -d.getTimezoneOffset();
  const sign = mins >= 0 ? "+" : "-";
  const abs = Math.abs(mins);
  return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

/**
 * Plain date (YYYY-MM-DD) to a full ISO date-time with the local offset, for complaint, count and
 * audit filters (R7). The start of the day, or its last second when `endOfDay`.
 */
export function dateToOffsetIso(date: string, endOfDay = false): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const local = new Date(y, m - 1, d, endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0);
  return `${y}-${pad(m)}-${pad(d)}T${pad(local.getHours())}:${pad(local.getMinutes())}:${pad(local.getSeconds())}${localOffset(local)}`;
}

/** The plain date shown in a date input for a stored ISO filter value. */
export const isoToDate = (iso: string | undefined) => (iso ? iso.slice(0, 10) : "");

/** API date-times are UTC ISO strings; show them in local time. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "";
  return formatDistanceToNow(new Date(iso), { addSuffix: true });
}
