import { z } from "zod";

import { request } from "~/lib/api/client";

const loginSchema = z
  .object({ sessionId: z.union([z.string(), z.number()]).transform(String) })
  .passthrough();
const resetTokenSchema = z.object({ resetToken: z.string() });

export const login = (body: { email: string; password: string }) =>
  request("/auth/web/login", { method: "POST", body, schema: loginSchema });

export const logout = () => request("/auth/web/logout", { method: "POST" });

export const loginWithCode = (body: { email: string; code: string }) =>
  request("/auth/login-with-code", { method: "POST", body, schema: resetTokenSchema });

export const updatePassword = (body: { resetToken: string; newPassword: string }) =>
  request("/auth/update-password", { method: "POST", body });
