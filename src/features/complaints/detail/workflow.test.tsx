import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ComplaintActions, ACTION_BUTTONS } from "./ComplaintActions";
import type { ComplaintDetail } from "../types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("~/utils/complaintAttachmentsUpload", () => ({ uploadAttachment: vi.fn(async (f: File) => `https://res.cloudinary.com/x/${f.name}`) }));

const person = (id: string, firstName: string) => ({ id, firstName, lastName: "Worker" });
const detail = (allowedActions: string[], over: Record<string, unknown> = {}) =>
  ({
    complaint: {
      id: 9, version: 4, title: "WiFi down", description: "d", priority: "medium",
      department: { id: 1, name: "ICT" }, team: { id: 1, name: "Network" },
      nodePath: [{ id: 2, name: "Network" }, { id: 3, name: "WiFi" }], location: { id: 18, name: "A" }, customFields: [],
    },
    assignments: [
      { id: 1, user: person("w1", "Ali"), endedAt: null, status: "assigned" },
      { id: 2, user: person("w2", "Old"), endedAt: "2026-12-01T00:00:00Z", status: "ended" },
    ],
    allowedActions,
    ...over,
  }) as unknown as ComplaintDetail;

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const workers = [
  { userId: "w1", firstName: "Ali", lastName: "Worker", availability: "active", assignedHere: true },
  { userId: "w3", firstName: "Bea", lastName: "Worker", availability: "active", assignedHere: false },
  { userId: "w4", firstName: "Cy", lastName: "Worker", availability: "busy", assignedHere: false },
];
const teams = [
  { id: 1, name: "Network", archivedAt: null },
  { id: 2, name: "Servers", archivedAt: null },
  { id: 3, name: "Old team", archivedAt: "2026-01-01T00:00:00Z" },
];

let posts: { url: string; method?: string; body: unknown }[] = [];
function serve(actionReply: () => Response = () => reply(200, { version: 5 })) {
  posts = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      if (url.includes("assignable-workers")) return reply(200, { items: workers });
      if (url.includes("/departments/1/teams")) return reply(200, teams);
      if (init.method && init.method !== "GET") {
        posts.push({ url, method: init.method, body: init.body ? JSON.parse(init.body as string) : undefined });
        return actionReply();
      }
      return reply(404);
    }),
  );
}

const mount = (d: ComplaintDetail) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ComplaintActions detail={d} />
    </QueryClientProvider>,
  );
const dialog = () => within(screen.getByRole("dialog"));
const click = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));

beforeEach(() => (posts = []));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("buttons for workers and managers", () => {
  it("shows exactly the listed actions, in the table's order", () => {
    mount(detail(["edit", "assign", "forward", "comment", "attach"]));
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["Assign", "Forward", "Edit"]);
    cleanup();
    mount(detail(["reject", "resolve", "activate"]));
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["Start", "Resolve", "Send back"]);
  });

  it("has a button definition for each workflow action", () => {
    for (const a of ["assign", "add_worker", "change_worker", "activate", "reject", "resolve", "forward", "edit"] as const) {
      expect(ACTION_BUTTONS[a]).toBeDefined();
    }
  });
});

