import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { httpStatusToTRPCCode } from "./trpcStatusCodeMapping";
import util from "util";

export async function fetchAndValidate<
  T extends {
    success: boolean;
    message: string;
  }
>(
  promise: Promise<Response>,
  schema: z.ZodType<T>
): Promise<T> {
  let res: Response;

  try {
    res = await promise;
  } catch (error) {
    // network-level failure (fetch itself threw)
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to reach backend",
      cause: error,
    });
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch (error) {
    throw new TRPCError({
      code: httpStatusToTRPCCode(res.status),
      message: `Backend error: ${res.status} ${res.statusText}`,
      cause: error,
    });
  }

  // console.log(util.inspect(json, { showHidden: false, depth: null, colors: true }));

  // if the response wasn't ok, prefer the real HTTP status code mapping
  // (don't force everything into BAD_REQUEST — 401/403/404/etc matter)
  if (!res.ok) {
    // try to extract a message from the body if it matches the schema shape,
    // otherwise fall back to statusText
    const parsedAttempt = schema.safeParse(json);
    const message =
      parsedAttempt.success && parsedAttempt.data.message
        ? parsedAttempt.data.message
        : res.statusText || `Backend error: ${res.status}`;

    throw new TRPCError({
      code: httpStatusToTRPCCode(res.status),
      message,
    });
  }

  let validated: T;
  try {
    validated = schema.parse(json);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error(
        "❌ Schema Validation Failed! Issues:", 
        util.inspect(error.format(), { depth: null, colors: true })
      );
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Invalid response from backend",
        cause: error,
      });
    }
    throw error;
  }

  if (!validated.success) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: validated.message,
    });
  }

  return validated;
}