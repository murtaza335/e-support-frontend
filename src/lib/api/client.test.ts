import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { ApiError, getInvalidFields, getMissingKeys } from "./errors";
import { buildQueryString } from "./query";
import { rawRequest } from "./client";

const reply = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }),
  );

afterEach(() => vi.unstubAllGlobals());

describe("buildQueryString", () => {
  it("drops empty values and joins arrays", () => {
    expect(buildQueryString({ a: "", b: undefined, c: null, d: [], e: 0, f: false, g: [1, 2] })).toBe(
      "?e=0&f=false&g=1%2C2",
    );
    expect(buildQueryString({ a: "" })).toBe("");
  });
});

describe("rawRequest", () => {
  it("returns data and sends credentials", async () => {
    const f = reply(200, { success: true, message: "ok", data: { n: 1 } });
    vi.stubGlobal("fetch", f);
    const out = await rawRequest("/x", { schema: z.object({ n: z.number() }), query: { q: "a", z: "" } });
    expect(out).toEqual({ n: 1 });
    expect(f).toHaveBeenCalledWith("/v2/api/x?q=a", expect.objectContaining({ credentials: "include" }));
  });

  it("throws ApiError carrying status and data", async () => {
    vi.stubGlobal("fetch", reply(400, { success: false, message: "bad", data: { invalidFields: [{ key: "k", code: "required" }] } }));
    const err = await rawRequest("/x").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(400);
    expect(getInvalidFields(err)).toEqual([{ key: "k", code: "required" }]);
  });

  it("reads missingKeys only from a 403", async () => {
    vi.stubGlobal("fetch", reply(403, { success: false, message: "no", data: { missingKeys: ["a.b"] } }));
    const err = await rawRequest("/x").catch((e: unknown) => e);
    expect(getMissingKeys(err)).toEqual(["a.b"]);
    expect(getInvalidFields(err)).toEqual([]);
  });

  it("rejects data that fails the schema", async () => {
    vi.stubGlobal("fetch", reply(200, { success: true, message: "", data: { n: "x" } }));
    await expect(rawRequest("/x", { schema: z.object({ n: z.number() }) })).rejects.toBeInstanceOf(ApiError);
  });
});
