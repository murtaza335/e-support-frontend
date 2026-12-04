"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Badge, Button, EmptyState, ErrorState, Field, Pagination, Select, Skeleton, inputClass } from "~/components/ui";
import { usePermissions, useMetadata } from "~/features/permissions/hooks";
import { privilegeLabel } from "~/features/permissions/labels";
import { PRIVILEGE_KEYS } from "~/features/permissions/keys";
import { isApiError } from "~/lib/api/errors";
import { downloadCsv, toCsv } from "~/lib/csv";
import { formatDateTime } from "~/lib/dates";

import { accessKeys, fetchRoles, revokeGrant } from "../access/api";
import { ErrorLine } from "../common/ErrorLine";
import { departmentKeys, fetchDepartments } from "../departments/api";
import { usePreviewedAction } from "../impact/usePreviewedAction";
import { REVIEW_CSV_HEADER, REVIEW_PAGE_SIZE, fetchAllReview, fetchReview, reviewCsvRows, type ReviewFilters, type ReviewAssignment } from "./api";

const SCOPE_LABEL = { global: "Global", department: "Department", team: "Team" } as const;

export function AccessReviewScreen() {
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const me = useMetadata().data?.user.id;
  const [draft, setDraft] = useState<ReviewFilters>({});
  const [applied, setApplied] = useState<ReviewFilters>({});
  const [page, setPage] = useState(1);

  const departments = useQuery({ queryKey: departmentKeys.list(), queryFn: fetchDepartments });
  const dept = draft.departmentId ? Number(draft.departmentId) : undefined;
  const roles = useQuery({ queryKey: accessKeys.roles(dept ?? null), queryFn: () => fetchRoles(dept), retry: false, enabled: dept !== undefined });
  const review = useQuery({ queryKey: ["admin", "review", applied, page], queryFn: () => fetchReview(applied, page) });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["admin", "review"] });
  const revoke = usePreviewedAction<number>({
    title: "Take this role away?",
    confirmLabel: "Revoke",
    danger: true,
    preview: (id) => revokeGrant(id, true),
    apply: (id) => revokeGrant(id),
    onDone: refresh,
  });

  // Every page of the current filters, so the file has every user and not only the first page.
  const exportCsv = useMutation({
    mutationFn: async () => {
      const users = await fetchAllReview(applied);
      downloadCsv(`access-review-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(REVIEW_CSV_HEADER, reviewCsvRows(users)));
      return users.length;
    },
  });

  const set = (k: keyof ReviewFilters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setDraft({ ...draft, [k]: e.target.value === "" ? undefined : e.target.value });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-gray-900">Access review</h1>
        <Button variant="secondary" loading={exportCsv.isPending} onClick={() => !exportCsv.isPending && exportCsv.mutate()}>
          Download CSV
        </Button>
      </div>

      <form
        className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setApplied(draft);
        }}
      >
        <Field label="Department" className="w-44">
          <Select placeholder="All" value={draft.departmentId ?? ""} onChange={(e) => setDraft({ ...draft, departmentId: e.target.value || undefined, roleId: undefined })} options={(departments.data?.items ?? []).map((d) => ({ value: d.id, label: d.name }))} />
        </Field>
        <Field label="Role" className="w-44">
          <Select placeholder={dept === undefined ? "Pick a department first" : "All"} value={draft.roleId ?? ""} disabled={dept === undefined} onChange={set("roleId")} options={(roles.data ?? []).map((r) => ({ value: r.id, label: r.name }))} />
        </Field>
        <Field label="Right" className="w-56">
          <Select placeholder="Any" value={draft.privilegeKey ?? ""} onChange={set("privilegeKey")} options={PRIVILEGE_KEYS.map((k) => ({ value: k, label: privilegeLabel(k) }))} />
        </Field>
        <Field label="Temporary" className="w-36">
          <Select placeholder="Any" value={draft.temporary ?? ""} onChange={set("temporary")} options={[{ value: "true", label: "Temporary only" }, { value: "false", label: "Permanent only" }]} />
        </Field>
        <Field label="Ending before" className="w-40">
          <input type="date" className={inputClass} value={draft.expiringBefore ?? ""} onChange={set("expiringBefore")} />
        </Field>
        <Button type="submit" variant="secondary">
          Apply
        </Button>
      </form>

      <ErrorLine error={revoke.error ?? exportCsv.error} />

      {review.isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : review.isError ? (
        <ErrorState message={isApiError(review.error) ? review.error.message : undefined} onRetry={() => void review.refetch()} />
      ) : review.data.items.length === 0 ? (
        <EmptyState title="Nobody matches these filters" />
      ) : (
        <>
          <ul className="space-y-3">
            {review.data.items.map((u) => (
              <li key={u.user.id} className="rounded-lg border border-gray-200 bg-white p-3">
                <p className="text-sm font-medium text-gray-900">
                  {u.user.firstName} {u.user.lastName} <span className="font-normal text-gray-500">{u.user.email}</span>{" "}
                  {u.user.deactivated && <Badge tone="red">Deactivated</Badge>}
                </p>
                <ul className="mt-2 divide-y divide-gray-100">
                  {u.assignments.map((a) => (
                    <Row key={a.id} a={a} canRevoke={can("role.assign") && u.user.id !== me} onRevoke={() => revoke.start(a.id)} loading={revoke.loading} userName={`${u.user.firstName} ${u.user.lastName}`} />
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <Pagination page={page} limit={REVIEW_PAGE_SIZE} total={review.data.total} onPageChange={setPage} />
        </>
      )}
      {revoke.dialog}
    </div>
  );
}

function Row({ a, canRevoke, onRevoke, loading, userName }: { a: ReviewAssignment; canRevoke: boolean; onRevoke: () => void; loading: boolean; userName: string }) {
  return (
    <li className="space-y-1 py-2 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>
          <span className="font-medium text-gray-900">{a.role.name}</span>{" "}
          <span className="text-gray-600">
            {SCOPE_LABEL[a.scope]}
            {a.department ? ` · ${a.department.name}` : ""}
            {a.team ? ` · ${a.team.name}` : ""}
          </span>{" "}
          {a.temporary && <Badge tone="yellow">Ends {formatDateTime(a.expiresAt)}</Badge>}
        </span>
        {canRevoke && (
          <Button size="sm" variant="danger" loading={loading} onClick={onRevoke} aria-label={`Revoke ${a.role.name} from ${userName}`}>
            Revoke
          </Button>
        )}
      </div>
      <p className="text-xs text-gray-500">
        Granted {formatDateTime(a.grantedAt)}
        {a.grantedBy ? ` by ${a.grantedBy.firstName} ${a.grantedBy.lastName}` : ""}
      </p>
      {a.excluded.length > 0 && (
        <p className="flex flex-wrap gap-1">
          {a.excluded.map((k) => (
            <Badge key={k} tone="gray">Without {k}</Badge>
          ))}
        </p>
      )}
      {a.overlaps.length > 0 && (
        <p role="note" className="rounded bg-amber-50 p-2 text-xs text-amber-900">
          A broader grant gives back: {a.overlaps.map((o) => privilegeLabel(o.privilegeKey)).join(", ")}
        </p>
      )}
    </li>
  );
}
