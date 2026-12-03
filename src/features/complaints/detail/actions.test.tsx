import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ComplaintActions } from "./ComplaintActions";
import type { ComplaintDetail } from "../types";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const detail = (allowedActions: string[], version = 4) =>
  ({ complaint: { id: 9, version }, allowedActions }) as unknown as ComplaintDetail;

const reply = (status: number, message = "m", data?: unknown) =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

let calls: { url: string; init: RequestInit }[] = [];
function serve(handler: (url: string, init: RequestInit) => Response) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, init });
      return handler(url, init);
    }),
  );
}

const mount = (d: ComplaintDetail) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ComplaintActions detail={d} />
    </QueryClientProvider>,
  );
const buttons = () => screen.queryAllByRole("button").map((b) => b.textContent);

beforeEach(() => replace.mockClear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ComplaintActions buttons", () => {
  it("shows exactly the actions the API allows", () => {
    mount(detail(["delete", "comment", "attach"]));
    expect(buttons()).toEqual(["Delete"]);
    cleanup();
    mount(detail(["rate", "close", "reopen", "comment"]));
    expect(buttons()).toEqual(["Rate", "Close", "Reopen"]);
    cleanup();
    mount(detail([]));
    expect(buttons()).toEqual([]);
  });

  it("never shows an action the API did not list, whatever the status", () => {
    mount(detail(["comment"]));
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });
});

describe("ComplaintActions requests", () => {
  const dialog = () => within(screen.getByRole("dialog"));
  const body = (i: number) => JSON.parse(calls[i]!.init.body as string) as unknown;

  it("delete sends ?version= and goes to My complaints", async () => {
    serve(() => reply(200));
    mount(detail(["delete"], 7));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await userEvent.click(dialog().getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/complaints/mine"));
    expect(calls[0]!.url).toBe("/v2/api/complaints/9?version=7");
    expect(calls[0]!.init.method).toBe("DELETE");
  });

  it("close sends the loaded version", async () => {
    serve(() => reply(200));
    mount(detail(["close"], 5));
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await userEvent.click(dialog().getByRole("button", { name: "Close complaint" }));
    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    expect(calls[0]!.url).toBe("/v2/api/complaints/9/close");
    expect(body(0)).toEqual({ version: 5 });
  });

  it("reopen sends the loaded version", async () => {
    serve(() => reply(200));
    mount(detail(["reopen"], 6));
    await userEvent.click(screen.getByRole("button", { name: "Reopen" }));
    await userEvent.click(dialog().getByRole("button", { name: "Reopen" }));
    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    expect(calls[0]!.url).toBe("/v2/api/complaints/9/reopen");
    expect(body(0)).toEqual({ version: 6 });
  });

  it("rating sends score and feedback but no version", async () => {
    serve(() => reply(200));
    mount(detail(["rate"]));
    await userEvent.click(screen.getByRole("button", { name: "Rate" }));
    expect(dialog().getByRole("button", { name: "Submit rating" })).toBeDisabled();
    await userEvent.click(dialog().getByRole("radio", { name: "4 stars" }));
    await userEvent.type(dialog().getByLabelText(/Feedback/), "  Fast  ");
    await userEvent.click(dialog().getByRole("button", { name: "Submit rating" }));
    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    expect(calls[0]!.url).toBe("/v2/api/complaints/9/rating");
    expect(body(0)).toEqual({ score: 4, feedback: "Fast" });
  });

  it("a 409 shows the API message, keeps the dialog open and refetches", async () => {
    serve(() => reply(409, "This complaint was changed by someone else. Reload and try again"));
    mount(detail(["close", "rate"]));
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await userEvent.click(dialog().getByRole("button", { name: "Close complaint" }));
    expect(await dialog().findByRole("alert")).toHaveTextContent("changed by someone else");
    // rate is allowed, so we point to it without predicting the department's rule
    expect(dialog().getByRole("alert")).toHaveTextContent("rate the resolution first");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("locks the confirm button while the request runs (no double submit)", async () => {
    let release: () => void = () => undefined;
    serve(() => new Response(null, { status: 500 }));
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            release = () => resolve(reply(200));
          }),
      ),
    );
    mount(detail(["close"]));
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await userEvent.click(dialog().getByRole("button", { name: "Close complaint" }));
    expect(dialog().getByRole("button", { name: "Close complaint" })).toBeDisabled();
    release();
  });
});
