"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { ErrorState, Skeleton } from "~/components/ui";
import { endSession, signOut } from "~/features/auth/session-actions";
import { sessionGuard } from "~/features/auth/session-guard";
import { BackupCodesPrompt } from "~/features/account/BackupCodes";
import { NotificationToasts } from "~/features/notifications/NotificationToasts";
import { SocketProvider } from "~/features/notifications/SocketProvider";
import { useMetadata, usePermissions } from "~/features/permissions/hooks";
import { hasStatus } from "~/lib/api/errors";
import { setSessionExpiredHandler } from "~/lib/api/refresh";
import { queryKeys } from "~/lib/api/query-keys";

import { MobileBar } from "./MobileBar";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

function ShellSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="fixed inset-x-0 top-0 z-50 flex h-16 items-center border-b border-gray-200 bg-white px-6">
        <Skeleton className="h-6 w-32" />
      </div>
      <div className="px-6 pt-24 md:ml-56">
        <Skeleton className="mb-4 h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

/**
 * The signed-in frame. The browser loads the metadata (middleware cannot see the v2 cookies, design
 * section 5), so we show a skeleton until it answers.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const metadata = useMetadata();
  const { menu, can } = usePermissions();
  const [signingOut, setSigningOut] = useState(false);
  const ended = useRef(false);

  // One place decides how a session ends, whatever the cause. Several signals can report the same
  // end (failed refresh, a 401 on the metadata call, a socket event), so only the first counts.
  const finish = useCallback(
    (reason: "revoked" | "expired") => {
      if (ended.current) return;
      ended.current = true;
      endSession(queryClient, (p) => router.replace(p), reason);
    },
    [queryClient, router],
  );

  useEffect(() => {
    sessionGuard.configure({
      onSignedOut: () => finish("revoked"),
      // No stored session id: ask the server who we are instead of signing out. A 401 there refreshes or ends the session.
      onUnknownSession: () => void queryClient.invalidateQueries({ queryKey: queryKeys.metadata }),
    });
    setSessionExpiredHandler(() => finish("expired"));
    return () => {
      setSessionExpiredHandler(null);
    };
  }, [queryClient, finish]);

  // Not signed in at all: the metadata call answered 401 after its one refresh attempt.
  useEffect(() => {
    if (metadata.isError && hasStatus(metadata.error, 401)) finish("expired");
  }, [metadata.isError, metadata.error, finish]);

  if (metadata.isLoading || (metadata.isError && hasStatus(metadata.error, 401))) return <ShellSkeleton />;
  if (metadata.isError || !metadata.data) {
    return (
      <ErrorState
        message={metadata.error instanceof Error ? metadata.error.message : undefined}
        onRetry={() => void metadata.refetch()}
      />
    );
  }

  const { user, isCodeGenerated } = metadata.data;

  return (
    <SocketProvider userId={user.id}>
      <TopBar
        user={user}
        canSetAvailability={can("availability.set.own")}
        signingOut={signingOut}
        onSignOut={() => {
          setSigningOut(true);
          void signOut(queryClient, (p) => router.replace(p));
        }}
      />
      <Sidebar items={menu} />
      <main className="pb-20 pt-16 md:ml-56 md:pb-0">
        <div className="p-4 sm:p-6">
          <BackupCodesPrompt isCodeGenerated={isCodeGenerated} />
          {children}
        </div>
      </main>
      <MobileBar items={menu} />
      <NotificationToasts />
    </SocketProvider>
  );
}
