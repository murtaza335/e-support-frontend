import { request } from "~/lib/api/client";

/** Workflow actions send the version the screen was loaded with (R3). */
export const deleteComplaint = (id: number, version: number) =>
  request(`/complaints/${id}`, { method: "DELETE", query: { version } });

export const closeComplaint = (id: number, version: number) =>
  request(`/complaints/${id}/close`, { method: "POST", body: { version } });

export const reopenComplaint = (id: number, version: number) =>
  request(`/complaints/${id}/reopen`, { method: "POST", body: { version } });

/** Ratings, comments and attachments send no version and do not change it. */
export const rateComplaint = (id: number, body: { score: number; feedback?: string }) =>
  request(`/complaints/${id}/rating`, { method: "POST", body });

export interface AttachmentInput {
  type: string;
  url: string;
  note?: string;
}

export const addAttachments = (id: number, attachments: AttachmentInput[]) =>
  request(`/complaints/${id}/attachments`, { method: "POST", body: { attachments } });

export const addComment = (id: number, content: string) =>
  request(`/complaints/${id}/comments`, { method: "POST", body: { content } });

export const editComment = (id: number, commentId: number, content: string) =>
  request(`/complaints/${id}/comments/${commentId}`, { method: "PATCH", body: { content } });

/** Soft delete: the comment stays in the list as deleted, with no content. */
export const deleteComment = (id: number, commentId: number) =>
  request(`/complaints/${id}/comments/${commentId}`, { method: "DELETE" });
