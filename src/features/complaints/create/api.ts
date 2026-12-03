import { z } from "zod";

import { request } from "~/lib/api/client";

import { departmentMenuSchema, nodeFormSchema, type CustomFieldValue } from "./form";
import type { AttachmentInput } from "../actions-api";

const locationsSchema = z.object({ locations: z.array(z.object({ id: z.number(), name: z.string() }).passthrough()) });

export const fetchDepartmentTree = (departmentId: number) =>
  request(`/departments/${departmentId}/tree`, { schema: departmentMenuSchema });

export const fetchNodeForm = (nodeId: number) => request(`/taxonomy-nodes/${nodeId}/form`, { schema: nodeFormSchema });

export const fetchLocations = () => request("/auth/locations", { schema: locationsSchema });

export interface CreateSelfComplaint {
  nodeId: number;
  mode: "self" | "on_behalf";
  /** on_behalf only: send exactly one of these. */
  requesterId?: string;
  newRequester?: { firstName: string; lastName: string; phone: string; email?: string; directorate?: string };
  title: string;
  description?: string;
  /** Left out: a requester with no grants cannot read the department's priorities (plan Q1). */
  priority?: string;
  locationId: number;
  customFields?: Record<string, CustomFieldValue>;
  attachments?: AttachmentInput[];
}

const createdSchema = z.object({ id: z.number() }).passthrough();

export const createComplaint = (body: CreateSelfComplaint) =>
  request("/complaints", { method: "POST", body, schema: createdSchema });
