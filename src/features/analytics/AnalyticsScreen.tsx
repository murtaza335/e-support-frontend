"use client";

import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useState } from "react";

import { Button, EmptyState, ErrorState, Field, Select, Skeleton, Table, TBody, Td, Th, THead, Tr, inputClass } from "~/components/ui";
import { departmentKeys, fetchDepartments, fetchTeams } from "~/features/admin/departments/api";
import { PRIORITIES } from "~/features/complaints/types";
import { holdsGlobal } from "~/features/permissions/can";
import { usePermissions } from "~/features/permissions/hooks";
import { isApiError } from "~/lib/api/errors";
import { formatCount, formatDuration, formatRate, formatScore } from "~/lib/format";
import { PRIORITY_LABEL } from "~/lib/labels";

import {
  BREAKDOWNS,
  INTERVALS,
  fetchBreakdown,
  fetchSummary,
  fetchTrend,
  historicalSchema,
  keyLabel,
  workerFiguresSchema,
  type AnalyticsFilters,
  type BreakdownBy,
  type Interval,
} from "./api";
import { Refreshed, Stat } from "./Stat";

const TrendChart = dynamic(() => import("./TrendChart").then((m) => m.TrendChart), { ssr: false, loading: () => <Skeleton className="h-64 w-full" /> });

const BY_LABEL: Record<BreakdownBy, string> = { department: "Department", team: "Team", worker: "Worker", node: "Category", priority: "Priority", location: "Location" };

