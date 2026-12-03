import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { attachmentType, toInputs, useAttachmentDrafts, MAX_ATTACHMENTS } from "~/components/attachments/useAttachmentDrafts";
import { queryKeys } from "~/lib/api/query-keys";

import type { Comment } from "../types";
import { CommentsCard, commentProblem } from "./CommentsCard";

vi.mock("~/utils/complaintAttachmentsUpload", () => ({
  uploadAttachment: vi.fn(async (f: File) => (f.name.startsWith("bad") ? Promise.reject(new Error("Unsupported file type")) : `https://res.cloudinary.com/x/${f.name}`)),
}));

const me = { id: "me", firstName: "Demo", lastName: "Requester" };
const other = { id: "other", firstName: "Some", lastName: "Worker" };
const comment = (over: Partial<Comment> = {}): Comment => ({ id: 1, author: me, content: "A comment that is long enough", createdAt: "2026-12-03T09:00:00Z", updatedAt: null, deleted: false, ...over });

const reply = (status: number, message = "m") =>
  new Response(JSON.stringify({ success: status < 400, message }), { status, headers: { "Content-Type": "application/json" } });
let calls: { url: string; init: RequestInit }[] = [];
const serve = (status = 200, message?: string) => {
  calls = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit = {}) => (calls.push({ url, init }), reply(status, message))));
};

const mount = (comments: Comment[], canComment = true) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(queryKeys.metadata, { user: { id: "me" }, permissions: {}, isCodeGenerated: true });
  return render(
    <QueryClientProvider client={qc}>
      <CommentsCard complaintId={5} comments={comments} canComment={canComment} />
    </QueryClientProvider>,
  );
};

beforeEach(() => (calls = []));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("commentProblem", () => {
  it("enforces 10 to 1000 characters", () => {
    expect(commentProblem("short")).not.toBeNull();
    expect(commentProblem("   short   ")).not.toBeNull();
    expect(commentProblem("long enough text")).toBeNull();
    expect(commentProblem("x".repeat(1001))).not.toBeNull();
  });
});

describe("CommentsCard", () => {
  it("posts a trimmed comment without a version", async () => {
    serve();
    mount([]);
    await userEvent.type(screen.getByLabelText("Comment"), "  The WiFi is back for me now  ");
    await userEvent.click(screen.getByRole("button", { name: "Post comment" }));
    await waitFor(() => expect(calls.length).toBeGreaterThan(0));
    expect(calls[0]!.url).toBe("/v2/api/complaints/5/comments");
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ content: "The WiFi is back for me now" });
  });

  it("blocks a too-short comment locally", async () => {
    serve();
    mount([]);
    await userEvent.type(screen.getByLabelText("Comment"), "short");
    await userEvent.click(screen.getByRole("button", { name: "Post comment" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("at least 10");
    expect(calls).toHaveLength(0);
  });

  it("hides the form without the comment action", () => {
    mount([comment()], false);
    expect(screen.queryByLabelText("Comment")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
  });

  it("offers edit and delete only on my own comments", () => {
    mount([comment({ id: 1 }), comment({ id: 2, author: other })]);
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(1);
  });

  it("shows a deleted comment as deleted, without content", () => {
    mount([comment({ deleted: true, content: null })]);
    expect(screen.getByText("This comment was deleted.")).toBeInTheDocument();
  });

  it("edits with PATCH and deletes with DELETE", async () => {
    serve();
    mount([comment()]);
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const box = screen.getAllByLabelText("Comment")[0]!;
    await userEvent.clear(box);
    await userEvent.type(box, "Updated text that is long enough");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(calls[0]).toBeDefined());
    expect(calls[0]!.init.method).toBe("PATCH");
    expect(calls[0]!.url).toBe("/v2/api/complaints/5/comments/1");
    cleanup();
    serve();
    mount([comment()]);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(calls[0]).toBeDefined());
    expect(calls[0]!.init.method).toBe("DELETE");
  });

  it("keeps typed text and shows the API message when posting fails", async () => {
    serve(409, "Closed complaints cannot be changed");
    mount([]);
    await userEvent.type(screen.getByLabelText("Comment"), "Please look at this again today");
    await userEvent.click(screen.getByRole("button", { name: "Post comment" }));
    expect(await screen.findByText("Closed complaints cannot be changed")).toBeInTheDocument();
    expect(screen.getByLabelText("Comment")).toHaveValue("Please look at this again today");
  });
});

describe("attachment drafts", () => {
  it("maps mime types and builds API inputs from finished uploads only", () => {
    expect(attachmentType("image/png")).toBe("image");
    expect(attachmentType("application/pdf")).toBe("pdf");
    expect(attachmentType("text/plain")).toBe("file");
    expect(
      toInputs([
        { id: "1", name: "a", status: "done", type: "image", url: "https://res.cloudinary.com/a", note: " hi " },
        { id: "2", name: "b", status: "uploading", type: "file", note: "" },
        { id: "3", name: "c", status: "error", type: "file", note: "" },
        { id: "4", name: "d", status: "done", type: "pdf", url: "https://res.cloudinary.com/d", note: "" },
      ]),
    ).toEqual([
      { type: "image", url: "https://res.cloudinary.com/a", note: "hi" },
      { type: "pdf", url: "https://res.cloudinary.com/d" },
    ]);
  });

  it("uploads once, keeps links, caps at 10 and trims notes to 500", async () => {
    const { result } = renderHook(() => useAttachmentDrafts());
    const files = Array.from({ length: 12 }, (_, i) => new File(["x"], `f${i}.png`, { type: "image/png" }));
    let dropped = 0;
    await act(async () => {
      dropped = result.current.add(files);
    });
    expect(dropped).toBe(12 - MAX_ATTACHMENTS);
    await waitFor(() => expect(result.current.uploading).toBe(false));
    expect(result.current.inputs).toHaveLength(MAX_ATTACHMENTS);
    const first = result.current.drafts[0]!;
    act(() => result.current.setNote(first.id, "n".repeat(600)));
    expect(result.current.drafts[0]!.note).toHaveLength(500);
  });

  it("marks a failed upload and excludes it from the inputs", async () => {
    const { result } = renderHook(() => useAttachmentDrafts());
    await act(async () => {
      result.current.add([new File(["x"], "bad.exe"), new File(["x"], "ok.png", { type: "image/png" })]);
    });
    await waitFor(() => expect(result.current.uploading).toBe(false));
    expect(result.current.hasError).toBe(true);
    expect(result.current.inputs).toEqual([{ type: "image", url: "https://res.cloudinary.com/x/ok.png" }]);
  });
});
