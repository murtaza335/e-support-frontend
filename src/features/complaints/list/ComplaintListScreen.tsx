"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";

import { Button, EmptyState, ErrorState, Pagination, Skeleton, Tabs } from "~/components/ui";
import { usePermissions } from "~/features/permissions/hooks";
import { isApiError } from "~/lib/api/errors";
import { STATUS_LABEL } from "~/lib/labels";

import { PAGE_SIZE, filtersToSearch, parseFilters, type ComplaintFilters } from "../filters";
import { useComplaintCounts, useComplaintList } from "../hooks";
import { COMPLAINT_STATUSES, type ComplaintStatus, type ComplaintView } from "../types";
import { ComplaintCard } from "./ComplaintCard";
import { ComplaintFiltersBar } from "./ComplaintFiltersBar";
import { VIEW_CONFIG } from "./views";

export interface ComplaintListScreenProps {
  view: ComplaintView;
  /** Extra filter controls, used by the team queue. */
  extraFilters?: (filters: ComplaintFilters, onChange: (patch: Partial<ComplaintFilters>) => void) => React.ReactNode;
}

export function ComplaintListScreen({ view, extraFilters }: ComplaintListScreenProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { can, hasSubmittable } = usePermissions();
  const config = VIEW_CONFIG[view];

  const filters = useMemo(() => parseFilters(view, new URLSearchParams(params.toString())), [view, params]);
  const list = useComplaintList(filters);
  const counts = useComplaintCounts(filters);

  const update = (patch: Partial<ComplaintFilters>) => {
    // The view is the path, so it is not part of the query string.
    const merged: Partial<ComplaintFilters> = { ...filters, ...patch };
    delete merged.view;
    router.replace(`${pathname}${filtersToSearch(merged)}`);
  };
  const clear = () => router.replace(pathname);

  // Hide "Needs attention" without complaint.view.all: others are shown in_queue (guide section 4).
  const statuses = COMPLAINT_STATUSES.filter((s) => s !== "need_attention" || can("complaint.view.all"));
  const byStatus = counts.data?.byStatus ?? {};
  const tabs = [
    { id: "all", label: "All", count: counts.data?.total },
    ...statuses.map((s: ComplaintStatus) => ({ id: s, label: STATUS_LABEL[s], count: byStatus[s] })),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-gray-900">{config.title}</h1>
        {hasSubmittable && (
          <Link href="/complaints/new">
            <Button size="sm">+ File a complaint</Button>
          </Link>
        )}
      </div>

      <Tabs
        label="Complaint status"
        items={tabs}
        value={filters.status ?? "all"}
        onChange={(id) => update({ status: id === "all" ? undefined : id, page: undefined })}
      />

      <ComplaintFiltersBar filters={filters} onChange={update} onClear={clear} extra={extraFilters?.(filters, update)} />

      {list.isPending ? (
        <div className="space-y-2" aria-busy="true" aria-label="Loading complaints">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : list.isError ? (
        <ErrorState message={isApiError(list.error) ? list.error.message : undefined} onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState title={config.emptyTitle} description={config.emptyHint} />
      ) : (
        <>
          <ul className="space-y-2">
            {list.data.items.map((item) => (
              <ComplaintCard key={item.id} item={item} view={view} />
            ))}
          </ul>
          <Pagination
            page={list.data.page}
            limit={list.data.limit || PAGE_SIZE}
            total={list.data.total}
            onPageChange={(page) => update({ page })}
          />
        </>
      )}
    </div>
  );
}
