import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CategoriesTab } from "./CategoriesTab";
import { flattenLive, subtreeIds, type AdminNode } from "./api";

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const node = (id: number, name: string, over: Partial<AdminNode> = {}): AdminNode => ({
  id, parentId: null, name, isSelectable: true, teamId: null, owner: null, position: id, archivedAt: null, children: [], ...over,
});
const wifi = node(3, "WiFi", { parentId: 2, owner: { team: { id: 10, name: "Network team" }, inheritedFromNodeId: 2 } });
const network = node(2, "Network", { teamId: 10, owner: { team: { id: 10, name: "Network team" }, inheritedFromNodeId: null }, isSelectable: false, children: [wifi] });
// The real server sends an owner entry with a null team for a category nobody owns (guide: null = triage).
const printers = node(4, "Printers", { owner: { team: null, inheritedFromNodeId: null } });
const old = node(5, "Legacy", { archivedAt: "2026-01-01T00:00:00Z" });
const tree = { departmentId: 1, triageTeam: null, nodes: [network, printers, old] };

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
      if (url.endsWith("/taxonomy") && method === "GET") return reply(200, tree);
      if (url.includes("/taxonomy/coverage")) return reply(200, { triageTeam: null, fallsToTriage: [{ nodeId: 4, path: ["Printers"] }], warnings: [{ code: "no_triage_team" }] });
      if (url.includes("/departments/1/teams")) return reply(200, [{ id: 10, name: "Network team", archivedAt: null }, { id: 11, name: "Servers", archivedAt: null }]);
      return reply(200, {});
    }),
  );
}
const mount = (canManage = true, archived = false) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <CategoriesTab departmentId={1} canManage={canManage} archived={archived} />
    </QueryClientProvider>,
  );

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("tree helpers", () => {
  it("flattens live nodes with their path and finds a subtree", () => {
    expect(flattenLive(tree.nodes).map((o) => o.label)).toEqual(["Network", "Network › WiFi", "Printers"]);
    expect([...subtreeIds(network)].sort()).toEqual([2, 3]);
  });
});

describe("CategoriesTab", () => {
  it("shows owners (inherited and triage), archived items locked, and coverage warnings", async () => {
    serve();
    mount();
    expect(await screen.findByText("Owner: Network team (inherited)")).toBeInTheDocument();
    expect(screen.getByText("Owner: Network team")).toBeInTheDocument();
    expect(screen.getByText("Owner: triage team")).toBeInTheDocument(); // Printers
    expect(screen.getByText(/no triage team/i)).toBeInTheDocument();
    expect(screen.getByText("1 category goes to the triage team because no team is mapped.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Legacy" })).not.toBeInTheDocument();
    expect(screen.getByText("Group only")).toBeInTheDocument();
  });

  it("has no editing controls without the right", async () => {
    serve();
    mount(false);
    await screen.findByText("Printers");
    expect(screen.queryByRole("button", { name: "Add category" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Printers" })).not.toBeInTheDocument();
  });

  it("reorders by sending every live sibling exactly once, leaving out archived ones", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Move Printers up" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/departments/1/taxonomy/children-order", method: "PUT", body: { parentId: null, childIds: [4, 2] } });
  });

  it("disables moving the first node up and the last live node down", async () => {
    serve();
    mount();
    expect(await screen.findByRole("button", { name: "Move Network up" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Move Printers down" })).toBeDisabled();
  });

  it("adds a category under a parent", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Add under Network" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.type(d.getByLabelText(/^Name/), "Switches");
    await userEvent.click(d.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/departments/1/taxonomy/nodes", body: { parentId: 2, name: "Switches", isSelectable: true } });
  });

  it("edits only what changed", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Edit Printers" }));
    const d = within(screen.getByRole("dialog"));
    expect(d.getByRole("button", { name: "Save" })).toBeDisabled();
    await userEvent.click(d.getByRole("checkbox"));
    await userEvent.click(d.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/taxonomy-nodes/4", method: "PATCH", body: { isSelectable: false } });
  });

  it("maps a team after a preview that shows the owner change", async () => {
    serve((url) =>
      url.includes("/taxonomy-nodes/4/team") && url.includes("preview=true")
        ? reply(200, { ownerChanges: [{ nodeId: 4, path: ["Printers"], from: null, to: { id: 11, name: "Servers" } }] })
        : undefined,
    );
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Team for Printers" }));
    await userEvent.selectOptions(await within(screen.getByRole("dialog")).findByLabelText("Team"), "Servers");
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Review" }));
    expect(await screen.findByText(/Printers: Triage team → Servers/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save mapping" }));
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]).toMatchObject({ url: "/v2/api/taxonomy-nodes/4/team", method: "PUT", body: { teamId: 11 } });
  });

  it("cannot move a category under itself or its own children", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Move Network elsewhere" }));
    const select = within(screen.getByRole("dialog")).getByLabelText("Move under");
    expect(within(select).queryByRole("option", { name: "Network" })).not.toBeInTheDocument();
    expect(within(select).queryByRole("option", { name: "Network › WiFi" })).not.toBeInTheDocument();
    expect(within(select).getByRole("option", { name: "Printers" })).toBeInTheDocument();
    expect(within(select).getByRole("option", { name: "Top level" })).toBeInTheDocument();
  });

  it("archive with open complaints is blocked, with no confirm", async () => {
    serve((url) => (url.includes("preview=true") ? reply(200, { blocked: { code: "open_complaints", reason: "3 open complaints use this category" } }) : undefined));
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Archive Printers" }));
    expect(await screen.findByText("3 open complaints use this category")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Archive category" })).not.toBeInTheDocument();
  });
});
