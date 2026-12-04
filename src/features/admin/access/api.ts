import { z } from "zod";

import { request } from "~/lib/api/client";

export { fetchRoles, type AdminRole } from "../users/api";

export const accessKeys = {
  roles: (departmentId: number | null) => ["admin", "roles", departmentId ?? "global"] as const,
  rolesAll: ["admin", "roles"] as const,
  copySources: ["admin", "roles", "copy-sources"] as const,
  grants: (f: GrantFilters) => ["admin", "grants", f] as const,
  grantsAll: ["admin", "grants"] as const,
};

/** Keys that exist only at global scope. A department role may not hold them (guide 5.6). */
export const GLOBAL_ONLY_KEYS: readonly string[] = ["department.manage"];

export interface RoleBody {
  name?: string;
  description?: string;
  privileges?: string[];
}

const anySchema = z.unknown();

export const createRole = (body: { departmentId: number | null; name: string; description?: string; privileges: string[] }) =>
  request("/roles", { method: "POST", body, schema: anySchema });

/** `preview` returns the edit plan without writing anything. */
export const updateRole = (id: number, body: RoleBody, preview = false) =>
  request(`/roles/${id}`, { method: "PATCH", body, query: preview ? { preview: "true" } : undefined, schema: anySchema });

const copySourceSchema = z.object({
  id: z.number(),
  name: z.string(),
  departmentId: z.number().nullable(),
  departmentName: z.string().nullable(),
  privileges: z.array(z.string()).default([]),
});
export type CopySource = z.infer<typeof copySourceSchema>;
export const fetchCopySources = () => request("/roles/copy-sources", { schema: z.array(copySourceSchema) });
export const copyRole = (id: number, body: { departmentId: number | null; name: string }) =>
  request(`/roles/${id}/copy`, { method: "POST", body, schema: anySchema });

// Grants (role assignments)

export interface GrantFilters {
  departmentId?: number;
  teamId?: number;
  userId?: string;
  includeRevoked?: boolean;
  page: number;
}
export const GRANTS_PAGE_SIZE = 20;

export const assignmentSchema = z.object({
  id: z.number(),
  user: z.object({ id: z.string(), firstName: z.string(), lastName: z.string(), email: z.string().nullable() }),
  role: z.object({ id: z.number(), name: z.string() }),
  deptKey: z.number(),
  teamId: z.number().nullable().optional(),
  grantedAt: z.string().optional(),
  expiresAt: z.string().nullable().optional(),
  revokedAt: z.string().nullable().optional(),
  exclusions: z.array(z.string()),
});
export type Assignment = z.infer<typeof assignmentSchema>;

const assignmentsSchema = z.object({ items: z.array(assignmentSchema), total: z.number(), page: z.number(), limit: z.number() });

export const fetchGrants = (f: GrantFilters) =>
  request("/role-assignments", {
    query: {
      departmentId: f.departmentId,
      teamId: f.teamId,
      userId: f.userId,
      includeRevoked: f.includeRevoked ? "true" : undefined,
      page: f.page > 1 ? f.page : undefined,
      limit: GRANTS_PAGE_SIZE,
    },
    schema: assignmentsSchema,
  });

export interface GrantBody {
  userId: string;
  roleId: number;
  teamId?: number | null;
  /** ISO date-time with an offset, in the future (R7). */
  expiresAt?: string | null;
  exclusions?: string[];
}
export const grantRole = (body: GrantBody) => request("/role-assignments", { method: "POST", body, schema: anySchema });
export const revokeGrant = (id: number, preview = false) =>
  request(`/role-assignments/${id}`, { method: "DELETE", query: preview ? { preview: "true" } : undefined });
export const addExclusion = (id: number, privilegeKey: string, preview = false) =>
  request(`/role-assignments/${id}/exclusions`, { method: "POST", body: { privilegeKey }, query: preview ? { preview: "true" } : undefined });
export const removeExclusion = (id: number, key: string) => request(`/role-assignments/${id}/exclusions/${encodeURIComponent(key)}`, { method: "DELETE" });

const lookupSchema = z.object({ id: z.string(), firstName: z.string(), lastName: z.string(), email: z.string().nullable(), deactivated: z.boolean().optional() });
export type LookedUp = z.infer<typeof lookupSchema>;
/** Exact email only; a 404 means nobody matches. */
export const lookupUser = (email: string) => request("/users/lookup", { query: { email }, schema: lookupSchema });
