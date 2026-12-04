import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render as rtlRender, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "~/lib/api/errors";

import { ImpactPreviewDialog } from "./ImpactPreviewDialog";
import { getImpactFromError, impactPreviewSchema } from "./impact";
import { usePreviewedAction } from "./usePreviewedAction";

afterEach(cleanup);

const render = (ui: React.ReactElement) => rtlRender(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

const full = impactPreviewSchema.parse({
  affectedUsers: [{ userId: "u1", name: "Ali Khan", lostKeys: ["complaint.assign", "team.manage"] }],
  ownerChanges: [{ nodeId: 3, path: ["Network", "WiFi"], from: { id: 1, name: "Network team" }, to: null }],
  archived: { teams: [{ id: 2, name: "Old team" }], nodes: [{ id: 9, name: "Legacy", path: ["Network", "Legacy"] }] },
  releasedComplaints: [{ complaintId: 12, title: "WiFi down", userId: "u1", returnsToWaiting: true }],
  releasedHiddenCount: 3,
});

const show = (p: Partial<React.ComponentProps<typeof ImpactPreviewDialog>> = {}) =>
  render(<ImpactPreviewDialog open onClose={vi.fn()} title="Archive department" confirmLabel="Archive" preview={full} onConfirm={vi.fn()} {...p} />);

describe("ImpactPreviewDialog", () => {
  it("lists every part of the impact", () => {
    show();
    expect(screen.getByText("Ali Khan")).toBeInTheDocument();
    expect(screen.getByText(/Loses: complaint.assign, team.manage/)).toBeInTheDocument();
    expect(screen.getByText(/Network › WiFi: Network team → Triage team/)).toBeInTheDocument(); // to: null means triage
    expect(screen.getByText("Team: Old team")).toBeInTheDocument();
    expect(screen.getByText("Category: Network › Legacy")).toBeInTheDocument();
    expect(screen.getByText(/#12 WiFi down/)).toBeInTheDocument();
    expect(screen.getByText(/goes back to waiting/)).toBeInTheDocument();
    expect(screen.getByText(/And 3 more that you cannot see/)).toBeInTheDocument();
  });

  it("confirms only from an unblocked preview", async () => {
    const onConfirm = vi.fn();
    show({ onConfirm });
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("a blocked preview shows the reason and no confirm button", () => {
    show({ preview: impactPreviewSchema.parse({ blocked: { code: "open_complaints", reason: "2 complaints are still open" } }) });
    expect(screen.getByRole("alert")).toHaveTextContent("2 complaints are still open");
    expect(screen.queryByRole("button", { name: "Archive" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Close" }).length).toBeGreaterThan(0);
  });
});

describe("getImpactFromError", () => {
  it("reads a blocked preview from a 409 and ignores everything else", () => {
    const data = { blocked: { code: "last_admin", reason: "Last admin" } };
    expect(getImpactFromError(new ApiError(409, "x", data))?.blocked?.code).toBe("last_admin");
    expect(getImpactFromError(new ApiError(409, "x", { other: 1 }))).toBeNull();
    expect(getImpactFromError(new ApiError(400, "x", data))).toBeNull();
    expect(getImpactFromError(new Error("x"))).toBeNull();
  });
});

function Harness({ preview, apply, done }: { preview: () => Promise<unknown>; apply: () => Promise<unknown>; done: () => void }) {
  const a = usePreviewedAction<number>({ title: "Do it", confirmLabel: "Go", preview, apply, onDone: done });
  return (
    <>
      <button onClick={() => a.start(1)}>start</button>
      {a.error && <p>preview failed</p>}
      {a.dialog}
    </>
  );
}

describe("usePreviewedAction", () => {
  it("previews, then applies after the yes, then reports done", async () => {
    const apply = vi.fn(async () => ({}));
    const done = vi.fn();
    render(<Harness preview={async () => ({ affectedUsers: [{ userId: "u", name: "Sam", lostKeys: [] }] })} apply={apply} done={done} />);
    await userEvent.click(screen.getByText("start"));
    expect(await screen.findByText("Sam")).toBeInTheDocument();
    expect(apply).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    await vi.waitFor(() => expect(done).toHaveBeenCalled());
    expect(apply).toHaveBeenCalledOnce();
  });

  it("turns into the blocked view when applying answers a blocked 409", async () => {
    const apply = vi.fn(async () => {
      throw new ApiError(409, "Blocked", { blocked: { code: "last_admin", reason: "Cannot remove the last admin" } });
    });
    render(<Harness preview={async () => ({})} apply={apply} done={vi.fn()} />);
    await userEvent.click(screen.getByText("start"));
    await userEvent.click(await screen.findByRole("button", { name: "Go" }));
    expect(await screen.findByText("Cannot remove the last admin")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Go" })).not.toBeInTheDocument();
  });

  it("never offers a confirm when the preview itself fails", async () => {
    render(<Harness preview={async () => { throw new ApiError(403, "No"); }} apply={vi.fn()} done={vi.fn()} />);
    await userEvent.click(screen.getByText("start"));
    expect(await screen.findByText("preview failed")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Go" })).not.toBeInTheDocument();
  });
});
