"use client";

import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { Button, Field, inputClass } from "~/components/ui";
import { hasStatus } from "~/lib/api/errors";

import { loginWithCode, updatePassword } from "./api";
import { authErrorMessage, validatePassword } from "./messages";

export interface RecoveryFormProps {
  /** Called after the password was changed: the parent shows sign-in with a notice. */
  onDone: () => void;
  onBack: () => void;
}

/** Backup codes look like XXXXX-XXXXX; accept lower case and stray spaces. */
export const normalizeCode = (raw: string) => raw.trim().toUpperCase();

export function RecoveryForm({ onDone, onBack }: RecoveryFormProps) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const codeLogin = useMutation({
    mutationFn: loginWithCode,
    onSuccess: ({ resetToken: token }) => {
      setResetToken(token);
      setCode("");
    },
  });

  const reset = useMutation({
    mutationFn: updatePassword,
    onSuccess: () => {
      // The token is single-use and every session was ended: drop it and sign in again.
      setResetToken(null);
      onDone();
    },
    onError: (e) => {
      // The 10-minute pass ran out: back to step one.
      if (hasStatus(e, 401)) setResetToken(null);
    },
  });

  const submitCode = (e: FormEvent) => {
    e.preventDefault();
    if (codeLogin.isPending) return;
    reset.reset();
    codeLogin.mutate({ email: email.trim(), code: normalizeCode(code) });
  };

  const submitPassword = (e: FormEvent) => {
    e.preventDefault();
    if (reset.isPending || !resetToken) return;
    const problem = validatePassword(password) ?? (password !== confirm ? "The two passwords do not match." : null);
    setLocalError(problem);
    if (problem) return;
    reset.mutate({ resetToken, newPassword: password });
  };

  if (resetToken) {
    return (
      <form onSubmit={submitPassword} className="space-y-4" noValidate>
        <p className="text-sm text-gray-600">Choose a new password. You have 10 minutes. Every device will be signed out.</p>
        <Field label="New password" required hint="8 characters or more.">
          <input type="password" autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label="Confirm new password" required>
          <input type="password" autoComplete="new-password" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        {(localError ?? reset.isError) && (
          <p role="alert" className="text-sm text-red-600">
            {localError ?? authErrorMessage(reset.error, "reset")}
          </p>
        )}
        <Button type="submit" className="w-full" loading={reset.isPending} disabled={!password || !confirm}>
          Set new password
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={submitCode} className="space-y-4" noValidate>
      <p className="text-sm text-gray-600">Enter your email and one of your backup codes. Each code works once.</p>
      {reset.isError && hasStatus(reset.error, 401) && (
        <p role="alert" className="rounded-lg bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
          {authErrorMessage(reset.error, "reset")}
        </p>
      )}
      <Field label="Email" required>
        <input type="email" autoComplete="username" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Backup code" required hint="Looks like ABCDE-12345.">
        <input type="text" autoComplete="off" spellCheck={false} className={inputClass} value={code} onChange={(e) => setCode(e.target.value)} />
      </Field>
      {codeLogin.isError && (
        <p role="alert" className="text-sm text-red-600">
          {authErrorMessage(codeLogin.error, "code")}
        </p>
      )}
      <Button type="submit" className="w-full" loading={codeLogin.isPending} disabled={!email.trim() || !code.trim()}>
        Continue
      </Button>
      <button type="button" onClick={onBack} className="w-full text-center text-sm text-blue-600 hover:underline">
        Back to sign in
      </button>
    </form>
  );
}
