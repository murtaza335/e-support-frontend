"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "~/components/ui";
import { hasStatus } from "~/lib/api/errors";

import { closeComplaint, deleteComplaint, rateComplaint, reopenComplaint } from "../actions-api";
import type { ComplaintAction, ComplaintDetail } from "../types";
import { ConfirmDialog, RateDialog } from "./ActionDialogs";
import { useComplaintMutation } from "./useComplaintMutation";

/**
 * One table maps each action to its button. `ComplaintActions` renders only what the API lists in
 * `allowedActions` (R2), for desktop and phone alike. Actions without an entry here are inline
 * (comment, attach) or arrive with the worker and manager screens in phase 3.
 */
export const ACTION_BUTTONS: Partial<Record<ComplaintAction, { label: string; variant: "primary" | "secondary" | "danger" }>> = {
  rate: { label: "Rate", variant: "primary" },
  close: { label: "Close", variant: "secondary" },
  reopen: { label: "Reopen", variant: "secondary" },
  delete: { label: "Delete", variant: "danger" },
};

type Dialogs = "delete" | "close" | "reopen" | "rate" | null;

export function ComplaintActions({ detail }: { detail: ComplaintDetail }) {
  const router = useRouter();
  const [open, setOpen] = useState<Dialogs>(null);
  const { id, version } = detail.complaint;
  const allowed = new Set(detail.allowedActions);

  const del = useComplaintMutation(id, () => deleteComplaint(id, version));
  const close = useComplaintMutation(id, () => closeComplaint(id, version));
  const reopen = useComplaintMutation(id, () => reopenComplaint(id, version));
  const rate = useComplaintMutation(id, (body: { score: number; feedback?: string }) => rateComplaint(id, body));

  const dismiss = () => {
    setOpen(null);
    del.reset();
    close.reset();
    reopen.reset();
    rate.reset();
  };

  // The table's order is the display order.
  const shown = (Object.keys(ACTION_BUTTONS) as ComplaintAction[]).filter((a) => allowed.has(a));
  if (shown.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {shown.map((a) => (
          <Button key={a} variant={ACTION_BUTTONS[a]!.variant} size="sm" onClick={() => setOpen(a as Dialogs)}>
            {ACTION_BUTTONS[a]!.label}
          </Button>
        ))}
      </div>

      <ConfirmDialog
        open={open === "delete"}
        onClose={dismiss}
        title="Delete this complaint?"
        description="This can only be done while nobody has been assigned. It cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        pending={del.isPending}
        error={del.error}
        onConfirm={() =>
          del.mutate(undefined, {
            onSuccess: () => router.replace("/complaints/mine"),
          })
        }
      />
      <ConfirmDialog
        open={open === "close"}
        onClose={dismiss}
        title="Close this complaint?"
        description="Closing ends the complaint. It cannot be reopened afterwards."
        confirmLabel="Close complaint"
        pending={close.isPending}
        error={close.error}
        // A 409 may mean feedback is required first. Offer rating only if the API allows it (R2).
        errorHint={hasStatus(close.error, 409) && allowed.has("rate") ? "You can rate the resolution first, then close." : undefined}
        onConfirm={() => close.mutate(undefined, { onSuccess: dismiss })}
      />
      <ConfirmDialog
        open={open === "reopen"}
        onClose={dismiss}
        title="Reopen this complaint?"
        description="The team will be notified that the problem is not solved."
        confirmLabel="Reopen"
        pending={reopen.isPending}
        error={reopen.error}
        onConfirm={() => reopen.mutate(undefined, { onSuccess: dismiss })}
      />
      <RateDialog
        key={open === "rate" ? "open" : "closed"}
        open={open === "rate"}
        onClose={dismiss}
        pending={rate.isPending}
        error={rate.error}
        onSubmit={(body) => rate.mutate(body, { onSuccess: dismiss })}
      />
    </>
  );
}
