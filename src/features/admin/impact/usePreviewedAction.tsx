"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { ImpactPreviewDialog } from "./ImpactPreviewDialog";
import { getImpactFromError, impactPreviewSchema, type ImpactPreview } from "./impact";

interface Options<A> {
  title: string;
  confirmLabel: string;
  note?: string;
  danger?: boolean;
  /** Calls the endpoint with `?preview=true` and returns its data. */
  preview: (arg: A) => Promise<unknown>;
  /** Applies the change for real. */
  apply: (arg: A) => Promise<unknown>;
  onDone?: () => void;
}

/**
 * Preview first, apply after a yes. A 409 carrying a blocked preview, from either step, turns
 * the dialog into the blocked view with no confirm button (guide 4).
 */
export function usePreviewedAction<A>(o: Options<A>) {
  const [arg, setArg] = useState<A | null>(null);
  const [preview, setPreview] = useState<ImpactPreview | null>(null);

  const reset = () => {
    setArg(null);
    setPreview(null);
    previewCall.reset();
    applyCall.reset();
  };

  const previewCall = useMutation({
    mutationFn: o.preview,
    onSuccess: (data) => {
      const parsed = impactPreviewSchema.safeParse(data);
      setPreview(parsed.success ? parsed.data : impactPreviewSchema.parse({}));
    },
    onError: (e) => {
      const blocked = getImpactFromError(e);
      if (blocked) setPreview(blocked);
    },
  });
  const applyCall = useMutation({
    mutationFn: o.apply,
    onSuccess: () => {
      reset();
      o.onDone?.();
    },
    onError: (e) => {
      const blocked = getImpactFromError(e);
      if (blocked) setPreview(blocked);
    },
  });

  const start = (a: A) => {
    if (previewCall.isPending) return;
    setArg(a);
    setPreview(null);
    applyCall.reset();
    previewCall.mutate(a);
  };

  // A preview that failed for another reason (no permission, network) never opens the dialog:
  // the caller shows `error` next to the button instead, so there is no confirm for an unknown impact.
  const open = arg !== null && preview !== null;

  const dialog = (
    <ImpactPreviewDialog
      open={open}
      onClose={reset}
      title={o.title}
      confirmLabel={o.confirmLabel}
      note={o.note}
      danger={o.danger}
      preview={preview}
      pending={applyCall.isPending}
      error={applyCall.isError && !getImpactFromError(applyCall.error) ? applyCall.error : null}
      onConfirm={() => arg !== null && !applyCall.isPending && applyCall.mutate(arg)}
    />
  );

  return { start, dialog, loading: previewCall.isPending, error: previewCall.isError && !preview ? previewCall.error : null };
}
