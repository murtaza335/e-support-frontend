import type { ComplaintView } from "../types";

export interface ViewConfig {
  title: string;
  /** Menu id from the permissions menu, used by the page guard. */
  menuId: string;
  emptyTitle: string;
  emptyHint: string;
}

export const VIEW_CONFIG: Record<ComplaintView, ViewConfig> = {
  mine: {
    title: "My complaints",
    menuId: "mine",
    emptyTitle: "No complaints yet",
    emptyHint: "Complaints you file will show up here.",
  },
  submitted: {
    title: "Filed for others",
    menuId: "submitted",
    emptyTitle: "Nothing filed for others",
    emptyHint: "Complaints you file on someone else's behalf will show up here.",
  },
  assigned: {
    title: "Assigned to me",
    menuId: "assigned",
    emptyTitle: "Nothing assigned to you",
    emptyHint: "Work assigned to you, now or in the past, will show up here.",
  },
  team: {
    title: "Team queue",
    menuId: "team",
    emptyTitle: "The queue is empty",
    emptyHint: "No complaints match the current filters.",
  },
};
