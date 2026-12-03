import { beforeEach, describe, expect, it, vi } from "vitest";

import { request } from "./client";
import type { ApiError } from "./errors";
import { resetSessionExpiry, setSessionExpiredHandler } from "./refresh";

const json = (status: number, body: unknown = { success: status < 400, message: "m", data: {} }) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** Fake server: `/x` answers 401 until a refresh has succeeded. */
function fakeServer(opts: { refreshStatus?: number } = {}) {
  let fresh = false;
  const calls: string[] = [];
  const f = vi.fn(async (url: string) => {
    calls.push(url);
    if (url.includes("/auth/web/refresh")) {
      await Promise.resolve();
      if ((opts.refreshStatus ?? 200) === 200) fresh = true;
      return json(opts.refreshStatus ?? 200);
    }
    if (url.includes("/auth/web/login")) return json(401);
    return fresh ? json(200) : json(401);
  });
  vi.stubGlobal("fetch", f);
  return { calls, refreshCount: () => calls.filter((c) => c.includes("/refresh")).length };
}

beforeEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  resetSessionExpiry();
  setSessionExpiredHandler(null);
});

describe("refresh", () => {
  it("ten simultaneous 401s cause one refresh and all succeed", async () => {
    const s = fakeServer();
    const results = await Promise.all(Array.from({ length: 10 }, () => request("/x")));
    expect(results).toHaveLength(10);
    expect(s.refreshCount()).toBe(1);
  });

  it("a failed refresh signs out once", async () => {
    const s = fakeServer({ refreshStatus: 401 });
    const expired = vi.fn();
    setSessionExpiredHandler(expired);
    const out = await Promise.allSettled([request("/x"), request("/y"), request("/z")]);
    expect(out.every((r) => r.status === "rejected")).toBe(true);
    expect(expired).toHaveBeenCalledTimes(1);
    expect(s.refreshCount()).toBe(1);
  });

  it("a login 401 does not refresh", async () => {
    const s = fakeServer();
    const err = await request("/auth/web/login", { method: "POST", body: {} }).catch((e: unknown) => e);
    expect((err as ApiError).status).toBe(401);
    expect(s.refreshCount()).toBe(0);
  });

  it("retries only once", async () => {
    // refresh succeeds but the call still answers 401
    const f = vi.fn(async (url: string) => (url.includes("/refresh") ? json(200) : json(401)));
    vi.stubGlobal("fetch", f);
    await expect(request("/x")).rejects.toMatchObject({ status: 401 });
    expect(f).toHaveBeenCalledTimes(3);
  });
});
