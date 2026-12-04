"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { Button, Field, inputClass } from "~/components/ui";
import { resetSessionExpiry } from "~/lib/api/refresh";
import { queryKeys } from "~/lib/api/query-keys";

import { login } from "./api";
import { authErrorMessage } from "./messages";
import { setSessionId } from "./session";
import { sessionGuard } from "./session-guard";

export interface SignInFormProps {
  onSuccess: () => void;
  onForgotPassword: () => void;
  /** Shown above the form, e.g. "You were signed out". */
  notice?: string;
}

export function SignInForm({ onSuccess, onForgotPassword, notice }: SignInFormProps) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const mutation = useMutation({
    mutationFn: async (body: { email: string; password: string }) => {
      // Hold SESSION_REVOKED until our new session id is stored, then compare.
      const release = sessionGuard.hold();
      try {
        const result = await login(body);
        setSessionId(String(result.sessionId));
        return result;
      } finally {
        release();
      }
    },
    onSuccess: async () => {
      resetSessionExpiry();
      // Always start from fresh metadata for the new session.
      await queryClient.invalidateQueries({ queryKey: queryKeys.metadata });
      onSuccess();
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mutation.isPending) return; // R4: no idempotency keys
    mutation.mutate({ email: email.trim(), password });
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {notice && <p className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">{notice}</p>}
      <Field label="Email" required>
        <input
          type="email"
          autoComplete="username"
          className={inputClass}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <Field label="Password" required>
        <input
          type="password"
          autoComplete="current-password"
          className={inputClass}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      {mutation.isError && (
        <p role="alert" className="text-sm text-red-600">
          {authErrorMessage(mutation.error, "signin")}
        </p>
      )}
      <Button type="submit" className="w-full" loading={mutation.isPending} disabled={!email.trim() || !password}>
        Sign in
      </Button>
      <button type="button" onClick={onForgotPassword} className="w-full text-center text-sm text-blue-600 hover:underline">
        Forgot your password?
      </button>
    </form>
  );
}
