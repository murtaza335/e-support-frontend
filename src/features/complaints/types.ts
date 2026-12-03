import { z } from "zod";

export const COMPLAINT_STATUSES = [
  "waiting_assignment",
  "in_queue",
  "in_progress",
  "need_attention",
  "resolved",
  "closed",
  "reopened",
] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const COMPLAINT_VIEWS = ["mine", "submitted", "assigned", "team"] as const;
export type ComplaintView = (typeof COMPLAINT_VIEWS)[number];

/** Every action the API may list in `allowedActions` (guide section 2). */
export const COMPLAINT_ACTIONS = [
  "assign",
  "add_worker",
  "change_worker",
  "activate",
  "reject",
  "resolve",
  "forward",
  "edit",
  "delete",
  "close",
  "reopen",
  "rate",
  "comment",
  "attach",
] as const;
export type ComplaintAction = (typeof COMPLAINT_ACTIONS)[number];

export const personRefSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
});
export type PersonRef = z.infer<typeof personRefSchema>;
export const personName = (p: { firstName: string; lastName: string } | null | undefined) =>
  p ? `${p.firstName} ${p.lastName}`.trim() : "";

const idName = z.object({ id: z.number(), name: z.string() });

const myAssignmentSchema = z.object({
  status: z.string(),
  assignedAt: z.string(),
  endedAt: z.string().nullable(),
});

export const complaintListItemSchema = z.object({
  id: z.number(),
  version: z.number(),
  title: z.string(),
  status: z.enum(COMPLAINT_STATUSES),
  priority: z.enum(PRIORITIES),
  department: idName,
  team: idName.nullable(),
  nodePath: z.array(idName),
  requester: personRefSchema,
  submitter: personRefSchema,
  onBehalf: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  myAssignment: myAssignmentSchema.nullable(),
});
export type ComplaintListItem = z.infer<typeof complaintListItemSchema>;

export const complaintListSchema = z.object({
  items: z.array(complaintListItemSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
});

export const complaintCountsSchema = z.object({
  byStatus: z.record(z.string(), z.number()),
  total: z.number(),
});
export type ComplaintCounts = z.infer<typeof complaintCountsSchema>;

export const customFieldAnswerSchema = z.object({
  key: z.string(),
  label: z.string(),
  type: z.enum(["text", "number", "date", "select", "yes_no"]),
  value: z.union([z.string(), z.number(), z.boolean()]).nullable(),
  valueLabel: z.string().nullable(),
});
export type CustomFieldAnswer = z.infer<typeof customFieldAnswerSchema>;

const attachmentSchema = z.object({
  id: z.number(),
  type: z.string(),
  url: z.string(),
  note: z.string().nullable(),
  uploadedBy: personRefSchema.nullable(),
  createdAt: z.string(),
});
export type Attachment = z.infer<typeof attachmentSchema>;

const assignmentSchema = z
  .object({
    id: z.number(),
    user: personRefSchema,
    assignedBy: personRefSchema.nullable().optional(),
    assignedAt: z.string(),
    startedAt: z.string().nullable(),
    endedAt: z.string().nullable(),
    status: z.string(),
    endReason: z.string().nullable().optional(),
    instruction: z.string().nullable().optional(),
  })
  .passthrough();
export type Assignment = z.infer<typeof assignmentSchema>;

const logSchema = z
  .object({
    id: z.number(),
    event: z.string(),
    fromStatus: z.string().nullable(),
    toStatus: z.string().nullable(),
    changedBy: personRefSchema.nullable(),
    comment: z.string().nullable(),
    fromTeam: idName.nullable().optional(),
    toTeam: idName.nullable().optional(),
    createdAt: z.string(),
  })
  .passthrough();
export type ComplaintLog = z.infer<typeof logSchema>;

const commentSchema = z.object({
  id: z.number(),
  author: personRefSchema.nullable(),
  content: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string().nullable().optional(),
  deleted: z.boolean().optional(),
});
export type Comment = z.infer<typeof commentSchema>;

const ratingSchema = z.object({
  score: z.number(),
  feedback: z.string().nullable(),
  ratedBy: personRefSchema.nullable().optional(),
  createdAt: z.string().optional(),
});
export type Rating = z.infer<typeof ratingSchema>;

export const complaintCoreSchema = complaintListItemSchema.extend({
  description: z.string().nullable(),
  location: idName.nullable(),
  requesterContact: z
    .object({
      email: z.string().nullable(),
      phone: z.string().nullable(),
      officeNumber: z.string().nullable(),
      directorate: z.string().nullable(),
    })
    .nullable(),
  customFields: z.array(customFieldAnswerSchema),
  resolutionSummary: z.string().nullable(),
  resolvedAt: z.string().nullable(),
});

export const complaintDetailSchema = z.object({
  complaint: complaintCoreSchema,
  assignments: z.array(assignmentSchema),
  attachments: z.array(attachmentSchema),
  rating: ratingSchema.nullable(),
  logs: z.array(logSchema),
  comments: z.array(commentSchema),
  // Unknown future actions are kept as strings and simply never rendered.
  allowedActions: z.array(z.string()),
});
export type ComplaintDetail = z.infer<typeof complaintDetailSchema>;
export type ComplaintCore = ComplaintDetail["complaint"];

export const hasAction = (detail: Pick<ComplaintDetail, "allowedActions">, action: ComplaintAction) =>
  detail.allowedActions.includes(action);
