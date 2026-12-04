import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "~/lib/api/query-keys";

import { AccessReviewScreen } from "./AccessReviewScreen";
import { REVIEW_CSV_HEADER, reviewCsvRows, type ReviewUser } from "./api";

const downloads: string[] = [];
vi.mock("~/lib/csv", async (orig) => ({ ...(await orig<typeof import("~/lib/csv")>()), downloadCsv: (_n: string, text: string) => downloads.push(text) }));

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const assignment = (id: number, over: Record<string, unknown> = {}) => ({
  id, role: { id: 5, name: "Manager" }, scope: "department", department: { id: 1, name: "ICT" }, team: null,
  grantedBy: { id: "a", firstName: "Boss", lastName: "Man" }, grantedAt: "2026-11-01T00:00:00Z", expiresAt: null, temporary: false,
  privileges: ["complaint.assign"], excluded: [], overlaps: [], ...over,
});
const user = (id: string, first: string, assignments: unknown[], over: Record<string, unknown> = {}) => ({
  user: { id, firstName: first, lastName: "Khan", email: `${first.toLowerCase()}@nust.edu.pk`, deactivated: false, ...over }, assignments,
});
const first = [user("u1", "Ali", [assignment(1, { temporary: true, expiresAt: "2027-01-01T00:00:00Z", excluded: ["complaint.assign"], overlaps: [{ privilegeKey: "complaint.assign", viaAssignmentId: 2 }] })]), user("me", "Admin", [assignment(2)])];
const evil = user("u3", "=cmd|calc", [assignment(3)]);

let urls: string[] = [];
let sent: { url: string; method: string }[] = [];
const serve = () => {
  urls = [];
  sent = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      if (method !== "GET") sent.push({ url, method });
      if (url.includes("/access-review")) {
        urls.push(url);
        // 3 users in total, served 2 per page when limit=2, otherwise as asked.
        if (url.includes("limit=100")) {
          const page2 = url.includes("page=2");
          return reply(200, { items: page2 ? [evil] : [...first], total: 3, page: page2 ? 2 : 1, limit: 2 });
        }
        return reply(200, { items: first, total: 3, page: 1, limit: 20 });
      }
      if (url.includes('/departments?')) return reply(200, { items: [{ id: 1, name: "ICT" }], total: 1, page: 1, limit: 100 });
      return reply(200, {});
    }),
  );
};
const mount = (keys: string[] = ["access_review.view", "role.assign"]) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const all = { global: true, departmentIds: [], teamIds: [] };
  qc.setQueryData(queryKeys.metadata, {
    user: { id: "me" }, isCodeGenerated: true,
    permissions: { privileges: Object.fromEntries(keys.map((k) => [k, all])), computed: { selfServiceDepartmentIds: [], memberDepartmentIds: [] }, departments: [], teams: [] },
  });
  qc.setQueryData(queryKeys.submittable, []);
  render(
    <QueryClientProvider client={qc}>
      <AccessReviewScreen />
    </QueryClientProvider>,
  );
};

beforeEach(() => (downloads.length = 0));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("access review", () => {
  it("shows temporary end dates, held-back rights and overlaps", async () => {
    serve();
    mount();
    expect(await screen.findByText(/Ends /)).toBeInTheDocument();
    expect(screen.getByText("Without complaint.assign")).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("A broader grant gives back: complaint.assign");
  });

  it("revokes from the row after a preview, and not on your own row", async () => {
    serve();
    mount();
    await userEvent.click(await screen.findByRole("button", { name: /Revoke Manager from Ali Khan/ }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.url).toContain("preview=true");
    expect(screen.queryByRole("button", { name: /Revoke Manager from Admin Khan/ })).not.toBeInTheDocument();
  });

  it("has no revoke without role.assign: it is read-only for an auditor", async () => {
    serve();
    mount(["access_review.view"]);
    await screen.findByText(/Ends /);
    expect(screen.queryByRole("button", { name: /Revoke/ })).not.toBeInTheDocument();
  });

  it("the CSV fetches every page, not only the first, and neutralises formulas", async () => {
    serve();
    mount();
    await screen.findByText(/Ends /);
    await userEvent.click(screen.getByRole("button", { name: "Download CSV" }));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(urls.filter((u) => u.includes("limit=100")).length).toBe(2);
    const csv = downloads[0]!;
    expect(csv.split("\r\n")).toHaveLength(1 + 3); // header + Ali, Admin, the third user from page 2
    expect(csv).toContain(`"'=cmd|calc Khan"`);
    expect(csv.startsWith(REVIEW_CSV_HEADER.map((h) => `"${h}"`).join(","))).toBe(true);
  });

  it("applies filters as query values, with the date as an offset date-time", async () => {
    serve();
    mount();
    await screen.findByText(/Ends /);
    await userEvent.selectOptions(screen.getByLabelText("Temporary"), "Temporary only");
    await userEvent.type(screen.getByLabelText("Ending before"), "2027-03-01");
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(urls.some((u) => u.includes("temporary=true"))).toBe(true));
    expect(decodeURIComponent(urls.at(-1)!)).toMatch(/expiringBefore=2027-03-01T23:59:59[+-]\d\d:\d\d/);
  });
});

describe("reviewCsvRows", () => {
  it("gives a user with no assignments one row", () => {
    const rows = reviewCsvRows([user("x", "Zed", [])] as unknown as ReviewUser[]);
    expect(rows).toHaveLength(1);
    expect(rows[0]![0]).toBe("Zed Khan");
  });
});
