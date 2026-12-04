import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "~/lib/api/query-keys";

import { keyLabel } from "./api";
import { AnalyticsScreen } from "./AnalyticsScreen";
import { PerformanceScreen } from "./PerformanceScreen";

vi.mock("./TrendChart", () => ({ TrendChart: ({ buckets }: { buckets: unknown[] }) => <div data-testid="trend">{buckets.length} buckets</div> }));
vi.mock("next/dynamic", () => ({
  default: (loader: () => Promise<unknown>) => {
    const C = () => <div data-testid="trend">chart</div>;
    void loader;
    return C;
  },
}));

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const range = { from: "2026-11-04", to: "2026-12-04" };
const hist = (over: Record<string, unknown> = {}) => ({
  inflow: 40,
  resolutions: { count: 30, cycle: { avg: 3600, median: 1800 }, firstPass: { count: 25, avg: 900, median: 600 }, total: { count: 30, avg: 90000, median: 7200 } },
  reopens: { reopened: 3, rate: 0.1, events: 4 },
  ratings: { count: 12, average: 4.25 },
  ...over,
});
const worker = (over: Record<string, unknown> = {}) => ({
  resolutions: 5, rejected: 1, replaced: 0, timeToStart: { avg: 100, median: 60 }, workTime: { avg: 5000, median: 3600 }, reopened: 0, reopenRate: null, ratings: { count: 0, average: null }, ...over,
});

let urls: string[] = [];
function serve(summary: unknown = { refreshedAt: "2026-12-04T09:00:00Z", range, figures: hist(), current: { byStatus: {}, open: 7, openAge: { avg: 100, median: 50, oldest: 172800 } } }) {
  urls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      urls.push(url);
      if (url.includes("/analytics/summary")) return reply(200, summary);
      if (url.includes("/analytics/trend")) return reply(200, { refreshedAt: null, range, interval: "week", buckets: [{ start: "2026-11-04", created: 3, resolved: 2, reopened: 0, ratingAverage: null, resolutionMedian: null }] });
      if (url.includes("by=worker")) return reply(200, { refreshedAt: null, range, by: "worker", items: [{ key: { id: "u1", firstName: "Ali", lastName: "Khan" }, figures: worker() }] });
      if (url.includes("/analytics/breakdown")) return reply(200, { refreshedAt: null, range, by: "team", items: [{ key: { id: 1, name: "Network" }, figures: hist() }] });
      if (url.includes("/analytics/me")) return reply(200, { refreshedAt: "2026-12-04T09:00:00Z", range, total: worker(), byTeam: [{ team: { id: 1, name: "Network", archived: false }, figures: worker() }, { team: { id: 2, name: "Old", archived: true }, figures: worker({ reopenRate: 0.25 }) }] });
      if (url.includes('/departments?')) return reply(200, { items: [{ id: 1, name: "ICT" }], total: 1, page: 1, limit: 100 });
      if (url.includes("/departments/1/teams")) return reply(200, [{ id: 10, name: "Network", archivedAt: null }]);
      return reply(404);
    }),
  );
}
const mount = (ui: React.ReactElement, global = false) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(queryKeys.metadata, {
    user: { id: "me" }, isCodeGenerated: true,
    permissions: { privileges: { "analytics.view.all": { global, departmentIds: global ? [] : [1], teamIds: [] } }, computed: { selfServiceDepartmentIds: [], memberDepartmentIds: [] }, departments: [], teams: [] },
  });
  qc.setQueryData(queryKeys.submittable, []);
  render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("keyLabel", () => {
  it("reads a name, a person or a plain value", () => {
    expect(keyLabel({ id: 1, name: "Network" })).toBe("Network");
    expect(keyLabel({ id: "u", firstName: "Ali", lastName: "Khan" })).toBe("Ali Khan");
    expect(keyLabel("high")).toBe("high");
    expect(keyLabel(null)).toBe("—");
  });
});

