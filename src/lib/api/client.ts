import type { ZodType } from "zod";

import { env } from "~/env.js";

import { ApiError } from "./errors";
import { buildQueryString, type QueryParams } from "./query";
import { isPublicAuthPath, refreshSession, setRefreshExecutor } from "./refresh";

export interface RequestOptions<T> {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: QueryParams;
  body?: unknown;
  /** Zod schema for the envelope's `data`. */
  schema?: ZodType<T>;
  signal?: AbortSignal;
  /** Set false when a 401 means something other than an expired session (a wrong current password). */
  refreshOn401?: boolean;
}

interface Envelope {
  success?: boolean;
  message?: string;
  data?: unknown;
}

export const apiUrl = (path: string, query?: QueryParams) =>
  `${env.NEXT_PUBLIC_V2_API_BASE}${path}${buildQueryString(query)}`;

/** One HTTP round trip with no refresh handling. Returns `data` or throws ApiError. */
export async function rawRequest<T = unknown>(
  path: string,
  { method = "GET", query, body, schema, signal }: RequestOptions<T> = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(apiUrl(path, query), {
      method,
      credentials: "include",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(0, "Could not reach the server. Check your connection.");
  }

  const envelope = (await res.json().catch(() => ({}))) as Envelope;

  if (!res.ok) {
    throw new ApiError(res.status, envelope.message ?? res.statusText, envelope.data);
  }
  if (!schema) return envelope.data as T;

  const parsed = schema.safeParse(envelope.data);
  if (!parsed.success) {
    throw new ApiError(res.status, "The server sent an unexpected answer.", parsed.error.issues);
  }
  return parsed.data;
}

setRefreshExecutor(async () => {
  await rawRequest("/auth/web/refresh", { method: "POST" });
});

/** Ordinary request: on a 401, refresh once (shared) and retry once. */
export async function request<T = unknown>(path: string, options: RequestOptions<T> = {}): Promise<T> {
  try {
    return await rawRequest<T>(path, options);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401 || options.refreshOn401 === false || isPublicAuthPath(path)) throw e;
    await refreshSession();
    return rawRequest<T>(path, options);
  }
}
