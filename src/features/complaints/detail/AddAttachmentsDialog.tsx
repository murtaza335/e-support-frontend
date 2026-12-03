"use client";

import { useState } from "react";

import { AttachmentPicker } from "~/components/attachments/AttachmentPicker";
import { useAttachmentDrafts } from "~/components/attachments/useAttachmentDrafts";
import { Button, Dialog } from "~/components/ui";

import { addAttachments } from "../actions-api";
import { errorText } from "./ActionDialogs";
import { useComplaintMutation } from "./useComplaintMutation";

/** "Add" button and window for `attach` (guide 5.8). Uploaded links survive a failed request. */
export function AddAttachmentsButton({ complaintId }: { complaintId: number }) {
  const [open, setOpen] = useState(false);
  const drafts = useAttachmentDrafts();
  const save = useComplaintMutation(complaintId, () => addAttachments(complaintId, drafts.inputs));

  const close = () => {
    setOpen(false);
    save.reset();
  };

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Add
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => !o && !save.isPending && close()}
        title="Add attachments"
        footer={
          <>
            <Button variant="secondary" onClick={close} disabled={save.isPending}>
              Cancel
            </Button>
            <Button
              loading={save.isPending}
              disabled={drafts.inputs.length === 0 || drafts.uploading}
              onClick={() =>
                save.mutate(undefined, {
                  onSuccess: () => {
                    drafts.clear();
                    close();
                  },
                })
              }
            >
              Attach
            </Button>
          </>
        }
      >
        <AttachmentPicker drafts={drafts} />
        {save.isError && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {errorText(save.error)}
          </p>
        )}
      </Dialog>
    </>
  );
}
