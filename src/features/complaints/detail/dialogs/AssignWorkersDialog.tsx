"use client";

import { useState } from "react";

import { Badge, Button, Dialog, ErrorState, Skeleton, inputClass } from "~/components/ui";
import { getInvalidUserIds, isApiError } from "~/lib/api/errors";

import { addWorkers, assignWorkers, type WorkerPick } from "../../actions-api";
import { useAssignableWorkers } from "../../lookups";
import { personName, type ComplaintDetail } from "../../types";
import { errorText } from "../ActionDialogs";
import { useComplaintMutation } from "../useComplaintMutation";

export const MAX_WORKERS = 10;
export const INSTRUCTION_MAX = 1000;

export interface DialogProps {
  detail: ComplaintDetail;
  open: boolean;
  onClose: () => void;
}

/** `assign` for the first assignment, `add_worker` to add more while it is in the queue or in progress. */
export function AssignWorkersDialog({ detail, open, onClose, mode }: DialogProps & { mode: "assign" | "add_worker" }) {
  const { id, version } = detail.complaint;
  const workers = useAssignableWorkers(id, open);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [invalid, setInvalid] = useState<Set<string>>(new Set());

  const save = useComplaintMutation(id, (list: WorkerPick[]) => (mode === "assign" ? assignWorkers : addWorkers)(id, version, list));

  const items = workers.data?.items ?? [];
  const chosen = items.filter((w) => w.userId in picked);
  const toggle = (userId: string) => {
    setInvalid((s) => new Set([...s].filter((x) => x !== userId)));
    setPicked((p) => {
      if (userId in p) return Object.fromEntries(Object.entries(p).filter(([k]) => k !== userId));
      return Object.keys(p).length >= MAX_WORKERS ? p : { ...p, [userId]: "" };
    });
  };

  const submit = () => {
    if (save.isPending || chosen.length === 0) return;
    // The API's order is kept.
    const list = chosen.map((w) => ({ userId: w.userId, ...(picked[w.userId]?.trim() ? { instruction: picked[w.userId]!.trim() } : {}) }));
    save.mutate(list, {
      onSuccess: onClose,
      onError: (e) => setInvalid(new Set(getInvalidUserIds(e))),
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !save.isPending && onClose()}
      title={mode === "assign" ? "Assign workers" : "Add workers"}
      description={`Choose 1 to ${MAX_WORKERS} people. Instructions are optional.`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button loading={save.isPending} disabled={chosen.length === 0} onClick={submit}>
            {mode === "assign" ? "Assign" : "Add"} {chosen.length > 0 && `(${chosen.length})`}
          </Button>
        </>
      }
    >
      {workers.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : workers.isError ? (
        <ErrorState message={isApiError(workers.error) ? workers.error.message : undefined} onRetry={() => void workers.refetch()} />
      ) : items.length === 0 ? (
        <p className="text-sm text-gray-500">Nobody is available to assign.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((w) => {
            const selected = w.userId in picked;
            const bad = invalid.has(w.userId);
            return (
              <li key={w.userId} className={`rounded-lg border p-2 ${bad ? "border-red-300 bg-red-50" : "border-gray-200"}`}>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selected}
                    disabled={w.assignedHere}
                    onChange={() => toggle(w.userId)}
                    aria-label={personName(w)}
                  />
                  <span className="flex-1 text-sm font-medium text-gray-800">{personName(w)}</span>
                  {w.assignedHere && <Badge>Already on it</Badge>}
                  <Badge tone={w.availability === "active" ? "green" : "yellow"}>{w.availability === "active" ? "Active" : "Busy"}</Badge>
                </label>
                {bad && <p className="mt-1 text-xs text-red-600">This person cannot be assigned. Choose someone else.</p>}
                {selected && (
                  <input
                    className={`${inputClass} mt-2 py-1 text-xs`}
                    placeholder="Instruction (optional)"
                    aria-label={`Instruction for ${personName(w)}`}
                    maxLength={INSTRUCTION_MAX}
                    value={picked[w.userId]}
                    onChange={(e) => setPicked((p) => ({ ...p, [w.userId]: e.target.value }))}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {save.isError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {errorText(save.error)}
        </p>
      )}
    </Dialog>
  );
}
