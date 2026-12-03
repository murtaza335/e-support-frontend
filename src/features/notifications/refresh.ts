import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "~/lib/api/query-keys";

import type { AppNotification } from "./events";

/** Every complaint notification type the backend sends (guide 5.7). */
export const COMPLAINT_NOTIFICATION_TYPES = [
  "complaint.created",
  "complaint.assigned",
  "complaint.worker_changed",
  "complaint.released",
  "complaint.forwarded",
  "complaint.activated",
  "complaint.rejected",
  "complaint.resolved",
  "complaint.closed",
  "complaint.reopened",
  "complaint.edited",
  "complaint.commented",
  "complaint.attachments_added",
  "complaint.rated",
  "complaint.deleted",
] as const;

/**
 * What a notification makes stale. All complaint types refresh the lists and counts (tabs and
 * team queue move); all but `deleted` also refresh the open complaint, which `deleted` has no id for.
 * Unknown future types still refresh the count and lists, never the page (R-safe default).
 */
export function refreshForNotification(queryClient: QueryClient, n: Pick<AppNotification, "type" | "complaintId">) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount });
  void queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
  if (!n.type.startsWith("complaint.")) return;
  void queryClient.invalidateQueries({ queryKey: ["complaints", "list"] });
  void queryClient.invalidateQueries({ queryKey: ["complaints", "counts"] });
  if (n.type !== "complaint.deleted" && n.complaintId !== null) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.complaints.detail(n.complaintId) });
  }
}
