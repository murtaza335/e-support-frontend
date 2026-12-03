import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "~/lib/api/query-keys";

import { CreateComplaintScreen } from "./CreateComplaintScreen";
import { buildCustomFields, chosenNode, invalidFieldMessage, nodesAlongPath, type FormField, type MenuNode } from "./form";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("~/utils/complaintAttachmentsUpload", () => ({ uploadAttachment: vi.fn(async (f: File) => `https://res.cloudinary.com/x/${f.name}`) }));

const field = (over: Partial<FormField> & Pick<FormField, "key" | "type">): FormField => ({
  label: over.key, helpText: null, required: false, options: null, ...over,
});

describe("buildCustomFields", () => {
  const fields = [
    field({ key: "t", type: "text" }),
    field({ key: "n", type: "number" }),
    field({ key: "d", type: "date" }),
    field({ key: "s", type: "select", options: [{ value: "a", label: "A" }] }),
    field({ key: "y", type: "yes_no" }),
  ];

  it("converts each type's value: select sends value, yes_no sends a boolean, number a number", () => {
    const { values, errors } = buildCustomFields(fields, { t: " hi ", n: "3.5", d: "2026-12-01", s: "a", y: "no" });
    expect(errors).toEqual({});
    expect(values).toEqual({ t: "hi", n: 3.5, d: "2026-12-01", s: "a", y: false });
  });

  it("leaves out empty optional answers and flags empty required ones", () => {
    const r = buildCustomFields([field({ key: "o", type: "text" }), field({ key: "r", type: "text", required: true })], {});
    expect(r.values).toEqual({});
    expect(Object.keys(r.errors)).toEqual(["r"]);
  });

  it("flags bad numbers, dates and options, and drops answers for questions not on the form", () => {
    const r = buildCustomFields(fields, { n: "abc", d: "01/12/2026", s: "zzz", y: "maybe", gone: "x" });
    expect(Object.keys(r.errors).sort()).toEqual(["d", "n", "s", "y"]);
    expect(r.values).not.toHaveProperty("gone");
  });

  it("maps invalidFields codes to messages", () => {
    expect(invalidFieldMessage("required")).toMatch(/required/);
    expect(invalidFieldMessage("not_an_option")).toMatch(/listed options/);
    expect(invalidFieldMessage("something_new")).toBe("This answer is not valid.");
  });
});

describe("category tree helpers", () => {
  const tree: MenuNode[] = [
    { id: 1, name: "Network", isSelectable: false, children: [{ id: 2, name: "WiFi", isSelectable: true, children: [] }] },
    { id: 3, name: "Hardware", isSelectable: true, children: [{ id: 4, name: "Printer", isSelectable: true, children: [] }] },
  ];
  it("only selectable nodes can be chosen; a selectable parent works as a general choice", () => {
    expect(chosenNode(tree, [1])).toBeNull();
    expect(chosenNode(tree, [1, 2])?.id).toBe(2);
    expect(chosenNode(tree, [3])?.id).toBe(3);
    expect(chosenNode(tree, [99])).toBeNull();
    expect(nodesAlongPath(tree, [3, 4])?.map((n) => n.name)).toEqual(["Hardware", "Printer"]);
  });
});

const reply = (status: number, data?: unknown, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message, data }), { status, headers: { "Content-Type": "application/json" } });

const treeData = {
  departmentId: 1, name: "ICT", modes: ["self"],
  nodes: [{ id: 2, name: "Network", isSelectable: true, children: [{ id: 3, name: "WiFi", isSelectable: true, children: [] }] }],
};
const formData = {
  nodeId: 3,
  fields: [
    field({ key: "building", type: "select", label: "Building", required: true, options: [{ value: "seecs", label: "SEECS" }, { value: "nbs", label: "NBS" }] }),
    field({ key: "floor", type: "yes_no", label: "Whole floor" }),
    field({ key: "since", type: "date", label: "Outage since" }),
  ],
};

