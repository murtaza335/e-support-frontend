"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import Loader from "~/app/_components/Loader";
import { useUserStore } from "~/store/user-metadata-store";
import Unauthorized from "~/app/_components/unauthorized/unauthorized";
import { keepPreviousData } from "@tanstack/react-query";
import { priorityColorMap } from "~/lib/PriorityColorMap";
import { complaintStatusColorMap } from "~/lib/statusColorMap";
import {
  Ticket,
  AlertCircle,
  Clock,
  CheckCircle,
  Circle,
} from "lucide-react";

// ── Types ────────────────────────────────────────────────────────────────────

interface AssignedWorker {
  workerId: number | null;
  workerName: string | null;
}

interface ComplaintRow {
  id: number;
  title: string;
  employeeId: string;
  employeeName: string;
  categoryId: number;
  subCategoryId: number;
  issueOptionId?: number | null;
  customDescription?: string | null;
  device?: string | null;
  submissionPreference: string;
  assignedWorkers: AssignedWorker[];
  status: string;
  priority: string;
  teamId?: number | null;
  escalationLevel?: number | null;
  createdAt: string;
  categoryName?: string | null;
  subCategoryName?: string | null;
  issueOptionName?: string | null;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function humanLabel(s: string): string {
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function truncate(str: string, n = 52): string {
  return str.length > n ? str.slice(0, n) + "…" : str;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function avatarProps(name: string): {
  initials: string;
  bg: string;
  color: string;
} {
  const parts = name.trim().split(/\s+/);
  const initials = (
    parts.length >= 2
      ? (parts[0]![0] ?? "") + (parts[parts.length - 1]![0] ?? "")
      : (parts[0]?.slice(0, 2) ?? "?")
  ).toUpperCase();

  const palettes = [
    { bg: "#EEF2FF", color: "#4338CA" },
    { bg: "#F0FDF4", color: "#16A34A" },
    { bg: "#FFF7ED", color: "#C2410C" },
    { bg: "#FDF4FF", color: "#A21CAF" },
    { bg: "#ECFDF5", color: "#065F46" },
    { bg: "#EFF6FF", color: "#1D4ED8" },
    { bg: "#FEF3C7", color: "#92400E" },
    { bg: "#FCE7F3", color: "#9D174D" },
  ];

  let hash = 0;
  for (let i = 0; i < name.length; i++)
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const idx = Math.abs(hash) % palettes.length;
  return { initials, ...palettes[idx]! };
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Avatar({ name }: { name: string }) {
  const { initials, bg, color } = avatarProps(name);
  return (
    <div
      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold"
      style={{ backgroundColor: bg, color }}
    >
      {initials}
    </div>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const bg = priorityColorMap[priority.toLowerCase()] ?? priorityColorMap.default;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium text-white ${bg}`}
    >
      {humanLabel(priority)}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const bg = complaintStatusColorMap[status.toLowerCase()] ?? complaintStatusColorMap.default;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium text-white ${bg}`}
    >
      {humanLabel(status)}
    </span>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

// const StatsCardSkeleton = () => (
//   <div className="animate-pulse rounded-lg border border-gray-200 bg-white p-3 sm:p-4">
//     <div className="flex items-center justify-between">
//       <div className="flex-1">
//         <div className="mb-2 h-3 w-20 rounded bg-gray-200 sm:h-4 sm:w-24" />
//         <div className="h-6 w-12 rounded bg-gray-300 sm:h-8 sm:w-16" />
//       </div>
//       <div className="h-8 w-8 rounded-md bg-gray-200 sm:h-12 sm:w-12 sm:rounded-lg" />
//     </div>
//   </div>
// );

const TableRowSkeleton = ({ index }: { index: number }) => (
  <tr className="border-b border-gray-200">
    {[28, 160, 120, 200, 80, 90, 80].map((w, i) => (
      <td key={i} className="px-4 py-3.5 sm:px-6 sm:py-4">
        <div
          className="h-3 animate-pulse rounded-full bg-gray-200"
          style={{ width: w, animationDelay: `${index * 60 + i * 20}ms` }}
        />
        {i === 1 && (
          <div
            className="mt-1.5 h-2.5 animate-pulse rounded-full bg-gray-100"
            style={{ width: 80, animationDelay: `${index * 60 + i * 20 + 10}ms` }}
          />
        )}
      </td>
    ))}
  </tr>
);

// ── Main Component ────────────────────────────────────────────────────────────

export default function ViewTicketsAdmin() {
  const router = useRouter();
  const metadata = useUserStore((state) => state.metadata);
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isAdmin = useUserStore((state) => state.isAdmin());

  const [page, setPage] = useState(1);
  const [allRows, setAllRows] = useState<ComplaintRow[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState<number | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedPriority, setSelectedPriority] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const query = api.adminDash.getAllComplaintsAdmin.useQuery(
    { page },
    {
      placeholderData: keepPreviousData,
      enabled: isLoaded && !!metadata && isAdmin,
    }
  );

  useEffect(() => {
    if (isLoaded && !metadata) router.push("/signin");
  }, [isLoaded, metadata, router]);

  useEffect(() => {
    if (!query.data?.data) return;
    const { complaints, pagination } = query.data.data;
    setAllRows((prev) => (page === 1 ? complaints : [...prev, ...complaints]));
    setHasMore(pagination.hasMore);
    setTotal(pagination.total);
  }, [query.data, page]);

  const sentinelRef = useRef<HTMLDivElement>(null);

  const onIntersect = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (entry?.isIntersecting && hasMore && !query.isFetching) {
        setPage((p) => p + 1);
      }
    },
    [hasMore, query.isFetching]
  );

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(onIntersect, { threshold: 0.1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [onIntersect]);

  const filteredRows = useMemo(() => {
    return allRows.filter((row) => {
      const matchesStatus =
        selectedStatus === "all" ||
        row.status.toLowerCase() === selectedStatus;
      const matchesPriority =
        selectedPriority === "all" ||
        row.priority.toLowerCase() === selectedPriority;
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !q ||
        row.title.toLowerCase().includes(q) ||
        row.employeeName.toLowerCase().includes(q) ||
        row.employeeId.toLowerCase().includes(q) ||
        (row.categoryName ?? "").toLowerCase().includes(q);
      return matchesStatus && matchesPriority && matchesSearch;
    });
  }, [allRows, selectedStatus, selectedPriority, searchTerm]);

  const stats = useMemo(() => {
    const base = { open: 0, in_progress: 0, resolved: 0, closed: 0, pending: 0 };
    allRows.forEach((r) => {
      const k = r.status.toLowerCase() as keyof typeof base;
      if (k in base) base[k]++;
    });
    return base;
  }, [allRows]);

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3">
        <Loader />
        <p className="text-sm text-gray-500">Please wait, while we authorize you…</p>
      </div>
    );
  }

  if (!metadata) return null;
  if (!isAdmin) return <Unauthorized />;

  if (query.isError) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 sm:py-6">
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">All Tickets</h1>
            <p className="mt-1 text-sm text-gray-600 sm:mt-2 sm:text-base">
              Manage and view all support tickets
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="py-8 text-center sm:py-12">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 sm:h-20 sm:w-20">
              <AlertCircle className="h-8 w-8 text-red-600 sm:h-10 sm:w-10" />
            </div>
            <h3 className="mb-2 text-lg font-medium text-gray-900 sm:text-xl">
              Failed to load tickets
            </h3>
            <p className="mx-auto mb-6 max-w-md text-sm text-gray-600 sm:text-base">
              There was a problem fetching ticket data. Check your connection and try again.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white transition-colors hover:bg-blue-700 sm:px-6 sm:py-3 sm:text-base"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isInitialLoad = query.isLoading && allRows.length === 0;

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Page Header ── */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 sm:py-6">
          <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">All Tickets</h1>
              <p className="mt-1 text-sm text-gray-600 sm:mt-2 sm:text-base">
                Manage and view all support tickets
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 sm:py-6">

        {/* ── Stats Cards ── */}
        {/* <div className="mb-6 grid grid-cols-2 gap-3 sm:mb-8 sm:gap-6 lg:grid-cols-4">
          {isInitialLoad ? (
            <>
              <StatsCardSkeleton />
              <StatsCardSkeleton />
              <StatsCardSkeleton />
              <StatsCardSkeleton />
            </>
          ) : (
            <>
              <div className="rounded-lg border border-gray-200 bg-white p-3 sm:rounded-xl sm:p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600 sm:text-sm">Total</p>
                    <p className="text-lg font-bold text-gray-900 sm:text-2xl">
                      {total?.toLocaleString() ?? allRows.length}
                    </p>
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-50 sm:h-12 sm:w-12 sm:rounded-lg">
                    <Ticket className="h-4 w-4 text-slate-600 sm:h-6 sm:w-6" />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-gray-200 bg-white p-3 sm:rounded-xl sm:p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600 sm:text-sm">Open</p>
                    <p className="text-lg font-bold text-gray-900 sm:text-2xl">{stats.open}</p>
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-50 sm:h-12 sm:w-12 sm:rounded-lg">
                    <Circle className="h-4 w-4 text-blue-600 sm:h-6 sm:w-6" />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-gray-200 bg-white p-3 sm:rounded-xl sm:p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600 sm:text-sm">In Progress</p>
                    <p className="text-lg font-bold text-gray-900 sm:text-2xl">{stats.in_progress}</p>
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-violet-50 sm:h-12 sm:w-12 sm:rounded-lg">
                    <Clock className="h-4 w-4 text-violet-600 sm:h-6 sm:w-6" />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-gray-200 bg-white p-3 sm:rounded-xl sm:p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-600 sm:text-sm">Resolved</p>
                    <p className="text-lg font-bold text-gray-900 sm:text-2xl">{stats.resolved}</p>
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-50 sm:h-12 sm:w-12 sm:rounded-lg">
                    <CheckCircle className="h-4 w-4 text-emerald-600 sm:h-6 sm:w-6" />
                  </div>
                </div>
              </div>
            </>
          )}
        </div> */}

        {/* ── Table ── */}
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white sm:rounded-xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px]">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 sm:px-6 sm:py-4">
                    Ticket
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 sm:px-6 sm:py-4">
                    Employee
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 sm:px-6 sm:py-4">
                    Category
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 sm:px-6 sm:py-4">
                    Title
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 sm:px-6 sm:py-4">
                    Priority
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 sm:px-6 sm:py-4">
                    Status
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 sm:table-cell sm:px-6 sm:py-4">
                    Created
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200">
                {isInitialLoad
                  ? Array.from({ length: 10 }, (_, i) => (
                    <TableRowSkeleton key={i} index={i} />
                  ))
                  : filteredRows.map((row) => (
                    <tr
                      key={`${row.id}-${row.categoryName}`}
                      onClick={() => router.push(`/ticket/${row.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          router.push(`/ticket/${row.id}`);
                        }
                      }}
                      tabIndex={0}
                      role="link"
                      className="transition-colors hover:bg-gray-50 cursor-pointer focus:bg-gray-50 focus:outline-none"
                    >
                      {/* Ticket ID */}
                      <td className="px-4 py-3.5 sm:px-6 sm:py-4">
                        <span className="font-mono text-xs font-medium text-gray-400">
                          #{String(row.id).padStart(4, "0")}
                        </span>
                      </td>

                      {/* Employee */}
                      <td className="px-4 py-3.5 sm:px-6 sm:py-4">
                        <div className="flex items-center gap-2.5 sm:gap-3">
                          <Avatar name={row.employeeName} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-gray-900 sm:text-sm">
                              {row.employeeName}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3.5 sm:px-6 sm:py-4">
                        <span className="inline-flex items-center rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-600">
                          {row.categoryName ?? `#${row.categoryId}`}
                        </span>
                      </td>

                      {/* Title */}
                      <td className="px-4 py-3.5 text-xs text-gray-700 sm:px-6 sm:py-4 sm:text-sm">
                        {truncate(row.title)}
                      </td>

                      {/* Priority */}
                      <td className="px-4 py-3.5 sm:px-6 sm:py-4">
                        <PriorityBadge priority={row.priority} />
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5 sm:px-6 sm:py-4">
                        <StatusBadge status={row.status} />
                      </td>

                      {/* Created */}
                      <td className="hidden px-4 py-3.5 text-xs text-gray-500 sm:table-cell sm:px-6 sm:py-4">
                        {timeAgo(row.createdAt)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {/* ── Sentinel / Footer ── */}
          <div ref={sentinelRef} className="border-t border-gray-100 px-4 py-3 sm:px-6">
            {query.isFetching && allRows.length > 0 ? (
              <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                <span className="inline-block h-3 w-3 animate-spin rounded-full border border-gray-300 border-t-gray-600" />
                Loading more…
              </div>
            ) : !hasMore && allRows.length > 0 ? (
              <p className="text-center text-xs text-gray-300">
                All {total?.toLocaleString()} tickets loaded
              </p>
            ) : null}
          </div>
        </div>

        {/* ── Empty state ── */}
        {filteredRows.length === 0 && !isInitialLoad && (
          <div className="py-8 text-center sm:py-12">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 sm:h-20 sm:w-20">
              <Ticket className="h-8 w-8 text-gray-400 sm:h-10 sm:w-10" />
            </div>
            <h3 className="mb-2 text-base font-medium text-gray-900 sm:text-lg">
              No tickets found
            </h3>
            <p className="mx-auto max-w-md text-sm text-gray-500 sm:text-base">
              {searchTerm || selectedStatus !== "all" || selectedPriority !== "all"
                ? "Try adjusting your search or filter criteria."
                : "No tickets are available at the moment."}
            </p>
            {(searchTerm || selectedStatus !== "all" || selectedPriority !== "all") && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedStatus("all");
                  setSelectedPriority("all");
                }}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white transition-colors hover:bg-blue-700"
              >
                Clear Filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}