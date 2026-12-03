import { request } from "~/lib/api/client";
import type { QueryParams } from "~/lib/api/query";

import { complaintCountsSchema, complaintDetailSchema, complaintListSchema } from "./types";

export const fetchComplaintList = (query: QueryParams) =>
  request("/complaints", { query, schema: complaintListSchema });

export const fetchComplaintCounts = (query: QueryParams) =>
  request("/complaints/counts", { query, schema: complaintCountsSchema });

export const fetchComplaint = (id: number | string) =>
  request(`/complaints/${id}`, { schema: complaintDetailSchema });
