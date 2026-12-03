import type { QueryClient } from "@tanstack/react-query";

import { logout } from "./api";
import { clearSessionId } from "./session";

export type SignInReason = "revoked" | "expired";

/** Local clean-up shared by every way a session can end. Never keeps the previous user's data (R10). */
export function clearLocalSession(queryClient: QueryClient) {
  clearSessionId();
  queryClient.clear();
}

/** The user chose to sign out. The server always answers 200; a network failure must not trap them. */
export async function signOut(queryClient: QueryClient, goToSignIn: (path: string) => void) {
  try {
    await logout();
  } catch {
    /* the cookies expire on their own; continue locally */
  }
  clearLocalSession(queryClient);
  goToSignIn("/signin");
}

/** The session ended without the user asking: show a notice on the sign-in page. */
export function endSession(queryClient: QueryClient, goToSignIn: (path: string) => void, reason: SignInReason) {
  clearLocalSession(queryClient);
  goToSignIn(`/signin?reason=${reason}`);
}

export const signInNotice = (reason: string | null | undefined): string | undefined =>
  reason === "revoked"
    ? "You were signed out because your account was signed in somewhere else or changed."
    : reason === "expired"
      ? "Your session expired. Please sign in again."
      : undefined;
