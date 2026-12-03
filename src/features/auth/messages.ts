import { isApiError } from "~/lib/api/errors";

/** Passwords are 8 characters to 72 bytes (guide section 3). */
export function validatePassword(pw: string): string | null {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (new TextEncoder().encode(pw).length > 72) return "Use at most 72 bytes (long passwords with symbols count more).";
  return null;
}

export type AuthContext = "signin" | "code" | "reset";

/** Message for a failed auth call. Branches on status only, never on the server's wording (R1). */
export function authErrorMessage(e: unknown, context: AuthContext): string {
  if (!isApiError(e)) return "Something went wrong. Please try again.";
  if (e.status === 429) return "Too many attempts, try again later.";
  if (e.status === 0) return e.message;
  if (e.status === 401) {
    if (context === "signin") return "Wrong email or password.";
    if (context === "code") return "Wrong email or backup code.";
    return "This reset link has expired. Enter a backup code again.";
  }
  return e.message || "Something went wrong. Please try again.";
}
