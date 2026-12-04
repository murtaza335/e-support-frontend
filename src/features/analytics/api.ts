import { z } from "zod";

import { request } from "~/lib/api/client";

const nullableNum = z.number().nullable();
const avgMedian = z.object({ avg: nullableNum, median: nullableNum });

export const historicalSchema = z.object({
  inflow: z.number(),
  resolutions: z.object({
    count: z.number(),
    cycle: avgMedian,
    firstPass: z.object({ count: z.number(), avg: nullableNum, median: nullableNum }),
    total: z.object({ count: z.number(), avg: nullableNum, median: nullableNum }),
  }),
  reopens: z.object({ reopened: z.number(), rate: nullableNum, events: z.number() }),
  ratings: z.object({ count: z.number(), average: nullableNum, distribution: z.record(z.string(), z.number()).optional() }),
});
export type HistoricalFigures = z.infer<typeof historicalSchema>;

export const workerFiguresSchema = z.object({
  resolutions: z.number(),
  rejected: z.number(),
  replaced: z.number(),
  timeToStart: avgMedian,
  workTime: avgMedian,
  reopened: z.number(),
  reopenRate: nullableNum,
  ratings: z.object({ count: z.number(), average: nullableNum }),
});
export type WorkerFigures = z.infer<typeof workerFiguresSchema>;

const range = z.object({ from: z.string(), to: z.string() });
const refreshedAt = z.string().nullable().optional();

const summarySchema = z.object({
  refreshedAt,
  range,
  figures: historicalSchema,
  current: z.object({
    byStatus: z.record(z.string(), z.number()),
    open: z.number(),
    openAge: z.object({ avg: nullableNum, median: nullableNum, oldest: nullableNum }),
  }),
});

export const BREAKDOWNS = ["department", "team", "worker", "node", "priority", "location"] as const;
export type BreakdownBy = (typeof BREAKDOWNS)[number];

const breakdownSchema = z.object({
  refreshedAt,
  range,
  by: z.string(),
  parent: z.object({ id: z.number(), name: z.string() }).optional(),
  items: z.array(z.object({ key: z.unknown(), figures: z.unknown() })),
});

export const INTERVALS = ["day", "week", "month"] as const;
export type Interval = (typeof INTERVALS)[number];

const trendSchema = z.object({
  refreshedAt,
  range,
  interval: z.string(),
  buckets: z.array(
    z.object({ start: z.string(), created: z.number(), resolved: z.number(), reopened: z.number(), ratingAverage: nullableNum, resolutionMedian: nullableNum }),
  ),
});

const meSchema = z.object({
  refreshedAt,
  range,
  total: workerFiguresSchema,
  byTeam: z.array(z.object({ team: z.object({ id: z.number(), name: z.string(), archived: z.boolean().optional() }), figures: workerFiguresSchema })),
});

/** Only the filters the API documents. Dates are plain dates (R7). */
export interface AnalyticsFilters {
  from?: string;
  to?: string;
  departmentId?: string;
  teamId?: string;
  priority?: string;
}

const q = (f: AnalyticsFilters) => ({ from: f.from, to: f.to, departmentId: f.departmentId, teamId: f.teamId, priority: f.priority });

export const fetchSummary = (f: AnalyticsFilters) => request("/analytics/summary", { query: q(f), schema: summarySchema });
export const fetchBreakdown = (f: AnalyticsFilters, by: BreakdownBy) => request("/analytics/breakdown", { query: { ...q(f), by }, schema: breakdownSchema });
export const fetchTrend = (f: AnalyticsFilters, interval: Interval) => request("/analytics/trend", { query: { ...q(f), interval }, schema: trendSchema });
/** `from` and `to` only: the endpoint takes nothing else. */
export const fetchMine = (f: Pick<AnalyticsFilters, "from" | "to">) => request("/analytics/me", { query: { from: f.from, to: f.to }, schema: meSchema });

/** The label of a breakdown group, whatever shape its key has. */
export function keyLabel(key: unknown): string {
  if (key === null || key === undefined) return "—";
  if (typeof key === "string" || typeof key === "number") return String(key);
  const k = key as Record<string, unknown>;
  if (typeof k.name === "string") return k.name;
  if (typeof k.firstName === "string") return `${k.firstName} ${typeof k.lastName === "string" ? k.lastName : ""}`.trim();
  const first = Object.values(k).find((v) => typeof v === "string" || typeof v === "number");
  return first === undefined ? "—" : String(first);
}
