import { z } from "zod";

import { request } from "~/lib/api/client";

const teamRef = z.object({ id: z.number(), name: z.string() });

export interface AdminNode {
  id: number;
  parentId: number | null;
  name: string;
  isSelectable: boolean;
  teamId: number | null;
  /** `owner.team` is null when no team is mapped: the complaints go to the triage team (guide section 6). */
  owner: { team: { id: number; name: string } | null; inheritedFromNodeId: number | null } | null;
  position: number;
  archivedAt: string | null;
  children: AdminNode[];
}

const nodeSchema: z.ZodType<AdminNode> = z.lazy(() =>
  z.object({
    id: z.number(),
    parentId: z.number().nullable(),
    name: z.string(),
    isSelectable: z.boolean(),
    teamId: z.number().nullable(),
    owner: z.object({ team: teamRef.nullable(), inheritedFromNodeId: z.number().nullable() }).nullable(),
    position: z.number(),
    archivedAt: z.string().nullable(),
    children: z.array(nodeSchema),
  }),
);

const treeSchema = z.object({ departmentId: z.number(), triageTeam: teamRef.nullable().optional(), nodes: z.array(nodeSchema) });

const coverageSchema = z.object({
  triageTeam: teamRef.nullable().optional(),
  fallsToTriage: z.array(z.object({ nodeId: z.number(), path: z.array(z.string()) })),
  warnings: z.array(z.object({ code: z.string(), nodeId: z.number().optional(), path: z.array(z.string()).optional() })),
});

export const taxonomyKeys = {
  all: (departmentId: number) => ["admin", "taxonomy", departmentId] as const,
  tree: (departmentId: number) => ["admin", "taxonomy", departmentId, "tree"] as const,
  coverage: (departmentId: number) => ["admin", "taxonomy", departmentId, "coverage"] as const,
};

export const fetchTaxonomy = (departmentId: number) => request(`/departments/${departmentId}/taxonomy`, { schema: treeSchema });
export const fetchCoverage = (departmentId: number) => request(`/departments/${departmentId}/taxonomy/coverage`, { schema: coverageSchema });

const anySchema = z.unknown();
const pv = (preview: boolean) => (preview ? { preview: "true" } : undefined);

export const createNode = (departmentId: number, body: { parentId: number | null; name: string; isSelectable: boolean }) =>
  request(`/departments/${departmentId}/taxonomy/nodes`, { method: "POST", body, schema: anySchema });
export const updateNode = (id: number, body: { name?: string; isSelectable?: boolean }) =>
  request(`/taxonomy-nodes/${id}`, { method: "PATCH", body, schema: anySchema });
export const mapNodeTeam = (id: number, teamId: number | null, preview = false) =>
  request(`/taxonomy-nodes/${id}/team`, { method: "PUT", body: { teamId }, query: pv(preview), schema: anySchema });
export const moveNode = (id: number, parentId: number | null, preview = false) =>
  request(`/taxonomy-nodes/${id}/move`, { method: "POST", body: { parentId }, query: pv(preview), schema: anySchema });
export const archiveNode = (id: number, preview = false) =>
  request(`/taxonomy-nodes/${id}/archive`, { method: "POST", query: pv(preview), schema: anySchema });
/** `childIds` must list every live child exactly once. */
export const reorderChildren = (departmentId: number, parentId: number | null, childIds: number[]) =>
  request(`/departments/${departmentId}/taxonomy/children-order`, { method: "PUT", body: { parentId, childIds }, schema: anySchema });

/** Live (not archived) nodes of a level, in order. */
export const liveChildren = (nodes: AdminNode[]) => nodes.filter((n) => !n.archivedAt);

/** Every live node with its path label, for the "move under" choice. */
export function flattenLive(nodes: AdminNode[], prefix = ""): { id: number; label: string }[] {
  return liveChildren(nodes).flatMap((n) => {
    const label = prefix ? `${prefix} › ${n.name}` : n.name;
    return [{ id: n.id, label }, ...flattenLive(n.children, label)];
  });
}

/** Ids of a node and everything below it (a node cannot move under itself). */
export function subtreeIds(node: AdminNode): Set<number> {
  const ids = new Set<number>([node.id]);
  node.children.forEach((c) => subtreeIds(c).forEach((i) => ids.add(i)));
  return ids;
}
