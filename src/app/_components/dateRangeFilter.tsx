import React, { useState } from 'react';
import { Calendar } from 'lucide-react';

interface DateRangeFilterProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  dateError?: string | null;
  selectedQuickFilter?: string;
  onQuickFilterChange?: (filter: string) => void;
}

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  dateError,
  selectedQuickFilter = '',
  onQuickFilterChange,
}) => {
  const handleQuickSelect = (
    days?: number,
    isThisMonth?: boolean,
    filterId?: string
  ) => {
    const today = new Date();
    let start: Date;

    if (isThisMonth) {
      start = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (days) {
      start = new Date(today.getTime() - days * 24 * 60 * 60 * 1000);
    } else {
      return;
    }

    onStartDateChange(start.toISOString().split('T')[0] ?? '');
    onEndDateChange(today.toISOString().split('T')[0] ?? '');
    if (onQuickFilterChange && filterId) {
      onQuickFilterChange(filterId);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
      <div className="flex items-center space-x-2 mb-4">
        <Calendar className="h-5 w-5 text-blue-600" />
        <span className="font-medium text-gray-900">Date Range Filter</span>
      </div>

      {dateError && (
        <div className="mb-4 p-2 bg-red-100 border border-red-300 rounded text-red-700 text-sm">
          {dateError}
        </div>
      )}

      {/* Quick Access Buttons */}
      <div className="mb-4">
        <p className="text-xs font-medium text-gray-600 mb-2">Quick Select:</p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleQuickSelect(7, undefined, '7days')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors border ${
              selectedQuickFilter === '7days'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'text-blue-600 bg-blue-50 hover:bg-blue-100 border-blue-200'
            }`}
          >
            Last 7 Days
          </button>
          <button
            onClick={() => handleQuickSelect(30, undefined, '30days')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors border ${
              selectedQuickFilter === '30days'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'text-blue-600 bg-blue-50 hover:bg-blue-100 border-blue-200'
            }`}
          >
            Last 30 Days
          </button>
          <button
            onClick={() => handleQuickSelect(90, undefined, '3months')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors border ${
              selectedQuickFilter === '3months'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'text-blue-600 bg-blue-50 hover:bg-blue-100 border-blue-200'
            }`}
          >
            Last 3 Months
          </button>
          <button
            onClick={() => handleQuickSelect(365, undefined, '1year')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors border ${
              selectedQuickFilter === '1year'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'text-blue-600 bg-blue-50 hover:bg-blue-100 border-blue-200'
            }`}
          >
            Last Year
          </button>
          <button
            onClick={() => handleQuickSelect(undefined, true, 'thismonth')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors border ${
              selectedQuickFilter === 'thismonth'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'text-blue-600 bg-blue-50 hover:bg-blue-100 border-blue-200'
            }`}
          >
            This Month
          </button>
        </div>
      </div>

      {/* Custom Date Inputs */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1">
          <label className="text-sm font-medium text-gray-700 sm:whitespace-nowrap">
            From:
          </label>
          <input
            type="date"
            value={startDate}
            max={new Date().toISOString().split('T')[0]}
            onChange={(e) => onStartDateChange(e.target.value)}
            className="w-full sm:flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1">
          <label className="text-sm font-medium text-gray-700 sm:whitespace-nowrap">
            To:
          </label>
          <input
            type="date"
            value={endDate}
            max={new Date().toISOString().split('T')[0]}
            onChange={(e) => onEndDateChange(e.target.value)}
            className="w-full sm:flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>
    </div>
  );
};