describe("AnalyticsScreen", () => {
  it("shows readable figures and when they were refreshed", async () => {
    serve();
    mount(<AnalyticsScreen />);
    const summary = within(await screen.findByRole("region", { name: "Summary" }));
    expect(await summary.findByText("2h")).toBeInTheDocument(); // median to resolve 7200s
    expect(summary.getByText("10%")).toBeInTheDocument(); // reopen rate
    expect(summary.getByText("4.3")).toBeInTheDocument();
    expect(summary.getByText(/Oldest 2d/)).toBeInTheDocument(); // oldest open 172800s
    expect(summary.getByText(/Figures refreshed/)).toBeInTheDocument();
  });

  it("shows a dash, not zero, when there is nothing to measure", async () => {
    serve({ refreshedAt: null, range, figures: hist({ resolutions: { count: 0, cycle: { avg: null, median: null }, firstPass: { count: 0, avg: null, median: null }, total: { count: 0, avg: null, median: null } }, reopens: { reopened: 0, rate: null, events: 0 }, ratings: { count: 0, average: null } }), current: { byStatus: {}, open: 0, openAge: { avg: null, median: null, oldest: null } } });
    mount(<AnalyticsScreen />);
    const summary = within(await screen.findByRole("region", { name: "Summary" }));
    expect(within(summary.getByText("Reopen rate").closest("div")!).getByText("—")).toBeInTheDocument();
    expect(within(summary.getByText("Average rating").closest("div")!).getByText("—")).toBeInTheDocument();
    expect(summary.getByText(/have not been refreshed/)).toBeInTheDocument();
  });

  it("offers grouping by department only with a global grant, and by category only after choosing a department", async () => {
    serve();
    mount(<AnalyticsScreen />);
    const by = await screen.findByLabelText("Group by");
    expect(within(by).queryByRole("option", { name: "Department" })).not.toBeInTheDocument();
    expect(within(by).queryByRole("option", { name: "Category" })).not.toBeInTheDocument();
    cleanup();
    serve();
    mount(<AnalyticsScreen />, true);
    expect(within(await screen.findByLabelText("Group by")).getByRole("option", { name: "Department" })).toBeInTheDocument();
  });

  it("sends only documented filters, with plain dates", async () => {
    serve();
    mount(<AnalyticsScreen />);
    await screen.findByText("Filed", { exact: false }).catch(() => undefined);
    await userEvent.type(screen.getByLabelText("From"), "2026-11-01");
    await userEvent.type(screen.getByLabelText("To"), "2026-11-30");
    await userEvent.selectOptions(screen.getByLabelText("Priority"), "High");
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(urls.some((u) => u.includes("/analytics/summary") && u.includes("from=2026-11-01") && u.includes("to=2026-11-30") && u.includes("priority=high"))).toBe(true));
    expect(urls.filter((u) => u.includes("/analytics")).every((u) => !/(userId|nodeId|locationId)=/.test(u))).toBe(true);
  });

  it("switches the table to worker columns for a worker breakdown", async () => {
    serve();
    mount(<AnalyticsScreen />, true);
    await userEvent.selectOptions(await screen.findByLabelText("Group by"), "Worker");
    expect(await screen.findByText("Ali Khan")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Sent back" })).toBeInTheDocument();
  });

  it("shows the API's message when the range or interval is refused", async () => {
    serve();
    vi.mocked(fetch).mockImplementation((async (url: string) => (url.includes("/analytics/trend") ? reply(400, undefined, "Too many buckets for this range") : url.includes("/analytics/") ? reply(200, { refreshedAt: null, range, by: "team", items: [], figures: hist(), current: { byStatus: {}, open: 0, openAge: { avg: null, median: null, oldest: null } } }) : reply(200, { items: [], total: 0, page: 1, limit: 100 }))) as never);
    mount(<AnalyticsScreen />);
    expect(await screen.findByText("Too many buckets for this range")).toBeInTheDocument();
  });
});

describe("PerformanceScreen", () => {
  it("shows own figures by team, dashes for nothing to measure, and archived teams", async () => {
    serve();
    mount(<PerformanceScreen />);
    expect(await screen.findByText("Old")).toBeInTheDocument();
    expect(screen.getByText("Archived")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
    expect(within(screen.getByText("Average rating").closest("div")!).getByText("—")).toBeInTheDocument();
  });

  it("sends from and to and nothing else", async () => {
    serve();
    mount(<PerformanceScreen />);
    await screen.findByText("Old");
    await userEvent.type(screen.getByLabelText("From"), "2026-11-01");
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => expect(urls.some((u) => u.includes("/analytics/me") && u.includes("from=2026-11-01"))).toBe(true));
    expect(urls.filter((u) => u.includes("/analytics/me")).every((u) => !/(departmentId|teamId|priority)=/.test(u))).toBe(true);
  });
});
