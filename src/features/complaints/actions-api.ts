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

export interface WorkerPick {
  userId: string;
  instruction?: string;
}

/** Workflow actions below all send the loaded version (R3). */
export const assignWorkers = (id: number, version: number, workers: WorkerPick[]) =>
  request(`/complaints/${id}/assign`, { method: "POST", body: { version, workers } });

export const addWorkers = (id: number, version: number, workers: WorkerPick[]) =>
  request(`/complaints/${id}/workers`, { method: "POST", body: { version, workers } });

export const changeWorker = (
  id: number,
  body: { version: number; fromUserId: string; toUserId: string; reason: string; instruction?: string },
) => request(`/complaints/${id}/change-worker`, { method: "POST", body });

export const forwardComplaint = (id: number, body: { version: number; teamId: number; reason?: string }) =>
  request(`/complaints/${id}/forward`, { method: "POST", body });

export interface EditComplaintBody {
  version: number;
  title?: string;
  description?: string | null;
  priority?: string;
  locationId?: number;
  customFields?: Record<string, string | number | boolean>;
}
export const editComplaint = (id: number, body: EditComplaintBody) =>
  request(`/complaints/${id}`, { method: "PATCH", body });

export const activateComplaint = (id: number, version: number) =>
  request(`/complaints/${id}/activate`, { method: "POST", body: { version } });

export const rejectComplaint = (id: number, version: number, reason: string) =>
  request(`/complaints/${id}/reject`, { method: "POST", body: { version, reason } });

export const resolveComplaint = (id: number, body: { version: number; summary: string; attachments?: AttachmentInput[] }) =>
  request(`/complaints/${id}/resolve`, { method: "POST", body });
