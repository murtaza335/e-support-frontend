"use client";

import { useCallback, useRef, useState } from "react";

import { uploadAttachment } from "~/utils/complaintAttachmentsUpload";

/** Limits from the guide (section 5.8): at most 10 per request, note up to 500. */
export const MAX_ATTACHMENTS = 10;
export const NOTE_MAX = 500;

export interface AttachmentInput {
  type: string;
  url: string;
  note?: string;
}

export interface AttachmentDraft {
  id: string;
  name: string;
  status: "uploading" | "done" | "error";
  type: string;
  url?: string;
  note: string;
  error?: string;
}

/** The API's `type` is free text of 1 to 50 characters. */
export function attachmentType(mime: string): string {
  if (mime.startsWith("image/")) return "image";
  if (mime === "application/pdf") return "pdf";
  return "file";
}

/** Drafts that finished uploading, in the shape the API takes. */
export function toInputs(drafts: AttachmentDraft[]): AttachmentInput[] {
  return drafts
    .filter((d): d is AttachmentDraft & { url: string } => d.status === "done" && !!d.url)
    .map((d) => ({ type: d.type, url: d.url, ...(d.note.trim() ? { note: d.note.trim() } : {}) }));
}

export function useAttachmentDrafts() {
  const [drafts, setDrafts] = useState<AttachmentDraft[]>([]);
  const counter = useRef(0);
  // Read inside add() without making it depend on state.
  const count = useRef(0);
  count.current = drafts.length;

  const patch = useCallback((id: string, change: Partial<AttachmentDraft>) => {
    setDrafts((all) => all.map((d) => (d.id === id ? { ...d, ...change } : d)));
  }, []);

  const upload = useCallback(
    async (id: string, file: File) => {
      try {
        const url = await uploadAttachment(file);
        patch(id, { status: "done", url });
      } catch (e) {
        patch(id, { status: "error", error: e instanceof Error ? e.message : "Upload failed" });
      }
    },
    [patch],
  );

  /** Adds files up to the limit; returns how many were dropped for being over it. */
  const add = useCallback(
    (files: File[]) => {
      const room = Math.max(0, MAX_ATTACHMENTS - count.current);
      const accepted = files.slice(0, room);
      const created = accepted.map((file) => {
        const draft: AttachmentDraft = {
          id: `d${++counter.current}`,
          name: file.name,
          status: "uploading",
          type: attachmentType(file.type),
          note: "",
        };
        return { file, draft };
      });
      setDrafts((all) => [...all, ...created.map((c) => c.draft)]);
      created.forEach((c) => void upload(c.draft.id, c.file));
      return files.length - accepted.length;
    },
    [upload],
  );

  const remove = useCallback((id: string) => setDrafts((all) => all.filter((d) => d.id !== id)), []);
  const setNote = useCallback((id: string, note: string) => patch(id, { note: note.slice(0, NOTE_MAX) }), [patch]);
  const clear = useCallback(() => setDrafts([]), []);

  return {
    drafts,
    add,
    remove,
    setNote,
    clear,
    inputs: toInputs(drafts),
    uploading: drafts.some((d) => d.status === "uploading"),
    hasError: drafts.some((d) => d.status === "error"),
  };
}
