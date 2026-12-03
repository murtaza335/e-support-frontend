import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MENU, visibleMenu } from "~/features/permissions/menu";
import { PRIVILEGE_KEYS } from "~/features/permissions/keys";
import { setSessionId } from "~/features/auth/session";

import { AppShell } from "./AppShell";
import { groupMenu, splitMobileMenu } from "./menu-layout";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/complaints/mine",
}));
vi.mock("socket.io-client", () => ({
  io: () => ({ on: vi.fn(), emit: vi.fn(), removeAllListeners: vi.fn(), disconnect: vi.fn() }),
}));

const ok = (data: unknown) =>
  new Response(JSON.stringify({ success: true, message: "m", data }), { status: 200, headers: { "Content-Type": "application/json" } });
const fail = (status: number) =>
  new Response(JSON.stringify({ success: false, message: "no" }), { status, headers: { "Content-Type": "application/json" } });

const user = {
  id: "u-1", firstName: "A", lastName: "B", email: "a@b.com", phone: "1", picUrl: null, officeNumber: null,
  directorate: null, designation: null, locationId: null, location: null,
  availability: { override: null, effective: "active" },
};
const metadata = (privileges: Record<string, unknown>) => ({
  user,
  isCodeGenerated: true,
  permissions: { privileges, computed: { selfServiceDepartmentIds: [], memberDepartmentIds: [] }, departments: [], teams: [] },
});
const scope = { global: false, departmentIds: [1], teamIds: [] };

function route(map: Record<string, () => Response>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const key = Object.keys(map).find((k) => url.includes(k));
      return key ? map[key]!() : fail(404);
    }),
  );
}

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AppShell>
        <p>page body</p>
      </AppShell>
    </QueryClientProvider>,
  );

beforeEach(() => {
  replace.mockClear();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("menu layout", () => {
  const all = visibleMenu({
    map: {
      privileges: Object.fromEntries(PRIVILEGE_KEYS.map((k) => [k, { global: true, departmentIds: [], teamIds: [] }])),
      computed: { selfServiceDepartmentIds: [], memberDepartmentIds: [] },
      departments: [],
      teams: [],
    },
    hasSubmittable: true,
  });

  it("groups items into the three sections in order", () => {
    expect(groupMenu(all).map((g) => g.group)).toEqual(["complaints", "insights", "administration"]);
    expect(groupMenu([MENU[1]!]).map((g) => g.group)).toEqual(["complaints"]);
  });

  it("puts everything in the phone bar when it fits, else 4 items plus More", () => {
    expect(splitMobileMenu(all.slice(0, 5))).toEqual({ bar: all.slice(0, 5), more: [] });
    const split = splitMobileMenu(all);
    expect(split.bar).toHaveLength(4);
    expect(split.more).toHaveLength(all.length - 4);
  });
});

describe("AppShell", () => {
  it("shows a skeleton, then the menu built from the permission map, and the page", async () => {
    route({
      "/auth/metadata": () => ok(metadata({ "complaint.view.all": scope })),
      "/departments/submittable": () => ok([{ id: 1, name: "ICT", modes: ["self"] }]),
      "/notifications/unread-count": () => ok({ count: 3 }),
    });
    mount();
    expect(screen.getByLabelText("Loading")).toBeInTheDocument();

    const nav = (await screen.findAllByRole("navigation", { name: "Main" }))[0]!;
    await waitFor(() => expect(within(nav).getByText("Team queue")).toBeInTheDocument());
    expect(within(nav).getByText("File a complaint")).toBeInTheDocument();
    expect(within(nav).queryByText("Audit log")).not.toBeInTheDocument();
    expect(screen.getByText("page body")).toBeInTheDocument();
    expect(await screen.findByLabelText("Notifications, 3 unread")).toBeInTheDocument();
    // no availability switch without availability.set.own
    expect(screen.queryByLabelText("Availability")).not.toBeInTheDocument();
  });

  it("shows the availability switch with availability.set.own", async () => {
    route({
      "/auth/metadata": () => ok(metadata({ "availability.set.own": scope })),
      "/departments/submittable": () => ok([]),
      "/notifications/unread-count": () => ok({ count: 0 }),
    });
    mount();
    expect(await screen.findByLabelText("Availability")).toHaveValue("auto");
  });

  it("goes to sign-in with a notice when the user is not signed in", async () => {
    route({
      "/auth/metadata": () => fail(401),
      "/auth/web/refresh": () => fail(401),
    });
    mount();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/signin?reason=expired"));
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("signs out: calls logout, clears the session id and goes to /signin", async () => {
    setSessionId("s-1");
    const logout = vi.fn(() => ok({}));
    route({
      "/auth/metadata": () => ok(metadata({})),
      "/departments/submittable": () => ok([]),
      "/notifications/unread-count": () => ok({ count: 0 }),
      "/auth/web/logout": logout,
    });
    mount();
    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/signin"));
    expect(logout).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("esupport:sessionId")).toBeNull();
  });
});
