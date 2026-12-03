"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { request } from "~/lib/api/client";

const assignableSchema = z.object({
  items: z.array(
    z.object({
      userId: z.string(),
      firstName: z.string(),
      lastName: z.string(),
      availability: z.enum(["active", "busy", "inactive"]),
      assignedHere: z.boolean(),
    }),
  ),
});
export type AssignableWorker = z.infer<typeof assignableSchema>["items"][number];

/** The API's order is kept: active before busy (guide 5.4). */
export const useAssignableWorkers = (complaintId: number, enabled: boolean) =>
  useQuery({
    queryKey: ["complaints", "assignable-workers", complaintId],
    queryFn: () => request(`/complaints/${complaintId}/assignable-workers`, { schema: assignableSchema }),
    enabled,
    staleTime: 0,
  });

const teamsSchema = z.array(
  z.object({ id: z.number(), name: z.string(), description: z.string().nullable().optional(), archivedAt: z.string().nullable().optional() }),
);
export type TeamSummary = z.infer<typeof teamsSchema>[number];

export const useDepartmentTeams = (departmentId: number | undefined, enabled = true) =>
  useQuery({
    queryKey: ["departments", departmentId, "teams"],
    queryFn: () => request(`/departments/${departmentId}/teams`, { schema: teamsSchema }),
    enabled: enabled && departmentId !== undefined,
    staleTime: 30_000,
    retry: false,
  });

const departmentSchema = z
  .object({
    settings: z
      .object({
        allowedPriorities: z.array(z.string()).optional(),
        defaultPriority: z.string().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

/** Readable only with a grant in the department; a plain requester gets 404 (plan Q1). */
export const useDepartmentSettings = (departmentId: number | undefined, enabled = true) =>
  useQuery({
    queryKey: ["departments", departmentId, "settings"],
    queryFn: () => request(`/departments/${departmentId}`, { schema: departmentSchema }),
    enabled: enabled && departmentId !== undefined,
    staleTime: 60_000,
    retry: false,
  });
