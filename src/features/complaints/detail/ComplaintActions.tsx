"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "~/components/ui";
import { hasStatus } from "~/lib/api/errors";

import {
  activateComplaint,
  closeComplaint,
  deleteComplaint,
  rateComplaint,
  reopenComplaint,
} from "../actions-api";
import type { ComplaintAction, ComplaintDetail } from "../types";
import { ConfirmDialog, RateDialog } from "./ActionDialogs";
import { AssignWorkersDialog } from "./dialogs/AssignWorkersDialog";
import { ChangeWorkerDialog } from "./dialogs/ChangeWorkerDialog";
import { EditComplaintDialog } from "./dialogs/EditComplaintDialog";
import { ForwardDialog } from "./dialogs/ForwardDialog";
import { RejectDialog, ResolveDialog } from "./dialogs/WorkerDialogs";
import { useComplaintMutation } from "./useComplaintMutation";

type Variant = "primary" | "secondary" | "danger";

/**
 * One table maps each action to its button, and its order is the display order. `ComplaintActions`
 * renders only what the API lists in `allowedActions` (R2), for desktop and phone alike. `comment`
 * and `attach` are inline in their cards, so they have no entry here.
 */
export const ACTION_BUTTONS: Partial<Record<ComplaintAction, { label: string; variant: Variant }>> = {
  activate: { label: "Start", variant: "primary" },
  resolve: { label: "Resolve", variant: "primary" },
  assign: { label: "Assign", variant: "primary" },
  add_worker: { label: "Add worker", variant: "secondary" },
  change_worker: { label: "Change worker", variant: "secondary" },
  forward: { label: "Forward", variant: "secondary" },
  edit: { label: "Edit", variant: "secondary" },
  reject: { label: "Send back", variant: "secondary" },
  rate: { label: "Rate", variant: "primary" },
  close: { label: "Close", variant: "secondary" },
  reopen: { label: "Reopen", variant: "secondary" },
  delete: { label: "Delete", variant: "danger" },
};

export function ComplaintActions({ detail }: { detail: ComplaintDetail }) {
  const router = useRouter();
  const [open, setOpen] = useState<ComplaintAction | null>(null);
  const { id, version } = detail.complaint;
  const allowed = new Set(detail.allowedActions);

  const activate = useComplaintMutation(id, () => activateComplaint(id, version));
  const del = useComplaintMutation(id, () => deleteComplaint(id, version));
  const close = useComplaintMutation(id, () => closeComplaint(id, version));
  const reopen = useComplaintMutation(id, () => reopenComplaint(id, version));
  const rate = useComplaintMutation(id, (body: { score: number; feedback?: string }) => rateComplaint(id, body));

  const dismiss = () => {
    setOpen(null);
    [activate, del, close, reopen, rate].forEach((m) => m.reset());
  };

  // The table's order is the display order.
  const shown = (Object.keys(ACTION_BUTTONS) as ComplaintAction[]).filter((a) => allowed.has(a));
  if (shown.length === 0) return null;
  const dialogProps = { detail, open: true, onClose: dismiss };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {shown.map((a) => (
          <Button key={a} variant={ACTION_BUTTONS[a]!.variant} size="sm" onClick={() => setOpen(a)}>
            {ACTION_BUTTONS[a]!.label}
          </Button>
        ))}
      </div>

      {open === "assign" && <AssignWorkersDialog {...dialogProps} mode="assign" />}
      {open === "add_worker" && <AssignWorkersDialog {...dialogProps} mode="add_worker" />}
      {open === "change_worker" && <ChangeWorkerDialog {...dialogProps} />}
      {open === "forward" && <ForwardDialog {...dialogProps} />}
      {open === "edit" && <EditComplaintDialog {...dialogProps} />}
      {open === "reject" && <RejectDialog {...dialogProps} />}
      {open === "resolve" && <ResolveDialog {...dialogProps} />}

      <ConfirmDialog
        open={open === "activate"}
        onClose={dismiss}
        title="Start work on this complaint?"
        description="The requester will be told that work has started."
        confirmLabel="Start work"
        pending={activate.isPending}
        error={activate.error}
        onConfirm={() => activate.mutate(undefined, { onSuccess: dismiss })}
      />
      <ConfirmDialog
        open={open === "delete"}
        onClose={dismiss}
        title="Delete this complaint?"
        description="This can only be done while nobody has been assigned. It cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        pending={del.isPending}
        error={del.error}
        onConfirm={() => del.mutate(undefined, { onSuccess: () => router.replace("/complaints/mine") })}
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
