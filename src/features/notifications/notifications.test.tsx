import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NotificationToasts } from "./NotificationToasts";
import { NotificationsScreen } from "./NotificationsScreen";
import { notificationBus } from "./events";

const reply = (status: number, data?: unknown) =>
  new Response(JSON.stringify({ success: status < 400, message: "m", data }), { status, headers: { "Content-Type": "application/json" } });
const note = (over: Record<string, unknown>) => ({
  id: 1, type: "complaint.assigned", complaintId: 9, message: "Complaint #9 was assigned", data: {}, isRead: false, readAt: null, createdAt: "2026-12-01T00:00:00Z", ...over,
});

let calls: { url: string; method?: string }[] = [];
function serve(items: unknown[]) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, method: init.method });
      if (url.includes("/read-all")) return reply(200, { updated: 2 });
      if (url.endsWith("/read")) return reply(200, { readAt: "x" });
      if (url.includes("/notifications")) return reply(200, { items, total: items.length, page: 1, limit: 20 });
      return reply(404);
    }),
  );
}
const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <NotificationsScreen />
    </QueryClientProvider>,
  );
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("NotificationsScreen", () => {
  it("shows messages as sent and links to the complaint, except a deleted one", async () => {
    serve([note({}), note({ id: 2, type: "complaint.deleted", complaintId: null, message: "Complaint #4 was deleted", isRead: true })]);
    mount();
    expect(await screen.findByRole("link", { name: /Complaint #9 was assigned/ })).toHaveAttribute("href", "/complaints/9");
    expect(screen.getByText("Complaint #4 was deleted")).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("asks the API for unread only on the Unread tab", async () => {
    serve([]);
    mount();
    await screen.findByText("No notifications yet");
    await userEvent.click(screen.getByRole("tab", { name: "Unread" }));
    await waitFor(() => expect(calls.some((c) => c.url.includes("unread=true"))).toBe(true));
  });

  it("marks one read and marks all read", async () => {
    serve([note({}), note({ id: 3 })]);
    mount();
    await screen.findAllByRole("link", { name: /assigned/ });
    await userEvent.click(screen.getAllByRole("button", { name: "Mark as read" })[0]!);
    await waitFor(() => expect(calls.some((c) => c.url.endsWith("/notifications/1/read") && c.method === "POST")).toBe(true));
    await userEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith("/notifications/read-all"))).toBe(true));
  });
});

describe("NotificationToasts", () => {
  it("shows a live notification with its message", () => {
    vi.stubGlobal("Audio", class { play() { return Promise.resolve(); } });
    render(<NotificationToasts />);
    act(() => notificationBus.publish(note({ id: 77, message: "Complaint #9 was resolved" }) as never));
    expect(screen.getByRole("status")).toHaveTextContent("Complaint #9 was resolved");
  });
});
