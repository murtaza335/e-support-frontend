import { TRPCError } from "@trpc/server";
import { z } from "zod";

export async function fetchAndValidate<
  T extends {
    success: boolean;
    message: string;
  }
>(
  promise: Promise<Response>,
  schema: z.ZodType<T>
): Promise<T> {
  try {
    const res = await promise;

    const json: unknown = await res.json();

    const validated = schema.parse(json);

    if (!res.ok) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: validated.message,
      });
    }

    if (!validated.success) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: validated.message,
      });
    }

    return validated;
  } catch (error) {
    if (error instanceof TRPCError) {
      throw error;
    }

    if (error instanceof z.ZodError) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Invalid response from backend",
      });
    }

    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Unexpected server error",
      cause: error,
    });
  }
}