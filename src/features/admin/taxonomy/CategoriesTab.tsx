"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Badge, Button, Dialog, EmptyState, ErrorState, Field, Select, Skeleton, inputClass } from "~/components/ui";
import { isApiError } from "~/lib/api/errors";

import { fetchTeams, departmentKeys } from "../departments/api";
import { ErrorLine } from "../common/ErrorLine";
import { usePreviewedAction } from "../impact/usePreviewedAction";
import {
  archiveNode,
  createNode,
  fetchCoverage,
  fetchTaxonomy,
  flattenLive,
  liveChildren,
  mapNodeTeam,
  moveNode,
  reorderChildren,
  subtreeIds,
  taxonomyKeys,
  updateNode,
  type AdminNode,
} from "./api";

const WARNING_TEXT: Record<string, string> = {
  no_triage_team: "This department has no triage team, so complaints in categories without a team have nowhere to go.",
  unselectable_leaf: "A category at the end of a branch cannot be chosen, so people cannot file there.",
  no_selectable_nodes: "No category can be chosen yet, so nobody can file a complaint here.",
};

type Editing = { kind: "add"; parent: AdminNode | null } | { kind: "edit"; node: AdminNode } | { kind: "team"; node: AdminNode } | { kind: "move"; node: AdminNode } | null;

