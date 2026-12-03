"use client";

import { useState } from "react";

import { Button, Dialog, Field, Select, inputClass } from "~/components/ui";

import { changeWorker } from "../../actions-api";
import { useAssignableWorkers } from "../../lookups";
import { personName } from "../../types";
import { errorText } from "../ActionDialogs";
import { useComplaintMutation } from "../useComplaintMutation";
import { INSTRUCTION_MAX, type DialogProps } from "./AssignWorkersDialog";

export const REASON_MAX = 1000;

/** Replace one assigned worker with another; a reason is required (1 to 1000 characters). */
export function ChangeWorkerDialog({ detail, open, onClose }: DialogProps) {
  const { id, version } = detail.complaint;
  const workers = useAssignableWorkers(id, open);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [instruction, setInstruction] = useState("");
  const [touched, setTouched] = useState(false);

  const current = detail.assignments.filter((a) => !a.endedAt);
  const candidates = (workers.data?.items ?? []).filter((w) => !w.assignedHere && w.userId !== from);
  const save = useComplaintMutation(id, () =>
    changeWorker(id, { version, fromUserId: from, toUserId: to, reason: reason.trim(), ...(instruction.trim() ? { instruction: instruction.trim() } : {}) }),
  );

  const reasonError = touched && reason.trim().length < 1 ? "Give a reason." : undefined;
  const submit = () => {
    setTouched(true);
    if (save.isPending || !from || !to || reason.trim().length < 1) return;
    save.mutate(undefined, { onSuccess: onClose });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !save.isPending && onClose()}
      title="Change worker"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button loading={save.isPending} disabled={!from || !to} onClick={submit}>
            Change worker
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Replace" required>
          <Select
            placeholder="Choose a worker"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              if (e.target.value === to) setTo("");
            }}
            options={current.map((a) => ({ value: a.user.id, label: personName(a.user) }))}
          />
        </Field>
        <Field label="With" required>
          <Select
            placeholder={workers.isPending ? "Loading…" : "Choose a worker"}
            value={to}
            onChange={(e) => setTo(e.target.value)}
            options={candidates.map((w) => ({ value: w.userId, label: `${personName(w)} (${w.availability})` }))}
          />
        </Field>
        <Field label="Reason" required error={reasonError}>
          <textarea className={inputClass} rows={3} maxLength={REASON_MAX} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <Field label="Instruction for the new worker (optional)">
          <input className={inputClass} maxLength={INSTRUCTION_MAX} value={instruction} onChange={(e) => setInstruction(e.target.value)} />
        </Field>
        {save.isError && (
          <p role="alert" className="text-sm text-red-600">
            {errorText(save.error)}
          </p>
        )}
      </div>
    </Dialog>
  );
}
