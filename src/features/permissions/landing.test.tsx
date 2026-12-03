import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "~/lib/api/query-keys";
import { shouldRetry } from "~/components/Providers";
import { ApiError } from "~/lib/api/errors";

import { Landing } from "./Landing";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

afterEach(() => {
  cleanup();
  replace.mockClear();
});

const scope = { global: false, departmentIds: [], teamIds: [4] };
const landOn = async (privileges: Record<string, typeof scope>) => {
  const qc = new QueryClient();
  qc.setQueryData(queryKeys.metadata, {
    permissions: { privileges, computed: { selfServiceDepartmentIds: [], memberDepartmentIds: [] }, departments: [], teams: [] },
  });
  render(
    <QueryClientProvider client={qc}>
      <Landing />
    </QueryClientProvider>,
  );
};

describe("Landing", () => {
  it("goes to the team queue for a manager", async () => {
    await landOn({ "complaint.view.all": scope, "complaint.view.assigned": scope });
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/complaints/team"));
  });
  it("goes to assigned for a worker and mine for a requester", async () => {
    await landOn({ "complaint.view.assigned": scope });
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/complaints/assigned"));
    cleanup();
    replace.mockClear();
    await landOn({});
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/complaints/mine"));
  });
});

describe("shouldRetry", () => {
  it("never retries 4xx, retries other failures twice", () => {
    expect(shouldRetry(0, new ApiError(404, "x"))).toBe(false);
    expect(shouldRetry(0, new ApiError(401, "x"))).toBe(false);
    expect(shouldRetry(0, new ApiError(0, "offline"))).toBe(true);
    expect(shouldRetry(1, new ApiError(500, "x"))).toBe(true);
    expect(shouldRetry(2, new ApiError(500, "x"))).toBe(false);
  });
});
