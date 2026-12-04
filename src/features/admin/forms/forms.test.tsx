import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FormsTab } from "./FormsTab";

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const field = (id: number, nodeId: number | null, label: string, over: Record<string, unknown> = {}) => ({
  id, nodeId, key: label.toLowerCase().replace(/ /g, "_"), label, helpText: null, type: "text", required: false, options: null, position: id, retiredAt: null, ...over,
});
const building = field(3, 7, "Building", {
  type: "select", required: true,
  options: [{ value: "seecs", label: "SEECS" }, { value: "nbs", label: "NBS" }],
});
const groups = [
  { nodeId: null, fields: [field(1, null, "Contact hours"), field(2, null, "Floor")] },
  { nodeId: 7, fields: [building, field(4, 7, "Old question", { retiredAt: "2026-01-01T00:00:00Z" })] },
];
const tree = { departmentId: 1, triageTeam: null, nodes: [{ id: 7, parentId: null, name: "WiFi", isSelectable: true, teamId: null, owner: null, position: 1, archivedAt: null, children: [] }] };

let sent: { url: string; method: string; body?: unknown }[] = [];
function serve(over: (url: string, method: string) => Response | undefined = () => undefined) {
  sent = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      if (method !== "GET") sent.push({ url, method, body: init.body ? JSON.parse(init.body as string) : undefined });
      const o = over(url, method);
      if (o) return o;
      if (url.includes("/form-fields") && method === "GET") {
        // Like the API: retired questions only come back when asked for.
        const withRetired = url.includes("includeRetired=true");
        return reply(200, { departmentId: 1, groups: groups.map((g) => ({ ...g, fields: g.fields.filter((f) => withRetired || !f.retiredAt) })) });
      }
      if (url.endsWith("/taxonomy") && method === "GET") return reply(200, tree);
      return reply(200, {});
    }),
  );
}
const mount = (canManage = true) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <FormsTab departmentId={1} canManage={canManage} archived={false} />
    </QueryClientProvider>,
  );
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("FormsTab", () => {
  it("groups questions, names the category and locks retired ones", async () => {
    serve();
    mount();
    expect(await screen.findByText("Every category in this department")).toBeInTheDocument();
    expect(await screen.findByText("WiFi")).toBeInTheDocument();
    expect(screen.getByText("Building")).toBeInTheDocument();
    expect(screen.queryByText("Old question")).not.toBeInTheDocument(); // hidden until asked for
  });

  it("asks for retired questions only when toggled, and gives them no controls", async () => {
    serve();
    mount();
    await screen.findByText("Building");
    await userEvent.click(screen.getByRole("checkbox", { name: /Show retired/ }));
    expect(await screen.findByText("Old question")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Old question" })).not.toBeInTheDocument();
    expect(vi.mocked(fetch).mock.calls.some((c) => (c[0] as string).includes("includeRetired=true"))).toBe(true);
  });

  it("has no controls without the right", async () => {
    serve();
    mount(false);
    await screen.findByText("Building");
    expect(screen.queryByRole("button", { name: "Add question" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Building" })).not.toBeInTheDocument();
  });

  it("reorders by sending every live field of the group once", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Move Floor up" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/departments/1/form-fields/order", method: "PUT", body: { nodeId: null, fieldIds: [2, 1] } });
  });

  it("adds a choice question and rejects duplicate or empty choices before sending", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Add question" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.type(d.getByLabelText(/^Question/), "Vehicle");
    await userEvent.selectOptions(d.getByLabelText("Type"), "Choice list");
    await userEvent.click(d.getByRole("button", { name: "Add question" }));
    expect(await d.findByText(/Give every choice a name/)).toBeInTheDocument();
    await userEvent.type(d.getByLabelText("Choice 1"), "Bus");
    await userEvent.type(d.getByLabelText("Choice 2"), "bus");
    await userEvent.click(d.getByRole("button", { name: "Add question" }));
    expect(await d.findByText(/different names/)).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await userEvent.clear(d.getByLabelText("Choice 2"));
    await userEvent.type(d.getByLabelText("Choice 2"), "Van");
    await userEvent.selectOptions(d.getByLabelText("Asked in"), "WiFi");
    await userEvent.click(d.getByRole("button", { name: "Add question" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/departments/1/form-fields", body: { nodeId: 7, label: "Vehicle", type: "select", required: false, options: [{ label: "Bus" }, { label: "Van" }] } });
  });

  it("edits a choice list as a whole: kept choices carry their value, a new one has none, a removed one is left out", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Edit Building" }));
    const d = within(screen.getByRole("dialog"));
    expect(d.getByText(/cannot be changed/)).toBeInTheDocument();
    await userEvent.click(d.getByRole("button", { name: "Remove choice 2" })); // retire NBS
    expect(d.getByText(/retires it for good/)).toBeInTheDocument();
    await userEvent.click(d.getByRole("button", { name: "Add choice" }));
    await userEvent.type(d.getByLabelText("Choice 2"), "Library");
    await userEvent.click(d.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/form-fields/3", method: "PATCH" });
    expect(sent[0]!.body).toEqual({ options: [{ value: "seecs", label: "SEECS" }, { label: "Library" }] });
  });

  it("sends only a changed label and never the type", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Edit Floor" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.clear(d.getByLabelText(/^Question/));
    await userEvent.type(d.getByLabelText(/^Question/), "Which floor");
    await userEvent.click(d.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.body).toEqual({ label: "Which floor" });
  });

  it("warns that retiring is final, then retires", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Retire Floor" }));
    const d = within(screen.getByRole("dialog"));
    expect(d.getByText(/This is final/)).toBeInTheDocument();
    await userEvent.click(d.getByRole("button", { name: "Retire question" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/form-fields/2/retire", method: "POST" });
  });

  it("shows the API's reason for a duplicate question", async () => {
    serve((url, m) => (m === "POST" ? reply(409, undefined, "A field with this label is already in this form") : undefined));
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Add question" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.type(d.getByLabelText(/^Question/), "Floor");
    await userEvent.click(d.getByRole("button", { name: "Add question" }));
    expect(await d.findByText(/already in this form/)).toBeInTheDocument();
  });
});
