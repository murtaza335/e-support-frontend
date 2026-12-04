import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "~/lib/api/query-keys";

import { DepartmentScreen } from "./DepartmentScreen";
import { DepartmentsScreen } from "./DepartmentsScreen";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const settings = { resolutionWindowDays: 7, feedbackRequiredToClose: false, allowedPriorities: ["low", "medium", "high"], defaultPriority: "medium", submission: { selfService: true, onBehalf: false } };
const dept = { id: 1, name: "ICT", triageTeamId: 10, archivedAt: null, settings };
const teams = [
  { id: 10, name: "Triage", description: null, archivedAt: null },
  { id: 11, name: "Network", description: "WiFi and LAN", archivedAt: null },
  { id: 12, name: "Old", description: null, archivedAt: "2026-01-01T00:00:00Z" },
];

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
      if (url.includes("/departments/1/teams") && method === "GET") return reply(200, teams);
      if (/\/departments\/1(\?|$)/.test(url) && method === "GET") return reply(200, dept);
      if (/\/departments(\?|$)/.test(url) && method === "GET") return reply(200, { items: [dept], total: 1, page: 1, limit: 100 });
      return reply(200, {});
    }),
  );
}

const withMap = (privileges: Record<string, { global: boolean; departmentIds: number[]; teamIds: number[] }>) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(queryKeys.metadata, {
    user: { id: "me" },
    isCodeGenerated: true,
    permissions: { privileges, computed: { selfServiceDepartmentIds: [], memberDepartmentIds: [] }, departments: [], teams: [] },
  });
  qc.setQueryData(queryKeys.submittable, []);
  return qc;
};
const mount = (ui: React.ReactElement, privileges: Parameters<typeof withMap>[0]) =>
  render(<QueryClientProvider client={withMap(privileges)}>{ui}</QueryClientProvider>);

