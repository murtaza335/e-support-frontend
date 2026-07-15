import React, { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { format } from 'date-fns';
import { useConfirm } from '~/context/ConfirmContext';
import Image from 'next/image';

// 1. Explicit Interface Definitions for TS type safety
export interface CommentItem {
    id: number;
    userId: string;
    userName: string;
    userPic: string;
    content: string;
    isDeleted: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CurrentUser {
    id: string;
    role: string;
    [key: string]: unknown; // Accommodates additional user metadata if present
}

interface CommentsSectionProps {
    comments?: CommentItem[];
    complaintStatus?: string;
    currentUser: CurrentUser | null;
    onAddComment: (text: string) => void | Promise<void>;
    onEditComment: (id: number, updatedText: string) => void | Promise<void>;
    onDeleteComment: (id: number) => void | Promise<void>;
}

export default function CommentsSection({
    comments = [],
    complaintStatus = '',
    currentUser,
    onAddComment,
    onEditComment,
    onDeleteComment,
}: CommentsSectionProps): React.JSX.Element {

    const { confirm } = useConfirm();

    const [newComment, setNewComment] = useState<string>('');
    const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
    const [editText, setEditText] = useState<string>('');

    const isClosed = complaintStatus.toLowerCase() === 'closed';

    const handleSubmit = async (e: React.MouseEvent<HTMLButtonElement>): Promise<void> => {
        e.preventDefault();
        if (newComment.length < 10 || newComment.length > 1000) return;

        await onAddComment(newComment);
        setNewComment('');
    };

    const handleSaveEdit = async (id: number): Promise<void> => {
        if (editText.length < 10 || editText.length > 1000) return;
        await onEditComment(id, editText);
        setEditingCommentId(null);
        setEditText('');
    };

    // Asynchronous delete handler using the custom confirm context promise
    const handleDeleteClick = async (commentId: number): Promise<void> => {
        const confirmed = await confirm({
            title: 'Delete Comment',
            message: 'Are you sure you want to permanently delete this comment?',
            confirmLabel: 'Yes, Delete',
            cancelLabel: 'Cancel',
            variant: 'danger',
        });

        if (confirmed) {
            await onDeleteComment(commentId);
        }
    };

    return (
        <div className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-200">
            {/* Header */}
            <div className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 border-b border-gray-100 bg-gray-50">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5 text-gray-500" />
                    Comments ({comments.length})
                </h3>
            </div>

            <div className="p-3 sm:p-4 lg:p-6 space-y-6">
                {/* Write Comment Box */}
                <div className="space-y-2">
                    {isClosed ? (
                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-500 text-center italic">
                            This ticket is closed. Further commenting is disabled.
                        </div>
                    ) : (
                        <div className="relative">
                            <textarea
                                rows={3}
                                className="w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 pr-16 focus:ring-blue-500 focus:border-blue-500 p-3 placeholder-gray-400 focus:outline-none focus:ring-1"
                                placeholder="Write a comment..."
                                value={newComment}
                                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNewComment(e.target.value)}
                                maxLength={1000}
                            />
                            <div className="absolute bottom-2 right-3 flex items-center space-x-2">
                                <span
                                    className={`text-xs ${newComment.length > 0 && newComment.length < 10 ? 'text-red-500 font-medium' : 'text-gray-400'
                                        }`}
                                >
                                    {newComment.length}/1000
                                </span>
                                <button
                                    type="button"
                                    disabled={newComment.length < 10 || newComment.length > 1000}
                                    onClick={handleSubmit}
                                    className="inline-flex justify-center p-1.5 text-blue-600 rounded-full cursor-pointer hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    <Send className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Feed List Container */}
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                    {comments.length > 0 ? (
                        comments.map((comment) => {
                            const isEdited = new Date(comment.updatedAt) > new Date(comment.createdAt);
                            const isOwner = comment.userId === currentUser?.id;
                            const isEditingThis = editingCommentId === comment.id;

                            return (
                                <div
                                    key={comment.id}
                                    className="flex items-start space-x-3 bg-gray-50/50 p-3 rounded-lg border border-gray-100"
                                >
                                    {/* User Avatar */}
                                    <div className="relative w-8 h-8 flex-shrink-0">
                                        <Image
                                            className="rounded-full object-cover bg-gray-200 border border-gray-200"
                                            src={comment.userPic || '/api/placeholder/32/32'}
                                            alt={`${comment.userName}'s avatar`}
                                            width={32}
                                            height={32}
                                            unoptimized={!!comment.userPic} // Helps bypass domain whitelisting for external dynamic URLs
                                            onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => {
                                                const target = e.target as HTMLImageElement;
                                                target.src =
                                                    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236B7280'><path stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'/></svg>";
                                            }}
                                        />
                                    </div>

                                    {/* Content Bubble */}
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-baseline space-x-2">
                                                <span className="text-sm font-semibold text-gray-900">{comment.userName}</span>
                                                <span className="text-xs text-gray-400">
                                                    {format(new Date(comment.createdAt), 'PPp')}
                                                </span>
                                                {isEdited && !comment.isDeleted && (
                                                    <span className="text-[10px] bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded-full font-medium select-none">
                                                        edited
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Comment Body Area */}
                                        {isEditingThis ? (
                                            <div className="mt-2 space-y-2">
                                                <textarea
                                                    rows={2}
                                                    className="w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                                                    value={editText}
                                                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setEditText(e.target.value)}
                                                    maxLength={1000}
                                                />
                                                <div className="flex items-center justify-between">
                                                    <span className={`text-xs ${editText.length < 10 ? 'text-red-500' : 'text-gray-400'}`}>
                                                        {editText.length}/1000
                                                    </span>
                                                    <div className="flex space-x-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingCommentId(null)}
                                                            className="px-2.5 py-1 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                                                        >
                                                            Cancel
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={editText.length < 10 || editText.length > 1000}
                                                            onClick={() => handleSaveEdit(comment.id)}
                                                            className="px-2.5 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded transition-colors"
                                                        >
                                                            Save
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <p
                                                className={`text-sm mt-1 break-words ${comment.isDeleted ? 'text-gray-400 italic font-medium' : 'text-gray-700'
                                                    }`}
                                            >
                                                {comment.content}
                                            </p>
                                        )}

                                        {/* Actions Trigger Block */}
                                        {!comment.isDeleted && isOwner && !isClosed && !isEditingThis && (
                                            <div className="flex items-center space-x-3 mt-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingCommentId(comment.id);
                                                        setEditText(comment.content);
                                                    }}
                                                    className="text-xs font-medium text-blue-600 hover:underline focus:outline-none"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteClick(comment.id)}
                                                    className="text-xs font-medium text-red-500 hover:underline focus:outline-none"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <p className="text-sm text-gray-500 italic text-center py-4">No comments posted yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
}