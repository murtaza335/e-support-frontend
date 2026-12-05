import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "~/lib/api/query-keys";

import { AccessScreen } from "./AccessScreen";

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const dept = { id: 1, name: "ICT", triageTeamId: null, archivedAt: null };
const roles = [
  { id: 5, departmentId: 1, name: "Manager", description: "Runs a team", privileges: ["complaint.assign", "complaint.view.all"], holderCount: 2 },
  { id: 6, departmentId: 1, name: "Worker", description: null, privileges: ["complaint.work"], holderCount: 1 },
];
const grants = [
  { id: 100, user: { id: "u1", firstName: "Ali", lastName: "Khan", email: "ali@nust.edu.pk" }, role: { id: 5, name: "Manager" }, deptKey: 1, teamId: null, expiresAt: null, revokedAt: null, exclusions: ["complaint.assign"] },
  { id: 101, user: { id: "me", firstName: "Admin", lastName: "Self", email: "me@nust.edu.pk" }, role: { id: 5, name: "Manager" }, deptKey: 1, teamId: null, expiresAt: null, revokedAt: null, exclusions: [] },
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
      if (url.includes('/departments?')) return reply(200, { items: [dept], total: 1, page: 1, limit: 100 });
      if (url.includes("/departments/1/teams")) return reply(200, [{ id: 10, name: "Network", archivedAt: null }]);
      if (url.includes("/roles/copy-sources")) return reply(200, [{ id: 5, name: "Manager", departmentId: 1, departmentName: "ICT", privileges: [] }]);
      if (/\/roles(\?|$)/.test(url) && method === "GET") return reply(200, roles);
      if (url.includes("/role-assignments") && method === "GET") return reply(200, { items: grants, total: 2, page: 1, limit: 20 });
      if (url.includes("/users/lookup")) return url.includes("nobody") ? reply(404, undefined, "No match") : reply(200, { id: "u9", firstName: "New", lastName: "Hire", email: "new@nust.edu.pk", deactivated: false });
      return reply(200, {});
    }),
  );
}
const deptRights = { global: false, departmentIds: [1], teamIds: [] };
const mount = (keys: string[] = ["role.manage", "role.assign"]) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(queryKeys.metadata, {
    user: { id: "me" }, isCodeGenerated: true,
    permissions: { privileges: Object.fromEntries(keys.map((k) => [k, deptRights])), computed: { selfServiceDepartmentIds: [], memberDepartmentIds: [] }, departments: [], teams: [] },
  });
  qc.setQueryData(queryKeys.submittable, []);
  render(
    <QueryClientProvider client={qc}>
      <AccessScreen />
    </QueryClientProvider>,
  );
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("roles", () => {
  it("defaults to the caller's department and lists roles with their holders", async () => {
    serve();
    mount();
    expect(await screen.findByText("Manager")).toBeInTheDocument();
    expect(screen.getByText(/2 rights · 2 people/)).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Global" })).not.toBeInTheDocument(); // no global right
  });

  it("creates a role, leaving out the global-only right", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "New role" }));
    const d = within(screen.getByRole("dialog"));
    expect(d.getByRole("checkbox", { name: /department\.manage$/ })).toBeDisabled();
    await userEvent.type(d.getByLabelText(/^Name/), "Auditor");
    await userEvent.click(d.getByRole("checkbox", { name: /complaint\.work$/ }));
    await userEvent.click(d.getByRole("button", { name: "Create role" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/roles", method: "POST", body: { departmentId: 1, name: "Auditor", privileges: ["complaint.work"] } });
  });

  it("previews an edit and sends only the changed fields after confirming", async () => {
    serve((url, m) => (url.includes("/roles/5") && url.includes("preview=true") ? reply(200, { affectedUsers: [{ userId: "u1", name: "Ali Khan", lostKeys: ["complaint.assign"] }] }) : undefined));
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Edit Manager" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.click(d.getByRole("checkbox", { name: /complaint\.assign$/ }));
    await userEvent.click(d.getByRole("button", { name: "Review changes" }));
    expect(await screen.findByText("Ali Khan")).toBeInTheDocument();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.url).toContain("preview=true");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]).toMatchObject({ url: "/v2/api/roles/5", method: "PATCH", body: { privileges: ["complaint.view.all"] } });
  });

  it("a last-admin edit is blocked with the reason and no confirm", async () => {
    serve((url) => (url.includes("preview=true") ? reply(409, { blocked: { code: "last_admin", reason: "This is the last admin of ICT" } }, "Blocked") : undefined));
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Edit Manager" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("checkbox", { name: /complaint\.assign$/ }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Review changes" }));
    expect(await screen.findByText("This is the last admin of ICT")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
  });

  it("hides editing without role.manage", async () => {
    serve();
    mount(["role.assign"]);
    await screen.findByText("Manager");
    expect(screen.queryByRole("button", { name: "New role" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Manager" })).not.toBeInTheDocument();
  });
});

describe("grants", () => {
  const openGrants = async () => {
    await userEvent.click(await screen.findByRole("tab", { name: "Who has access" }));
    await screen.findByText("Ali Khan");
  };

  it("shows exclusions and hides revoke on the caller's own grant", async () => {
    serve();
    mount();
    await openGrants();
    expect(screen.getByText("Without Assign workers")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Revoke Manager from Ali Khan/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Revoke Manager from Admin Self/ })).not.toBeInTheDocument();
  });

  it("revokes only after the preview shows who loses access", async () => {
    serve((url, m) => (m === "DELETE" && url.includes("preview=true") ? reply(200, { releasedComplaints: [{ complaintId: 7, title: "WiFi", userId: "u1", returnsToWaiting: false }] }) : undefined));
    mount();
    await openGrants();
    await userEvent.click(screen.getByRole("button", { name: /Revoke Manager from Ali Khan/ }));
    expect(await screen.findByText(/#7 WiFi/)).toBeInTheDocument();
    expect(sent).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Revoke" }));
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]).toMatchObject({ url: "/v2/api/role-assignments/100", method: "DELETE" });
  });

  it("finds a person by email, then grants with a future end date and held-back rights", async () => {
    serve();
    mount();
    await openGrants();
    await userEvent.click(screen.getByRole("button", { name: "Grant a role" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.type(d.getByLabelText(/Person's email/), "new@nust.edu.pk");
    await userEvent.click(d.getByRole("button", { name: "Find" }));
    expect(await d.findByText("New Hire")).toBeInTheDocument();
    await userEvent.selectOptions(await d.findByLabelText(/^Role/), "Manager");
    await userEvent.click(d.getByRole("checkbox", { name: /complaint\.assign$/ }));
    await userEvent.type(d.getByLabelText(/Ends on/), "2020-01-01T10:00");
    await userEvent.click(d.getByRole("button", { name: "Grant role" }));
    expect(await d.findByText("The end date must be in the future.")).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await userEvent.clear(d.getByLabelText(/Ends on/));
    await userEvent.type(d.getByLabelText(/Ends on/), "2099-01-01T10:00");
    await userEvent.click(d.getByRole("button", { name: "Grant role" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    const body = sent[0]!.body as { userId: string; roleId: number; expiresAt: string; exclusions: string[] };
    expect(body).toMatchObject({ userId: "u9", roleId: 5, exclusions: ["complaint.assign"] });
    expect(body.expiresAt).toMatch(/^2099-01-01T.*Z$/);
  });

  it("says nobody has an email that does not match", async () => {
    serve();
    mount();
    await openGrants();
    await userEvent.click(screen.getByRole("button", { name: "Grant a role" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.type(d.getByLabelText(/Person's email/), "nobody@nust.edu.pk");
    await userEvent.click(d.getByRole("button", { name: "Find" }));
    expect(await d.findByText("Nobody has this email.")).toBeInTheDocument();
    expect(d.getByRole("button", { name: "Grant role" })).toBeDisabled();
  });

  it("explains a refusal by listing the rights the caller lacks", async () => {
    serve((url, m) => (m === "POST" && url.endsWith("/role-assignments") ? new Response(JSON.stringify({ success: false, message: "You cannot grant that", data: { missingKeys: ["audit.view"] } }), { status: 403, headers: { "Content-Type": "application/json" } }) : undefined));
    mount();
    await openGrants();
    await userEvent.click(screen.getByRole("button", { name: "Grant a role" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.type(d.getByLabelText(/Person's email/), "new@nust.edu.pk");
    await userEvent.click(d.getByRole("button", { name: "Find" }));
    await d.findByText("New Hire");
    await userEvent.selectOptions(await d.findByLabelText(/^Role/), "Manager");
    await userEvent.click(d.getByRole("button", { name: "Grant role" }));
    expect(await d.findByText("audit.view")).toBeInTheDocument();
  });
});
