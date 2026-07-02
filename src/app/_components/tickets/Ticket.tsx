'use client';

import { useState } from 'react';
import { Clock, User2, ChevronDown, ChevronUp, ArrowUpRight, AlertCircle, MessageSquare, Play } from 'lucide-react';
import '~/styles/globals.css';
import type { ticket } from '~/types/tickets/ticket';
import { useRouter } from 'next/navigation';
import { complaintStatusLabelMap } from '~/lib/complaintStatusLabelMap';
import { priorityColorMap } from '~/lib/PriorityColorMap';
import { complaintStatusColorMap } from '~/lib/statusColorMap';
// import { useUser } from '@clerk/nextjs';
import { api } from '~/trpc/react';
import { useToast } from '../ToastProvider';
import { useUserStore } from '~/store/user-metadata-store';

interface TicketProps {
  ticket?: ticket;
}

export const preferenceMap = {
  on_site: 'On Site',
  call_back: 'Call Back',
  remote: 'Remote'
};

const ComplaintCard = ({ ticket }: TicketProps) => {
  // const { user } = useUser();
  const metadata = useUserStore((state) => state.metadata);
  const user = metadata?.user;

  const role = user?.role ?? 'guest';
  const { addToast } = useToast();
  const router = useRouter();
  const utils = api.useUtils();
  // const [isMobile, setIsMobile] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const readableStatus = ticket?.status ? complaintStatusLabelMap[ticket.status] : 'UNKNOWN';

  // Simplified feedback check - only role and feedbackGiven
  const shouldShowFeedbackPrompt = () => {
    return role === 'employee' && ticket?.feedbackGiven === false;
  };

  // Check if activate button should be shown
  const shouldShowActivateButton = () => {
    return role === 'worker' && ticket?.currentWorkerStatus === 'in_queue';
  };


  // api to activate the complaint
  const { mutate: activateComplaint, isPending: isActivating } = api.complaints.activateTicketInQueue.useMutation({
    onSuccess: async () => {
      console.log('Ticket activated successfully');
      await utils.workerDash.getWorkerTickets.invalidate();
      await utils.complaints.getComplainInfo.invalidate({ id: String(ticket?.id) }); // Invalidate cache to refresh data
    },
    onError: (error) => {
      console.error('Error activating ticket:', error);
      // Optionally show error toast
      addToast('Failed to activate ticket. Please try again.', 'error');
    },
  });


  const showFeedbackPrompt = shouldShowFeedbackPrompt();
  const showActivateButton = shouldShowActivateButton();

  // useEffect(() => {
  //   const checkScreen = () => setIsMobile(window.innerWidth < 768);
  //   checkScreen();
  //   window.addEventListener('resize', checkScreen);
  //   return () => window.removeEventListener('resize', checkScreen);
  // }, []);

  const handleFeedbackClick = () => {
    router.push(`/ticket/${ticket?.id}?feedback=true`);
  };

  const handleActivateClick = () => {
    if (ticket?.id) {
      activateComplaint({ complaintId: ticket.id });
    }
  };


  return (
    <div className="w-full max-w-5xl mx-auto bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 mt-2 cursor-pointer" onClick={() => router.push(`/ticket/${ticket?.id}`)}>
      {/* Feedback Prompt Banner */}
      {showFeedbackPrompt && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200 px-3 sm:px-4 py-2">
          <div className="flex items-center gap-2">
            <div className="flex-shrink-0">
              <div className="w-7 h-7 bg-amber-100 rounded-full flex items-center justify-center">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-amber-800">
                Ticket completed. Review and give feedback
              </p>
            </div>

            <div className="flex-shrink-0">
              <button
                onClick={handleFeedbackClick}
                className="inline-flex items-center gap-1.5 px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium rounded-lg transition-colors duration-200 touch-manipulation"
              >
                <MessageSquare className="w-3 h-3" />
                <span className="hidden sm:inline">Feedback</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Activate Complaint Banner for Workers */}
      {showActivateButton && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-200 px-3 sm:px-4 py-2">
          <div className="flex items-center gap-2">
            <div className="flex-shrink-0">
              <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center">
                <Play className="w-3.5 h-3.5 text-blue-600" />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-blue-800">
                Ready to be activated
              </p>
            </div>

            <div className="flex-shrink-0">
              <button
                onClick={handleActivateClick}
                disabled={isActivating}
                className="inline-flex items-center gap-1.5 px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white text-xs font-medium rounded-lg transition-colors duration-200 touch-manipulation"
              >
                {isActivating ? (
                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <Play className="w-3 h-3" />
                )}
                <span className="hidden sm:inline">{isActivating ? 'Activating...' : 'Activate'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-2 sm:p-3">
        {/* Mobile Layout */}
        <div className="block sm:hidden">
          {/* Top Row - ID and Status */}
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-gray-500">#{ticket?.id}</span>
            <div className="flex items-center gap-1.5">
              {showFeedbackPrompt && (
                <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse"></div>
              )}
              {showActivateButton && (
                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></div>
              )}
              <span className={`text-white text-xs font-medium rounded px-1.5 py-0.5 ${complaintStatusColorMap[ticket?.status?.toLowerCase() ?? ''] ?? complaintStatusColorMap.default
                }`}>
                {readableStatus}
              </span>
            </div>
            {/* ADDED: Forwarded Tag underneath mobile status */}
            {ticket?.isForwarded && (
              <span className="bg-purple-100 text-purple-700 text-[10px] font-semibold rounded px-1.5 py-0.5 border border-purple-200 uppercase tracking-wider">
                ↳ Forwarded
              </span>
            )}
          </div>

          {/* Title Row */}
          <div className="mb-2">
            <div className="flex items-start gap-1.5 group">
              <h2
                className="text-base font-semibold text-gray-900 cursor-pointer hover:text-blue-600 transition-colors duration-200 leading-tight flex-1"
                onClick={() => router.push(`/ticket/${ticket?.id}`)}
              >
                {ticket?.title}
              </h2>
              <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-blue-600 transition-colors duration-200 flex-shrink-0 mt-0.5" />
            </div>
          </div>

          {/* Employee and Date Row */}
          <div className="flex items-center justify-between mb-2 text-xs">
            <div className="flex items-center text-gray-600 gap-1">
              <User2 className="w-3.5 h-3.5" />
              <span>{ticket?.employeeName}</span>
            </div>
            <div className="flex items-center text-blue-600 gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{ticket?.createdAt ? new Date(ticket.createdAt).toLocaleString() : 'UNKNOWN'}</span>
            </div>
          </div>

          {/* Priority Row */}
          <div className="flex justify-end mb-2">
            <span className={`text-white text-xs font-medium px-1.5 py-0.5 rounded ${priorityColorMap[ticket?.priority?.toLowerCase() ?? ''] ?? priorityColorMap.default
              }`}>
              {ticket?.priority?.toUpperCase() ?? 'UNKNOWN'}
            </span>
          </div>

          {/* Activate Button for Mobile */}
          {showActivateButton && (
            <div className="mb-2">
              <button
                onClick={handleActivateClick}
                disabled={isActivating}
                className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white text-xs font-medium rounded-lg transition-colors duration-200 touch-manipulation"
              >
                {isActivating ? (
                  <>
                    <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Activating...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    <span>Activate</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Toggle Button */}
          <div className="border-t border-gray-100 py-1.5">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full flex items-center justify-center gap-2 text-xs text-gray-600 hover:text-gray-800 transition-colors duration-200"
            >
              <span>{isExpanded ? 'Hide' : 'Show'}</span>
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Expandable Details */}
          <div
            className={`transition-all duration-300 ease-in-out ${isExpanded
              ? 'max-h-48 opacity-100 border-t border-gray-100 pt-2'
              : 'max-h-0 opacity-0 overflow-hidden'
              }`}
          >
            <div className="space-y-1.5 text-xs">
              <div>
                <dt className="font-medium text-gray-500">Preferred Mode</dt>
                <dd className="text-gray-900">{ticket?.submissionPreference ? (preferenceMap[ticket.submissionPreference] ?? ticket.submissionPreference) : 'Not specified'}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">Category</dt>
                <dd className="text-gray-900">{ticket?.categoryName ?? 'Not assigned'}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500">Subcategory</dt>
                <dd className="text-gray-900">{ticket?.subCategoryName ?? 'Not assigned'}</dd>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Layout (sm and up) */}
        <div className="hidden sm:block">
          {/* Header Section */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-start gap-2">
              {/* ID and Status */}
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-xs font-medium text-gray-500">#{ticket?.id}</span>
                  {showFeedbackPrompt && (
                    <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse"></div>
                  )}
                  {showActivateButton && (
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></div>
                  )}
                </div>
                <span className={`text-white text-xs font-medium rounded px-1.5 py-0.5 ${complaintStatusColorMap[ticket?.status?.toLowerCase() ?? ''] ?? complaintStatusColorMap.default
                  }`}>
                  {readableStatus}
                </span>
                {/* ADDED: Forwarded Tag directly under the status badge */}
                {ticket?.isForwarded && (
                  <span className="bg-purple-100 text-purple-700 text-[10px] font-semibold rounded px-1.5 py-0.5 border border-purple-200 uppercase tracking-wider mt-0.5">
                    ↳ Forwarded
                  </span>
                )}
              </div>

              {/* Title and Employee */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 group">
                  <h2
                    className="text-base font-semibold text-gray-900 cursor-pointer hover:text-blue-600 transition-colors duration-200 truncate"
                    onClick={() => router.push(`/ticket/${ticket?.id}`)}
                  >
                    {ticket?.title}
                  </h2>
                  <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-blue-600 transition-colors duration-200 flex-shrink-0" />
                </div>
                <div className="flex items-center text-gray-600 mt-1 gap-1 text-xs">
                  <User2 className="w-3.5 h-3.5" />
                  <span>{ticket?.employeeName}</span>
                </div>
              </div>
            </div>

            {/* Date, Priority, and Activate Button */}
            <div className="flex flex-col items-end gap-1 flex-shrink-0">
              <div className="flex items-center text-blue-600 gap-1 text-xs">
                <Clock className="w-3.5 h-3.5" />
                <span>{ticket?.createdAt ? new Date(ticket.createdAt).toLocaleString() : 'UNKNOWN'}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className={`text-white text-xs font-medium px-1.5 py-0.5 rounded ${priorityColorMap[ticket?.priority?.toLowerCase() ?? ''] ?? priorityColorMap.default
                  }`}>
                  {ticket?.priority?.toUpperCase() ?? 'UNKNOWN'}
                </span>

                {/* Desktop Activate Button */}
                {showActivateButton && (
                  <button
                    onClick={handleActivateClick}
                    disabled={isActivating}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white text-xs font-medium rounded-lg transition-colors duration-200 touch-manipulation"
                  >
                    {isActivating ? (
                      <div className="w-2.5 h-2.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <Play className="w-2.5 h-2.5" />
                    )}
                    <span>{isActivating ? 'Activating...' : 'Activate'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Details Grid */}
          <div className="border-t border-gray-100 pt-2">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <dt className="text-xs font-medium text-gray-500">Preferred Mode</dt>
                <dd className="text-xs text-gray-900">{ticket?.submissionPreference ? (preferenceMap[ticket.submissionPreference] ?? ticket.submissionPreference) : 'Not specified'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">Category</dt>
                <dd className="text-xs text-gray-900">{ticket?.categoryName ?? 'Not assigned'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">Subcategory</dt>
                <dd className="text-xs text-gray-900">{ticket?.subCategoryName ?? 'Not assigned'}</dd>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplaintCard;