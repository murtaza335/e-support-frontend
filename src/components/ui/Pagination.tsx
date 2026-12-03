import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "~/lib/cn";

/** Page numbers to show: always first and last, a window around the current page, gaps as null. */
export function pageWindow(page: number, pages: number, span = 1): (number | null)[] {
  const keep = new Set<number>([1, pages]);
  for (let p = page - span; p <= page + span; p++) if (p >= 1 && p <= pages) keep.add(p);
  const sorted = [...keep].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1]! > 1) out.push(null);
    out.push(p);
  });
  return out;
}

export interface PaginationProps {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, limit, total, onPageChange }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;

  const btn =
    "flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30 disabled:opacity-40";

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1">
      <button type="button" aria-label="Previous page" className={cn(btn, "hover:bg-gray-100")} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pageWindow(page, pages).map((p, i) =>
        p === null ? (
          <span key={`gap-${i}`} className="px-1 text-gray-400" aria-hidden>…</span>
        ) : (
          <button
            key={p}
            type="button"
            aria-current={p === page ? "page" : undefined}
            className={cn(btn, p === page ? "bg-blue-600 text-white" : "hover:bg-gray-100 text-gray-700")}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" aria-label="Next page" className={cn(btn, "hover:bg-gray-100")} disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
