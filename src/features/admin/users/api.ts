import { z } from "zod";

import { request } from "~/lib/api/client";

export const grantSchema = z.object({
  assignmentId: z.number(),
  role: z.object({ id: z.number(), name: z.string() }),
  deptKey: z.number(),
  teamId: z.number().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
});

export const userSchema = z
  .object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.string().nullable(),
    phone: z.string(),
    officeNumber: z.string().nullable().optional(),
    directorate: z.string().nullable().optional(),
    designation: z.string().nullable().optional(),
    locationId: z.number().nullable().optional(),
    deactivated: z.boolean().optional(),
    grants: z.array(grantSchema).optional(),
  })
  .passthrough();
export type AdminUser = z.infer<typeof userSchema>;

const listSchema = z.object({ items: z.array(userSchema), total: z.number(), page: z.number(), limit: z.number() });

export const USERS_PAGE_SIZE = 20;
export const userKeys = { all: ["admin", "users"] as const, list: (q: string, page: number) => ["admin", "users", "list", q, page] as const };

export const fetchUsers = (q: string, page: number) =>
  request("/users", { query: { q: q || undefined, page: page > 1 ? page : undefined, limit: USERS_PAGE_SIZE }, schema: listSchema });

export interface NewUserBody {
  firstName: string;
  lastName: string;
  phone: string;
  login: boolean;
  email?: string;
  officeNumber?: string;
  directorate?: string;
  designation?: string;
  locationId?: number;
  initialGrant?: { roleId: number; teamId?: number | null; expiresAt?: string | null };
}

/** `temporaryPassword` is present only when `login` is true and is never available again. */
const createdSchema = z.object({ user: userSchema, temporaryPassword: z.string().optional() });
export type CreatedUser = z.infer<typeof createdSchema>;

export const createUser = (body: NewUserBody) => request("/users", { method: "POST", body, schema: createdSchema });
export const deactivateUser = (id: string) => request(`/users/${id}/deactivate`, { method: "POST" });
export const reactivateUser = (id: string) => request(`/users/${id}/reactivate`, { method: "POST" });
/** The body must be empty: the API answers 400 to any key. */
export const resetPassword = (id: string) => request(`/users/${id}/reset-password`, { method: "POST", schema: createdSchema });

export type AvailabilityValue = "active" | "busy" | "inactive" | null;
export const setUserAvailability = (id: string, availability: AvailabilityValue) =>
  request(`/users/${id}/availability`, { method: "PUT", body: { availability } });

const roleSchema = z.object({
  id: z.number(),
  departmentId: z.number().nullable().optional(),
  name: z.string(),
  description: z.string().nullable().optional(),
  privileges: z.array(z.string()).default([]),
  holderCount: z.number().optional(),
});
export type AdminRole = z.infer<typeof roleSchema>;

/** Without a department: the global roles, which needs a global grant. */
export const fetchRoles = (departmentId?: number) => request("/roles", { query: { departmentId }, schema: z.array(roleSchema) });