export function CategoriesTab({ departmentId, canManage, archived }: { departmentId: number; canManage: boolean; archived: boolean }) {
  const queryClient = useQueryClient();
  const tree = useQuery({ queryKey: taxonomyKeys.tree(departmentId), queryFn: () => fetchTaxonomy(departmentId) });
  const coverage = useQuery({ queryKey: taxonomyKeys.coverage(departmentId), queryFn: () => fetchCoverage(departmentId) });
  const [editing, setEditing] = useState<Editing>(null);
  const editable = canManage && !archived;
  const refresh = () => void queryClient.invalidateQueries({ queryKey: taxonomyKeys.all(departmentId) });

  const archive = usePreviewedAction<AdminNode>({
    title: "Archive this category?",
    confirmLabel: "Archive category",
    danger: true,
    preview: (n) => archiveNode(n.id, true),
    apply: (n) => archiveNode(n.id),
    onDone: refresh,
  });
  const reorder = useMutation({
    mutationFn: ({ parentId, ids }: { parentId: number | null; ids: number[] }) => reorderChildren(departmentId, parentId, ids),
    onSuccess: refresh,
  });

  if (tree.isPending) return <Skeleton className="h-40 w-full" />;
  if (tree.isError) return <ErrorState message={isApiError(tree.error) ? tree.error.message : undefined} onRetry={() => void tree.refetch()} />;

  const warnings = coverage.data?.warnings ?? [];

  /** Swap a node with its live neighbour and send every live sibling, in order, exactly once. */
  const move = (siblings: AdminNode[], index: number, delta: -1 | 1, parentId: number | null) => {
    const live = liveChildren(siblings);
    const ids = live.map((n) => n.id);
    const j = index + delta;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j]!, ids[index]!];
    reorder.mutate({ parentId, ids });
  };

  const renderLevel = (nodes: AdminNode[], parentId: number | null, depth: number): React.ReactNode => {
    const live = liveChildren(nodes);
    return (
      <ul className={depth === 0 ? "divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white" : "ml-5 mt-2 space-y-2 border-l border-gray-100 pl-3"}>
        {nodes.map((n) => {
          const index = live.findIndex((l) => l.id === n.id);
          return (
            <li key={n.id} className={depth === 0 ? "p-3" : ""}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="text-sm">
                  <span className={n.archivedAt ? "text-gray-400 line-through" : "font-medium text-gray-900"}>{n.name}</span>{" "}
                  {n.archivedAt && <Badge tone="gray">Archived</Badge>}
                  {!n.archivedAt && !n.isSelectable && <Badge tone="gray">Group only</Badge>}
                  {!n.archivedAt && (
                    <span className="block text-xs text-gray-500">
                      {n.owner?.team ? `Owner: ${n.owner.team.name}${n.owner.inheritedFromNodeId !== null ? " (inherited)" : ""}` : "Owner: triage team"}
                    </span>
                  )}
                </span>
                {editable && !n.archivedAt && (
                  <span className="flex flex-wrap gap-1">
                    <Button size="sm" variant="ghost" disabled={index <= 0 || reorder.isPending} onClick={() => move(nodes, index, -1, parentId)} aria-label={`Move ${n.name} up`}>
                      ↑
                    </Button>
                    <Button size="sm" variant="ghost" disabled={index === live.length - 1 || reorder.isPending} onClick={() => move(nodes, index, 1, parentId)} aria-label={`Move ${n.name} down`}>
                      ↓
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditing({ kind: "add", parent: n })} aria-label={`Add under ${n.name}`}>
                      Add under
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditing({ kind: "edit", node: n })} aria-label={`Edit ${n.name}`}>
                      Edit
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditing({ kind: "team", node: n })} aria-label={`Team for ${n.name}`}>
                      Team
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditing({ kind: "move", node: n })} aria-label={`Move ${n.name} elsewhere`}>
                      Move
                    </Button>
                    <Button size="sm" variant="secondary" loading={archive.loading} onClick={() => archive.start(n)} aria-label={`Archive ${n.name}`}>
                      Archive
                    </Button>
                  </span>
                )}
              </div>
              {n.children.length > 0 && renderLevel(n.children, n.id, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="max-w-4xl space-y-4">
      {warnings.length > 0 && (
        <div role="region" aria-label="Coverage warnings" className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {warnings.map((w, i) => (
            <p key={`${w.code}-${w.nodeId ?? i}`}>
              {WARNING_TEXT[w.code] ?? "Check this category."}
              {w.path && w.path.length > 0 && <span className="font-medium"> ({w.path.join(" › ")})</span>}
            </p>
          ))}
        </div>
      )}
      {(coverage.data?.fallsToTriage.length ?? 0) > 0 && (
        <p className="text-xs text-gray-500">{coverage.data!.fallsToTriage.length === 1 ? "1 category goes" : `${coverage.data!.fallsToTriage.length} categories go`} to the triage team because no team is mapped.</p>
      )}

      {editable && <Button onClick={() => setEditing({ kind: "add", parent: null })}>Add category</Button>}
      <ErrorLine error={archive.error ?? reorder.error} />

      {tree.data.nodes.length === 0 ? <EmptyState title="No categories yet" /> : renderLevel(tree.data.nodes, null, 0)}

      {editing?.kind === "add" && <NodeDialog departmentId={departmentId} parent={editing.parent} onClose={() => setEditing(null)} onDone={refresh} />}
      {editing?.kind === "edit" && <NodeDialog departmentId={departmentId} node={editing.node} onClose={() => setEditing(null)} onDone={refresh} />}
      {editing?.kind === "team" && <TeamDialog departmentId={departmentId} node={editing.node} onClose={() => setEditing(null)} onDone={refresh} />}
      {editing?.kind === "move" && <MoveDialog tree={tree.data.nodes} node={editing.node} onClose={() => setEditing(null)} onDone={refresh} />}
      {archive.dialog}
    </div>
  );
}

function NodeDialog({ departmentId, parent, node, onClose, onDone }: { departmentId: number; parent?: AdminNode | null; node?: AdminNode; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(node?.name ?? "");
  const [selectable, setSelectable] = useState(node?.isSelectable ?? true);
  const save = useMutation({
    mutationFn: () => {
      if (node) {
        const body: { name?: string; isSelectable?: boolean } = {};
        if (name.trim() !== node.name) body.name = name.trim();
        if (selectable !== node.isSelectable) body.isSelectable = selectable;
        return updateNode(node.id, body);
      }
      return createNode(departmentId, { parentId: parent?.id ?? null, name: name.trim(), isSelectable: selectable });
    },
    onSuccess: () => {
      onDone();
      onClose();
    },
  });
  const unchanged = !!node && name.trim() === node.name && selectable === node.isSelectable;
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && !save.isPending && onClose()}
      title={node ? `Edit ${node.name}` : parent ? `Add under ${parent.name}` : "Add category"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button loading={save.isPending} disabled={name.trim() === "" || unchanged} onClick={() => !save.isPending && save.mutate()}>
            {node ? "Save" : "Add"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" required>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <label className="flex items-center gap-2 text-sm text-gray-800">
          <input type="checkbox" checked={selectable} onChange={(e) => setSelectable(e.target.checked)} />
          People can file a complaint in this category
        </label>
        <ErrorLine error={save.error} />
      </div>
    </Dialog>
  );
}

function TeamDialog({ departmentId, node, onClose, onDone }: { departmentId: number; node: AdminNode; onClose: () => void; onDone: () => void }) {
  const [teamId, setTeamId] = useState(node.teamId === null ? "" : String(node.teamId));
  const teams = useQuery({ queryKey: departmentKeys.teams(departmentId), queryFn: () => fetchTeams(departmentId) });
  const map = usePreviewedAction<number | null>({
    title: "Change who handles this category?",
    confirmLabel: "Save mapping",
    preview: (t) => mapNodeTeam(node.id, t, true),
    apply: (t) => mapNodeTeam(node.id, t),
    onDone: () => {
      onDone();
      onClose();
    },
  });
  return (
    <>
      <Dialog
        open
        onOpenChange={(o) => !o && onClose()}
        title={`Team for ${node.name}`}
        description="Categories without their own team use their parent's, or the triage team."
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button loading={map.loading} onClick={() => map.start(teamId === "" ? null : Number(teamId))}>
              Review
            </Button>
          </>
        }
      >
        <Field label="Team">
          <Select placeholder="No team (inherit or triage)" value={teamId} onChange={(e) => setTeamId(e.target.value)} options={(teams.data ?? []).filter((t) => !t.archivedAt).map((t) => ({ value: t.id, label: t.name }))} />
        </Field>
        <div className="mt-3">
          <ErrorLine error={map.error} />
        </div>
      </Dialog>
      {map.dialog}
    </>
  );
}

function MoveDialog({ tree, node, onClose, onDone }: { tree: AdminNode[]; node: AdminNode; onClose: () => void; onDone: () => void }) {
  const [parent, setParent] = useState(node.parentId === null ? "top" : String(node.parentId));
  const blocked = subtreeIds(node);
  const options = flattenLive(tree).filter((o) => !blocked.has(o.id));
  const move = usePreviewedAction<number | null>({
    title: "Move this category?",
    confirmLabel: "Move category",
    preview: (p) => moveNode(node.id, p, true),
    apply: (p) => moveNode(node.id, p),
    onDone: () => {
      onDone();
      onClose();
    },
  });
  return (
    <>
      <Dialog
        open
        onOpenChange={(o) => !o && onClose()}
        title={`Move ${node.name}`}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button loading={move.loading} onClick={() => move.start(parent === "top" ? null : Number(parent))}>
              Review
            </Button>
          </>
        }
      >
        <Field label="Move under">
          <Select value={parent} onChange={(e) => setParent(e.target.value)} options={[{ value: "top", label: "Top level" }, ...options.map((o) => ({ value: o.id, label: o.label }))]} />
        </Field>
        <div className="mt-3">
          <ErrorLine error={move.error} />
        </div>
      </Dialog>
      {move.dialog}
    </>
  );
}
