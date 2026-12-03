import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "~/lib/api/query-keys";

import { CreateComplaintScreen } from "./CreateComplaintScreen";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("~/utils/complaintAttachmentsUpload", () => ({ uploadAttachment: vi.fn() }));

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const tree = { departmentId: 5, name: "Transport", modes: ["on_behalf"], nodes: [{ id: 7, name: "Pick and drop", isSelectable: true, children: [] }] };
const form = { nodeId: 7, fields: [{ key: "vehicle", label: "Vehicle number", helpText: null, type: "text", required: false, options: null }] };
const ali = { id: "u1", firstName: "Ali", lastName: "Khan", email: "ali@nust.edu.pk", phone: "0300", directorate: "SEECS", locationId: 18 };
const gone = { id: "u2", firstName: "Old", lastName: "Account", email: "old@nust.edu.pk", phone: "0301", deactivated: true };

let posted: Record<string, unknown>[] = [];
let lookups: string[] = [];
function serve(opts: { found?: unknown[]; create?: () => Response } = {}) {
  posted = [];
  lookups = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      if (url.includes("requester-lookup")) {
        lookups.push(url);
        return reply(200, { items: opts.found ?? [] });
      }
      if (url.includes("/departments/5/tree")) return reply(200, tree);
      if (url.includes("/taxonomy-nodes/7/form")) return reply(200, form);
      if (url.includes("/auth/locations")) return reply(200, { locations: [{ id: 18, name: "ACAD DTE" }] });
      if (url.endsWith("/complaints") && init.method === "POST") {
        posted.push(JSON.parse(init.body as string) as Record<string, unknown>);
        return (opts.create ?? (() => reply(201, { id: 50 })))();
      }
      return reply(404);
    }),
  );
}

const mount = (modes: string[] = ["on_behalf"]) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(queryKeys.metadata, { user: { id: "me", locationId: 18 }, permissions: {}, isCodeGenerated: true });
  qc.setQueryData(queryKeys.submittable, [{ id: 5, name: "Transport", modes }]);
  render(
    <QueryClientProvider client={qc}>
      <CreateComplaintScreen />
    </QueryClientProvider>,
  );
};

const search = async (value: string) => {
  await userEvent.type(screen.getByLabelText(/Email address/), value);
  await userEvent.click(screen.getByRole("button", { name: "Search" }));
};
const fillCase = async () => {
  await userEvent.selectOptions(await screen.findByLabelText(/^Category/), "Pick and drop");
  await screen.findByLabelText(/Vehicle number/);
  await userEvent.type(screen.getByLabelText(/^Title/), "Pick me up");
};

beforeEach(() => replace.mockClear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("filing for someone else", () => {
  it("starts in that mode when it is the only one, and looks up by one field", async () => {
    serve({ found: [ali] });
    mount();
    await search("ali@nust.edu.pk");
    expect(await screen.findByText("Ali Khan")).toBeInTheDocument();
    expect(lookups).toHaveLength(1);
    expect(lookups[0]).toContain("email=ali%40nust.edu.pk");
    expect(lookups[0]).not.toContain("phone=");
  });

  it("cannot choose a deactivated person", async () => {
    serve({ found: [gone] });
    mount();
    await search("old@nust.edu.pk");
    const row = (await screen.findByText("Old Account")).closest("li")!;
    expect(within(row).getByRole("button", { name: "Choose" })).toBeDisabled();
  });

  it("files for a found person with requesterId only, and shows the category's own fields", async () => {
    serve({ found: [ali] });
    mount();
    await search("ali@nust.edu.pk");
    await userEvent.click(await screen.findByRole("button", { name: "Choose" }));
    await fillCase();
    await userEvent.click(screen.getByRole("button", { name: "Submit complaint" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/complaints/50"));
    expect(posted[0]).toMatchObject({ mode: "on_behalf", requesterId: "u1", nodeId: 7 });
    expect(posted[0]).not.toHaveProperty("newRequester");
  });

  it("offers a new person only after nobody is found, and sends newRequester only", async () => {
    serve({ found: [] });
    mount();
    expect(screen.queryByText("Register a new person")).not.toBeInTheDocument();
    await search("new@nust.edu.pk");
    await userEvent.click(await screen.findByRole("button", { name: "Register a new person" }));
    await userEvent.click(screen.getByRole("button", { name: "Use this person" }));
    expect(await screen.findByText("Enter a first name.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/First name/), "Sara");
    await userEvent.type(screen.getByLabelText(/Last name/), "Bibi");
    await userEvent.type(screen.getByLabelText(/^Phone/), "0333");
    await userEvent.click(screen.getByRole("button", { name: "Use this person" }));
    await fillCase();
    await userEvent.click(screen.getByRole("button", { name: "Submit complaint" }));
    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]).toMatchObject({ mode: "on_behalf", newRequester: { firstName: "Sara", lastName: "Bibi", phone: "0333", email: "new@nust.edu.pk" } });
    expect(posted[0]).not.toHaveProperty("requesterId");
  });

  it("goes back to lookup when the new person's email already exists (409)", async () => {
    serve({ found: [], create: () => reply(409, undefined, "A person with this email already exists") });
    mount();
    await search("dup@nust.edu.pk");
    await userEvent.click(await screen.findByRole("button", { name: "Register a new person" }));
    await userEvent.type(screen.getByLabelText(/First name/), "Sara");
    await userEvent.type(screen.getByLabelText(/Last name/), "Bibi");
    await userEvent.type(screen.getByLabelText(/^Phone/), "0333");
    await userEvent.click(screen.getByRole("button", { name: "Use this person" }));
    await fillCase();
    await userEvent.click(screen.getByRole("button", { name: "Submit complaint" }));
    expect(await screen.findByText(/already exists/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Title/)).toHaveValue("Pick me up");
  });

  it("shows the API's refusal when filing for yourself", async () => {
    serve({ found: [ali], create: () => reply(400, undefined, "You cannot file on behalf of yourself") });
    mount();
    await search("ali@nust.edu.pk");
    await userEvent.click(await screen.findByRole("button", { name: "Choose" }));
    await fillCase();
    await userEvent.click(screen.getByRole("button", { name: "Submit complaint" }));
    expect(await screen.findByText("You cannot file on behalf of yourself")).toBeInTheDocument();
  });

  it("requires choosing a person before sending", async () => {
    serve();
    mount();
    await fillCase();
    await userEvent.click(screen.getByRole("button", { name: "Submit complaint" }));
    expect(await screen.findByText("Find the person this complaint is for.")).toBeInTheDocument();
    expect(posted).toHaveLength(0);
  });

  it("offers both modes when allowed, and switching drops the chosen person", async () => {
    serve({ found: [ali] });
    mount(["self", "on_behalf"]);
    expect(screen.queryByLabelText(/Email address/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Someone else" }));
    expect(screen.getByLabelText(/Email address/)).toBeInTheDocument();
  });
});
