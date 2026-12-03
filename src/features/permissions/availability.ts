"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { request } from "~/lib/api/client";
import { queryKeys } from "~/lib/api/query-keys";

import type { Availability } from "./types";

/** `null` clears the override and returns to the automatic value. Not a workflow action: no version (R3). */
export const putMyAvailability = (availability: Availability | null) =>
  request("/users/me/availability", { method: "PUT", body: { availability } });

export function useSetMyAvailability() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: putMyAvailability,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.metadata }),
  });
}
