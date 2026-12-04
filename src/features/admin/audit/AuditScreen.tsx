"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Button, Dialog, EmptyState, ErrorState, Field, Pagination, Select, Skeleton, Table, TBody, Td, Th, THead, Tr, inputClass } from "~/components/ui";
import { isApiError } from "~/lib/api/errors";
import { formatDateTime } from "~/lib/dates";

import { departmentKeys, fetchDepartments } from "../departments/api";
import { AUDIT_PAGE_SIZE, fetchAudit, type AuditFilters, type AuditItem } from "./api";

const actorName = (a: AuditItem["actor"]) => (a ? `${a.firstName} ${a.lastName}`.trim() : "System");

export function AuditScreen() {
  const [draft, setDraft] = useState<Omit<AuditFilters, "page">>({});
  const [applied, setApplied] = useState<Omit<AuditFilters, "page">>({});
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AuditItem | null>(null);

  const departments = useQuery({ queryKey: departmentKeys.list(), queryFn: fetchDepartments });
  const filters = { ...applied, page };
  const log = useQuery({ queryKey: ["admin", "audit", filters], queryFn: () => fetchAudit(filters) });

  const clean = (f: Omit<AuditFilters, "page">) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== "")) as Omit<AuditFilters, "page">;
  const set = (k: keyof typeof draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setDraft({ ...draft, [k]: e.target.value });
  const badRange = !!draft.from && !!draft.to && draft.from > draft.to;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-900">Audit log</h1>

      <form
        className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (badRange) return;
          setPage(1);
          setApplied(clean(draft));
        }}
      >
        <Field label="Department" className="w-44">
          <Select placeholder="All" value={draft.departmentId ?? ""} onChange={set("departmentId")} options={(departments.data?.items ?? []).map((d) => ({ value: d.id, label: d.name }))} />
        </Field>
        <Field label="Action" className="w-44">
          <input className={inputClass} value={draft.action ?? ""} onChange={set("action")} />
        </Field>
        <Field label="Type of record" className="w-44">
          <input className={inputClass} value={draft.entityType ?? ""} onChange={set("entityType")} />
        </Field>
        <Field label="Record id" className="w-32">
          <input className={inputClass} value={draft.entityId ?? ""} onChange={set("entityId")} />
        </Field>
        <Field label="From" className="w-40">
          <input type="date" className={inputClass} value={draft.from ?? ""} max={draft.to} onChange={set("from")} />
        </Field>
        <Field label="To" className="w-40" error={badRange ? "Must not be before From." : undefined}>
          <input type="date" className={inputClass} value={draft.to ?? ""} min={draft.from} onChange={set("to")} />
        </Field>
        <Button type="submit" variant="secondary" disabled={badRange}>
          Apply
        </Button>
        {Object.keys(applied).length > 0 && (
          <Button
            variant="ghost"
            onClick={() => {
              setDraft({});
              setApplied({});
              setPage(1);
            }}
          >
            Clear
          </Button>
        )}
      </form>

      {log.isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : log.isError ? (
        <ErrorState message={isApiError(log.error) ? log.error.message : undefined} onRetry={() => void log.refetch()} />
      ) : log.data.items.length === 0 ? (
        <EmptyState title="No entries match" />
      ) : (
        <>
          <Table caption="Audit log">
            <THead>
              <Tr>
                <Th>When</Th>
                <Th>Who</Th>
                <Th>Action</Th>
                <Th>Record</Th>
                <Th>Department</Th>
              </Tr>
            </THead>
            <TBody>
              {log.data.items.map((r) => (
                <Tr key={r.id}>
                  <Td>{formatDateTime(r.createdAt)}</Td>
                  <Td>{actorName(r.actor)}</Td>
                  <Td>
                    <button className="text-blue-600 hover:underline" onClick={() => setOpen(r)} aria-label={`Details of ${r.action} ${r.id}`}>
                      {r.action}
                    </button>
                  </Td>
                  <Td>
                    {r.entityType} {r.entityId}
                  </Td>
                  <Td>{r.department?.name ?? "—"}</Td>
                </Tr>
              ))}
            </TBody>
          </Table>
          <Pagination page={page} limit={AUDIT_PAGE_SIZE} total={log.data.total} onPageChange={setPage} />
        </>
      )}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)} title={open?.action ?? ""} description={open ? `${actorName(open.actor)} · ${formatDateTime(open.createdAt)}` : undefined} size="lg" footer={<Button onClick={() => setOpen(null)}>Close</Button>}>
        {open && (
          <div className="space-y-2 text-sm text-gray-700">
            <p>
              {open.entityType} {open.entityId}
              {open.ipAddress ? ` · from ${open.ipAddress}` : ""}
            </p>
            {open.details == null ? <p>No further details were recorded.</p> : <pre className="max-h-96 overflow-auto rounded-lg bg-gray-50 p-3 text-xs">{JSON.stringify(open.details, null, 2)}</pre>}
          </div>
        )}
      </Dialog>
    </div>
  );
}
