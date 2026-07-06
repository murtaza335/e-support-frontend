"use client";

import { useEffect, useState, useMemo } from "react";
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

  // Pagination states matching other pages
  const [page, setPage] = useState(1);
  const limit = 30;

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedPriority, setSelectedPriority] = useState("all");

  const query = api.adminDash.getAllComplaintsAdmin.useQuery(
    { page, limit },
    {
      placeholderData: keepPreviousData,
      enabled: isLoaded && !!metadata && isAdmin,
    }
  );



  useEffect(() => {
    if (isLoaded && !metadata) router.push("/signin");
  }, [isLoaded, metadata, router]);

  // Scroll to top smoothly whenever the page changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  // Extract pagination metadata and actual response complaints array
  const complaints = query.data?.data?.complaints ?? [];
  const pagination = query.data?.data?.pagination;
  const totalPages = pagination ? Math.ceil(pagination.total / pagination.limit) : 1;

  // Drop this right before your component's return block
  const paginationRange = useMemo(() => {
    if (!pagination) return [];

    const siblings = 1; // Number of pages to show around current active page
    const range: (number | string)[] = [];

    // Always include the first page
    range.push(1);

    const start = Math.max(2, page - siblings);
    const end = Math.min(totalPages - 1, page + siblings);

    if (start > 2) {
      range.push("left-ellipsis");
    }

    for (let i = start; i <= end; i++) {
      range.push(i);
    }

    if (end < totalPages - 1) {
      range.push("right-ellipsis");
    }

    if (totalPages > 1) {
      range.push(totalPages);
    }

    return range;
  }, [pagination, page, totalPages]);


  const filteredRows = useMemo(() => {
    return complaints.filter((row) => {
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
  }, [complaints, selectedStatus, selectedPriority, searchTerm]);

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
        {/* <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 sm:py-6">
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">All Tickets</h1>
            <p className="mt-1 text-sm text-gray-600 sm:mt-2 sm:text-base">
              Manage and view all support tickets
            </p>
          </div>
        </div> */}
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

  const isInitialLoad = query.isLoading && complaints.length === 0;




  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Page Header ── */}
      <div className="border-b border-gray-200 bg-white">
        {/* <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 sm:py-6">
          <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">All Tickets</h1>
              <p className="mt-1 text-sm text-gray-600 sm:mt-2 sm:text-base">
                Manage and view all support tickets
              </p>
            </div>
          </div>
        </div> */}
      </div>

      <div className="mx-auto max-w-auto px-4 py-4 sm:px-6 lg:px-8 sm:py-6">
        {/* ── Table ── */}
        {/* Changed: Removed overflow-hidden, rounded-lg, and sm:rounded-xl. Added w-full */}
        <div className="w-full border border-gray-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px]">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 sm:px-6 sm:py-4">
                    ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 sm:px-6 sm:py-4">
                    Reporter
                  </th>
                  {/* added the col for locaiton from where the ticket was reported */}
                  {/* <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600 sm:px-6 sm:py-4">
                    Location
                  </th> */}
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

                      {/* Location */}
                      {/* <td className="px-4 py-3.5 sm:px-6 sm:py-4">
                        <span className="inline-flex items-center rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-600">
                          {row.device ?? "N/A"}
                        </span>
                      </td> */}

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

          {/* ── Explicit Pagination Bar ── */}
          {pagination && totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-4 sm:px-6">
              <div className="flex flex-1 justify-between sm:hidden">
                {/* Changed: Removed rounded-md */}
                <button
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page === 1}
                  className="relative inline-flex items-center border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Previous
                </button>
                {/* Changed: Removed rounded-md */}
                <button
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  disabled={!pagination.hasMore}
                  className="relative ml-3 inline-flex items-center border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
              <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Showing page <span className="font-medium">{pagination.page}</span> of{" "}
                    <span className="font-medium">{totalPages}</span> (<span className="font-medium">{pagination.total}</span> total tickets)
                  </p>
                </div>
                <div>
                  {/* Changed: Removed rounded-md */}
                  <nav className="isolate inline-flex -space-x-px shadow-sm" aria-label="Pagination">
                    {/* Changed: Removed rounded-l-md */}
                    <button
                      onClick={() => setPage((p) => Math.max(p - 1, 1))}
                      disabled={page === 1}
                      className="relative inline-flex items-center px-3 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                    >
                      <span className="sr-only">Previous</span>
                      &larr;
                    </button>

                    {paginationRange.map((item) => {
                      if (typeof item === 'string') {
                        return (
                          <span
                            key={item}
                            className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-500 ring-1 ring-inset ring-gray-300 bg-gray-50 select-none"
                          >
                            ...
                          </span>
                        );
                      }

                      return (
                        <button
                          key={item}
                          onClick={() => setPage(item)}
                          className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold focus:z-20 focus:outline-offset-0 ${page === item
                            ? "z-10 bg-blue-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                            : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
                            }`}
                        >
                          {item}
                        </button>
                      );
                    })}

                    {/* Changed: Removed rounded-r-md */}
                    <button
                      onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                      disabled={!pagination.hasMore}
                      className="relative inline-flex items-center px-3 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                    >
                      <span className="sr-only">Next</span>
                      &rarr;
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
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