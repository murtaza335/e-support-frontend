import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TeamFilters, flattenTree } from "./TeamFilters";

const teams = [
  { id: 1, name: "Network", departmentId: 10 },
  { id: 2, name: "Servers", departmentId: 10 },
];
vi.mock("~/features/permissions/hooks", () => ({ usePermissions: () => ({ map: { teams } }) }));

const tree = {
  departmentId: 10, name: "ICT", modes: ["self"],
  nodes: [{ id: 5, name: "Network", isSelectable: false, children: [{ id: 6, name: "WiFi", isSelectable: true, children: [] }] }],
};
const reply = (status: number, data?: unknown) =>
  new Response(JSON.stringify({ success: status < 400, message: "m", data }), { status, headers: { "Content-Type": "application/json" } });

const mount = (onChange = vi.fn()) => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <TeamFilters filters={{ view: "team" }} onChange={onChange} />
    </QueryClientProvider>,
  );
  return onChange;
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("TeamFilters", () => {
  it("flattens categories with their path", () => {
    expect(flattenTree(tree.nodes).map((o) => o.label)).toEqual(["Network", "Network › WiFi"]);
  });

  it("lists the caller's teams and picks one, clearing the category", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply(200, tree)));
    const onChange = mount();
    await userEvent.selectOptions(screen.getByLabelText("Team"), "Servers");
    expect(onChange).toHaveBeenCalledWith({ teamId: "2", nodeId: undefined, page: undefined });
  });

  it("offers categories from the department tree", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply(200, tree)));
    mount();
    expect(await screen.findByLabelText("Category")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("option", { name: "Network › WiFi" })).toBeInTheDocument());
  });

  it("hides the category filter when the tree cannot be loaded (Q3)", async () => {
    const fetchMock = vi.fn(async () => reply(404));
    vi.stubGlobal("fetch", fetchMock);
    mount();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByLabelText("Category")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Team")).toBeInTheDocument();
  });
});
