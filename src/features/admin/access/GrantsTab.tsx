"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Badge, Button, Dialog, EmptyState, ErrorState, Field, Pagination, Select, Skeleton, inputClass } from "~/components/ui";
import { useMetadata } from "~/features/permissions/hooks";
import { formatDateTime } from "~/lib/dates";
import { hasStatus, isApiError } from "~/lib/api/errors";

import { privilegeLabel } from "~/features/permissions/labels";
import { departmentKeys, fetchTeams } from "../departments/api";
import { ErrorLine } from "../common/ErrorLine";
import { usePreviewedAction } from "../impact/usePreviewedAction";
import {
  GRANTS_PAGE_SIZE,
  accessKeys,
  addExclusion,
  fetchGrants,
  fetchRoles,
  grantRole,
  lookupUser,
  removeExclusion,
  revokeGrant,
  type Assignment,
  type LookedUp,
} from "./api";

const name = (u: { firstName: string; lastName: string }) => `${u.firstName} ${u.lastName}`.trim();

export function GrantsTab({ departmentId, canAssign }: { departmentId: number | null; canAssign: boolean }) {
  const queryClient = useQueryClient();
  const me = useMetadata().data?.user.id;
  const [page, setPage] = useState(1);
  const [includeRevoked, setIncludeRevoked] = useState(false);
  const [granting, setGranting] = useState(false);
  const [excluding, setExcluding] = useState<Assignment | null>(null);

  const filters = { ...(departmentId !== null ? { departmentId } : {}), includeRevoked, page };
  const grants = useQuery({ queryKey: accessKeys.grants(filters), queryFn: () => fetchGrants(filters) });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: accessKeys.grantsAll });

  const revoke = usePreviewedAction<number>({
    title: "Take this role away?",
    confirmLabel: "Revoke",
    danger: true,
    preview: (id) => revokeGrant(id, true),
    apply: (id) => revokeGrant(id),
    onDone: refresh,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={includeRevoked} onChange={(e) => { setIncludeRevoked(e.target.checked); setPage(1); }} />
          Show revoked grants
        </label>
        {canAssign && <Button onClick={() => setGranting(true)}>Grant a role</Button>}
      </div>

      <ErrorLine error={revoke.error} />

      {grants.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : grants.isError ? (
        <ErrorState message={isApiError(grants.error) ? grants.error.message : undefined} onRetry={() => void grants.refetch()} />
      ) : grants.data.items.length === 0 ? (
        <EmptyState title="No grants here" />
      ) : (
        <>
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
            {grants.data.items.map((g) => {
              const own = g.user.id === me;
              const revoked = !!g.revokedAt;
              return (
                <li key={g.id} className="flex flex-wrap items-start justify-between gap-3 p-3">
                  <span className="text-sm">
                    <span className="block font-medium text-gray-900">
                      {name(g.user)} {own && <Badge tone="blue">You</Badge>}
                    </span>
                    <span className="block text-gray-600">
                      {g.role.name}
                      {g.teamId ? " · one team" : departmentId === null ? " · everywhere" : " · whole department"}
                    </span>
                    <span className="block text-xs text-gray-500">
                      {revoked ? `Revoked ${formatDateTime(g.revokedAt)}` : g.expiresAt ? `Ends ${formatDateTime(g.expiresAt)}` : "No end date"}
                    </span>
                    {g.exclusions.length > 0 && (
                      <span className="mt-1 flex flex-wrap gap-1">
                        {g.exclusions.map((k) => (
                          <Badge key={k} tone="yellow">Without {privilegeLabel(k)}</Badge>
                        ))}
                      </span>
                    )}
                  </span>
                  {canAssign && !revoked && !own && (
                    <span className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => setExcluding(g)} aria-label={`Exclusions for ${name(g.user)}`}>
                        Exclusions
                      </Button>
                      <Button size="sm" variant="danger" loading={revoke.loading} onClick={() => revoke.start(g.id)} aria-label={`Revoke ${g.role.name} from ${name(g.user)}`}>
                        Revoke
                      </Button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination page={page} limit={GRANTS_PAGE_SIZE} total={grants.data.total} onPageChange={setPage} />
        </>
      )}

      {granting && <GrantDialog departmentId={departmentId} onClose={() => setGranting(false)} onDone={refresh} />}
      {excluding && <ExclusionsDialog assignment={excluding} departmentId={departmentId} onClose={() => setExcluding(null)} onChanged={refresh} />}
      {revoke.dialog}
    </div>
  );
}

function GrantDialog({ departmentId, onClose, onDone }: { departmentId: number | null; onClose: () => void; onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [person, setPerson] = useState<LookedUp | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [roleId, setRoleId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [expires, setExpires] = useState("");
  const [excluded, setExcluded] = useState<string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);

  const roles = useQuery({ queryKey: accessKeys.roles(departmentId), queryFn: () => fetchRoles(departmentId ?? undefined) });
  const teams = useQuery({ queryKey: departmentKeys.teams(departmentId ?? 0), queryFn: () => fetchTeams(departmentId!), enabled: departmentId !== null });
  const role = roles.data?.find((r) => String(r.id) === roleId);

  const find = useMutation({
    mutationFn: () => lookupUser(email.trim()),
    onMutate: () => {
      setNotFound(false);
      setPerson(null);
    },
    onSuccess: setPerson,
    onError: (e) => setNotFound(hasStatus(e, 404)),
  });
  const grant = useMutation({
    mutationFn: grantRole,
    onSuccess: () => {
      onDone();
      onClose();
    },
  });

  const submit = () => {
    if (grant.isPending || !person) return;
    if (roleId === "") return setProblem("Choose a role.");
    let expiresAt: string | undefined;
    if (expires) {
      const when = new Date(expires);
      if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) return setProblem("The end date must be in the future.");
      expiresAt = when.toISOString();
    }
    setProblem(null);
    grant.mutate({
      userId: person.id,
      roleId: Number(roleId),
      ...(teamId ? { teamId: Number(teamId) } : {}),
      ...(expiresAt ? { expiresAt } : {}),
      ...(excluded.length > 0 ? { exclusions: excluded } : {}),
    });
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && !grant.isPending && onClose()}
      title="Grant a role"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={grant.isPending}>
            Cancel
          </Button>
          <Button loading={grant.isPending} disabled={!person} onClick={submit}>
            Grant role
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-end gap-2">
          <Field label="Person's email (exact)" className="flex-1" error={notFound ? "Nobody has this email." : undefined}>
            <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button variant="secondary" loading={find.isPending} disabled={email.trim() === ""} onClick={() => !find.isPending && find.mutate()}>
            Find
          </Button>
        </div>
        {person && (
          <p className="text-sm text-gray-800">
            {person.deactivated ? (
              <span className="text-red-600">{name(person)} is deactivated and cannot be given a role.</span>
            ) : (
              <>
                Granting to <span className="font-medium">{name(person)}</span>
              </>
            )}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Role" required>
            <Select
              placeholder={roles.isPending ? "Loading…" : "Choose a role"}
              value={roleId}
              onChange={(e) => {
                setRoleId(e.target.value);
                setExcluded([]);
              }}
              options={(roles.data ?? []).map((r) => ({ value: r.id, label: r.name }))}
            />
          </Field>
          {departmentId !== null && (
            <Field label="Team (optional)">
              <Select placeholder="Whole department" value={teamId} onChange={(e) => setTeamId(e.target.value)} options={(teams.data ?? []).filter((t) => !t.archivedAt).map((t) => ({ value: t.id, label: t.name }))} />
            </Field>
          )}
          <Field label="Ends on (optional)">
            <input className={inputClass} type="datetime-local" value={expires} onChange={(e) => setExpires(e.target.value)} />
          </Field>
        </div>

        {role && role.privileges.length > 0 && (
          <fieldset>
            <legend className="mb-1 text-sm font-medium text-gray-700">Hold back these rights (optional)</legend>
            <div className="grid gap-1 sm:grid-cols-2">
              {role.privileges.map((k) => (
                <label key={k} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={excluded.includes(k)} onChange={(e) => setExcluded(e.target.checked ? [...excluded, k] : excluded.filter((x) => x !== k))} />
                  <span className="font-mono text-xs">{k}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {problem && (
          <p role="alert" className="text-sm text-red-600">
            {problem}
          </p>
        )}
        <ErrorLine error={grant.error ?? (find.isError && !notFound ? find.error : null)} />
      </div>
    </Dialog>
  );
}

function ExclusionsDialog({ assignment, departmentId, onClose, onChanged }: { assignment: Assignment; departmentId: number | null; onClose: () => void; onChanged: () => void }) {
  const [key, setKey] = useState("");
  const roles = useQuery({ queryKey: accessKeys.roles(departmentId), queryFn: () => fetchRoles(departmentId ?? undefined) });
  const [current, setCurrent] = useState<string[]>(assignment.exclusions);

  const available = (roles.data?.find((r) => r.id === assignment.role.id)?.privileges ?? []).filter((k) => !current.includes(k));

  const add = usePreviewedAction<string>({
    title: "Hold back this right?",
    confirmLabel: "Hold back",
    preview: (k) => addExclusion(assignment.id, k, true),
    apply: (k) => addExclusion(assignment.id, k),
    onDone: () => {
      setCurrent((c) => [...c, key]);
      setKey("");
      onChanged();
    },
  });
  const remove = useMutation({
    mutationFn: (k: string) => removeExclusion(assignment.id, k),
    onSuccess: (_d, k) => {
      setCurrent((c) => c.filter((x) => x !== k));
      onChanged();
    },
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Held-back rights" description={`${name(assignment.user)} · ${assignment.role.name}`} footer={<Button onClick={onClose}>Done</Button>}>
      <div className="space-y-4">
        {current.length === 0 ? (
          <p className="text-sm text-gray-600">Nothing is held back.</p>
        ) : (
          <ul className="space-y-1">
            {current.map((k) => (
              <li key={k} className="flex items-center justify-between text-sm">
                <span className="font-mono text-xs">{k}</span>
                <Button size="sm" variant="secondary" loading={remove.isPending && remove.variables === k} onClick={() => remove.mutate(k)} aria-label={`Restore ${k}`}>
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-end gap-2">
          <Field label="Hold back another right" className="flex-1">
            <Select placeholder="Choose" value={key} onChange={(e) => setKey(e.target.value)} options={available.map((k) => ({ value: k, label: k }))} />
          </Field>
          <Button
            variant="secondary"
            loading={add.loading}
            disabled={key === ""}
            onClick={() => {
              add.start(key);
              
            }}
          >
            Review
          </Button>
        </div>
        <ErrorLine error={add.error ?? remove.error} />
      </div>
      {add.dialog}
    </Dialog>
  );
}
