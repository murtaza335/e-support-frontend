"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { queryKeys } from "~/lib/api/query-keys";

import { fetchComplaint, fetchComplaintCounts, fetchComplaintList } from "./api";
import { toCountsQuery, toListQuery, type ComplaintFilters } from "./filters";

export function useComplaintList(filters: ComplaintFilters) {
  const query = toListQuery(filters);
  return useQuery({
    queryKey: queryKeys.complaints.list(query),
    queryFn: () => fetchComplaintList(query),
    placeholderData: keepPreviousData,
  });
}

export function useComplaintCounts(filters: ComplaintFilters) {
  const query = toCountsQuery(filters);
  return useQuery({
    queryKey: queryKeys.complaints.counts(query),
    queryFn: () => fetchComplaintCounts(query),
    placeholderData: keepPreviousData,
  });
}

export function useComplaint(id: number | string) {
  return useQuery({
    queryKey: queryKeys.complaints.detail(id),
    queryFn: () => fetchComplaint(id),
    // Any change by someone else is detected by the version on the next action (R3), so no polling.
    staleTime: 0,
  });
}