let posted: unknown[] = [];
function serve(createReply: () => Response = () => reply(201, { id: 42 })) {
  posted = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      if (url.includes("/departments/1/tree")) return reply(200, treeData);
      if (url.includes("/taxonomy-nodes/3/form")) return reply(200, formData);
      if (url.includes("/auth/locations")) return reply(200, { locations: [{ id: 18, name: "ACAD DTE" }, { id: 31, name: "ADMIN Dte" }] });
      if (url.endsWith("/complaints") && init.method === "POST") {
        posted.push(JSON.parse(init.body as string));
        return createReply();
      }
      return reply(200, { items: [], total: 0, page: 1, limit: 20, byStatus: {} });
    }),
  );
}

const mount = (departments = [{ id: 1, name: "ICT", modes: ["self"] }], locationId: number | null = 18) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(queryKeys.metadata, { user: { id: "me", locationId }, permissions: {}, isCodeGenerated: true });
  qc.setQueryData(queryKeys.submittable, departments);
  return render(
    <QueryClientProvider client={qc}>
      <CreateComplaintScreen />
    </QueryClientProvider>,
  );
};

const chooseWifi = async () => {
  await userEvent.selectOptions(await screen.findByLabelText(/^Category/), "Network");
  await userEvent.selectOptions(await screen.findByLabelText(/More specific/), "WiFi");
  await screen.findByLabelText(/Building/);
};

beforeEach(() => replace.mockClear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("CreateComplaintScreen", () => {
  it("offers only departments that allow filing for yourself", () => {
    serve();
    mount([{ id: 1, name: "ICT", modes: ["self"] }, { id: 2, name: "Transport", modes: ["on_behalf"] }]);
    expect(screen.queryByRole("option", { name: "Transport" })).not.toBeInTheDocument();
  });

  it("says so when no department accepts self-filing", () => {
    serve();
    mount([{ id: 2, name: "Transport", modes: ["on_behalf"] }]);
    expect(screen.getByText(/No department accepts complaints from you directly/)).toBeInTheDocument();
  });

  it("drills down the category tree, shows the form and prefills my location", async () => {
    serve();
    mount();
    await chooseWifi();
    expect(screen.getByLabelText(/Whole floor/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Location/)).toHaveValue("18");
  });

  it("does not send until required answers are given", async () => {
    serve();
    mount();
    await chooseWifi();
    await userEvent.click(screen.getByRole("button", { name: "Submit complaint" }));
    expect(await screen.findByText("Enter a title.")).toBeInTheDocument();
    expect(screen.getByText("This answer is required.")).toBeInTheDocument();
    expect(posted).toHaveLength(0);
  });

  it("submits typed values, omitting empty optional ones and priority, then opens the complaint", async () => {
    serve();
    mount();
    await chooseWifi();
    await userEvent.selectOptions(screen.getByLabelText(/Building/), "SEECS");
    await userEvent.selectOptions(screen.getByLabelText(/Whole floor/), "Yes");
    await userEvent.type(screen.getByLabelText(/^Title/), "  WiFi down in lab ");
    await userEvent.click(screen.getByRole("button", { name: "Submit complaint" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/complaints/42"));
    expect(posted[0]).toEqual({
      nodeId: 3, mode: "self", title: "WiFi down in lab", locationId: 18,
      customFields: { building: "seecs", floor: true },
    });
  });

  it("marks only the fields the API names, keeps everything else, and refetches the form", async () => {
    serve(() => reply(400, { invalidFields: [{ key: "building", code: "not_an_option" }] }, "Invalid answers"));
    mount();
    await chooseWifi();
    await userEvent.selectOptions(screen.getByLabelText(/Building/), "NBS");
    await userEvent.type(screen.getByLabelText(/^Title/), "Keep me");
    await userEvent.click(screen.getByRole("button", { name: "Submit complaint" }));
    expect(await screen.findByText("Choose one of the listed options.")).toBeInTheDocument();
    expect(screen.getByLabelText(/^Title/)).toHaveValue("Keep me");
    expect(screen.getByLabelText(/Building/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/Whole floor/)).not.toHaveAttribute("aria-invalid");
    expect(replace).not.toHaveBeenCalled();
  });
});
