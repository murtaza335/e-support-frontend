import { z } from "zod";

import { request } from "~/lib/api/client";

import type { Priority } from "~/features/complaints/types";

export const settingsSchema = z.object({
  resolutionWindowDays: z.number(),
  feedbackRequiredToClose: z.boolean(),
  allowedPriorities: z.array(z.string()),
  defaultPriority: z.string(),
  submission: z.object({ selfService: z.boolean(), onBehalf: z.boolean() }),
});
export type DepartmentSettings = z.infer<typeof settingsSchema>;

export const departmentSchema = z.object({
  id: z.number(),
  name: z.string(),
  triageTeamId: z.number().nullable().optional(),
  archivedAt: z.string().nullable().optional(),
  settings: settingsSchema.optional(),
});
export type Department = z.infer<typeof departmentSchema>;

const listSchema = z.object({ items: z.array(departmentSchema), total: z.number(), page: z.number(), limit: z.number() });

export const departmentKeys = {
  all: ["admin", "departments"] as const,
  list: () => ["admin", "departments", "list"] as const,
  one: (id: number) => ["admin", "departments", id] as const,
  teams: (id: number) => ["admin", "departments", id, "teams"] as const,
};

export const fetchDepartments = () => request("/departments", { query: { limit: 100 }, schema: listSchema });
export const fetchDepartment = (id: number) => request(`/departments/${id}`, { schema: departmentSchema });

export const createDepartment = (name: string) => request("/departments", { method: "POST", body: { name }, schema: departmentSchema });
export const renameDepartment = (id: number, name: string) => request(`/departments/${id}`, { method: "PATCH", body: { name }, schema: departmentSchema });

/** Full settings object: the endpoint replaces everything. */
export const saveSettings = (id: number, settings: DepartmentSettings) =>
  request(`/departments/${id}/settings`, { method: "PUT", body: settings, schema: departmentSchema });

export const setTriageTeam = (id: number, teamId: number | null) =>
  request(`/departments/${id}/triage-team`, { method: "PUT", body: { teamId } });

export const archiveDepartment = (id: number, preview = false) =>
  request(`/departments/${id}/archive`, { method: "POST", query: preview ? { preview: "true" } : undefined });

export const teamSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable().optional(),
  archivedAt: z.string().nullable().optional(),
});
export type Team = z.infer<typeof teamSchema>;

export const fetchTeams = (departmentId: number) => request(`/departments/${departmentId}/teams`, { schema: z.array(teamSchema) });
export const createTeam = (departmentId: number, body: { name: string; description?: string }) =>
  request(`/departments/${departmentId}/teams`, { method: "POST", body, schema: teamSchema });
export const updateTeam = (id: number, body: { name?: string; description?: string }) =>
  request(`/teams/${id}`, { method: "PATCH", body, schema: teamSchema });
export const archiveTeam = (id: number, preview = false) =>
  request(`/teams/${id}/archive`, { method: "POST", query: preview ? { preview: "true" } : undefined });

export const ALL_PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];
