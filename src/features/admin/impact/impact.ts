import { z } from "zod";

import { isApiError } from "~/lib/api/errors";

const idName = z.object({ id: z.number(), name: z.string() });

/** Shared shape of a preview and of the 409 body of a blocked change (guide 4). Missing parts default to empty. */
export const impactPreviewSchema = z.object({
  blocked: z.object({ code: z.string(), reason: z.string() }).nullable().optional(),
  affectedUsers: z.array(z.object({ userId: z.string(), name: z.string(), lostKeys: z.array(z.string()) })).default([]),
  ownerChanges: z
    .array(z.object({ nodeId: z.number(), path: z.array(z.string()), from: idName.nullable(), to: idName.nullable() }))
    .default([]),
  archived: z
    .object({
      teams: z.array(idName).default([]),
      nodes: z.array(idName.extend({ path: z.array(z.string()).optional() })).default([]),
    })
    .default({ teams: [], nodes: [] }),
  releasedComplaints: z
    .array(z.object({ complaintId: z.number(), title: z.string(), userId: z.string(), returnsToWaiting: z.boolean() }))
    .default([]),
  releasedHiddenCount: z.number().default(0),
});
export type ImpactPreview = z.infer<typeof impactPreviewSchema>;

/** A 409 whose data is a blocked preview, or null for any other error. */
export function getImpactFromError(e: unknown): ImpactPreview | null {
  if (!isApiError(e) || e.status !== 409 || typeof e.data !== "object" || e.data === null) return null;
  const parsed = impactPreviewSchema.safeParse(e.data);
  return parsed.success && parsed.data.blocked ? parsed.data : null;
}

/** True when applying the change would do nothing the admin needs to confirm. */
export const isEmptyImpact = (p: ImpactPreview) =>
  !p.blocked &&
  p.affectedUsers.length === 0 &&
  p.ownerChanges.length === 0 &&
  p.archived.teams.length === 0 &&
  p.archived.nodes.length === 0 &&
  p.releasedComplaints.length === 0 &&
  p.releasedHiddenCount === 0;
