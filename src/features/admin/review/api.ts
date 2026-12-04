import { z } from "zod";

import { request } from "~/lib/api/client";
import { dateToOffsetIso } from "~/lib/dates";

const person = z.object({ id: z.string(), firstName: z.string(), lastName: z.string() });
const ref = z.object({ id: z.number(), name: z.string() });

export const reviewAssignmentSchema = z.object({
  id: z.number(),
  role: ref,
  scope: z.enum(["global", "department", "team"]),
  department: ref.nullable().optional(),
  team: ref.nullable().optional(),
  grantedBy: person.nullable().optional(),
  grantedAt: z.string(),
  expiresAt: z.string().nullable().optional(),
  temporary: z.boolean(),
  privileges: z.array(z.string()),
  excluded: z.array(z.string()),
  overlaps: z.array(z.object({ privilegeKey: z.string(), viaAssignmentId: z.number().nullable().optional() })),
});
export type ReviewAssignment = z.infer<typeof reviewAssignmentSchema>;

export const reviewUserSchema = z.object({
  user: z.object({ id: z.string(), firstName: z.string(), lastName: z.string(), email: z.string().nullable(), deactivated: z.boolean().optional() }),
  assignments: z.array(reviewAssignmentSchema),
});
export type ReviewUser = z.infer<typeof reviewUserSchema>;

const listSchema = z.object({ items: z.array(reviewUserSchema), total: z.number(), page: z.number(), limit: z.number() });

export interface ReviewFilters {
  departmentId?: string;
  roleId?: string;
  privilegeKey?: string;
  temporary?: string;
  /** Plain date; sent as an offset date-time (R7). */
  expiringBefore?: string;
}

export const REVIEW_PAGE_SIZE = 20;
const MAX_LIMIT = 100;

const query = (f: ReviewFilters, page: number, limit: number) => ({
  departmentId: f.departmentId,
  roleId: f.roleId,
  privilegeKey: f.privilegeKey,
  temporary: f.temporary,
  expiringBefore: f.expiringBefore ? dateToOffsetIso(f.expiringBefore, true) : undefined,
  page: page > 1 ? page : undefined,
  limit,
});

export const fetchReview = (f: ReviewFilters, page: number) => request("/access-review", { query: query(f, page, REVIEW_PAGE_SIZE), schema: listSchema });

/** Every page of the current filters, for the CSV (limit counts users, not assignments). */
export async function fetchAllReview(f: ReviewFilters): Promise<ReviewUser[]> {
  const all: ReviewUser[] = [];
  for (let page = 1; ; page++) {
    const r = await request("/access-review", { query: query(f, page, MAX_LIMIT), schema: listSchema });
    all.push(...r.items);
    if (all.length >= r.total || r.items.length === 0) return all;
  }
}

export const REVIEW_CSV_HEADER = ["Name", "Email", "Status", "Role", "Scope", "Department", "Team", "Granted by", "Granted at", "Ends", "Temporary", "Held back", "Overlaps"];

export function reviewCsvRows(users: ReviewUser[]): string[][] {
  const nm = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim();
  return users.flatMap((u) =>
    (u.assignments.length > 0 ? u.assignments : [null]).map((a) => [
      nm(u.user),
      u.user.email ?? "",
      u.user.deactivated ? "Deactivated" : "Active",
      a?.role.name ?? "",
      a?.scope ?? "",
      a?.department?.name ?? "",
      a?.team?.name ?? "",
      a?.grantedBy ? nm(a.grantedBy) : "",
      a?.grantedAt ?? "",
      a?.expiresAt ?? "",
      a ? (a.temporary ? "Yes" : "No") : "",
      a?.excluded.join("; ") ?? "",
      a?.overlaps.map((o) => o.privilegeKey).join("; ") ?? "",
    ]),
  );
}
