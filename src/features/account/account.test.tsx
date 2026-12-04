import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSessionId, setSessionId } from "~/features/auth/session";
import { queryKeys } from "~/lib/api/query-keys";

import { BackupCodesPrompt } from "./BackupCodes";
import { ProfileScreen } from "./ProfileScreen";

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const user = {
  id: "me", firstName: "Sara", lastName: "Bibi", email: "sara@nust.edu.pk", phone: "0300", directorate: "SEECS",
  designation: "Clerk", officeNumber: "B-12", location: { id: 1, name: "ACAD DTE" },
};

let calls: { url: string; body?: Record<string, unknown> }[] = [];
let changeReply: () => Response;
function serve() {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, body: init.body ? (JSON.parse(init.body as string) as Record<string, unknown>) : undefined });
      if (url.includes("change-password")) return changeReply();
      if (url.includes("generate-codes")) return reply(200, { codes: ["AAAAA-11111", "BBBBB-22222"] });
      if (url.includes("auth/web/refresh")) return reply(200);
      return reply(404);
    }),
  );
}
const mount = (isCodeGenerated = true) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(queryKeys.metadata, { user, permissions: {}, isCodeGenerated });
  render(
    <QueryClientProvider client={qc}>
      <ProfileScreen />
    </QueryClientProvider>,
  );
  return qc;
};
const fill = async (cur: string, next: string, conf = next) => {
  await userEvent.type(screen.getByLabelText(/^Current password/), cur);
  await userEvent.type(screen.getByLabelText(/^New password/), next);
  await userEvent.type(screen.getByLabelText(/^Confirm new password/), conf);
};

beforeEach(() => {
  changeReply = () => reply(200, { sessionId: 88 });
  setSessionId("5");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("profile", () => {
  it("shows the directorate and no department", () => {
    serve();
    mount();
    expect(screen.getByText("Directorate")).toBeInTheDocument();
    expect(screen.getByText("SEECS")).toBeInTheDocument();
    expect(screen.queryByText("Department")).not.toBeInTheDocument();
  });
});

describe("change password", () => {
  it("saves the new session id and stays signed in", async () => {
    serve();
    mount();
    await fill("oldpassword", "newpassword1");
    await userEvent.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText("Password changed.")).toBeInTheDocument();
    expect(getSessionId()).toBe("88");
    expect(calls.find((c) => c.url.includes("change-password"))!.body).toEqual({ currentPassword: "oldpassword", newPassword: "newpassword1" });
  });

  it("checks match, length and difference before sending", async () => {
    serve();
    mount();
    await fill("oldpassword", "newpassword1", "different12");
    await userEvent.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText("The two passwords do not match.")).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it("says the current password is wrong, and does not retry the request", async () => {
    changeReply = () => reply(401, undefined, "Invalid credentials");
    serve();
    mount();
    await fill("wrongpass1", "newpassword1");
    await userEvent.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText("Your current password is not correct.")).toBeInTheDocument();
    expect(calls.filter((c) => c.url.includes("change-password"))).toHaveLength(1);
    expect(calls.some((c) => c.url.includes("refresh"))).toBe(false);
    expect(getSessionId()).toBe("5");
  });

  it("shows the API's message when the new password is refused", async () => {
    changeReply = () => reply(400, undefined, "New password must differ from the current one");
    serve();
    mount();
    await fill("oldpassword", "newpassword1");
    await userEvent.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText(/must differ/)).toBeInTheDocument();
  });
});

describe("backup codes", () => {
  it("warns that new codes replace old ones, then shows the codes once", async () => {
    serve();
    mount(true);
    await userEvent.click(screen.getByRole("button", { name: "Create new codes" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText(/replace your old ones/)).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: "Replace my codes" }));
    expect(await dialog.findByText("AAAAA-11111")).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: "I have saved them" }));
    await waitFor(() => expect(screen.queryByText("AAAAA-11111")).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole("button", { name: "Create new codes" }));
    expect(screen.queryByText("AAAAA-11111")).not.toBeInTheDocument();
  });

  it("prompts only when no codes exist", () => {
    serve();
    const { unmount } = render(
      <QueryClientProvider client={new QueryClient()}>
        <BackupCodesPrompt isCodeGenerated={false} />
      </QueryClientProvider>,
    );
    expect(screen.getByRole("region", { name: "Backup codes" })).toBeInTheDocument();
    unmount();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <BackupCodesPrompt isCodeGenerated />
      </QueryClientProvider>,
    );
    expect(screen.queryByRole("region", { name: "Backup codes" })).not.toBeInTheDocument();
  });

  it("keeps the new codes on screen after the banner goes away", async () => {
    serve();
    const view = (generated: boolean) => (
      <QueryClientProvider client={qc}>
        <BackupCodesPrompt isCodeGenerated={generated} />
      </QueryClientProvider>
    );
    const qc = new QueryClient();
    const { rerender } = render(view(false));
    await userEvent.click(within(screen.getByRole("region", { name: "Backup codes" })).getByRole("button", { name: "Create codes" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Create codes" }));
    expect(await screen.findByText("AAAAA-11111")).toBeInTheDocument();
    // The metadata refetch tells the page codes now exist: the banner leaves, the codes stay.
    rerender(view(true));
    expect(screen.queryByRole("region", { name: "Backup codes" })).not.toBeInTheDocument();
    expect(screen.getByText("AAAAA-11111")).toBeInTheDocument();
    expect(screen.getByText("BBBBB-22222")).toBeInTheDocument();
  });
});
