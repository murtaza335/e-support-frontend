import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ComplaintScreen } from "./ComplaintScreen";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const person = { id: "u1", firstName: "Demo", lastName: "Requester" };
const detail = (over: Record<string, unknown> = {}) => ({
  complaint: {
    id: 7, version: 3, title: "WiFi down", status: "in_queue", priority: "high",
    department: { id: 1, name: "ICT" }, team: { id: 1, name: "Network" },
    nodePath: [{ id: 2, name: "Network" }, { id: 3, name: "WiFi" }],
    requester: person, submitter: person, onBehalf: false,
    createdAt: "2026-12-03T09:00:00Z", updatedAt: "2026-12-03T09:00:00Z", myAssignment: null,
    description: "No connectivity", location: { id: 18, name: "ACAD DTE" },
    requesterContact: { email: "a@b.com", phone: "0300", officeNumber: null, directorate: null },
    customFields: [
      { key: "building", label: "Building", type: "select", value: "seecs", valueLabel: "SEECS" },
      { key: "floor", label: "Whole floor", type: "yes_no", value: true, valueLabel: "Yes" },
      { key: "since", label: "Outage since", type: "date", value: null, valueLabel: null },
    ],
    resolutionSummary: null, resolvedAt: null,
  },
  assignments: [], attachments: [], rating: null, comments: [], allowedActions: [],
  logs: [{ id: 1, event: "created", fromStatus: null, toStatus: "waiting_assignment", changedBy: person, comment: null, createdAt: "2026-12-03T09:00:00Z" }],
  ...over,
});

const respond = (status: number, data?: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: status < 400, message: "m", data }), { status })));

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ComplaintScreen id="7" />
    </QueryClientProvider>,
  );

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ComplaintScreen", () => {
  it("shows the complaint with the API's status and the labelled custom answers", async () => {
    respond(200, detail());
    mount();
    expect(await screen.findByRole("heading", { name: /WiFi down/ })).toBeInTheDocument();
    expect(screen.getAllByText("In queue").length).toBeGreaterThan(0);
    expect(screen.getByText("SEECS")).toBeInTheDocument();
    expect(screen.getByText("Yes")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument(); // unanswered optional field
    expect(screen.getByText("Nobody is assigned yet.")).toBeInTheDocument();
  });

  it("shows the same 'doesn't exist or no access' page for a 404", async () => {
    respond(404);
    mount();
    expect(await screen.findByText(/doesn.t exist or you don.t have access/)).toBeInTheDocument();
  });

  it("shows other errors with a retry", async () => {
    respond(500);
    mount();
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("shows a rating and a resolution when present", async () => {
    const d = detail({ rating: { score: 4, feedback: "Quick fix" } });
    (d.complaint as Record<string, unknown>).resolutionSummary = "Replaced the access point";
    respond(200, d);
    mount();
    expect(await screen.findByRole("img", { name: "4 out of 5" })).toBeInTheDocument();
    expect(screen.getByText("Replaced the access point")).toBeInTheDocument();
    expect(screen.getByText("Quick fix")).toBeInTheDocument();
  });
});
