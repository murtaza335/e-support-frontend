import { z } from "zod";

import { request } from "~/lib/api/client";

import { notificationSchema } from "./events";

const listSchema = z.object({
  items: z.array(notificationSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
});

export const NOTIFICATION_PAGE_SIZE = 20;

export const fetchNotifications = (opts: { unreadOnly: boolean; page: number }) =>
  request("/notifications", {
    query: { unread: opts.unreadOnly ? "true" : undefined, page: opts.page > 1 ? opts.page : undefined, limit: NOTIFICATION_PAGE_SIZE },
    schema: listSchema,
  });

export const markRead = (id: number) =>
  request(`/notifications/${id}/read`, { method: "POST", schema: z.object({ id: z.number().optional(), readAt: z.string().nullable().optional() }).passthrough() });

export const markAllRead = () => request("/notifications/read-all", { method: "POST", schema: z.object({ updated: z.number() }) });
