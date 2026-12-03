"use client";

import { useState } from "react";

import { Button, Field, inputClass } from "~/components/ui";
import { useMetadata } from "~/features/permissions/hooks";
import { formatDateTime } from "~/lib/dates";

import { addComment, deleteComment, editComment } from "../actions-api";
import { personName, type Comment } from "../types";
import { errorText } from "./ActionDialogs";
import { Card, Empty } from "./Card";
import { useComplaintMutation } from "./useComplaintMutation";

/** Server limits (guide section 4): 10 to 1000 characters. */
export const COMMENT_MIN = 10;
export const COMMENT_MAX = 1000;

export const commentProblem = (text: string): string | null => {
  const len = text.trim().length;
  if (len < COMMENT_MIN) return `Write at least ${COMMENT_MIN} characters.`;
  if (len > COMMENT_MAX) return `Keep it under ${COMMENT_MAX} characters.`;
  return null;
};

function CommentForm({
  initial = "",
  submitLabel,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  initial?: string;
  submitLabel: string;
  pending: boolean;
  error: unknown;
  onSubmit: (text: string) => void;
  onCancel?: () => void;
}) {
  const [text, setText] = useState(initial);
  const [touched, setTouched] = useState(false);
  const problem = touched ? commentProblem(text) : null;
  const message = errorText(error);

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return; // R4
        setTouched(true);
        if (!commentProblem(text)) onSubmit(text.trim());
      }}
    >
      <Field label="Comment" error={problem ?? message ?? undefined} hint={`${text.length}/${COMMENT_MAX}`}>
        <textarea className={inputClass} rows={3} maxLength={COMMENT_MAX} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="secondary" size="sm" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

function CommentItem({ complaintId, comment, mine, canChange }: { complaintId: number; comment: Comment; mine: boolean; canChange: boolean }) {
  const [editing, setEditing] = useState(false);
  const edit = useComplaintMutation(complaintId, (text: string) => editComment(complaintId, comment.id, text));
  const remove = useComplaintMutation(complaintId, () => deleteComment(complaintId, comment.id));

  return (
    <li className="rounded-lg bg-gray-50 px-3 py-2">
      <p className="text-xs text-gray-500">
        <span className="font-medium text-gray-700">{personName(comment.author)}</span> · {formatDateTime(comment.createdAt)}
        {comment.updatedAt && !comment.deleted && " · edited"}
      </p>
      {comment.deleted || comment.content === null ? (
        <p className="mt-1 text-sm italic text-gray-400">This comment was deleted.</p>
      ) : editing ? (
        <div className="mt-2">
          <CommentForm
            initial={comment.content}
            submitLabel="Save"
            pending={edit.isPending}
            error={edit.error}
            onCancel={() => {
              setEditing(false);
              edit.reset();
            }}
            onSubmit={(text) => edit.mutate(text, { onSuccess: () => setEditing(false) })}
          />
        </div>
      ) : (
        <>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-800">{comment.content}</p>
          {mine && canChange && (
            <div className="mt-1 flex gap-3 text-xs">
              <button type="button" className="text-blue-600 hover:underline" onClick={() => setEditing(true)}>
                Edit
              </button>
              <button type="button" className="text-red-600 hover:underline disabled:opacity-50" disabled={remove.isPending} onClick={() => remove.mutate(undefined)}>
                Delete
              </button>
              {remove.isError && <span role="alert" className="text-red-600">{errorText(remove.error)}</span>}
            </div>
          )}
        </>
      )}
    </li>
  );
}

export function CommentsCard({ complaintId, comments, canComment }: { complaintId: number; comments: Comment[]; canComment: boolean }) {
  const me = useMetadata().data?.user.id;
  const add = useComplaintMutation(complaintId, (text: string) => addComment(complaintId, text));
  // Remount the form after a successful post to clear it; typed text is kept on failure.
  const [formKey, setFormKey] = useState(0);

  return (
    <Card title={`Comments (${comments.length})`}>
      {comments.length === 0 ? (
        <Empty>No comments yet.</Empty>
      ) : (
        <ul className="space-y-2">
          {comments.map((c) => (
            <CommentItem key={c.id} complaintId={complaintId} comment={c} mine={c.author?.id === me} canChange={canComment} />
          ))}
        </ul>
      )}
      {canComment && (
        <div className="mt-4 border-t border-gray-100 pt-3">
          <CommentForm
            key={formKey}
            submitLabel="Post comment"
            pending={add.isPending}
            error={add.error}
            onSubmit={(text) => add.mutate(text, { onSuccess: () => setFormKey((k) => k + 1) })}
          />
        </div>
      )}
    </Card>
  );
}
