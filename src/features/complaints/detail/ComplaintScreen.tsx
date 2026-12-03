"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Badge, ErrorState, Skeleton } from "~/components/ui";
import { hasStatus, isApiError } from "~/lib/api/errors";
import { PRIORITY_LABEL, PRIORITY_TONE, STATUS_LABEL, STATUS_TONE } from "~/lib/labels";

import { useComplaint } from "../hooks";
import { hasAction } from "../types";
import { AddAttachmentsButton } from "./AddAttachmentsDialog";
import { Card } from "./Card";
import { CommentsCard } from "./CommentsCard";
import { ComplaintActions } from "./ComplaintActions";
import {
  AssignmentsCard,
  AttachmentsList,
  DescriptionCard,
  LogsCard,
  RatingCard,
  ResolutionCard,
  SideInfoCard,
} from "./cards";

/** 404 means "does not exist, or outside your scope"; the API never tells them apart (guide section 4). */
export function NotFoundState() {
  return (
    <div role="alert" className="mx-auto max-w-md space-y-2 py-16 text-center">
      <h1 className="text-lg font-semibold text-gray-900">This doesn&apos;t exist or you don&apos;t have access</h1>
      <Link href="/" className="text-sm text-blue-600 hover:underline">
        Go to your home page
      </Link>
    </div>
  );
}

export function ComplaintScreen({ id }: { id: string }) {
  const query = useComplaint(id);

  if (query.isPending) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading complaint">
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (query.isError) {
    if (hasStatus(query.error, 404)) return <NotFoundState />;
    return <ErrorState message={isApiError(query.error) ? query.error.message : undefined} onRetry={() => void query.refetch()} />;
  }

  const detail = query.data;
  const c = detail.complaint;

  return (
    <div className="space-y-4">
      <div>
        <Link href="/" className="mb-2 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="break-words text-xl font-semibold text-gray-900">
              <span className="mr-2 font-normal text-gray-400">#{c.id}</span>
              {c.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Badge>
              <Badge tone={PRIORITY_TONE[c.priority]}>{PRIORITY_LABEL[c.priority]}</Badge>
              <span className="text-xs text-gray-500">
                {[c.department.name, ...c.nodePath.map((n) => n.name)].join(" › ")}
                {c.team ? `  ·  ${c.team.name}` : ""}
              </span>
            </div>
          </div>
          <ComplaintActions detail={detail} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <DescriptionCard complaint={c} />
          <ResolutionCard complaint={c} />
          <Card title="Attachments" action={hasAction(detail, "attach") ? <AddAttachmentsButton complaintId={c.id} /> : undefined}>
            <AttachmentsList attachments={detail.attachments} />
          </Card>
          <CommentsCard complaintId={c.id} comments={detail.comments} canComment={hasAction(detail, "comment")} />
        </div>
        <div className="space-y-4">
          <SideInfoCard complaint={c} />
          <AssignmentsCard assignments={detail.assignments} />
          <RatingCard rating={detail.rating} />
          <LogsCard logs={detail.logs} />
        </div>
      </div>
    </div>
  );
}
