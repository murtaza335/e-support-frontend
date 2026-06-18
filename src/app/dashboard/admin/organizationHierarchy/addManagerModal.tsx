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
        onSuccess: () => {
            // Invalidate query hierarchy to sync dashboard UI data
            utils.teams.getTeamHierarchy.invalidate();
            closeModal();
        },
        onError: (error) => {
            setErrorMsg(error.message || "Failed to add manager. Please try again.");
        }
    });

    // Helper: Find if a system manager is already assigned to this specific team
    const isAlreadyInTeam = (managerId: string) => {
        if (!currentManagers) return false;
        return currentManagers.some(m => m.id === managerId);
    };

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
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md bg-black/20">
    <div className="w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl bg-white shadow-2xl">
      <div className="flex h-full flex-col p-6 sm:p-8">
        {/* Header */}
        <div className="mb-6">
          <h3 className="text-2xl font-semibold text-black">
            Add Manager to Team
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Assign an existing system manager to the selected team.
          </p>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto space-y-6">
          {/* Team Info */}
          <div className="rounded-xl bg-gray-50 p-4">
            <p className="text-sm text-gray-500">Target Team</p>
            <p className="mt-1 text-base font-semibold text-black">
              {selectedTeam.name}
            </p>
          </div>

          {/* Manager Selection */}
          <div>
            <label className="mb-2 block text-sm font-medium text-black">
              Select System Manager
            </label>

            {isLoadingAllManagers ? (
              <div className="w-full rounded-xl bg-gray-100 p-4 text-sm text-gray-400 animate-pulse">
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
                className="w-full rounded-xl border border-gray-200 bg-white p-4 text-sm text-black outline-none transition focus:border-black disabled:opacity-50"
              >
                <option value="">Choose a manager</option>

                {systemManagers.map((manager) => {
                  const assigned = isAlreadyInTeam(manager.id);

                  return (
                    <option
                      key={manager.id}
                      value={manager.id}
                      disabled={assigned}
                    >
                      {manager.managerName}
                      {assigned ? " (Already in this team)" : ""}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          {/* Manager Details */}
          {selectedManagerDetails && (
            <div className="rounded-xl bg-gray-50 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">
                  Global Status
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    selectedManagerDetails.status === "active"
                      ? "bg-black text-white"
                      : "bg-gray-200 text-gray-700"
                  }`}
                >
                  {selectedManagerDetails.status}
                </span>
              </div>

              <div>
                <p className="mb-3 text-sm text-gray-500">
                  Assigned Teams
                </p>

                {selectedManagerDetails.teams?.length ?? 0 > 0 ? (
                  <div className="space-y-2">
                    {selectedManagerDetails?.teams?.map((t) => (
                      <div
                        key={t.teamId}
                        className="flex items-center justify-between rounded-lg bg-white px-4 py-3"
                      >
                        <span className="font-medium text-black">
                          {t.teamName}
                        </span>

                        <span className="text-xs text-gray-500">
                          {t.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">
                    No teams assigned yet.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Error */}
          {errorMsg && (
            <div className="rounded-xl bg-gray-100 p-4 text-sm text-black">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            onClick={closeModal}
            disabled={addManagerMutation.isPending}
            className="w-full rounded-xl border border-gray-200 px-6 py-3 text-sm font-medium text-black transition hover:bg-gray-100 disabled:opacity-50 sm:w-auto"
          >
            Cancel
          </button>

          <button
            onClick={handleAddManager}
            disabled={
              addManagerMutation.isPending || !selectedManagerId
            }
            className="w-full rounded-xl bg-black px-6 py-3 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-50 sm:w-auto"
          >
            {addManagerMutation.isPending
              ? "Adding..."
              : "Add Manager"}
          </button>
        </div>
      </div>
    </div>
  </div>
);
};