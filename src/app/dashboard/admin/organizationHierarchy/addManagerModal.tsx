'use client';

import React, { useState } from "react";
import { api } from "~/trpc/react";

interface CurrentManager {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  picUrl: string | null;
  privileges?: Record<string, unknown> | undefined;
}

interface AddManagerModalProps {
  closeModal: () => void;
  currentManagers: CurrentManager[] | null;
  selectedTeam: { id: number; name: string };
}

export const AddManagerModal: React.FC<AddManagerModalProps> = ({
  closeModal,
  currentManagers,
  selectedTeam
}) => {
  const [selectedManagerId, setSelectedManagerId] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const utils = api.useUtils();

  // 1. Fetch ALL managers in the system by passing teamId as null (per API spec)
  const { data: allManagersData, isLoading: isLoadingAllManagers } = api.teams.getManagers.useQuery({});

  const systemManagers = allManagersData?.data?.managers ?? [];

  // 2. Setup the add mutation
  const addManagerMutation = api.teams.addManagerToTeam.useMutation({
    onSuccess: async () => {
      // Invalidate query hierarchy to sync dashboard UI data
      await utils.teams.getTeamHierarchy.invalidate();
      await utils.teams.getManagers.invalidate();
      closeModal();
    },
    onError: (error) => {
      setErrorMsg(error.message || "Failed to add manager. Please try again.");
    }
  });

  // Find full details of the currently selected manager from the dropdown list
  const selectedManagerDetails = systemManagers.find(m => m.id === selectedManagerId);

  const handleAddManager = async () => {
    if (!selectedManagerId) {
      setErrorMsg("Please select a manager first.");
      return;
    }

    setErrorMsg(null);

    addManagerMutation.mutate({
      teamId: selectedTeam.id,
      managerId: selectedManagerId
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop blur & overlay */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={closeModal}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 shadow-xl transition-all border border-slate-100 flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-[#172b4d]">
              Add Manager to Team
            </h3>
            <p className="text-[13px] text-[#5e6c84] m-0 mt-0.5">
              Assign an existing system manager to the selected team.
            </p>
          </div>
          <button
            onClick={closeModal}
            disabled={addManagerMutation.isPending}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <span className="sr-only">Close menu</span>
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form Body */}
        <div className="mt-4 flex-1 overflow-y-auto space-y-4 pr-1">

          {errorMsg && (
            <div className="text-xs font-medium text-red-600 bg-red-50 p-2.5 rounded border border-red-100">
              {errorMsg}
            </div>
          )}

          {/* Target Team (Read Only Meta Block) */}
          <div className="rounded border border-slate-100 bg-slate-50/70 p-3">
            <span className="block text-[11px] font-bold text-[#5e6c84] uppercase tracking-wider mb-0.5">
              Target Team
            </span>
            <span className="text-sm font-semibold text-[#172b4d]">
              {selectedTeam.name}
            </span>
          </div>

          {/* Manager Selection Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-[#172b4d] uppercase tracking-wider mb-1.5">
              Select System Manager <span className="text-red-500">*</span>
            </label>

            {isLoadingAllManagers ? (
              <div className="w-full rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400 animate-pulse flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Loading available managers...
              </div>
            ) : (
              <select
                value={selectedManagerId}
                onChange={(e) => {
                  setSelectedManagerId(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                disabled={addManagerMutation.isPending}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2.5 text-sm md:text-base text-[#172b4d] focus:border-[#0052cc] focus:outline-none focus:ring-1 focus:ring-[#0052cc] disabled:bg-slate-50 disabled:text-slate-400 cursor-pointer"
              >
                <option value="">Choose a manager...</option>

                {systemManagers.map((manager) => {
                  // 1. Check if they are already active in THIS specific team
                  const isActiveInCurrentTeam = manager.teams?.some(
                    (t) => t.teamId === selectedTeam.id && t.status === 'active'
                  );

                  // 2. Count how many total teams they belong to
                  const totalAssignedTeams = manager.teams?.filter(team => team.status === "active").length ?? 0;

                  return (
                    <option
                      key={manager.id}
                      value={manager.id}
                      disabled={isActiveInCurrentTeam}
                    >
                      {manager.managerName}
                      {isActiveInCurrentTeam
                        ? " (Already active in this team)"
                        : totalAssignedTeams > 0
                          ? ` (Assigned in ${totalAssignedTeams} team${totalAssignedTeams > 1 ? 's' : ''})`
                          : " (No teams assigned)"
                      }
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          {/* Manager Profile Details Context Block */}
          {selectedManagerDetails && (
            <div className="rounded border border-slate-200 bg-white p-3.5 space-y-3.5 shadow-sm">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-semibold text-[#172b4d] uppercase tracking-wider">
                  Global Status
                </span>
                <span
                  className={`rounded px-2 py-0.5 text-xs font-bold uppercase tracking-wide border ${selectedManagerDetails.status === "active"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                    }`}
                >
                  {selectedManagerDetails.status}
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#5e6c84] uppercase tracking-wider mb-2">
                  Assigned Teams
                </p>

                {/* Filter the teams array first, then check its length */}
                {selectedManagerDetails.teams &&
                  selectedManagerDetails.teams.filter((t) => t.status === "active").length > 0 ? (
                  <div className="max-h-[120px] overflow-y-auto space-y-1.5 pr-0.5">
                    {/* Map over only the active teams */}
                    {selectedManagerDetails.teams
                      .filter((t) => t.status === "active")
                      .map((t) => (
                        <div
                          key={t.teamId}
                          className="flex items-center justify-between rounded border border-slate-100 bg-slate-50/50 px-2.5 py-1.5"
                        >
                          <span className="text-xs font-medium text-[#172b4d]">
                            {t.teamName}
                          </span>
                          <span className="text-[11px] font-medium text-[#5e6c84] uppercase">
                            {t.status}
                          </span>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-xs italic text-slate-400 m-0">
                    No active teams assigned yet.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Actions Footer */}
        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={closeModal}
            disabled={addManagerMutation.isPending}
            className="w-full sm:w-auto px-4 py-2 text-[14px] font-medium text-[#5e6c84] hover:bg-slate-100 rounded transition-colors duration-150 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAddManager}
            disabled={addManagerMutation.isPending || !selectedManagerId}
            className="w-full sm:w-auto px-4 py-2 bg-[#0052cc] hover:bg-[#0747a6] text-white text-[14px] font-medium rounded transition-colors duration-150 shadow-sm flex items-center justify-center gap-2 disabled:bg-[#0052cc]/70"
          >
            {addManagerMutation.isPending ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Adding...
              </>
            ) : (
              'Add Manager'
            )}
          </button>
        </div>

      </div>
    </div>
  );
};