"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { Skeleton } from "~/components/ui";

import { usePermissions } from "./hooks";

/** Display-only page guard: the API makes the real decision. Reads the same menu as the sidebar. */
export function RequireMenu({ menuId, children }: { menuId: string; children: ReactNode }) {
  const { menu, isLoading, submittableLoading } = usePermissions();
  if (isLoading || (menuId === "new" && submittableLoading)) return <Skeleton className="h-8 w-48" />;
  if (!menu.some((m) => m.id === menuId)) {
    return (
      <div role="alert" className="mx-auto max-w-md space-y-2 py-16 text-center">
        <h1 className="text-lg font-semibold text-gray-900">You don&apos;t have access to this page</h1>
        <p className="text-sm text-gray-500">If you think you should, ask an administrator to check your access.</p>
        <Link href="/" className="text-sm text-blue-600 hover:underline">
          Go to your home page
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}
