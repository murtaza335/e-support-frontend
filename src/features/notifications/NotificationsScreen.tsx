"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { Button, EmptyState, ErrorState, Pagination, Skeleton } from "~/components/ui";
import { isApiError } from "~/lib/api/errors";
import { queryKeys } from "~/lib/api/query-keys";
import { cn } from "~/lib/cn";
import { timeAgo } from "~/lib/dates";

import { NOTIFICATION_PAGE_SIZE, fetchNotifications, markAllRead, markRead } from "./api";
import type { AppNotification } from "./events";

export function NotificationsScreen() {
  const queryClient = useQueryClient();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);

  const list = useQuery({
    queryKey: [...queryKeys.notifications, { unreadOnly, page }],
    queryFn: () => fetchNotifications({ unreadOnly, page }),
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    void queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount });
  };
  const readOne = useMutation({ mutationFn: markRead, onSuccess: refresh });
  const readAll = useMutation({ mutationFn: markAllRead, onSuccess: refresh });

  const items = list.data?.items ?? [];
  const hasUnread = items.some((n) => !n.isRead) || unreadOnly;

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-gray-900">Notifications</h1>
        <Button variant="secondary" size="sm" loading={readAll.isPending} disabled={!hasUnread} onClick={() => readAll.mutate()}>
          Mark all as read
        </Button>
      </div>

      <div role="tablist" aria-label="Show" className="flex gap-1 border-b border-gray-200">
        {[
          { id: false, label: "All" },
          { id: true, label: "Unread" },
        ].map((t) => (
          <button
            key={String(t.id)}
            role="tab"
            aria-selected={unreadOnly === t.id}
            onClick={() => {
              setUnreadOnly(t.id);
              setPage(1);
            }}
            className={cn("-mb-px border-b-2 px-3 py-2 text-sm", unreadOnly === t.id ? "border-blue-600 font-medium text-blue-700" : "border-transparent text-gray-600")}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(readOne.isError || readAll.isError) && (
        <p role="alert" className="text-sm text-red-600">
          {[readOne.error, readAll.error].map((e) => (isApiError(e) ? e.message : null)).find(Boolean) ?? "That did not work. Try again."}
        </p>
      )}

      {list.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : list.isError ? (
        <ErrorState message={isApiError(list.error) ? list.error.message : undefined} onRetry={() => void list.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title={unreadOnly ? "You are all caught up" : "No notifications yet"} />
      ) : (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          {items.map((n) => (
            <Row key={n.id} n={n} onRead={() => !n.isRead && readOne.mutate(n.id)} />
          ))}
        </ul>
      )}

      {list.data && <Pagination page={page} limit={NOTIFICATION_PAGE_SIZE} total={list.data.total} onPageChange={setPage} />}
    </div>
  );
}

function Row({ n, onRead }: { n: AppNotification; onRead: () => void }) {
  const body = (
    <>
      <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.isRead ? "bg-transparent" : "bg-blue-600")} aria-hidden />
      <span className="min-w-0 flex-1">
        {/* The message is shown exactly as the API sent it. */}
        <span className={cn("block text-sm", n.isRead ? "text-gray-600" : "font-medium text-gray-900")}>{n.message}</span>
        <span className="block text-xs text-gray-500">{timeAgo(n.createdAt)}</span>
      </span>
    </>
  );
  return (
    <li className="flex items-start gap-3 p-3">
      {/* A deleted complaint has no id, so there is nothing to open. */}
      {n.complaintId !== null ? (
        <Link href={`/complaints/${n.complaintId}`} onClick={onRead} className="flex min-w-0 flex-1 items-start gap-3 hover:opacity-80">
          {body}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-3">{body}</div>
      )}
      {!n.isRead && (
        <Button variant="ghost" size="sm" onClick={onRead} aria-label="Mark as read">
          Mark read
        </Button>
      )}
    </li>
  );
}
