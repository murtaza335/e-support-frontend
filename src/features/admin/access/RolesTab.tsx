"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button, Dialog, EmptyState, ErrorState, Field, Select, Skeleton, inputClass } from "~/components/ui";
import { isApiError } from "~/lib/api/errors";

import { ErrorLine } from "../common/ErrorLine";
import { accessKeys, copyRole, fetchCopySources, fetchRoles, type AdminRole } from "./api";
import { RoleEditor } from "./RoleEditor";

interface Props {
  /** null means global roles. */
  departmentId: number | null;
  canManage: boolean;
  departments: { id: number; name: string }[];
  canCopyToGlobal: boolean;
}

export function RolesTab({ departmentId, canManage, departments, canCopyToGlobal }: Props) {
  const roles = useQuery({ queryKey: accessKeys.roles(departmentId), queryFn: () => fetchRoles(departmentId ?? undefined) });
  const [editing, setEditing] = useState<AdminRole | "new" | null>(null);
  const [copying, setCopying] = useState<AdminRole | "any" | null>(null);

  return (
    <div className="max-w-3xl space-y-4">
      {canManage && (
        <div className="flex gap-2">
          <Button onClick={() => setEditing("new")}>New role</Button>
          <Button variant="secondary" onClick={() => setCopying("any")}>
            Copy a role
          </Button>
        </div>
      )}

      {roles.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : roles.isError ? (
        <ErrorState message={isApiError(roles.error) ? roles.error.message : undefined} onRetry={() => void roles.refetch()} />
      ) : roles.data.length === 0 ? (
        <EmptyState title="No roles here yet" />
      ) : (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          {roles.data.map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-3 p-3">
              <span>
                <span className="block text-sm font-medium text-gray-900">{r.name}</span>
                {r.description && <span className="block text-xs text-gray-500">{r.description}</span>}
                <span className="block text-xs text-gray-500">
                  {r.privileges.length} rights · {r.holderCount ?? 0} {r.holderCount === 1 ? "person" : "people"}
                </span>
              </span>
              {canManage && (
                <span className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setEditing(r)} aria-label={`Edit ${r.name}`}>
                    Edit
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setCopying(r)} aria-label={`Copy ${r.name}`}>
                    Copy
                  </Button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing !== null && (
        <RoleEditor key={editing === "new" ? "new" : editing.id} open onClose={() => setEditing(null)} departmentId={departmentId} role={editing === "new" ? undefined : editing} />
      )}
      {copying !== null && (
        <CopyDialog source={copying === "any" ? null : copying} onClose={() => setCopying(null)} departments={departments} canCopyToGlobal={canCopyToGlobal} defaultTarget={departmentId} />
      )}
    </div>
  );
}

function CopyDialog({ source, onClose, departments, canCopyToGlobal, defaultTarget }: { source: AdminRole | null; onClose: () => void; departments: { id: number; name: string }[]; canCopyToGlobal: boolean; defaultTarget: number | null }) {
  const queryClient = useQueryClient();
  const [sourceId, setSourceId] = useState(source ? String(source.id) : "");
  const [target, setTarget] = useState(defaultTarget === null ? "global" : String(defaultTarget));
  const [name, setName] = useState(source ? `Copy of ${source.name}` : "");
  const sources = useQuery({ queryKey: accessKeys.copySources, queryFn: fetchCopySources });

  const copy = useMutation({
    mutationFn: () => copyRole(Number(sourceId), { departmentId: target === "global" ? null : Number(target), name: name.trim() }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: accessKeys.rolesAll });
      onClose();
    },
  });

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && !copy.isPending && onClose()}
      title="Copy a role"
      description="Rights that only work globally are dropped when copying into a department."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={copy.isPending}>
            Cancel
          </Button>
          <Button loading={copy.isPending} disabled={sourceId === "" || name.trim() === ""} onClick={() => !copy.isPending && copy.mutate()}>
            Copy role
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Copy from" required>
          <Select
            placeholder={sources.isPending ? "Loading…" : "Choose a role"}
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            options={(sources.data ?? []).map((s) => ({ value: s.id, label: `${s.name} (${s.departmentName ?? "Global"})` }))}
          />
        </Field>
        <Field label="Copy into" required>
          <Select
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            options={[...(canCopyToGlobal ? [{ value: "global", label: "Global roles" }] : []), ...departments.map((d) => ({ value: d.id, label: d.name }))]}
          />
        </Field>
        <Field label="New name" required>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <ErrorLine error={copy.error} />
      </div>
    </Dialog>
  );
}
