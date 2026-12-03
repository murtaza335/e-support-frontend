import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "~/lib/api/query-keys";

import { ComplaintListScreen } from "./ComplaintListScreen";

const replace = vi.fn();
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/complaints/mine",
  useSearchParams: () => new URLSearchParams(search),
}));

const person = { id: "u1", firstName: "Demo", lastName: "Requester" };
const item = (over: Record<string, unknown> = {}) => ({
  id: 1, version: 1, title: "WiFi down", status: "in_queue", priority: "high",
  department: { id: 1, name: "ICT" }, team: { id: 1, name: "Network" },
  nodePath: [{ id: 2, name: "Network" }, { id: 3, name: "WiFi" }],
  requester: person, submitter: person, onBehalf: false,
  createdAt: "2026-12-03T09:00:00Z", updatedAt: "2026-12-03T09:00:00Z", myAssignment: null, ...over,
});
const ok = (data: unknown) =>
  new Response(JSON.stringify({ success: true, message: "m", data }), { status: 200, headers: { "Content-Type": "application/json" } });

const metadata = (privileges: Record<string, unknown>) => ({
  user: {},
  isCodeGenerated: true,
  permissions: { privileges, computed: { selfServiceDepartmentIds: [], memberDepartmentIds: [] }, departments: [], teams: [] },
});
const scope = { global: true, departmentIds: [], teamIds: [] };

let calls: string[] = [];
function serve(opts: { items?: unknown[]; counts?: Record<string, number> } = {}) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      calls.push(url);
      if (url.includes("/complaints/counts"))
        return ok({ byStatus: { waiting_assignment: 1, in_queue: 2, in_progress: 0, need_attention: 4, resolved: 0, closed: 0, reopened: 0, ...opts.counts }, total: 7 });
      return ok({ items: opts.items ?? [item()], total: opts.items?.length ?? 1, page: 1, limit: 20 });
    }),
  );
}

const mount = (privileges: Record<string, unknown> = {}) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(queryKeys.metadata, metadata(privileges));
  qc.setQueryData(queryKeys.submittable, [{ id: 1, name: "ICT", modes: ["self"] }]);
  return render(
    <QueryClientProvider client={qc}>
      <ComplaintListScreen view="mine" />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  search = "";
  replace.mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ComplaintListScreen", () => {
  it("shows complaints with the status the API returned and tab counts", async () => {
    serve();
    mount();
    expect(await screen.findByText("WiFi down")).toBeInTheDocument();
    expect(screen.getByText("In queue", { selector: "span.rounded-full" })).toBeInTheDocument();
    expect(await screen.findByRole("tab", { name: /All\s*7/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /File a complaint/ })).toHaveAttribute("href", "/complaints/new");
  });

  it("hides Needs attention without complaint.view.all and shows it with it", async () => {
    serve();
    mount();
    await screen.findByText("WiFi down");
    expect(screen.queryByRole("tab", { name: /Needs attention/ })).not.toBeInTheDocument();
    cleanup();
    mount({ "complaint.view.all": scope });
    expect(await screen.findByRole("tab", { name: /Needs attention\s*4/ })).toBeInTheDocument();
  });

  it("sends only documented, non-empty parameters, and the counts get no status or page", async () => {
    search = "status=in_queue&priority=high&page=2";
    serve();
    mount();
    await screen.findByText("WiFi down");
    const list = calls.find((c) => !c.includes("counts"))!;
    const counts = calls.find((c) => c.includes("counts"))!;
    expect(list).toBe("/v2/api/complaints?view=mine&priority=high&status=in_queue&page=2&limit=20");
    expect(counts).toBe("/v2/api/complaints/counts?view=mine&priority=high");
  });

  it("keeps filters in the URL when a tab is chosen", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("tab", { name: /In queue/ }));
    expect(replace).toHaveBeenCalledWith("/complaints/mine?status=in_queue");
  });

  it("shows an empty state", async () => {
    serve({ items: [] });
    mount();
    expect(await screen.findByText("No complaints yet")).toBeInTheDocument();
  });

  it("shows an error state with retry", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: false, message: "boom" }), { status: 500 })));
    mount();
    expect(await screen.findByRole("alert")).toHaveTextContent("boom");
    await waitFor(() => expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument());
  });
});
