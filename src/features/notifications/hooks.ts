"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { request } from "~/lib/api/client";
import { queryKeys } from "~/lib/api/query-keys";

const unreadSchema = z.object({ count: z.number() });

export const fetchUnreadCount = () => request("/notifications/unread-count", { schema: unreadSchema });

export const useUnreadCount = () =>
  useQuery({ queryKey: queryKeys.unreadCount, queryFn: fetchUnreadCount, select: (d) => d.count });
