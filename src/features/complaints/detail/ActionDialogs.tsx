"use client";

import { Star } from "lucide-react";
import { useState } from "react";

import { Button, Dialog, Field, inputClass } from "~/components/ui";
import { isApiError } from "~/lib/api/errors";
import { cn } from "~/lib/cn";

export const errorText = (e: unknown) => (isApiError(e) ? e.message : e ? "Something went wrong. Please try again." : null);

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  variant?: "primary" | "danger";
  pending: boolean;
  error: unknown;
  onConfirm: () => void;
  /** Extra guidance shown with the error, for example "you can rate it now". */
  errorHint?: string;
}

/** Confirm dialog for delete, close and reopen. The submit button is locked while running (R4). */
export function ConfirmDialog(p: ConfirmDialogProps) {
  const message = errorText(p.error);
  return (
    <Dialog
      open={p.open}
      onOpenChange={(o) => !o && !p.pending && p.onClose()}
      title={p.title}
      description={p.description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={p.onClose} disabled={p.pending}>
            Cancel
          </Button>
          <Button variant={p.variant ?? "primary"} loading={p.pending} onClick={p.onConfirm}>
            {p.confirmLabel}
          </Button>
        </>
      }
    >
      {message && (
        <p role="alert" className="text-sm text-red-600">
          {message}
          {p.errorHint && <span className="mt-1 block text-gray-600">{p.errorHint}</span>}
        </p>
      )}
    </Dialog>
  );
}

export const FEEDBACK_MAX = 2000;

export interface RateDialogProps {
  open: boolean;
  onClose: () => void;
  pending: boolean;
  error: unknown;
  onSubmit: (body: { score: number; feedback?: string }) => void;
}

/** Stars 1 to 5 and optional feedback up to 2000 characters. A rating is given once. */
export function RateDialog({ open, onClose, pending, error, onSubmit }: RateDialogProps) {
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState("");
  const message = errorText(error);
  const feedbackTrimmed = feedback.trim();

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !pending && onClose()}
      title="Rate this resolution"
      description="You can rate once, after the complaint is resolved."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button
            loading={pending}
            disabled={score === 0}
            onClick={() => onSubmit({ score, ...(feedbackTrimmed ? { feedback: feedbackTrimmed } : {}) })}
          >
            Submit rating
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div role="radiogroup" aria-label="Score" className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={score === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onClick={() => setScore(n)}
              className="rounded p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <Star className={cn("h-7 w-7", n <= score ? "fill-yellow-400 text-yellow-400" : "text-gray-300")} aria-hidden />
            </button>
          ))}
        </div>
        <Field label="Feedback (optional)" hint={`${feedback.length}/${FEEDBACK_MAX}`}>
          <textarea
            className={inputClass}
            rows={4}
            maxLength={FEEDBACK_MAX}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
        </Field>
        {message && (
          <p role="alert" className="text-sm text-red-600">
            {message}
          </p>
        )}
      </div>
    </Dialog>
  );
}
