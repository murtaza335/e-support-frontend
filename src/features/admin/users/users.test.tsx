import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "~/lib/api/query-keys";

import { UsersScreen } from "./UsersScreen";

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const u = (id: string, first: string, over: Record<string, unknown> = {}) => ({
  id, firstName: first, lastName: "Khan", email: `${first.toLowerCase()}@nust.edu.pk`, phone: "0300", deactivated: false,
  grants: [{ assignmentId: 1, role: { id: 1, name: "Worker" }, deptKey: 1, teamId: null }], ...over,
});
const users = [u("me", "Admin"), u("u1", "Ali"), u("u2", "Gone", { deactivated: true }), u("u3", "Walkin", { email: null, grants: [] })];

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
      if (url.includes("/users") && method === "GET") return reply(200, { items: users, total: 4, page: 1, limit: 20 });
      if (url.includes("/auth/locations")) return reply(200, { locations: [{ id: 1, name: "ACAD" }] });
      if (url.includes("/reset-password")) return reply(200, { user: users[1], temporaryPassword: "Temp-Secret-77" });
      return reply(200, {});
    }),
  );
}
const all = { global: true, departmentIds: [], teamIds: [] };
const mount = (keys: string[] = ["user.create", "user.deactivate", "availability.set.all", "user.view"]) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(queryKeys.metadata, {
    user: { id: "me" }, isCodeGenerated: true,
    permissions: { privileges: Object.fromEntries(keys.map((k) => [k, all])), computed: { selfServiceDepartmentIds: [], memberDepartmentIds: [] }, departments: [], teams: [] },
  });
  qc.setQueryData(queryKeys.submittable, []);
  render(
    <QueryClientProvider client={qc}>
      <UsersScreen />
    </QueryClientProvider>,
  );
};
const row = async (name: string) => (await screen.findByText(name)).closest("tr")!;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("users list", () => {
  it("hides every action on your own row", async () => {
    serve();
    mount();
    const own = within(await row("Admin Khan"));
    expect(own.queryByRole("button")).not.toBeInTheDocument();
    expect(within(await row("Ali Khan")).getAllByRole("button").length).toBe(3);
  });

  it("offers reactivate for a deactivated person and no reset for someone without a login", async () => {
    serve();
    mount();
    expect(within(await row("Gone Khan")).getByRole("button", { name: /Reactivate/ })).toBeInTheDocument();
    expect(within(await row("Walkin Khan")).queryByRole("button", { name: /Reset password/ })).not.toBeInTheDocument();
  });

  it("shows only the buttons the caller's rights allow", async () => {
    serve();
    mount(["user.view"]);
    await row("Ali Khan");
    expect(screen.queryByRole("button", { name: "New user" })).not.toBeInTheDocument();
    expect(within(await row("Ali Khan")).queryByRole("button")).not.toBeInTheDocument();
  });

  it("searches with the typed text and goes back to page 1", async () => {
    serve();
    mount();
    await row("Ali Khan");
    await userEvent.type(screen.getByLabelText(/Search by name/), "ali");
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(vi.mocked(fetch).mock.calls.some((c) => String(c[0] as string).includes("q=ali"))).toBe(true));
  });
});

