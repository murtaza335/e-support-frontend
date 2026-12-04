import { z } from "zod";

import { request } from "~/lib/api/client";

export const FIELD_TYPES = ["text", "number", "date", "select", "yes_no"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];
export const TYPE_LABEL: Record<FieldType, string> = { text: "Text", number: "Number", date: "Date", select: "Choice list", yes_no: "Yes or no" };

const optionSchema = z.object({ value: z.string(), label: z.string(), retired: z.boolean().optional() });

const fieldSchema = z.object({
  id: z.number(),
  nodeId: z.number().nullable(),
  key: z.string(),
  label: z.string(),
  helpText: z.string().nullable().optional(),
  type: z.enum(FIELD_TYPES),
  required: z.boolean(),
  options: z.array(optionSchema).nullable().optional(),
  position: z.number(),
  retiredAt: z.string().nullable().optional(),
});
export type AdminField = z.infer<typeof fieldSchema>;

const formSchema = z.object({
  departmentId: z.number(),
  groups: z.array(z.object({ nodeId: z.number().nullable(), fields: z.array(fieldSchema) })),
});

export const formKeys = { all: (d: number) => ["admin", "forms", d] as const, one: (d: number, retired: boolean) => ["admin", "forms", d, retired] as const };

export const fetchForm = (departmentId: number, includeRetired: boolean) =>
  request(`/departments/${departmentId}/form-fields`, { query: { includeRetired: includeRetired ? "true" : undefined }, schema: formSchema });

const anySchema = z.unknown();

export interface NewField {
  nodeId: number | null;
  label: string;
  helpText?: string | null;
  type: FieldType;
  required: boolean;
  options?: { label: string }[];
}
export const createField = (departmentId: number, body: NewField) =>
  request(`/departments/${departmentId}/form-fields`, { method: "POST", body, schema: anySchema });

/** Options are the whole list: an entry with a `value` keeps that option, one without is new, a missing one is retired. */
export interface FieldEdit {
  label?: string;
  helpText?: string | null;
  required?: boolean;
  options?: { value?: string; label: string }[];
}
export const updateField = (id: number, body: FieldEdit) => request(`/form-fields/${id}`, { method: "PATCH", body, schema: anySchema });
/** Final: there is no restore. */
export const retireField = (id: number) => request(`/form-fields/${id}/retire`, { method: "POST", schema: anySchema });
/** `fieldIds` must list every live field of the group exactly once. */
export const reorderFields = (departmentId: number, nodeId: number | null, fieldIds: number[]) =>
  request(`/departments/${departmentId}/form-fields/order`, { method: "PUT", body: { nodeId, fieldIds }, schema: anySchema });
