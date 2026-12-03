import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "~/lib/api/errors";

import { authErrorMessage, validatePassword } from "./messages";
import { SignInForm } from "./SignInForm";
import { getSessionId } from "./session";

const json = (status: number, data: unknown = {}) =>
  new Response(JSON.stringify({ success: status < 400, message: "m", data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const wrap = (ui: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>
);

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("validatePassword", () => {
  it("enforces 8 characters and 72 bytes", () => {
    expect(validatePassword("short")).not.toBeNull();
    expect(validatePassword("longenough")).toBeNull();
    expect(validatePassword("é".repeat(37))).not.toBeNull(); // 74 bytes
    expect(validatePassword("a".repeat(72))).toBeNull();
  });
});

describe("authErrorMessage", () => {
  it("maps by status, not by message text", () => {
    expect(authErrorMessage(new ApiError(401, "anything"), "signin")).toBe("Wrong email or password.");
    expect(authErrorMessage(new ApiError(429, "x"), "signin")).toBe("Too many attempts, try again later.");
    expect(authErrorMessage(new ApiError(401, "x"), "code")).toBe("Wrong email or backup code.");
  });
});

describe("SignInForm", () => {
  it("stores the session id and reports success", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(json(200, { user: {}, sessionId: "s-1" }))
      .mockResolvedValue(json(200, {}));
    vi.stubGlobal("fetch", f);
    const onSuccess = vi.fn();
    render(wrap(<SignInForm onSuccess={onSuccess} onForgotPassword={() => undefined} />));

    await userEvent.type(screen.getByLabelText(/Email/), " a@b.com ");
    await userEvent.type(screen.getByLabelText(/Password/), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(getSessionId()).toBe("s-1");
    expect(JSON.parse((f.mock.calls[0]![1] as RequestInit).body as string)).toEqual({
      email: "a@b.com",
      password: "secret123",
    });
  });

  it("shows the wrong-credentials message on 401 and does not try to refresh", async () => {
    const f = vi.fn().mockResolvedValue(json(401));
    vi.stubGlobal("fetch", f);
    render(wrap(<SignInForm onSuccess={() => undefined} onForgotPassword={() => undefined} />));

    await userEvent.type(screen.getByLabelText(/Email/), "a@b.com");
    await userEvent.type(screen.getByLabelText(/Password/), "wrongwrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong email or password.");
    expect(f).toHaveBeenCalledTimes(1);
    expect(getSessionId()).toBeNull();
  });

  it("shows the rate-limit message on 429", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(429)));
    render(wrap(<SignInForm onSuccess={() => undefined} onForgotPassword={() => undefined} />));
    await userEvent.type(screen.getByLabelText(/Email/), "a@b.com");
    await userEvent.type(screen.getByLabelText(/Password/), "whatever1");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Too many attempts, try again later.");
  });
});
