"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { hasStatus } from "~/lib/api/errors";
import { queryKeys } from "~/lib/api/query-keys";

/**
 * Runs a complaint action, then refetches (R3). A 409 means the complaint changed or the action
 * is no longer possible: refetch too, so the screen shows the new state. The caller's dialog stays
 * open, so typed text is kept and the API's message is shown.
 */
export function useComplaintMutation<TVars, TResult = unknown>(
  complaintId: number,
  fn: (vars: TVars) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.complaints.detail(complaintId) }),
      queryClient.invalidateQueries({ queryKey: ["complaints", "list"] }),
      queryClient.invalidateQueries({ queryKey: ["complaints", "counts"] }),
    ]);

  return useMutation({
    mutationFn: fn,
    onSuccess: refresh,
    onError: (e) => {
      if (hasStatus(e, 409)) void refresh();
    },
  });
}
