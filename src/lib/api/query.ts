export type QueryValue = string | number | boolean | null | undefined | (string | number)[];
export type QueryParams = Record<string, QueryValue>;

const isEmpty = (v: QueryValue) =>
  v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

/** Drop empty values so the server never sees undocumented or blank parameters (R6). */
export function cleanQuery(params?: QueryParams): Record<string, string> {
  const out: Record<string, string> = {};
  if (!params) return out;
  for (const [k, v] of Object.entries(params)) {
    if (isEmpty(v)) continue;
    out[k] = Array.isArray(v) ? v.join(",") : String(v);
  }
  return out;
}

export function buildQueryString(params?: QueryParams): string {
  const s = new URLSearchParams(cleanQuery(params)).toString();
  return s ? `?${s}` : "";
}
