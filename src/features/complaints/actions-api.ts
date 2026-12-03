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
