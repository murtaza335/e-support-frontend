import { dateToOffsetIso } from "~/lib/dates";
import type { QueryParams } from "~/lib/api/query";

import { COMPLAINT_STATUSES, type ComplaintView } from "./types";

/** Filter state as kept in the URL: plain values, no empties. */
export interface ComplaintFilters {
  view: ComplaintView;
  /** One status, as shown to the caller. Applies to the list only, never to the counts. */
  status?: string;
  /** Comma-separated priorities. */
  priority?: string;
  teamId?: string;
  nodeId?: string;
  /** Plain dates (YYYY-MM-DD), converted to offset date-times when sent (R7). */
  from?: string;
  to?: string;
  page?: number;
}

export const PAGE_SIZE = 20;

/** Parameters common to the list and the counts, so the tab numbers always match the list. */
function sharedQuery(f: ComplaintFilters): QueryParams {
  return {
    view: f.view,
    priority: f.priority,
    teamId: f.teamId,
    nodeId: f.nodeId,
    createdFrom: f.from ? dateToOffsetIso(f.from) : undefined,
    createdTo: f.to ? dateToOffsetIso(f.to, true) : undefined,
  };
}

export const toListQuery = (f: ComplaintFilters): QueryParams => ({
  ...sharedQuery(f),
  status: f.status,
  page: f.page && f.page > 1 ? f.page : undefined,
  limit: PAGE_SIZE,
});

/** The counts endpoint takes no status, page or limit and answers 400 to unknown parameters (R6). */
export const toCountsQuery = (f: ComplaintFilters): QueryParams => sharedQuery(f);

/** Read filters from a URL query string. Unknown values are dropped. */
export function parseFilters(view: ComplaintView, params: URLSearchParams): ComplaintFilters {
  // A blank value means "no filter".
  const get = (key: string): string | undefined => {
    const v = params.get(key);
    return v === null || v === "" ? undefined : v;
  };
  const status = get("status");
  const page = Number(params.get("page") ?? 1);
  return {
    view,
    status: status !== undefined && (COMPLAINT_STATUSES as readonly string[]).includes(status) ? status : undefined,
    priority: get("priority"),
    teamId: get("teamId"),
    nodeId: get("nodeId"),
    from: get("from"),
    to: get("to"),
    page: Number.isInteger(page) && page > 1 ? page : undefined,
  };
}

/** Filters to a URL query string (without the view, which is the path). */
export function filtersToSearch(f: Omit<ComplaintFilters, "view">): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const hasActiveFilters = (f: ComplaintFilters) =>
  !!(f.status ?? f.priority ?? f.teamId ?? f.nodeId ?? f.from ?? f.to);
