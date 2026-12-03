"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { isApiError } from "~/lib/api/errors";

/** Do not retry answers that will not change (4xx); retry network and server errors twice. */
export const shouldRetry = (failureCount: number, error: unknown) => {
  if (isApiError(error) && error.status >= 400 && error.status < 500) return false;
  return failureCount < 2;
};

export function createV2QueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, refetchOnWindowFocus: true, staleTime: 15_000 },
      mutations: { retry: false },
    },
  });
}

/** Own query client for the v2 screens, separate from the v1 tRPC one that stays until task 8.1. */
export function V2Providers({ children }: { children: ReactNode }) {
  const [client] = useState(createV2QueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
