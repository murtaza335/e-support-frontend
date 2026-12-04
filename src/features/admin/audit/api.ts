import { z } from "zod";

import { request } from "~/lib/api/client";
import { dateToOffsetIso } from "~/lib/dates";

const personSchema = z.object({ id: z.string(), firstName: z.string(), lastName: z.string() });

export const auditItemSchema = z.object({
  id: z.number(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  department: z.object({ id: z.number(), name: z.string() }).nullable().optional(),
  actor: personSchema.nullable(),
  ipAddress: z.string().nullable().optional(),
  details: z.unknown().optional(),
  createdAt: z.string(),
});
export type AuditItem = z.infer<typeof auditItemSchema>;

const listSchema = z.object({ items: z.array(auditItemSchema), total: z.number(), page: z.number(), limit: z.number() });

export const AUDIT_PAGE_SIZE = 25;

export interface AuditFilters {
  departmentId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  /** Plain dates (YYYY-MM-DD); sent as offset date-times (R7). */
  from?: string;
  to?: string;
  page: number;
}

export const fetchAudit = (f: AuditFilters) =>
  request("/audit-logs", {
    query: {
      departmentId: f.departmentId,
      action: f.action,
      entityType: f.entityType,
      entityId: f.entityId,
      from: f.from ? dateToOffsetIso(f.from) : undefined,
      to: f.to ? dateToOffsetIso(f.to, true) : undefined,
      page: f.page > 1 ? f.page : undefined,
      limit: AUDIT_PAGE_SIZE,
    },
    schema: listSchema,
  });
