"use client";

import { Loader2, Paperclip, X } from "lucide-react";
import { useRef, useState } from "react";

import { Button, inputClass } from "~/components/ui";

import { MAX_ATTACHMENTS, NOTE_MAX, type useAttachmentDrafts } from "./useAttachmentDrafts";

type Drafts = ReturnType<typeof useAttachmentDrafts>;

/** File chooser with per-file status and an optional note. State lives in `useAttachmentDrafts`. */
export function AttachmentPicker({ drafts }: { drafts: Drafts }) {
  const input = useRef<HTMLInputElement>(null);
  const [dropped, setDropped] = useState(0);

  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        multiple
        hidden
        data-testid="file-input"
        onChange={(e) => {
          setDropped(drafts.add(Array.from(e.target.files ?? [])));
          e.target.value = "";
        }}
      />
      <Button
        variant="secondary"
        size="sm"
        onClick={() => input.current?.click()}
        disabled={drafts.drafts.length >= MAX_ATTACHMENTS}
      >
        <Paperclip className="h-4 w-4" aria-hidden /> Add files
      </Button>
      <span className="ml-2 text-xs text-gray-400">Up to {MAX_ATTACHMENTS} files</span>
      {dropped > 0 && (
        <p role="status" className="text-xs text-yellow-700">
          {dropped} file{dropped > 1 ? "s were" : " was"} not added: the limit is {MAX_ATTACHMENTS}.
        </p>
      )}
      {drafts.drafts.length > 0 && (
        <ul className="space-y-2">
          {drafts.drafts.map((d) => (
            <li key={d.id} className="rounded-lg border border-gray-200 p-2">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate font-medium text-gray-800">{d.name}</span>
                <span className="flex shrink-0 items-center gap-2 text-xs">
                  {d.status === "uploading" && (
                    <span className="flex items-center gap-1 text-gray-500">
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Uploading
                    </span>
                  )}
                  {d.status === "done" && <span className="text-green-700">Uploaded</span>}
                  {d.status === "error" && <span className="text-red-600">{d.error}</span>}
                  <button
                    type="button"
                    aria-label={`Remove ${d.name}`}
                    onClick={() => drafts.remove(d.id)}
                    className="rounded p-0.5 text-gray-400 hover:text-gray-700"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </span>
              </div>
              {d.status === "done" && (
                <input
                  className={`${inputClass} mt-1.5 py-1 text-xs`}
                  placeholder="Note (optional)"
                  aria-label={`Note for ${d.name}`}
                  maxLength={NOTE_MAX}
                  value={d.note}
                  onChange={(e) => drafts.setNote(d.id, e.target.value)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
