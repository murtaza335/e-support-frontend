"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { io } from "socket.io-client";

import { sessionGuard } from "~/features/auth/session-guard";
import { env } from "~/env.js";
import { queryKeys } from "~/lib/api/query-keys";

import { notificationBus, notificationSchema } from "./events";
import { refreshForNotification } from "./refresh";

/**
 * Connects while mounted, for one signed-in user. No token travels on the socket: the server
 * puts us in the user's room after `registerUser` (guide 5.7).
 */
export function SocketProvider({ userId, children }: { userId: string; children: React.ReactNode }) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = io(env.NEXT_PUBLIC_V2_SOCKET_URL, { path: env.NEXT_PUBLIC_V2_SOCKET_PATH });
    let connectedBefore = false;

    const refetchEverythingMissed = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount });
      void queryClient.invalidateQueries({ queryKey: queryKeys.complaints.all });
    };

    // Again on every reconnect: the server forgets the room when the connection drops.
    socket.on("connect", () => {
      socket.emit("registerUser", userId);
      if (connectedBefore) {
        // Events may have been missed while we were offline.
        refetchEverythingMissed();
        void queryClient.invalidateQueries({ queryKey: queryKeys.metadata });
      }
      connectedBefore = true;
    });

    socket.on("NOTIFICATION", (raw: unknown) => {
      const parsed = notificationSchema.safeParse(raw);
      if (!parsed.success) return;
      refreshForNotification(queryClient, parsed.data);
      notificationBus.publish(parsed.data);
    });

    socket.on("PERMISSIONS_CHANGED", () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.metadata });
      void queryClient.invalidateQueries({ queryKey: queryKeys.submittable });
    });

    socket.on("SESSION_REVOKED", (payload: { activeSessionId?: string | number | null } | undefined) => {
      const id = payload?.activeSessionId;
      sessionGuard.handleRevoked(id === null || id === undefined ? null : String(id));
    });

    // Disconnect on logout: unmounting the provider is what logout does.
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [queryClient, userId]);

  return <>{children}</>;
}
