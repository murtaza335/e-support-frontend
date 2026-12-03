import Link from "next/link";

import { Badge } from "~/components/ui";
import { timeAgo } from "~/lib/dates";
import { PRIORITY_LABEL, PRIORITY_TONE, STATUS_LABEL, STATUS_TONE } from "~/lib/labels";

import { personName, type ComplaintListItem, type ComplaintView } from "../types";

export function ComplaintCard({ item, view }: { item: ComplaintListItem; view: ComplaintView }) {
  const path = item.nodePath.map((n) => n.name).join(" › ");
  const assignment = item.myAssignment;
  return (
    <li>
      <Link
        href={`/complaints/${item.id}`}
        className="block rounded-lg border border-gray-200 bg-white px-4 py-3 transition hover:border-blue-300 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900">
            <span className="mr-1.5 font-normal text-gray-400">#{item.id}</span>
            {item.title}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <Badge tone={PRIORITY_TONE[item.priority]}>{PRIORITY_LABEL[item.priority]}</Badge>
            <Badge tone={STATUS_TONE[item.status]}>{STATUS_LABEL[item.status]}</Badge>
          </div>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          {[path, item.team?.name, view === "mine" ? null : personName(item.requester)].filter(Boolean).join("  ·  ")}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-gray-400">
          <span>{timeAgo(item.createdAt)}</span>
          {item.onBehalf && (
            <span>
              Filed by {personName(item.submitter)} for {personName(item.requester)}
            </span>
          )}
          {view === "assigned" && assignment && (
            <Badge tone={assignment.endedAt ? "gray" : "green"}>{assignment.endedAt ? "Past" : "Current"}</Badge>
          )}
        </p>
      </Link>
    </li>
  );
}
