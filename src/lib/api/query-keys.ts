import { cleanQuery, type QueryParams } from "./query";

/** One filter object feeds both lists and counts, so their keys always agree. */
export const queryKeys = {
  metadata: ["metadata"] as const,
  notifications: ["notifications", "list"] as const,
  unreadCount: ["notifications", "unread-count"] as const,
  submittable: ["departments", "submittable"] as const,
  complaints: {
    all: ["complaints"] as const,
    list: (filters: QueryParams) => ["complaints", "list", cleanQuery(filters)] as const,
    counts: (filters: QueryParams) => ["complaints", "counts", cleanQuery(filters)] as const,
    detail: (id: number | string) => ["complaints", "detail", String(id)] as const,
  },
};
