const KEY = "esupport:sessionId";

/**
 * The session id is not a secret: it is only compared with SESSION_REVOKED events.
 * Tokens stay in httpOnly cookies and never touch the page (R10).
 */
export function getSessionId(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setSessionId(id: string): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* storage unavailable: the metadata check covers a missing id */
  }
}

export function clearSessionId(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}
