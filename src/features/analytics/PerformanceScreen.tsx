"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Badge, Button, EmptyState, ErrorState, Field, Skeleton, Table, TBody, Td, Th, THead, Tr, inputClass } from "~/components/ui";
import { isApiError } from "~/lib/api/errors";
import { formatCount, formatDuration, formatRate, formatScore } from "~/lib/format";

import { fetchMine, type WorkerFigures } from "./api";
import { Refreshed, Stat } from "./Stat";

export function PerformanceScreen() {
  const [draft, setDraft] = useState<{ from?: string; to?: string }>({});
  const [range, setRange] = useState<{ from?: string; to?: string }>({});
  const mine = useQuery({ queryKey: ["analytics", "me", range], queryFn: () => fetchMine(range) });
  const badRange = !!draft.from && !!draft.to && draft.from > draft.to;

  const t = mine.data?.total;
  return (
    <div className="max-w-4xl space-y-5">
      <h1 className="text-xl font-semibold text-gray-900">My performance</h1>

      <form
        className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!badRange) setRange(draft);
        }}
      >
        <Field label="From" className="w-40">
          <input type="date" className={inputClass} value={draft.from ?? ""} max={draft.to} onChange={(e) => setDraft({ ...draft, from: e.target.value || undefined })} />
        </Field>
        <Field label="To" className="w-40" error={badRange ? "Must not be before From." : undefined}>
          <input type="date" className={inputClass} value={draft.to ?? ""} min={draft.from} onChange={(e) => setDraft({ ...draft, to: e.target.value || undefined })} />
        </Field>
        <Button type="submit" variant="secondary" disabled={badRange}>
          Apply
        </Button>
      </form>

      {mine.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : mine.isError ? (
        <ErrorState message={isApiError(mine.error) ? mine.error.message : undefined} onRetry={() => void mine.refetch()} />
      ) : (
        t && (
          <>
            <p className="text-sm text-gray-600">
              {mine.data.range.from} to {mine.data.range.to}
            </p>
            <FiguresGrid f={t} />
            <Refreshed at={mine.data.refreshedAt} />

            <h2 className="text-base font-semibold text-gray-900">By team</h2>
            {mine.data.byTeam.length === 0 ? (
              <EmptyState title="No work in this period" />
            ) : (
              <Table caption="Performance by team">
                <THead>
                  <Tr>
                    <Th>Team</Th>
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
                  {mine.data.byTeam.map((r) => (
                    <Tr key={r.team.id}>
                      <Td>
                        {r.team.name} {r.team.archived && <Badge tone="gray">Archived</Badge>}
                      </Td>
                      <Td>{formatCount(r.figures.resolutions)}</Td>
                      <Td>{formatCount(r.figures.rejected)}</Td>
                      <Td>{formatCount(r.figures.replaced)}</Td>
                      <Td>{formatDuration(r.figures.timeToStart.median)}</Td>
                      <Td>{formatDuration(r.figures.workTime.median)}</Td>
                      <Td>{formatRate(r.figures.reopenRate)}</Td>
                      <Td>{formatScore(r.figures.ratings.average)}</Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            )}
          </>
        )
      )}
    </div>
  );
}

function FiguresGrid({ f }: { f: WorkerFigures }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Stat label="Resolved" value={formatCount(f.resolutions)} />
      <Stat label="Sent back" value={formatCount(f.rejected)} />
      <Stat label="Replaced" value={formatCount(f.replaced)} />
      <Stat label="Reopened" value={formatCount(f.reopened)} hint={`Rate ${formatRate(f.reopenRate)}`} />
      <Stat label="Time to start (median)" value={formatDuration(f.timeToStart.median)} hint={`Average ${formatDuration(f.timeToStart.avg)}`} />
      <Stat label="Work time (median)" value={formatDuration(f.workTime.median)} hint={`Average ${formatDuration(f.workTime.avg)}`} />
      <Stat label="Average rating" value={formatScore(f.ratings.average)} hint={`${f.ratings.count} ratings`} />
    </div>
  );
}
