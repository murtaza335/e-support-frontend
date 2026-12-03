"use client";

import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { Button, Field, inputClass } from "~/components/ui";
import { setSessionId } from "~/features/auth/session";
import { validatePassword } from "~/features/auth/messages";
import { hasStatus, isApiError } from "~/lib/api/errors";

import { changePassword } from "./api";

export function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const change = useMutation({
    mutationFn: changePassword,
    onSuccess: (data) => {
      // The new session id replaces the old one, or this browser would treat the next
      // SESSION_REVOKED as its own and sign out. Other devices are signed out by the server.
      setSessionId(String(data.sessionId));
      setCurrent("");
      setNext("");
      setConfirm("");
      setDone(true);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (change.isPending) return;
    setDone(false);
    const found = validatePassword(next) ?? (next !== confirm ? "The two passwords do not match." : null) ?? (next === current ? "Choose a password different from your current one." : null);
    setProblem(found);
    if (found) return;
    change.mutate({ currentPassword: current, newPassword: next });
  };

  const serverMessage = change.isError
    ? hasStatus(change.error, 401)
      ? "Your current password is not correct."
      : isApiError(change.error)
        ? change.error.message
        : "Could not change the password. Try again."
    : null;

  return (
    <form onSubmit={submit} noValidate className="max-w-md space-y-4">
      <p className="text-sm text-gray-600">Changing your password signs you out on your other devices. You stay signed in here.</p>
      <Field label="Current password" required>
        <input type="password" autoComplete="current-password" className={inputClass} value={current} onChange={(e) => setCurrent(e.target.value)} />
      </Field>
      <Field label="New password" required hint="8 characters or more.">
        <input type="password" autoComplete="new-password" className={inputClass} value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <Field label="Confirm new password" required error={problem ?? undefined}>
        <input type="password" autoComplete="new-password" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      {serverMessage && (
        <p role="alert" className="text-sm text-red-600">
          {serverMessage}
        </p>
      )}
      {done && (
        <p role="status" className="text-sm text-green-700">
          Password changed.
        </p>
      )}
      <Button type="submit" loading={change.isPending} disabled={!current || !next || !confirm}>
        Change password
      </Button>
    </form>
  );
}
