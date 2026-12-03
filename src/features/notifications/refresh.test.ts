import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { queryKeys } from "~/lib/api/query-keys";

import { COMPLAINT_NOTIFICATION_TYPES, refreshForNotification } from "./refresh";

const run = (type: string, complaintId: number | null) => {
  const qc = new QueryClient();
  const spy = vi.spyOn(qc, "invalidateQueries");
  refreshForNotification(qc, { type, complaintId });
  return spy.mock.calls.map((c) => JSON.stringify((c[0] as { queryKey: unknown }).queryKey));
};
const detailKey = JSON.stringify(queryKeys.complaints.detail(9));

describe("refreshForNotification", () => {
  it("covers all 15 complaint types", () => expect(COMPLAINT_NOTIFICATION_TYPES).toHaveLength(15));

  it.each(COMPLAINT_NOTIFICATION_TYPES.filter((t) => t !== "complaint.deleted"))("%s refreshes the count, lists and the open complaint", (type) => {
    const keys = run(type, 9);
    expect(keys).toContain(JSON.stringify(queryKeys.unreadCount));
    expect(keys).toContain(JSON.stringify(["complaints", "list"]));
    expect(keys).toContain(JSON.stringify(["complaints", "counts"]));
    expect(keys).toContain(detailKey);
  });

  it("deleted refreshes lists but not a detail page", () => {
    const keys = run("complaint.deleted", null);
    expect(keys).toContain(JSON.stringify(["complaints", "list"]));
    expect(keys.some((k) => k.includes('"detail"'))).toBe(false);
  });

  it("an unknown future type refreshes only the bell", () => {
    const keys = run("something.new", 9);
    expect(keys.some((k) => k.includes('"complaints"'))).toBe(false);
  });
});
