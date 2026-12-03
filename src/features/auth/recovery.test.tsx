import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RecoveryForm } from "./RecoveryForm";

const json = (status: number, data: unknown = {}) =>
  new Response(JSON.stringify({ success: status < 400, message: "m", data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const setup = () => {
  const onDone = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <RecoveryForm onDone={onDone} onBack={() => undefined} />
    </QueryClientProvider>,
  );
  return { onDone };
};

const enterCode = async () => {
  await userEvent.type(screen.getByLabelText(/Email/), "a@b.com");
  await userEvent.type(screen.getByLabelText(/Backup code/), "abcde-12345 ");
  await userEvent.click(screen.getByRole("button", { name: "Continue" }));
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("RecoveryForm", () => {
  it("goes from code to new password to done, sending the normalised code and the reset token", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(json(200, { resetToken: "tok" }))
      .mockResolvedValueOnce(json(200));
    vi.stubGlobal("fetch", f);
    const { onDone } = setup();

    await enterCode();
    await userEvent.type(await screen.findByLabelText(/^New password/), "newpassword1");
    await userEvent.type(screen.getByLabelText(/Confirm new password/), "newpassword1");
    await userEvent.click(screen.getByRole("button", { name: "Set new password" }));

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(JSON.parse((f.mock.calls[0]![1] as RequestInit).body as string)).toEqual({ email: "a@b.com", code: "ABCDE-12345" });
    expect(JSON.parse((f.mock.calls[1]![1] as RequestInit).body as string)).toEqual({
      resetToken: "tok",
      newPassword: "newpassword1",
    });
  });

  it("shows a message for a wrong code and does not refresh", async () => {
    const f = vi.fn().mockResolvedValue(json(401));
    vi.stubGlobal("fetch", f);
    setup();
    await enterCode();
    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong email or backup code.");
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("rejects mismatched passwords without calling the server", async () => {
    const f = vi.fn().mockResolvedValueOnce(json(200, { resetToken: "tok" }));
    vi.stubGlobal("fetch", f);
    setup();
    await enterCode();
    await userEvent.type(await screen.findByLabelText(/^New password/), "newpassword1");
    await userEvent.type(screen.getByLabelText(/Confirm new password/), "different123");
    await userEvent.click(screen.getByRole("button", { name: "Set new password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("do not match");
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("returns to the code step when the reset pass has expired (401)", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(json(200, { resetToken: "tok" }))
      .mockResolvedValueOnce(json(401));
    vi.stubGlobal("fetch", f);
    setup();
    await enterCode();
    await userEvent.type(await screen.findByLabelText(/^New password/), "newpassword1");
    await userEvent.type(screen.getByLabelText(/Confirm new password/), "newpassword1");
    await userEvent.click(screen.getByRole("button", { name: "Set new password" }));
    expect(await screen.findByRole("button", { name: "Continue" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("expired");
    expect(f).toHaveBeenCalledTimes(2); // update-password 401 did not trigger a refresh
  });
});
