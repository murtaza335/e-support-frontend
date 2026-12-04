import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuditScreen } from "./AuditScreen";

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const rows = [
  { id: 1, action: "role.update", entityType: "role", entityId: "5", department: { id: 1, name: "ICT" }, actor: { id: "u1", firstName: "Ali", lastName: "Khan" }, ipAddress: "10.0.0.1", details: { before: { name: "A" }, after: { name: "B" } }, createdAt: "2026-12-01T10:00:00Z" },
  { id: 2, action: "grant.expire", entityType: "role_assignment", entityId: "9", department: null, actor: null, ipAddress: null, details: null, createdAt: "2026-12-02T10:00:00Z" },
];
const urls: string[] = [];
const serve = () => {
  urls.length = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      urls.push(url);
      if (url.includes("/audit-logs")) return reply(200, { items: rows, total: 2, page: 1, limit: 25 });
      return reply(200, { items: [{ id: 1, name: "ICT" }], total: 1, page: 1, limit: 100 });
    }),
  );
};
const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuditScreen />
    </QueryClientProvider>,
  );
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("AuditScreen", () => {
  it("shows System for a null actor and has no editing controls", async () => {
    serve();
    mount();
    expect(await screen.findByText("Ali Khan")).toBeInTheDocument();
    expect(screen.getByText("System")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /delete|edit|revoke/i })).not.toBeInTheDocument();
  });

  it("opens a row to show before and after", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: /Details of role.update/ }));
    expect(await screen.findByText(/"before"/)).toBeInTheDocument();
    expect(screen.getByText(/"after"/)).toBeInTheDocument();
  });

  it("says when nothing more was recorded", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: /Details of grant.expire/ }));
    expect(await screen.findByText(/No further details/)).toBeInTheDocument();
  });

  it("sends filters with offset date-times, and not before applying", async () => {
    serve();
    mount();
    await screen.findByText("Ali Khan");
    await userEvent.type(screen.getByLabelText("Action"), "role.update");
    await userEvent.type(screen.getByLabelText("From"), "2026-12-01");
    expect(urls.every((u) => !u.includes("action="))).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(urls.some((u) => u.includes("action=role.update"))).toBe(true));
    const last = decodeURIComponent(urls.filter((u) => u.includes("/audit-logs")).at(-1)!);
    expect(last).toMatch(/from=2026-12-01T00:00:00[+-]\d\d:\d\d/);
  });

  it("will not apply a range that ends before it starts", async () => {
    serve();
    mount();
    await screen.findByText("Ali Khan");
    await userEvent.type(screen.getByLabelText("To"), "2026-11-01");
    await userEvent.type(screen.getByLabelText("From"), "2026-12-01");
    expect(await screen.findByText(/Must not be before From/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });
});
