"use client";

import { ComplaintListScreen } from "./ComplaintListScreen";
import { TeamFilters } from "./TeamFilters";

export function TeamQueueScreen() {
  return <ComplaintListScreen view="team" extraFilters={(filters, onChange) => <TeamFilters filters={filters} onChange={onChange} />} />;
}
