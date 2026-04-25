'use client';

import { useState, useEffect } from 'react';
import { X, Send, AlertCircle } from 'lucide-react';
import { api } from '~/trpc/react';
import { useToast } from '../_components/ToastProvider';
import { useRouter } from 'next/navigation';

interface SendBackComplaintModalProps {
  open: boolean;
  setOpen: (value: boolean) => void;
  ticketId: string;
}

export default function SendBackComplaintModal({ open, setOpen, ticketId }: SendBackComplaintModalProps) {
  const { addToast } = useToast();
  const utils = api.useUtils();
  const router = useRouter();

  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // API call to send back the complaint
  const sendBackComplaint = api.complaints.sendBackTicketToManager.useMutation({
    onSuccess: async () => {
      addToast('Complaint sent back to manager successfully!', 'success');
      setOpen(false);
      router.push('/'); //redirect to home page after sending back the complaint
      await utils.complaints.getComplainInfo.invalidate({ id: ticketId });
      await utils.complaints.getComplaintLogs.invalidate({ complaintId: ticketId });
    },
    onError: (error) => {
      console.error('Error sending back complaint:', error);
      addToast('Failed to send back complaint. Please try again.', 'error');
      setIsSubmitting(false);
    },
  });

  // Reset form when popup opens/closes
  useEffect(() => {
    if (!open) {
      setReason('');
      setIsSubmitting(false);
    }
  }, [open]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open && !isSubmitting) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [open, isSubmitting, setOpen]);

  const handleSubmit = async () => {
    if (!reason.trim()) {
      addToast('Please provide a reason for sending back the complaint.', 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      await sendBackComplaint.mutateAsync({
        complaintId: Number(ticketId),
        rejectionReason: reason.trim(),
      });
    } catch (error: unknown) {
      console.error('Error sending back complaint:', error);
      addToast('Error sending back complaint. Please try again.', 'error');
      setIsSubmitting(false);
    }
  };

  // Reset submitting state when mutation completes
  useEffect(() => {
    if (!sendBackComplaint.isPending) {
      setIsSubmitting(false);
    }
  }, [sendBackComplaint.isPending]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Loading Overlay */}
      {isSubmitting && (
        <div className="fixed inset-0 bg-opacity-50 flex items-center justify-center z-60">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-sm sm:max-w-md w-full mx-4 text-center">
            <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-4 border-orange-600 border-t-transparent mx-auto mb-4"></div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
              Sending back complaint...
            </h3>
            <p className="text-sm text-gray-600">
              Please don&apos;t close this window. This may take a few moments.
            </p>
          </div>
        </div>
      )}

      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-gradient-to-br from-slate-900/20 via-slate-800/30 to-slate-900/40 backdrop-blur-sm transition-all duration-300"
        onClick={() => !isSubmitting && setOpen(false)}
      />

      {/* Modal */}
      <div className={`fixed inset-0 flex items-center justify-center p-2 sm:p-4`}>
        <div className={`w-full max-w-2xl max-h-[90vh] bg-white rounded-xl sm:rounded-2xl shadow-2xl border border-slate-200/60 transform transition-all duration-300 flex flex-col ${isSubmitting ? 'opacity-75' : ''}`}>
          {/* Header */}
          <div className="relative px-4 sm:px-6 py-4 sm:py-5 bg-gradient-to-r from-orange-50 to-red-50 border-b border-slate-200/60 rounded-t-xl sm:rounded-t-2xl flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="p-1.5 sm:p-2 bg-white rounded-lg sm:rounded-xl shadow-sm border border-orange-200/50">
                  <Send className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600 transform rotate-180" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-slate-900">
                    Send Back Complaint
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Return this complaint to the manager
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                disabled={isSubmitting}
                className="p-1.5 sm:p-2 hover:bg-white/80 rounded-lg sm:rounded-xl transition-all duration-200 hover:scale-105 group disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 group-hover:text-slate-600" />
              </button>
            </div>
          </div>

          <div className="px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6 overflow-y-auto flex-1 min-h-0">
            {/* Reason Field */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-orange-600" />
                <label className="text-sm font-semibold text-gray-800">
                  Reason for Sending Back
                  <span className="text-red-500 ml-1">*</span>
                </label>
              </div>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={isSubmitting}
                placeholder="Please explain why you are sending back this complaint. This information will help the manager understand the issue and take appropriate action..."
                rows={5}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-0 transition-all duration-200 resize-none text-gray-900 placeholder-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  Provide a clear reason for returning this complaint.
                </p>
                <span className={`text-xs font-medium transition-colors duration-200 ${
                  reason.trim().length === 0
                    ? 'text-red-500'
                    : reason.trim().length < 10
                    ? 'text-orange-500'
                    : 'text-green-500'
                }`}>
                  {reason.trim().length}/500
                </span>
              </div>
            </div>

            {/* Warning Notice */}
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
              <div className="flex items-start">
                <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-semibold text-orange-800 mb-1">Important Notice</h4>
                  <p className="text-sm text-orange-700">
                    This complaint will be returned to the manager for review and reassignment. 
                    Make sure your reason clearly explains why the complaint cannot be resolved at this time.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-4 sm:px-6 py-4 border-t border-slate-200/60 bg-gradient-to-r from-slate-50/50 to-transparent rounded-b-xl sm:rounded-b-2xl flex-shrink-0 space-y-3 sm:space-y-0">
            <button
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
              className="px-4 sm:px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg sm:rounded-xl hover:bg-slate-50 hover:border-slate-400 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none order-2 sm:order-1 touch-manipulation"
            >
              Cancel
            </button>

            <button
              onClick={handleSubmit}
              disabled={!reason.trim() || isSubmitting}
              className={`px-4 sm:px-6 py-2.5 text-sm font-medium rounded-lg sm:rounded-xl transition-all duration-200 order-1 sm:order-2 flex items-center justify-center gap-2 touch-manipulation ${
                reason.trim() && !isSubmitting
                  ? 'bg-orange-600 hover:bg-orange-700 text-white hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-orange-300'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                  <span className="hidden sm:inline">Sending...</span>
                  <span className="sm:hidden">...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 transform rotate-180" />
                  <span className="hidden sm:inline">Send Back</span>
                  <span className="sm:hidden">Send</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
