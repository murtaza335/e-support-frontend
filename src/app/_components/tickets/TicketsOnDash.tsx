'use client';

import Ticket from "./Ticket";
import TicketCategoryTabs from "./TicketFilterBar";
import type { ticket } from "~/types/tickets/ticket";
import TicketSkeleton from "./TicketSkeletonLoading";
import { useMemo } from "react";
import { useUserStore } from "~/store/user-metadata-store";

// Tailored to precisely support every filtering and sorting feature from the backend API
interface FilterState {
    priority: string;
    status: string;
    date: string; 
    search: string;
    sortBy?: 'createdAt' | 'status' | 'priority';
    sortOrder?: 'asc' | 'desc';
}

interface TicketsOnDashProps {
    tickets?: ticket[];
    isLoading?: boolean;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        hasMore: boolean;
    };
    onPageChange?: (newPage: number) => void;
    filters: FilterState;
    onFiltersChange: (newFilters: FilterState) => void;
}

const TicketsOnDash = ({ 
    tickets, 
    isLoading, 
    pagination, 
    onPageChange,
    filters,
    onFiltersChange 
}: TicketsOnDashProps) => {
    const metadata = useUserStore((state) => state.metadata);
    const user = metadata?.user;
    const role = user?.role ?? 'guest';

    // Total pages calculation safely reading from server metrics
    const totalPages = pagination ? Math.ceil(pagination.total / pagination.limit) : 1;

    // Generate dynamic truncated range for smart pagination displaying
    const paginationRange = useMemo(() => {
        if (!pagination) return [];
        
        const currentPage = pagination.page;
        const siblings = 1; 
        const range: (number | string)[] = [];

        range.push(1);

        const start = Math.max(2, currentPage - siblings);
        const end = Math.min(totalPages - 1, currentPage + siblings);

        if (start > 2) {
            range.push("left-ellipsis");
        }

        for (let i = start; i <= end; i++) {
            range.push(i);
        }

        if (end < totalPages - 1) {
            range.push("right-ellipsis");
        }

        if (totalPages > 1) {
            range.push(totalPages);
        }

        return range;
    }, [pagination, totalPages]);

    return (
        <div className="flex flex-col items-center h-full mx-10 pt-6">
            {/* Control bar directly pushes adjustments back up to the parent query */}
            <TicketCategoryTabs onFiltersChange={onFiltersChange} />

            {isLoading && (
                <div className="w-full max-w-6xl p-4">
                    <TicketSkeleton />
                    <TicketSkeleton />
                    <TicketSkeleton />
                </div>
            )}

            {!isLoading && (tickets?.length ?? 0) > 0 ? (
                <>
                    {tickets?.map((ticket, index) => {
                        const isPriorityTicket = (
                            (role === 'worker' && ticket.status === 'in_queue') ||
                            (role === 'employee' && ticket.feedbackGiven === false)
                        );

                        return (
                            <div className="relative w-full max-w-6xl mx-auto" key={ticket.id}>
                                {isPriorityTicket && index < 3 && (
                                    <div className={`absolute -left-3 top-1/2 transform -translate-y-1/2 z-10 ${role === 'worker' ? 'text-blue-500' : 'text-amber-500'
                                        }`}>
                                        <div className={`w-2 h-12 rounded-full ${role === 'worker' ? 'bg-blue-500' : 'bg-amber-500'
                                            }`} />
                                    </div>
                                )}
                                <Ticket ticket={ticket} />
                            </div>
                        );
                    })}

                    {/* Pagination Controls Footer */}
                    {pagination && totalPages > 1 && (
                        <div className="w-full max-w-6xl mx-auto flex items-center justify-between border-t border-gray-200 bg-white px-4 py-4 sm:px-6 mt-6 rounded-lg shadow-sm">
                            <div className="flex flex-1 justify-between sm:hidden">
                                <button
                                    onClick={() => onPageChange?.(Math.max(pagination.page - 1, 1))}
                                    disabled={pagination.page === 1}
                                    className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Previous
                                </button>
                                <button
                                    onClick={() => onPageChange?.(Math.min(pagination.page + 1, totalPages))}
                                    disabled={!pagination.hasMore}
                                    className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Next
                                </button>
                            </div>
                            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-sm text-gray-700">
                                        Showing page <span className="font-medium">{pagination.page}</span> of{' '}
                                        <span className="font-medium">{totalPages}</span> (<span className="font-medium">{pagination.total}</span> total complaints)
                                    </p>
                                </div>
                                <div>
                                    <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                                        <button
                                            onClick={() => onPageChange?.(Math.max(pagination.page - 1, 1))}
                                            disabled={pagination.page === 1}
                                            className="relative inline-flex items-center rounded-l-md px-3 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                                        >
                                            <span className="sr-only">Previous</span>
                                            &larr;
                                        </button>

                                        {paginationRange.map((item) => {
                                            if (typeof item === 'string') {
                                                return (
                                                    <span
                                                        key={item}
                                                        className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-500 ring-1 ring-inset ring-gray-300 bg-gray-50 select-none"
                                                    >
                                                        ...
                                                    </span>
                                                );
                                            }

                                            return (
                                                <button
                                                    key={item}
                                                    onClick={() => onPageChange?.(item)}
                                                    className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold focus:z-20 focus:outline-offset-0 ${pagination.page === item
                                                            ? 'z-10 bg-blue-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'
                                                            : 'text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50'
                                                        }`}
                                                >
                                                    {item}
                                                </button>
                                            );
                                        })}

                                        <button
                                            onClick={() => onPageChange?.(Math.min(pagination.page + 1, totalPages))}
                                            disabled={!pagination.hasMore}
                                            className="relative inline-flex items-center rounded-r-md px-3 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                                        >
                                            <span className="sr-only">Next</span>
                                            &rarr;
                                        </button>
                                    </nav>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            ) : (
                !isLoading && (
                    <div className="w-full max-w-6xl mx-auto p-8 text-center">
                        <div className="bg-gray-50 rounded-lg p-6">
                            <p className="text-gray-600 text-lg">
                                No tickets found.
                            </p>
                        </div>
                    </div>
                )
            )}
        </div>
    );
};

export default TicketsOnDash;