import { describe, expect, it } from "vitest";

import { buildQueryString } from "~/lib/api/query";
import { dateToOffsetIso, localOffset } from "~/lib/dates";

import { filtersToSearch, parseFilters, toCountsQuery, toListQuery } from "./filters";

describe("dates", () => {
  it("builds full date-times with the local offset (R7)", () => {
    const start = dateToOffsetIso("2026-12-01");
    const end = dateToOffsetIso("2026-12-01", true);
    expect(start).toBe(`2026-12-01T00:00:00${localOffset(new Date(2026, 11, 1))}`);
    expect(end).toBe(`2026-12-01T23:59:59${localOffset(new Date(2026, 11, 1, 23, 59, 59))}`);
    expect(start).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
  });
});

describe("filters", () => {
  it("omits empty filters (R6)", () => {
    expect(buildQueryString(toListQuery({ view: "mine" }))).toBe("?view=mine&limit=20");
  });

  it("counts take the same filters as the list, minus status, page and limit", () => {
    const f = { view: "team" as const, status: "in_queue", priority: "high,urgent", teamId: "4", page: 3, from: "2026-12-01" };
    const list = toListQuery(f);
    const counts = toCountsQuery(f);
    expect(counts).not.toHaveProperty("status");
    expect(counts).not.toHaveProperty("page");
    expect(counts).not.toHaveProperty("limit");
    expect(list).toMatchObject({ ...counts, status: "in_queue", page: 3 });
  });

  it("does not send page 1", () => {
    expect(toListQuery({ view: "mine", page: 1 })).toHaveProperty("page", undefined);
  });

  it("round-trips through the URL and drops unknown statuses", () => {
    const f = parseFilters("assigned", new URLSearchParams("status=in_progress&priority=high&page=2&from=2026-12-01"));
    expect(f).toEqual({ view: "assigned", status: "in_progress", priority: "high", page: 2, from: "2026-12-01" });
    expect(filtersToSearch({ status: "in_progress", priority: "high", page: 2, from: "2026-12-01" })).toBe(
      "?status=in_progress&priority=high&from=2026-12-01&page=2".replace("&from=2026-12-01&page=2", "&page=2&from=2026-12-01"),
    );
    expect(parseFilters("mine", new URLSearchParams("status=bogus&page=-4")).status).toBeUndefined();
    expect(parseFilters("mine", new URLSearchParams("page=abc")).page).toBeUndefined();
  });
});
