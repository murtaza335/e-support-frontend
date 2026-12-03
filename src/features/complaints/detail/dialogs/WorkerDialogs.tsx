"use client";

import { useState } from "react";

import { AttachmentPicker } from "~/components/attachments/AttachmentPicker";
import { useAttachmentDrafts } from "~/components/attachments/useAttachmentDrafts";
import { Button, Dialog, Field, inputClass } from "~/components/ui";

import { rejectComplaint, resolveComplaint } from "../../actions-api";
import { errorText } from "../ActionDialogs";
import { useComplaintMutation } from "../useComplaintMutation";
import type { DialogProps } from "./AssignWorkersDialog";
import { REASON_MAX } from "./ChangeWorkerDialog";

export const SUMMARY_MAX = 5000;

/** Send back to the managers. A reason of 1 to 1000 characters is required. */
export function RejectDialog({ detail, open, onClose }: DialogProps) {
  const { id, version } = detail.complaint;
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const save = useComplaintMutation(id, () => rejectComplaint(id, version, reason.trim()));
  const problem = touched && reason.trim().length < 1 ? "Give a reason." : undefined;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !save.isPending && onClose()}
      title="Send back"
      description="If you are the last worker, the complaint goes back to the managers."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={save.isPending}
            onClick={() => {
              setTouched(true);
              if (!save.isPending && reason.trim().length >= 1) save.mutate(undefined, { onSuccess: onClose });
            }}
          >
            Send back
          </Button>
        </>
      }
    >
      <Field label="Reason" required error={problem}>
        <textarea className={inputClass} rows={4} maxLength={REASON_MAX} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      {save.isError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {errorText(save.error)}
        </p>
      )}
    </Dialog>
  );
}

/** Resolve with a summary (1 to 5000) and optional files. Resolving ends every worker's assignment. */
export function ResolveDialog({ detail, open, onClose }: DialogProps) {
  const { id, version } = detail.complaint;
  const [summary, setSummary] = useState("");
  const [touched, setTouched] = useState(false);
  const drafts = useAttachmentDrafts();
  const save = useComplaintMutation(id, () =>
    resolveComplaint(id, { version, summary: summary.trim(), ...(drafts.inputs.length > 0 ? { attachments: drafts.inputs } : {}) }),
  );
  const problem = touched && summary.trim().length < 1 ? "Describe what was done." : undefined;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !save.isPending && onClose()}
      title="Resolve complaint"
      description="This ends every worker's assignment on the complaint."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button
            loading={save.isPending}
            disabled={drafts.uploading}
            onClick={() => {
              setTouched(true);
              if (!save.isPending && summary.trim().length >= 1) save.mutate(undefined, { onSuccess: onClose });
            }}
          >
            Resolve
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Summary of what was done" required error={problem} hint={`${summary.length}/${SUMMARY_MAX}`}>
          <textarea className={inputClass} rows={5} maxLength={SUMMARY_MAX} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </Field>
        <AttachmentPicker drafts={drafts} />
        {save.isError && (
          <p role="alert" className="text-sm text-red-600">
            {errorText(save.error)}
          </p>
        )}
      </div>
    </Dialog>
  );
}
