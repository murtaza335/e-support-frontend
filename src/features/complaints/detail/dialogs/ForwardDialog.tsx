"use client";

import { useState } from "react";

import { Button, Dialog, Field, Select, inputClass } from "~/components/ui";

import { forwardComplaint } from "../../actions-api";
import { useDepartmentTeams } from "../../lookups";
import { errorText } from "../ActionDialogs";
import { useComplaintMutation } from "../useComplaintMutation";
import type { DialogProps } from "./AssignWorkersDialog";
import { REASON_MAX } from "./ChangeWorkerDialog";

/** Forward to another live team of the same department. It returns to waiting (guide 5.4). */
export function ForwardDialog({ detail, open, onClose }: DialogProps) {
  const { id, version, department, team } = detail.complaint;
  const teams = useDepartmentTeams(department.id, open);
  const [teamId, setTeamId] = useState("");
  const [reason, setReason] = useState("");

  const options = (teams.data ?? []).filter((t) => !t.archivedAt && t.id !== team?.id);
  const save = useComplaintMutation(id, () =>
    forwardComplaint(id, { version, teamId: Number(teamId), ...(reason.trim() ? { reason: reason.trim() } : {}) }),
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !save.isPending && onClose()}
      title="Forward to another team"
      description={`Only teams of ${department.name} are listed. The complaint returns to waiting for assignment.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button
            loading={save.isPending}
            disabled={!teamId}
            onClick={() => !save.isPending && save.mutate(undefined, { onSuccess: onClose })}
          >
            Forward
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Team" required>
          <Select
            placeholder={teams.isPending ? "Loading…" : "Choose a team"}
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            options={options.map((t) => ({ value: t.id, label: t.name }))}
          />
        </Field>
        <Field label="Reason (optional)">
          <textarea className={inputClass} rows={3} maxLength={REASON_MAX} value={reason} onChange={(e) => setReason(e.target.value)} />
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
