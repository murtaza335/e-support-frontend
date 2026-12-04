"use client";

import { Button, Dialog } from "~/components/ui";
import { errorText } from "~/features/complaints/detail/ActionDialogs";
import { privilegeLabel } from "~/features/permissions/labels";

import type { ImpactPreview } from "./impact";

export interface ImpactPreviewDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  confirmLabel: string;
  preview: ImpactPreview | null;
  pending?: boolean;
  /** Error from applying the change (other than a blocked preview, which replaces `preview`). */
  error?: unknown;
  onConfirm: () => void;
  /** Extra warning shown above the lists, e.g. "Retiring a field is final." */
  note?: string;
  danger?: boolean;
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section>
    <h3 className="mb-1 text-sm font-medium text-gray-900">{title}</h3>
    {children}
  </section>
);

const node = (n: { name: string } | null) => (n ? n.name : "Triage team");

export function ImpactPreviewDialog({ open, onClose, title, confirmLabel, preview, pending, error, onConfirm, note, danger }: ImpactPreviewDialogProps) {
  const blocked = preview?.blocked ?? null;
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !pending && onClose()}
      title={title}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {blocked ? "Close" : "Cancel"}
          </Button>
          {/* A blocked change cannot be confirmed: no button. */}
          {!blocked && preview && (
            <Button variant={danger ? "danger" : "primary"} loading={pending} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          )}
        </>
      }
    >
      {!preview ? null : (
        <div className="space-y-4 text-sm text-gray-700">
          {blocked && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
              {blocked.reason}
            </p>
          )}
          {note && !blocked && <p className="rounded-lg bg-amber-50 p-3 text-amber-900">{note}</p>}

          {preview.affectedUsers.length > 0 && (
            <Section title={`People who lose access (${preview.affectedUsers.length})`}>
              <ul className="space-y-1">
                {preview.affectedUsers.map((u) => (
                  <li key={u.userId}>
                    <span className="font-medium">{u.name}</span>
                    {u.lostKeys.length > 0 && <span className="block text-xs text-gray-500">Loses: {u.lostKeys.map(privilegeLabel).join(", ")}</span>}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {preview.ownerChanges.length > 0 && (
            <Section title="Categories that change owner">
              <ul className="space-y-1">
                {preview.ownerChanges.map((c) => (
                  <li key={c.nodeId}>
                    {c.path.join(" › ")}: {node(c.from)} → {node(c.to)}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {(preview.archived.teams.length > 0 || preview.archived.nodes.length > 0) && (
            <Section title="Also archived">
              <ul className="space-y-1">
                {preview.archived.teams.map((t) => (
                  <li key={`t${t.id}`}>Team: {t.name}</li>
                ))}
                {preview.archived.nodes.map((n) => (
                  <li key={`n${n.id}`}>Category: {n.path ? n.path.join(" › ") : n.name}</li>
                ))}
              </ul>
            </Section>
          )}

          {(preview.releasedComplaints.length > 0 || preview.releasedHiddenCount > 0) && (
            <Section title="Complaints released from their workers">
              <ul className="space-y-1">
                {preview.releasedComplaints.map((c) => (
                  <li key={`${c.complaintId}-${c.userId}`}>
                    #{c.complaintId} {c.title}
                    {c.returnsToWaiting && <span className="text-xs text-gray-500"> (goes back to waiting for assignment)</span>}
                  </li>
                ))}
              </ul>
              {preview.releasedHiddenCount > 0 && (
                <p className="mt-1 text-xs text-gray-500">And {preview.releasedHiddenCount} more that you cannot see.</p>
              )}
            </Section>
          )}

          {!blocked &&
            preview.affectedUsers.length === 0 &&
            preview.ownerChanges.length === 0 &&
            preview.archived.teams.length === 0 &&
            preview.archived.nodes.length === 0 &&
            preview.releasedComplaints.length === 0 &&
            preview.releasedHiddenCount === 0 && <p>Nothing else is affected.</p>}

          {error !== undefined && error !== null && (
            <p role="alert" className="text-red-600">
              {errorText(error)}
            </p>
          )}
        </div>
      )}
    </Dialog>
  );
}
