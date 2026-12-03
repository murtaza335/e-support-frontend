import type { BadgeTone } from "~/components/ui";
import type { ComplaintStatus, Priority } from "~/features/complaints/types";

/** Labels for the status the API returns. Never derive a status in the app (R5). */
export const STATUS_LABEL: Record<ComplaintStatus, string> = {
  waiting_assignment: "Waiting",
  in_queue: "In queue",
  in_progress: "In progress",
  need_attention: "Needs attention",
  resolved: "Resolved",
  closed: "Closed",
  reopened: "Reopened",
};

export const STATUS_TONE: Record<ComplaintStatus, BadgeTone> = {
  waiting_assignment: "gray",
  in_queue: "blue",
  in_progress: "purple",
  need_attention: "red",
  resolved: "green",
  closed: "gray",
  reopened: "yellow",
};

export const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };

export const PRIORITY_TONE: Record<Priority, BadgeTone> = { low: "gray", medium: "blue", high: "yellow", urgent: "red" };
