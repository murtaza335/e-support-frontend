import { Star } from "lucide-react";

import { Badge } from "~/components/ui";
import { formatDateTime } from "~/lib/dates";
import { STATUS_LABEL } from "~/lib/labels";

import {
  COMPLAINT_STATUSES,
  personName,
  type Assignment,
  type Attachment,
  type ComplaintCore,
  type ComplaintLog,
  type ComplaintStatus,
  type Rating,
} from "../types";
import { Card, Empty } from "./Card";

const isStatus = (s: string | null): s is ComplaintStatus => !!s && (COMPLAINT_STATUSES as readonly string[]).includes(s);

/** The status label for a value the API sent. Anything unknown is shown as given. */
const statusText = (s: string | null) => (isStatus(s) ? STATUS_LABEL[s] : (s ?? ""));

const humanize = (s: string) => {
  const t = s.replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function DescriptionCard({ complaint }: { complaint: ComplaintCore }) {
  return (
    <Card title="Description">
      {complaint.description ? (
        <p className="whitespace-pre-wrap break-words">{complaint.description}</p>
      ) : (
        <Empty>No description.</Empty>
      )}
      {complaint.customFields.length > 0 && (
        <dl className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {complaint.customFields.map((f) => (
            <div key={f.key}>
              <dt className="text-xs text-gray-500">{f.label}</dt>
              <dd className="font-medium text-gray-800">{f.valueLabel ?? (f.value === null ? "—" : String(f.value))}</dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}

export function ResolutionCard({ complaint }: { complaint: ComplaintCore }) {
  if (!complaint.resolutionSummary) return null;
  return (
    <Card title="Resolution">
      <p className="whitespace-pre-wrap break-words">{complaint.resolutionSummary}</p>
      {complaint.resolvedAt && <p className="mt-2 text-xs text-gray-400">Resolved {formatDateTime(complaint.resolvedAt)}</p>}
    </Card>
  );
}

export function AssignmentsCard({ assignments }: { assignments: Assignment[] }) {
  return (
    <Card title="Assigned workers">
      {assignments.length === 0 ? (
        <Empty>Nobody is assigned yet.</Empty>
      ) : (
        <ul className="space-y-2">
          {assignments.map((a) => (
            <li key={a.id}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-gray-800">{personName(a.user)}</span>
                <Badge tone={a.endedAt ? "gray" : "green"}>{a.endedAt ? "Ended" : humanize(a.status)}</Badge>
              </div>
              {a.instruction && <p className="mt-0.5 text-xs text-gray-500">Instruction: {a.instruction}</p>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function AttachmentsList({ attachments }: { attachments: Attachment[] }) {
  if (attachments.length === 0) return <Empty>No attachments.</Empty>;
  return (
    <ul className="space-y-1.5">
      {attachments.map((a) => (
        <li key={a.id} className="flex flex-wrap items-baseline gap-x-2">
          {/* Only https links on the allowed host are accepted by the server. */}
          <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
            {humanize(a.type)}
          </a>
          {a.note && <span className="text-xs text-gray-500">{a.note}</span>}
          <span className="text-xs text-gray-400">
            {personName(a.uploadedBy)} · {formatDateTime(a.createdAt)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function RatingCard({ rating }: { rating: Rating | null }) {
  if (!rating) return null;
  return (
    <Card title="Rating">
      <div className="flex items-center gap-0.5" role="img" aria-label={`${rating.score} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} className={n <= rating.score ? "h-4 w-4 fill-yellow-400 text-yellow-400" : "h-4 w-4 text-gray-300"} aria-hidden />
        ))}
      </div>
      {rating.feedback && <p className="mt-2 whitespace-pre-wrap break-words">{rating.feedback}</p>}
    </Card>
  );
}

export function LogsCard({ logs }: { logs: ComplaintLog[] }) {
  return (
    <Card title="Activity">
      <ol className="space-y-3">
        {[...logs].reverse().map((l) => (
          <li key={l.id} className="border-l-2 border-gray-200 pl-3">
            <p className="font-medium text-gray-800">
              {humanize(l.event)}
              {l.toStatus && <span className="ml-2 text-xs font-normal text-gray-500">→ {statusText(l.toStatus)}</span>}
            </p>
            <p className="text-xs text-gray-500">
              {[personName(l.changedBy), formatDateTime(l.createdAt)].filter(Boolean).join(" · ")}
            </p>
            {l.fromTeam && l.toTeam && (
              <p className="text-xs text-gray-500">
                {l.fromTeam.name} → {l.toTeam.name}
              </p>
            )}
            {l.comment && <p className="mt-0.5 whitespace-pre-wrap break-words text-gray-600">{l.comment}</p>}
          </li>
        ))}
      </ol>
    </Card>
  );
}

export function SideInfoCard({ complaint }: { complaint: ComplaintCore }) {
  const rows: [string, string | null | undefined][] = [
    ["Requester", personName(complaint.requester)],
    ["Filed by", complaint.onBehalf ? personName(complaint.submitter) : null],
    ["Email", complaint.requesterContact?.email],
    ["Phone", complaint.requesterContact?.phone],
    ["Office", complaint.requesterContact?.officeNumber],
    ["Directorate", complaint.requesterContact?.directorate],
    ["Location", complaint.location?.name],
    ["Created", formatDateTime(complaint.createdAt)],
    ["Updated", formatDateTime(complaint.updatedAt)],
  ];
  return (
    <Card title="Details">
      <dl className="space-y-2">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-gray-500">{k}</dt>
              <dd className="break-words font-medium text-gray-800">{v}</dd>
            </div>
          ))}
      </dl>
    </Card>
  );
}
