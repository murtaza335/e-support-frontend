"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import { queryKeys } from "~/lib/api/query-keys";

import { fetchMetadata, fetchSubmittable } from "./api";
import { holds } from "./can";
import type { PrivilegeKey } from "./keys";
import { visibleMenu } from "./menu";
import type { TeamRef } from "./types";

/** Metadata is refetched on PERMISSIONS_CHANGED (task 1.8), so it is never stale by time alone. */
export const useMetadata = () =>
  useQuery({ queryKey: queryKeys.metadata, queryFn: fetchMetadata, staleTime: Infinity, retry: false });

export const useSubmittable = () =>
  useQuery({ queryKey: queryKeys.submittable, queryFn: fetchSubmittable, staleTime: 60_000 });

export function usePermissions() {
  const metadata = useMetadata();
  const submittable = useSubmittable();
  const map = metadata.data?.permissions;

  const can = useCallback((key: PrivilegeKey, team?: TeamRef) => holds(map, key, team), [map]);
  const hasSubmittable = (submittable.data?.length ?? 0) > 0;
  const menu = useMemo(() => visibleMenu({ map, hasSubmittable }), [map, hasSubmittable]);

  return {
    can,
    map,
    menu,
    hasSubmittable,
    user: metadata.data?.user,
    isLoading: metadata.isLoading,
    submittableLoading: submittable.isLoading,
  };
}
