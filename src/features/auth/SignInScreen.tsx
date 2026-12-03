"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { RecoveryForm } from "./RecoveryForm";
import { SignInForm } from "./SignInForm";
import { signInNotice } from "./session-actions";

export function SignInScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"signin" | "recovery">("signin");
  const [justReset, setJustReset] = useState(false);

  const notice = justReset ? "Password updated. Sign in with your new password." : signInNotice(params.get("reason"));

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Image src="/nust-seeklogo.png" alt="NUST logo" width={48} height={48} className="h-12 w-12" priority />
          <h1 className="text-xl font-bold text-gray-900">NUST E-Support</h1>
          <p className="text-sm text-gray-500">{mode === "signin" ? "Sign in to continue" : "Reset your password"}</p>
        </div>
        {mode === "signin" ? (
          <SignInForm
            notice={notice}
            onSuccess={() => router.replace("/")}
            onForgotPassword={() => {
              setJustReset(false);
              setMode("recovery");
            }}
          />
        ) : (
          <RecoveryForm
            onBack={() => setMode("signin")}
            onDone={() => {
              setJustReset(true);
              setMode("signin");
            }}
          />
        )}
      </div>
    </div>
  );
}
