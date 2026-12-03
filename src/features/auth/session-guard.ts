import { getSessionId } from "./session";

export interface SessionGuardOptions {
  getSessionId: () => string | null;
  /** The session is over: clear state and go to /signin. */
  onSignedOut: () => void;
  /** We have no stored session id, so verify against the server instead of signing out. */
  onUnknownSession: () => void;
}

/**
 * Decides what a SESSION_REVOKED { activeSessionId } event means (guide section 3).
 * - null: signed out (deactivation or admin reset).
 * - a different id: signed out elsewhere.
 * - the same id: nothing.
 * - while a sign-in or password change runs, the event is held until it ends, because the
 *   socket may report the new session before the HTTP response gives us its id.
 */
export function createSessionGuard(options: SessionGuardOptions) {
  let holds = 0;
  let pending: { activeSessionId: string | null } | null = null;
  let handler = options;

  const evaluate = (activeSessionId: string | null) => {
    if (activeSessionId === null) return handler.onSignedOut();
    const mine = handler.getSessionId();
    if (mine === null) return handler.onUnknownSession();
    if (mine !== activeSessionId) handler.onSignedOut();
  };

  return {
    configure(next: Partial<SessionGuardOptions>) {
      handler = { ...handler, ...next };
    },
    handleRevoked(activeSessionId: string | null) {
      if (holds > 0) {
        pending = { activeSessionId };
        return;
      }
      evaluate(activeSessionId);
    },
    /** Call before a sign-in or password change; call the returned function once the new id is stored. */
    hold(): () => void {
      holds += 1;
      let released = false;
      return () => {
        if (released) return;
        released = true;
        holds -= 1;
        if (holds === 0 && pending) {
          const { activeSessionId } = pending;
          pending = null;
          evaluate(activeSessionId);
        }
      };
    },
  };
}

/** The app-wide guard. The shell configures its handlers. */
export const sessionGuard = createSessionGuard({
  getSessionId,
  onSignedOut: () => undefined,
  onUnknownSession: () => undefined,
});