export function AnalyticsScreen() {
  const { map } = usePermissions();
  const isGlobal = holdsGlobal(map, "analytics.view.all");
  const [draft, setDraft] = useState<AnalyticsFilters>({});
  const [filters, setFilters] = useState<AnalyticsFilters>({});
  const [by, setBy] = useState<BreakdownBy>("team");
  const [interval, setInterval] = useState<Interval>("week");

  const departments = useQuery({ queryKey: departmentKeys.list(), queryFn: fetchDepartments });
  const deptId = draft.departmentId ? Number(draft.departmentId) : undefined;
  const teams = useQuery({ queryKey: departmentKeys.teams(deptId ?? 0), queryFn: () => fetchTeams(deptId!), enabled: deptId !== undefined, retry: false });

  const summary = useQuery({ queryKey: ["analytics", "summary", filters], queryFn: () => fetchSummary(filters) });
  const breakdown = useQuery({ queryKey: ["analytics", "breakdown", filters, by], queryFn: () => fetchBreakdown(filters, by) });
  const trend = useQuery({ queryKey: ["analytics", "trend", filters, interval], queryFn: () => fetchTrend(filters, interval) });

  const set = (k: keyof AnalyticsFilters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setDraft({ ...draft, [k]: e.target.value === "" ? undefined : e.target.value });
  const badRange = !!draft.from && !!draft.to && draft.from > draft.to;
  // Grouping by category needs one department; by department needs a global grant.
  const bys = BREAKDOWNS.filter((b) => (b !== "department" || isGlobal) && (b !== "node" || filters.departmentId !== undefined));

  const f = summary.data?.figures;
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold text-gray-900">Analytics</h1>

      <form
        className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (badRange) return;
          setFilters(draft);
          if (by === "node" && !draft.departmentId) setBy("team");
        }}
      >
        <Field label="From" className="w-40">
          <input type="date" className={inputClass} value={draft.from ?? ""} max={draft.to} onChange={set("from")} />
        </Field>
        <Field label="To" className="w-40" error={badRange ? "Must not be before From." : undefined}>
          <input type="date" className={inputClass} value={draft.to ?? ""} min={draft.from} onChange={set("to")} />
        </Field>
        <Field label="Department" className="w-44">
          <Select placeholder="All" value={draft.departmentId ?? ""} onChange={(e) => setDraft({ ...draft, departmentId: e.target.value || undefined, teamId: undefined })} options={(departments.data?.items ?? []).map((d) => ({ value: d.id, label: d.name }))} />
        </Field>
        <Field label="Team" className="w-44">
          <Select placeholder={deptId === undefined ? "Pick a department" : "All"} disabled={deptId === undefined} value={draft.teamId ?? ""} onChange={set("teamId")} options={(teams.data ?? []).map((t) => ({ value: t.id, label: t.name }))} />
        </Field>
        <Field label="Priority" className="w-36">
          <Select placeholder="Any" value={draft.priority ?? ""} onChange={set("priority")} options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))} />
        </Field>
        <Button type="submit" variant="secondary" disabled={badRange}>
          Apply
        </Button>
      </form>

      {summary.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : summary.isError ? (
        <ErrorState message={isApiError(summary.error) ? summary.error.message : undefined} onRetry={() => void summary.refetch()} />
      ) : (
        f && (
          <section aria-label="Summary" className="space-y-2">
            <p className="text-sm text-gray-600">
              {summary.data.range.from} to {summary.data.range.to}
            </p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Complaints filed" value={formatCount(f.inflow)} />
              <Stat label="Resolved" value={formatCount(f.resolutions.count)} />
              <Stat label="Time to resolve (median)" value={formatDuration(f.resolutions.total.median)} hint={`Average ${formatDuration(f.resolutions.total.avg)}`} />
              <Stat label="Work cycle (median)" value={formatDuration(f.resolutions.cycle.median)} hint={`Average ${formatDuration(f.resolutions.cycle.avg)}`} />
              <Stat label="Resolved first time" value={formatCount(f.resolutions.firstPass.count)} hint={`Median ${formatDuration(f.resolutions.firstPass.median)}`} />
              <Stat label="Reopen rate" value={formatRate(f.reopens.rate)} hint={`${f.reopens.reopened} reopened`} />
              <Stat label="Average rating" value={formatScore(f.ratings.average)} hint={`${f.ratings.count} ratings`} />
              <Stat label="Open now" value={formatCount(summary.data.current.open)} hint={`Oldest ${formatDuration(summary.data.current.openAge.oldest)}`} />
            </div>
            <Refreshed at={summary.data.refreshedAt} />
          </section>
        )
      )}

      <section aria-label="Trend" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-gray-900">Over time</h2>
          <Select value={interval} onChange={(e) => setInterval(e.target.value as Interval)} aria-label="Interval" options={INTERVALS.map((i) => ({ value: i, label: i === "day" ? "Daily" : i === "week" ? "Weekly" : "Monthly" }))} className="w-32" />
        </div>
        {trend.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : trend.isError ? (
          <ErrorState message={isApiError(trend.error) ? trend.error.message : undefined} onRetry={() => void trend.refetch()} />
        ) : trend.data.buckets.length === 0 ? (
          <EmptyState title="Nothing in this period" />
        ) : (
          <TrendChart buckets={trend.data.buckets} />
        )}
      </section>

      <section aria-label="Breakdown" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-gray-900">By group</h2>
          <Select value={by} onChange={(e) => setBy(e.target.value as BreakdownBy)} aria-label="Group by" options={bys.map((b) => ({ value: b, label: BY_LABEL[b] }))} className="w-40" />
        </div>
        {breakdown.isPending ? (
          <Skeleton className="h-32 w-full" />
        ) : breakdown.isError ? (
          <ErrorState message={isApiError(breakdown.error) ? breakdown.error.message : undefined} onRetry={() => void breakdown.refetch()} />
        ) : breakdown.data.items.length === 0 ? (
          <EmptyState title="Nothing to show for this grouping" />
        ) : by === "worker" ? (
          <Table caption="Breakdown by worker">
            <THead>
              <Tr>
                <Th>Worker</Th>
                <Th>Resolved</Th>
                <Th>Sent back</Th>
                <Th>Replaced</Th>
                <Th>Time to start</Th>
                <Th>Work time</Th>
                <Th>Reopen rate</Th>
                <Th>Rating</Th>
              </Tr>
            </THead>
            <TBody>
              {breakdown.data.items.map((i, n) => {
                const w = workerFiguresSchema.safeParse(i.figures);
                if (!w.success) return null;
                const x = w.data;
                return (
                  <Tr key={n}>
                    <Td>{keyLabel(i.key)}</Td>
                    <Td>{formatCount(x.resolutions)}</Td>
                    <Td>{formatCount(x.rejected)}</Td>
                    <Td>{formatCount(x.replaced)}</Td>
                    <Td>{formatDuration(x.timeToStart.median)}</Td>
                    <Td>{formatDuration(x.workTime.median)}</Td>
                    <Td>{formatRate(x.reopenRate)}</Td>
                    <Td>{formatScore(x.ratings.average)}</Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        ) : (
          <Table caption={`Breakdown by ${BY_LABEL[by].toLowerCase()}`}>
            <THead>
              <Tr>
                <Th>{BY_LABEL[by]}</Th>
                <Th>Filed</Th>
                <Th>Resolved</Th>
                <Th>Median to resolve</Th>
                <Th>Reopen rate</Th>
                <Th>Rating</Th>
              </Tr>
            </THead>
            <TBody>
              {breakdown.data.items.map((i, n) => {
                const h = historicalSchema.safeParse(i.figures);
                if (!h.success) return null;
                const x = h.data;
                return (
                  <Tr key={n}>
                    <Td>{keyLabel(i.key)}</Td>
                    <Td>{formatCount(x.inflow)}</Td>
                    <Td>{formatCount(x.resolutions.count)}</Td>
                    <Td>{formatDuration(x.resolutions.total.median)}</Td>
                    <Td>{formatRate(x.reopens.rate)}</Td>
                    <Td>{formatScore(x.ratings.average)}</Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        )}
        {breakdown.data && <Refreshed at={breakdown.data.refreshedAt} />}
      </section>
    </div>
  );
}
