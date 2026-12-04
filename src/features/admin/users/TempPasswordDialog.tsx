"use client";

import { useState } from "react";

import { Button, Dialog } from "~/components/ui";

/**
 * Shows a temporary password once. The password lives only in the parent's state and the parent
 * drops it in `onClose`: it is never cached, stored or logged.
 */
export function TempPasswordDialog({ name, password, onClose }: { name: string; password: string | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const close = () => {
    setCopied(false);
    onClose();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password ?? "");
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <Dialog
      open={password !== null}
      onOpenChange={(o) => !o && close()}
      title="Temporary password"
      footer={<Button onClick={close}>I have passed it on</Button>}
    >
      <div className="space-y-3 text-sm text-gray-700">
        <p>
          Give this password to <span className="font-medium">{name}</span>. It is shown only once and cannot be looked up again.
        </p>
        <p className="select-all rounded-lg bg-gray-50 p-3 text-center font-mono text-base text-gray-900">{password}</p>
        <Button variant="secondary" size="sm" onClick={() => void copy()}>
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </Dialog>
  );
}
