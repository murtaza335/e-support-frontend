import { z } from "zod";

import { PRIVILEGE_KEYS, type PrivilegeKey } from "./keys";

const scopeSchema = z.object({
  global: z.boolean(),
  departmentIds: z.array(z.number()),
  teamIds: z.array(z.number()),
});

export const permissionMapSchema = z.object({
  // A key that is absent is not held.
  privileges: z.record(z.string(), scopeSchema),
  computed: z.object({
    selfServiceDepartmentIds: z.array(z.number()),
    memberDepartmentIds: z.array(z.number()),
  }),
  departments: z.array(z.object({ id: z.number(), name: z.string() })),
  teams: z.array(z.object({ id: z.number(), name: z.string(), departmentId: z.number() })),
});

export const availabilitySchema = z.enum(["active", "busy", "inactive"]);

export const metadataUserSchema = z
  .object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.string().nullable(),
    phone: z.string(),
    picUrl: z.string().nullable(),
    officeNumber: z.string().nullable(),
    directorate: z.string().nullable(),
    designation: z.string().nullable(),
    locationId: z.number().nullable(),
    location: z.object({ id: z.number(), name: z.string() }).nullable(),
    availability: z.object({
      override: availabilitySchema.nullable(),
      effective: availabilitySchema,
    }),
  })
  .passthrough();

export const metadataSchema = z.object({
  user: metadataUserSchema,
  isCodeGenerated: z.boolean(),
  permissions: permissionMapSchema,
});

export type PermissionMap = z.infer<typeof permissionMapSchema>;
export type Metadata = z.infer<typeof metadataSchema>;
export type MetadataUser = z.infer<typeof metadataUserSchema>;
export type Availability = z.infer<typeof availabilitySchema>;
export interface TeamRef {
  id: number;
  departmentId: number;
}

export const isPrivilegeKey = (k: string): k is PrivilegeKey => (PRIVILEGE_KEYS as readonly string[]).includes(k);
