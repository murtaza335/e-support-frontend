import { ApiError } from "./errors";

/** Calls that must never trigger a refresh: a 401 there is a form error (guide section 3). */
const PUBLIC_AUTH_PATHS = [
  "/auth/web/login",
  "/auth/web/refresh",
  "/auth/web/logout",
  "/auth/login-with-code",
  "/auth/update-password",
];

export const isPublicAuthPath = (path: string) =>
  PUBLIC_AUTH_PATHS.some((p) => path === p || path.startsWith(`${p}?`));

const LOCK_NAME = "esupport-refresh";
const LAST_REFRESH_KEY = "esupport:lastRefreshAt";

type Doer = () => Promise<void>;

let doRefresh: Doer | null = null;
let inflight: Promise<void> | null = null;
let onExpired: (() => void) | null = null;
let expiredReported = false;

/** Registered by the app shell: clears local state and goes to /signin. */
export function setSessionExpiredHandler(fn: (() => void) | null) {
  onExpired = fn;
}

/** Call after a successful sign-in so a later expiry is reported again. */
export function resetSessionExpiry() {
  expiredReported = false;
}

/** The HTTP call itself is injected by client.ts to avoid a circular import. */
export function setRefreshExecutor(fn: Doer | null) {
  doRefresh = fn;
}

function readLastRefresh(): number {
  try {
    return Number(localStorage.getItem(LAST_REFRESH_KEY) ?? 0);
  } catch {
    return 0;
  }
}

async function refreshOnce(): Promise<void> {
  if (!doRefresh) throw new Error("Refresh executor is not set");
  const run = doRefresh;
  const waitingSince = Date.now();

  const work = async () => {
    // Another tab refreshed while we waited for the lock: its cookies are already fresh.
    if (readLastRefresh() >= waitingSince) return;
    await run();
    try {
      localStorage.setItem(LAST_REFRESH_KEY, String(Date.now()));
    } catch {
      /* storage unavailable: the lock alone still protects us */
    }
  };

  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (locks) await locks.request(LOCK_NAME, work);
  else await work();
}

/** One shared refresh for every caller. A 401 ends the session exactly once. */
export function refreshSession(): Promise<void> {
  inflight ??= refreshOnce()
    .catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 401 && !expiredReported) {
        expiredReported = true;
        onExpired?.();
      }
      throw e;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}
