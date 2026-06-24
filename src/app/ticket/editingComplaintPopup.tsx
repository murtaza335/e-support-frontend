'use client';

import { useState, useEffect } from 'react';
import { Dialog } from '@headlessui/react';
import { X, Edit, AlertCircle } from 'lucide-react';
import type { Priority } from '~/types/enums';
import type { SubmissionPreference } from '~/types/enums';
import { api } from '~/trpc/react';
import { useToast } from '../_components/ToastProvider';

interface EditComplaintPopupProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId: string | number;
  ticketTitle: string;
  currentPriority: Priority;
  currentPreference: SubmissionPreference;
  onUpdateComplaint: (updatedData: { priority: Priority; preference: SubmissionPreference }) => void;
  isSubmitting?: boolean;
}

export default function EditComplaintPopup({
  isOpen,
  onClose,
  ticketId,
  ticketTitle,
  currentPriority,
  currentPreference,
  onUpdateComplaint,
  isSubmitting = false
}: EditComplaintPopupProps) {

    const utils = api.useUtils();
    const { addToast } = useToast();
  // Sync local state when the popup opens or values change
  const [priority, setPriority] = useState<Priority>(currentPriority);
  const [preference, setPreference] = useState<SubmissionPreference>(currentPreference);

    

  useEffect(() => {
    if (isOpen) {
      setPriority(currentPriority);
      setPreference(currentPreference);
    }
  }, [isOpen, currentPriority, currentPreference]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateComplaint({ priority, preference });
  };

  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm transition-opacity" aria-hidden="true" />

      {/* Full-screen container */}
      <div className="fixed inset-0 flex items-center justify-center p-3 sm:p-4">
        <Dialog.Panel className="w-full max-w-md bg-white rounded-xl sm:rounded-2xl shadow-2xl border border-gray-200 overflow-hidden transform transition-all">
          
          {/* Header (Using a subtle Yellow/Amber gradient for the Edit theme) */}
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-200">
            <div className="flex items-start justify-between">
              <div className="min-w-0 flex-1">
                <Dialog.Title className="text-lg sm:text-xl font-semibold text-gray-900 mb-1 flex items-center gap-2">
                  <Edit className="w-5 h-5 text-amber-600" />
                  Edit Complaint
                </Dialog.Title>
                <div className="space-y-1">
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">ID:</span> #{ticketId}
                  </p>
                  <p className="text-sm text-gray-700 break-words">
                    <span className="font-medium">Title:</span> {ticketTitle}
                  </p>
                </div>
              </div>
              
              {/* Close Button */}
              <button
                onClick={onClose}
                className="flex-shrink-0 p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors touch-manipulation"
                disabled={isSubmitting}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="px-4 sm:px-6 py-5 sm:py-6 space-y-5">
            
            {/* Priority Selection */}
            <div className="space-y-2">
              <label htmlFor="complaint-priority" className="block text-sm font-medium text-gray-700">
                Complaint Priority
              </label>
              <select
                id="complaint-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                disabled={isSubmitting}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm capitalize"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            {/* Submission Preference Selection */}
            <div className="space-y-2">
              <label htmlFor="complaint-preference" className="block text-sm font-medium text-gray-700">
                Preferred Contact/Resolution Method
              </label>
              <select
                id="complaint-preference"
                value={preference}
                onChange={(e) => setPreference(e.target.value as SubmissionPreference)}
                disabled={isSubmitting}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
              >
                <option value="remote">Remote Support</option>
                <option value="on_site">On-Site Visit</option>
                <option value="call_back">Request a Call Back</option>
              </select>
            </div>

            {/* Informational Warning Alert */}
            <div className="flex items-start gap-2.5 p-3 bg-amber-50 rounded-lg text-amber-800 text-xs border border-amber-200">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-600" />
              <span>Updating these options may adjust response SLAs or the scheduled technician assignment parameters.</span>
            </div>

            {/* Footer Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 touch-manipulation text-sm"
              >
                Cancel
              </button>
              
              <button
                type="submit"
                disabled={isSubmitting || (priority === currentPriority && preference === currentPreference)}
                className="flex-1 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-gray-200 disabled:text-gray-400 text-neutral-900 font-medium rounded-lg transition-colors flex items-center justify-center gap-2 touch-manipulation text-sm shadow-sm"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-neutral-900/30 border-t-neutral-900 rounded-full animate-spin"></div>
                    Saving Changes...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>

          </form>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}