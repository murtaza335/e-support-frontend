import { z } from "zod";

import { request } from "~/lib/api/client";

const changedSchema = z.object({ sessionId: z.union([z.number(), z.string()]) });

/** A 401 here means a wrong current password, so it must not trigger a session refresh. */
export const changePassword = (body: { currentPassword: string; newPassword: string }) =>
  request("/auth/web/change-password", { method: "POST", body, schema: changedSchema, refreshOn401: false });

const codesSchema = z.object({ codes: z.array(z.string()) });

/** Replaces every earlier code. The plain codes come back only this once. */
export const generateCodes = () => request("/auth/generate-codes", { method: "POST", schema: codesSchema });
