"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button, Dialog } from "~/components/ui";
import { isApiError } from "~/lib/api/errors";
import { queryKeys } from "~/lib/api/query-keys";

import { generateCodes } from "./api";

/**
 * Generates backup codes and shows them once. Codes live only in this component's state and are
 * dropped when the dialog closes: never cached, never logged.
 */
export function BackupCodesDialog({ open, onClose, hadCodes }: { open: boolean; onClose: () => void; hadCodes: boolean }) {
  const queryClient = useQueryClient();
  const [codes, setCodes] = useState<string[] | null>(null);
  const [copied, setCopied] = useState(false);

  const generate = useMutation({
    mutationFn: generateCodes,
    // Not stored in the query cache: the result is copied to local state and the mutation reset.
    onSuccess: (data) => {
      setCodes(data.codes);
      void queryClient.invalidateQueries({ queryKey: queryKeys.metadata });
    },
  });

  const close = () => {
    setCodes(null);
    setCopied(false);
    generate.reset();
    onClose();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText((codes ?? []).join("\n"));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !generate.isPending && close()}
      title={codes ? "Your backup codes" : "Backup security codes"}
      footer={
        codes ? (
          <Button onClick={close}>I have saved them</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={close} disabled={generate.isPending}>
              Cancel
            </Button>
            <Button loading={generate.isPending} onClick={() => generate.mutate()}>
              {hadCodes ? "Replace my codes" : "Create codes"}
            </Button>
          </>
        )
      }
    >
      {codes ? (
        <div className="space-y-3">
          <p className="text-sm text-gray-700">Save these now. They are shown only once. Each code works one time if you forget your password.</p>
          <ul className="grid grid-cols-2 gap-2 rounded-lg bg-gray-50 p-3 font-mono text-sm">
            {codes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <Button variant="secondary" size="sm" onClick={() => void copy()}>
            {copied ? "Copied" : "Copy all"}
          </Button>
        </div>
      ) : (
        <div className="space-y-3 text-sm text-gray-700">
          <p>Backup codes let you recover your account if you forget your password.</p>
          {hadCodes && <p className="font-medium text-amber-700">New codes replace your old ones. The old codes stop working.</p>}
          {generate.isError && (
            <p role="alert" className="text-red-600">
              {isApiError(generate.error) ? generate.error.message : "Could not create codes. Try again."}
            </p>
          )}
        </div>
      )}
    </Dialog>
  );
}

/** Banner for people who have never created codes. Not dismissed for good: it asks again next visit. */
export function BackupCodesPrompt({ isCodeGenerated }: { isCodeGenerated: boolean }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  // The dialog stays mounted even after the banner goes away: creating codes flips
  // isCodeGenerated, and the one-time codes must stay visible until the person closes it.
  const showBanner = !isCodeGenerated && !hidden;
  return (
    <>
      {showBanner && (
        <div role="region" aria-label="Backup codes" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <span>You have no backup codes yet. Create them so you can recover your account.</span>
          <span className="flex gap-2">
            <Button size="sm" onClick={() => setOpen(true)}>
              Create codes
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setHidden(true)}>
              Later
            </Button>
          </span>
        </div>
      )}
      <BackupCodesDialog open={open} hadCodes={false} onClose={() => setOpen(false)} />
    </>
  );
}
