'use client';

import React from 'react';
import { FileText } from 'lucide-react';

interface AssignedWorker {
  workerId: number;
  workerName: string;
  instruction?: string | null;
}

interface WorkerDirectiveBannerProps {
  assignedWorkers: AssignedWorker[] | undefined;
}

export default function WorkerDirectiveBanner({ assignedWorkers }: WorkerDirectiveBannerProps) {
  if (!assignedWorkers || assignedWorkers.length === 0) return null;

  // Find the worker entry with the instruction
  const workerWithInstruction = assignedWorkers.find((worker) => !!worker.instruction);

  if (!workerWithInstruction?.instruction) return null;

  return (
    <div className="bg-amber-50/70 rounded-lg sm:rounded-xl border border-amber-200 p-4 sm:p-5 shadow-sm">
      <div className="flex items-start gap-3">
        {/* Flat Note Icon Container */}
        <div className="p-2 bg-white rounded-lg text-amber-600 border border-amber-100 shadow-sm flex-shrink-0">
          <FileText className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-amber-800/60 uppercase tracking-wider">
              Assigned Note
            </span>
            <span className="text-xs text-amber-300">·</span>
            <span className="text-xs text-amber-700 font-medium truncate">
              For {workerWithInstruction.workerName}
            </span>
          </div>

          {/* Clean, high-contrast text on the soft yellow background */}
          <p className="text-sm sm:text-base text-gray-900 font-medium mt-1 leading-relaxed italic">
            “{workerWithInstruction.instruction}”
          </p>
        </div>
      </div>
    </div>
  );
}