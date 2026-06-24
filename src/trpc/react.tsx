"use client";

import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { httpBatchStreamLink, loggerLink, type TRPCLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import { type inferRouterInputs, type inferRouterOutputs } from "@trpc/server";
import { observable } from "@trpc/server/observable";  // added this
import { useState } from "react";
import SuperJSON from "superjson";

import { type AppRouter } from "~/server/api/root";
import { createQueryClient } from "./query-client";

let clientQueryClientSingleton: QueryClient | undefined = undefined;
const getQueryClient = () => {
  if (typeof window === "undefined") {
    // Server: always make a new query client
    return createQueryClient();
  }
  // Browser: use singleton pattern to keep the same query client
  clientQueryClientSingleton ??= createQueryClient();

  return clientQueryClientSingleton;
};

// shared module-level state for the refresh link
let refreshPromise: Promise<boolean> | null = null;

export const api = createTRPCReact<AppRouter>();

/**
 * Inference helper for inputs.
 *
 * @example type HelloInput = RouterInputs['example']['hello']
 */
export type RouterInputs = inferRouterInputs<AppRouter>;

/**
 * Inference helper for outputs.
 *
 * @example type HelloOutput = RouterOutputs['example']['hello']
 */
export type RouterOutputs = inferRouterOutputs<AppRouter>;

async function performRefresh(): Promise<boolean> {
  // if a refresh is already in flight, wait for it instead of starting a new one
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${getBaseUrl()}/api/trpc/auth.refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "0": { json: null } }),
      });
      return res.ok;
    } catch (err) {
      console.error("[tRPC] Refresh request failed", err);
      return false;
    } finally {
      // clear after a short delay so other ops queued right around the same
      // time can still piggyback on the result before a fresh attempt starts
      setTimeout(() => {
        refreshPromise = null;
      }, 0);
    }
  })();

  return refreshPromise;
}

async function logoutAndRedirect() {
  try {
    await fetch(`${getBaseUrl()}/api/auth.logout`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ "0": { json: null } }),
    });
  } catch {
    // ignore — we're redirecting regardless
  } finally {
    window.location.href = "/signin";
  }
}

// i am adding this function, nothing else changed in this file
const refreshLink: TRPCLink<AppRouter> = () => {
  return ({ next, op }) => {
    return observable((observer) => {
      console.log(`[tRPC] ▶ ${op.type} "${op.path}" started`);

      return next(op).subscribe({
        next: (value) => {
          console.log(`[tRPC] ✅ ${op.type} "${op.path}" succeeded`);
          observer.next(value);
        },
        complete: observer.complete.bind(observer),
        error: (err) => {
          if (err?.data?.httpStatus === 401) {
            console.warn(`[tRPC] 🔒 "${op.path}" got 401 — attempting token refresh`);

            void (async () => {
              const refreshed = await performRefresh();

              if (!refreshed) {
                console.error(`[tRPC] ❌ Refresh failed — logging out`);
                await logoutAndRedirect();
                return;
              }

              // retry the original request once
              next(op).subscribe({
                next: (value) => observer.next(value),
                complete: observer.complete.bind(observer),
                error: (retryErr) => {
                  if (retryErr?.data?.httpStatus === 401) {
                    void (async () => {
                      console.error(`[tRPC] ❌ Still 401 after refresh — logging out`);
                      await logoutAndRedirect();
                    })();
                  } else {
                    observer.error(retryErr);
                  }
                },
              });
            })();
          } else {
            console.error(`[tRPC] ❌ "${op.path}" failed with status ${err?.data?.httpStatus}`, err);
            observer.error(err);
          }
        },
      });
    });
  };
};

export function TRPCReactProvider(props: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  const [trpcClient] = useState(() =>
    api.createClient({
      links: [
        loggerLink({
          enabled: (op) =>
            process.env.NODE_ENV === "development" ||
            (op.direction === "down" && op.result instanceof Error),
        }),
        refreshLink, // added this link to handle 401 errors and refresh the token
        httpBatchStreamLink({
          transformer: SuperJSON,
          url: getBaseUrl() + "/api/trpc",
          headers: () => {
            const headers = new Headers();
            headers.set("x-trpc-source", "nextjs-react");
            return headers;
          },
        }),
      ],
    }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <api.Provider client={trpcClient} queryClient={queryClient}>
        {props.children}
      </api.Provider>
    </QueryClientProvider>
  );
}

function getBaseUrl() {
  if (typeof window !== "undefined") return window.location.origin;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return `http://localhost:${process.env.PORT ?? 3000}`;
}