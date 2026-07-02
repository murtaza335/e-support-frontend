import React, { useState, useEffect } from 'react';

interface TeamFormData {
  id?: number;
  name: string;
  description?: string;
  categoryId?: number; // Optional categoryId for editing
}

interface CreateTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (name: string, id?: number, description?: string) => void;
  isSubmitting: boolean;
  // Add initialData prop: if present, we are EDITING. If absent, we are CREATING.
  initialData?: TeamFormData | null; 
}

export const TeamFormModal: React.FC<CreateTeamModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  initialData,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const isEditing = !!initialData?.id;

  // Sync form states whenever the modal opens or initialData changes
  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name ?? '');
      setDescription(initialData?.description ?? '');
      setError('');
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Team name is required.');
      return;
    }

    // Pass the existing id back to the parent if editing
    // submitting categoryId in case of editing, otherwise undefined for creating
    onSubmit(
      name.trim(), 
      initialData?.categoryId, 
      description.trim() ? description.trim() : undefined
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 shadow-xl border border-slate-100 flex flex-col max-h-[90vh]">
        
        {/* Header changes based on mode */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h3 className="text-lg font-bold text-[#172b4d]">
            {isEditing ? 'Edit Team Details' : 'Create New Team'}
          </h3>
          <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex-1 overflow-y-auto space-y-4 pr-1">
          {error && (
            <div className="text-xs font-medium text-red-600 bg-red-50 p-2.5 rounded border border-red-100">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="team-name" className="block text-xs font-semibold text-[#172b4d] uppercase tracking-wider mb-1.5">
              Team Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="team-name"
              disabled={isSubmitting}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-[#172b4d] focus:border-[#0052cc] focus:outline-none focus:ring-1 focus:ring-[#0052cc]"
            />
          </div>

          <div>
            <label htmlFor="team-desc" className="block text-xs font-semibold text-[#172b4d] uppercase tracking-wider mb-1.5">
              Description <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              id="team-desc"
              rows={4}
              disabled={isSubmitting}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-[#172b4d] focus:border-[#0052cc] focus:outline-none focus:ring-1 focus:ring-[#0052cc] resize-none"
            />
          </div>

          <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-4 py-2 text-[14px] font-medium text-[#5e6c84] hover:bg-slate-100 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-4 py-2 bg-[#0052cc] hover:bg-[#0747a6] text-white text-[14px] font-medium rounded shadow-sm flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                'Saving...'
              ) : isEditing ? (
                'Save Changes'
              ) : (
                'Create Team'
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};