const globalAdmin = {
  "department.manage": { global: true, departmentIds: [], teamIds: [] },
  "department.settings.manage": { global: true, departmentIds: [], teamIds: [] },
  "team.manage": { global: true, departmentIds: [], teamIds: [] },
};
const deptAdmin = {
  "department.settings.manage": { global: false, departmentIds: [1], teamIds: [] },
  "team.manage": { global: false, departmentIds: [1], teamIds: [] },
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("departments list", () => {
  it("offers create only with the global right, and sends the name", async () => {
    serve();
    mount(<DepartmentsScreen />, globalAdmin);
    expect(await screen.findByRole("link", { name: "ICT" })).toHaveAttribute("href", "/admin/departments/1");
    await userEvent.click(screen.getByRole("button", { name: "New department" }));
    await userEvent.type(screen.getByLabelText(/Department name/), " Transport ");
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/departments", method: "POST", body: { name: "Transport" } });
  });

  it("hides create from a department administrator", async () => {
    serve();
    mount(<DepartmentsScreen />, deptAdmin);
    await screen.findByRole("link", { name: "ICT" });
    expect(screen.queryByRole("button", { name: "New department" })).not.toBeInTheDocument();
  });

  it("shows a duplicate name's message", async () => {
    serve((url, m) => (m === "POST" ? reply(409, undefined, "A department with this name already exists") : undefined));
    mount(<DepartmentsScreen />, globalAdmin);
    await userEvent.click(await screen.findByRole("button", { name: "New department" }));
    await userEvent.type(screen.getByLabelText(/Department name/), "ICT");
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(await screen.findByText(/already exists/)).toBeInTheDocument();
  });
});

describe("department page", () => {
  it("hides rename and archive from a department administrator but allows settings", async () => {
    serve();
    mount(<DepartmentScreen id={1} />, deptAdmin);
    expect(await screen.findByRole("heading", { name: "ICT" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Archive" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Rename" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save settings" })).toBeInTheDocument();
  });

  it("sends the whole settings object and keeps the default among allowed priorities", async () => {
    serve();
    mount(<DepartmentScreen id={1} />, globalAdmin);
    await screen.findByRole("heading", { name: "ICT" });
    await userEvent.click(screen.getByRole("checkbox", { name: "Medium" })); // the default: another becomes default
    await userEvent.click(screen.getByRole("checkbox", { name: "Urgent" }));
    await userEvent.click(screen.getByRole("checkbox", { name: /Feedback is required/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save settings" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/departments/1/settings", method: "PUT" });
    expect(sent[0]!.body).toEqual({
      resolutionWindowDays: 7, feedbackRequiredToClose: true, allowedPriorities: ["low", "high", "urgent"], defaultPriority: "low",
      submission: { selfService: true, onBehalf: false },
    });
  });

  it("confirms a save even though the form is rebuilt with the saved values", async () => {
    // Like the real server: after the PUT, the department comes back with the new settings, so the
    // settings form is re-created. The confirmation must survive that.
    let current = dept;
    serve((url, m) => {
      if (m === "PUT" && url.includes("/settings")) {
        current = { ...dept, settings: { ...settings, feedbackRequiredToClose: true } };
        return reply(200, current);
      }
      if (/\/departments\/1(\?|$)/.test(url) && m === "GET") return reply(200, current);
      return undefined;
    });
    mount(<DepartmentScreen id={1} />, globalAdmin);
    await screen.findByRole("heading", { name: "ICT" });
    await userEvent.click(screen.getByRole("checkbox", { name: /Feedback is required/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save settings" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Saved.");
    await waitFor(() => expect(screen.getByRole("checkbox", { name: /Feedback is required/ })).toBeChecked());
    expect(screen.getByRole("status")).toHaveTextContent("Saved.");
  });

  it("rejects a resolution window outside 1 to 30 without sending", async () => {
    serve();
    mount(<DepartmentScreen id={1} />, globalAdmin);
    await screen.findByRole("heading", { name: "ICT" });
    const field = screen.getByLabelText(/Resolution window/);
    await userEvent.clear(field);
    await userEvent.type(field, "45");
    await userEvent.click(screen.getByRole("button", { name: "Save settings" }));
    expect(await screen.findByText(/from 1 to 30/)).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });

  it("sets and clears the triage team", async () => {
    serve();
    mount(<DepartmentScreen id={1} />, globalAdmin);
    await screen.findByRole("heading", { name: "ICT" });
    const select = await screen.findByLabelText(/Triage team/);
    await waitFor(() => expect(within(select).getByRole("option", { name: "Network" })).toBeInTheDocument());
    expect(within(select).queryByRole("option", { name: "Old" })).not.toBeInTheDocument(); // archived
    await userEvent.selectOptions(select, "Network");
    await userEvent.click(screen.getByRole("button", { name: "Save triage team" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/departments/1/triage-team", method: "PUT", body: { teamId: 11 } });
  });

  it("archives a department only after the preview, and a blocked preview has no confirm", async () => {
    serve((url, m) =>
      url.includes("/archive") && m === "POST" && url.includes("preview=true")
        ? reply(200, { blocked: { code: "open_complaints", reason: "4 complaints are still open" } })
        : undefined,
    );
    mount(<DepartmentScreen id={1} />, globalAdmin);
    await userEvent.click(await screen.findByRole("button", { name: "Archive" }));
    expect(await screen.findByText("4 complaints are still open")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Archive department" })).not.toBeInTheDocument();
    expect(sent.every((s) => s.url.includes("preview=true"))).toBe(true);
  });

  it("archives a team after a preview and shows archived teams as read-only", async () => {
    serve();
    mount(<DepartmentScreen id={1} />, globalAdmin);
    await userEvent.click(await screen.findByRole("tab", { name: /Teams/ }));
    expect(await screen.findByText("Archived teams")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Archive Old" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Archive Network" }));
    await userEvent.click(await screen.findByRole("button", { name: "Archive team" }));
    await waitFor(() => expect(sent.some((s) => s.url.endsWith("/teams/11/archive"))).toBe(true));
    expect(sent[0]!.url).toContain("preview=true");
  });

  it("adds a team with a name and description", async () => {
    serve();
    mount(<DepartmentScreen id={1} />, globalAdmin);
    await userEvent.click(await screen.findByRole("tab", { name: /Teams/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Add team" }));
    await userEvent.type(screen.getByLabelText(/Team name/), "Servers");
    await userEvent.type(screen.getByLabelText(/Description/), "Racks");
    await userEvent.click(screen.getByRole("button", { name: "Create team" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/departments/1/teams", body: { name: "Servers", description: "Racks" } });
  });
});