describe("assign and add worker", () => {
  it("assign sends the version and the chosen workers in the API's order, with optional instructions", async () => {
    serve();
    mount(detail(["assign"]));
    await click("Assign");
    await userEvent.click(await dialog().findByRole("checkbox", { name: "Cy Worker" }));
    await userEvent.click(dialog().getByRole("checkbox", { name: "Bea Worker" }));
    await userEvent.type(dialog().getByLabelText("Instruction for Cy Worker"), " Bring a ladder ");
    await userEvent.click(dialog().getByRole("button", { name: /^Assign/ }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({
      url: "/v2/api/complaints/9/assign",
      body: { version: 4, workers: [{ userId: "w3" }, { userId: "w4", instruction: "Bring a ladder" }] },
    });
  });

  it("add worker posts to /workers and cannot pick someone already on it", async () => {
    serve();
    mount(detail(["add_worker"]));
    await click("Add worker");
    expect(await dialog().findByRole("checkbox", { name: "Ali Worker" })).toBeDisabled();
    await userEvent.click(dialog().getByRole("checkbox", { name: "Bea Worker" }));
    await userEvent.click(dialog().getByRole("button", { name: /^Add/ }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]!.url).toBe("/v2/api/complaints/9/workers");
  });

  it("marks only the workers the API refused", async () => {
    serve(() => reply(400, { invalidUserIds: ["w4"] }, "Some workers cannot be assigned"));
    mount(detail(["assign"]));
    await click("Assign");
    await userEvent.click(await dialog().findByRole("checkbox", { name: "Bea Worker" }));
    await userEvent.click(dialog().getByRole("checkbox", { name: "Cy Worker" }));
    await userEvent.click(dialog().getByRole("button", { name: /^Assign/ }));
    expect(await dialog().findByText(/cannot be assigned. Choose someone else/)).toBeInTheDocument();
    expect(dialog().getAllByText(/cannot be assigned. Choose someone else/)).toHaveLength(1);
    expect(dialog().getByRole("checkbox", { name: "Bea Worker" })).toBeChecked(); // typed choices kept
  });

  it("the assign button stays disabled until someone is chosen", async () => {
    serve();
    mount(detail(["assign"]));
    await click("Assign");
    await dialog().findByRole("checkbox", { name: "Bea Worker" });
    expect(dialog().getByRole("button", { name: /^Assign/ })).toBeDisabled();
  });
});

describe("change worker and forward", () => {
  it("change worker needs a reason and sends from, to, reason and version", async () => {
    serve();
    mount(detail(["change_worker"]));
    await click("Change worker");
    await userEvent.selectOptions(dialog().getByLabelText(/^Replace/), "Ali Worker");
    await userEvent.selectOptions(await dialog().findByLabelText(/^With/), "Bea Worker (active)");
    await userEvent.click(dialog().getByRole("button", { name: "Change worker" }));
    expect(await dialog().findByText("Give a reason.")).toBeInTheDocument();
    expect(posts).toHaveLength(0);
    await userEvent.type(dialog().getByLabelText(/^Reason/), " On leave ");
    await userEvent.click(dialog().getByRole("button", { name: "Change worker" }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({
      url: "/v2/api/complaints/9/change-worker",
      body: { version: 4, fromUserId: "w1", toUserId: "w3", reason: "On leave" },
    });
  });

  it("forward lists only other live teams of the department", async () => {
    serve();
    mount(detail(["forward"]));
    await click("Forward");
    const select = await dialog().findByLabelText(/^Team/);
    await waitFor(() => expect(within(select).getByRole("option", { name: "Servers" })).toBeInTheDocument());
    expect(within(select).queryByRole("option", { name: "Network" })).not.toBeInTheDocument(); // current team
    expect(within(select).queryByRole("option", { name: "Old team" })).not.toBeInTheDocument(); // archived
    await userEvent.selectOptions(select, "Servers");
    await userEvent.click(dialog().getByRole("button", { name: "Forward" }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({ url: "/v2/api/complaints/9/forward", body: { version: 4, teamId: 2 } });
  });
});

describe("start, send back and resolve", () => {
  it("start sends the version", async () => {
    serve();
    mount(detail(["activate"]));
    await click("Start");
    await userEvent.click(dialog().getByRole("button", { name: "Start work" }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({ url: "/v2/api/complaints/9/activate", body: { version: 4 } });
  });

  it("send back requires a reason", async () => {
    serve();
    mount(detail(["reject"]));
    await click("Send back");
    await userEvent.click(dialog().getByRole("button", { name: "Send back" }));
    expect(await dialog().findByText("Give a reason.")).toBeInTheDocument();
    expect(posts).toHaveLength(0);
    await userEvent.type(dialog().getByLabelText(/^Reason/), "Wrong team");
    await userEvent.click(dialog().getByRole("button", { name: "Send back" }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({ url: "/v2/api/complaints/9/reject", body: { version: 4, reason: "Wrong team" } });
  });

  it("resolve sends the summary and uploaded files", async () => {
    serve();
    mount(detail(["resolve"]));
    await click("Resolve");
    await userEvent.type(dialog().getByLabelText(/^Summary/), "Replaced the access point");
    await userEvent.upload(screen.getByTestId("file-input"), new File(["x"], "photo.png", { type: "image/png" }));
    await waitFor(() => expect(dialog().getByText("Uploaded")).toBeInTheDocument());
    await userEvent.click(dialog().getByRole("button", { name: "Resolve" }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({
      url: "/v2/api/complaints/9/resolve",
      body: { version: 4, summary: "Replaced the access point", attachments: [{ type: "image", url: "https://res.cloudinary.com/x/photo.png" }] },
    });
  });

  it("a stale version (409) shows the API message and keeps the typed text", async () => {
    serve(() => reply(409, undefined, "This complaint was changed by someone else. Reload and try again"));
    mount(detail(["resolve"]));
    await click("Resolve");
    await userEvent.type(dialog().getByLabelText(/^Summary/), "Fixed it");
    await userEvent.click(dialog().getByRole("button", { name: "Resolve" }));
    expect(await dialog().findByText(/changed by someone else/)).toBeInTheDocument();
    expect(dialog().getByLabelText(/^Summary/)).toHaveValue("Fixed it");
  });
});