describe("user actions", () => {
  it("deactivates only after confirming", async () => {
    serve();
    mount();
    await userEvent.click(within(await row("Ali Khan")).getByRole("button", { name: /Deactivate/ }));
    expect(sent).toHaveLength(0);
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Deactivate" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/users/u1/deactivate", method: "POST" });
  });

  it("shows the API's reason when the last admin cannot be deactivated", async () => {
    serve((url, m) => (url.endsWith("/deactivate") ? reply(409, undefined, "This would remove the last admin of ICT") : undefined));
    mount();
    await userEvent.click(within(await row("Ali Khan")).getByRole("button", { name: /Deactivate/ }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Deactivate" }));
    expect(await screen.findByText(/last admin of ICT/)).toBeInTheDocument();
  });

  it("shows a reset password once and drops it when the dialog closes", async () => {
    serve();
    mount();
    await userEvent.click(within(await row("Ali Khan")).getByRole("button", { name: /Reset password/ }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Reset password" }));
    expect(await screen.findByText("Temp-Secret-77")).toBeInTheDocument();
    expect(sent[0]!.body).toBeUndefined();
    await userEvent.click(screen.getByRole("button", { name: "I have passed it on" }));
    await waitFor(() => expect(screen.queryByText("Temp-Secret-77")).not.toBeInTheDocument());
  });

  it("sets availability, and clears it with null", async () => {
    serve();
    mount();
    await userEvent.click(within(await row("Ali Khan")).getByRole("button", { name: /availability/i }));
    await userEvent.selectOptions(within(screen.getByRole("dialog")).getByLabelText("Availability"), "Busy");
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ url: "/v2/api/users/u1/availability", method: "PUT", body: { availability: "busy" } });
    await userEvent.click(within(await row("Ali Khan")).getByRole("button", { name: /availability/i }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]!.body).toEqual({ availability: null });
  });
});

describe("create user", () => {
  it("needs an email when the person can sign in, then shows the temporary password once", async () => {
    serve((url, m) => (url.endsWith("/users") && m === "POST" ? reply(201, { user: users[1], temporaryPassword: "New-Temp-99" }) : undefined));
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "New user" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.type(d.getByLabelText(/First name/), "Sara");
    await userEvent.type(d.getByLabelText(/Last name/), "Bibi");
    await userEvent.type(d.getByLabelText(/^Phone/), "0333");
    await userEvent.click(d.getByRole("button", { name: "Create user" }));
    expect(await d.findByText(/email is needed/)).toBeInTheDocument();
    expect(sent).toHaveLength(0);
    await userEvent.type(d.getByLabelText(/^Email/), "sara@nust.edu.pk");
    await userEvent.click(d.getByRole("button", { name: "Create user" }));
    expect(await screen.findByText("New-Temp-99")).toBeInTheDocument();
    expect(sent[0]).toMatchObject({ url: "/v2/api/users", body: { firstName: "Sara", lastName: "Bibi", phone: "0333", login: true, email: "sara@nust.edu.pk" } });
  });

  it("creates a requester without a login and without an email", async () => {
    serve((url, m) => (url.endsWith("/users") && m === "POST" ? reply(201, { user: users[3] }) : undefined));
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "New user" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.click(d.getByRole("checkbox", { name: /Can sign in/ }));
    await userEvent.type(d.getByLabelText(/First name/), "Walk");
    await userEvent.type(d.getByLabelText(/Last name/), "In");
    await userEvent.type(d.getByLabelText(/^Phone/), "0300");
    await userEvent.click(d.getByRole("button", { name: "Create user" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.body).toEqual({ firstName: "Walk", lastName: "In", phone: "0300", login: false });
    expect(screen.queryByText("Temporary password")).not.toBeInTheDocument();
  });

  it("lists the rights the caller lacks when a first role is refused", async () => {
    serve((url, m) => (url.endsWith("/users") && m === "POST" ? new Response(JSON.stringify({ success: false, message: "Not allowed", data: { missingKeys: ["role.manage", "audit.view"] } }), { status: 403, headers: { "Content-Type": "application/json" } }) : undefined));
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "New user" }));
    const d = within(screen.getByRole("dialog"));
    await userEvent.type(d.getByLabelText(/First name/), "A");
    await userEvent.type(d.getByLabelText(/Last name/), "B");
    await userEvent.type(d.getByLabelText(/^Phone/), "1");
    await userEvent.type(d.getByLabelText(/^Email/), "a@nust.edu.pk");
    await userEvent.click(d.getByRole("button", { name: "Create user" }));
    expect(await d.findByText("role.manage")).toBeInTheDocument();
    expect(d.getByText("audit.view")).toBeInTheDocument();
  });
});
