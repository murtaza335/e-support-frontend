// usage example structure
{/* <DateRangeFilter
  startDate={startDate}
  endDate={endDate}
  onStartDateChange={setStartDate}
  onEndDateChange={setEndDate}
  dateError={dateError}
  selectedQuickFilter={selectedQuickFilter}
  onQuickFilterChange={setSelectedQuickFilter}
  maxDaysRange={180} // Optional: limit to 6 months instead of 1 year
/> */}


import React, { useState, useEffect, useRef } from 'react';
import { Calendar, AlertCircle, CheckCircle } from 'lucide-react';

interface DateRangeFilterProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  dateError?: string | null;
  selectedQuickFilter?: string;
  onQuickFilterChange?: (filter: string) => void;
  maxDaysRange?: number; // Optional: limit range to X days
}

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  dateError: externalError,
  selectedQuickFilter = '',
  onQuickFilterChange,
}) => {
  const [internalError, setInternalError] = useState<string | null>(null);

  // Add this ref to prevent re-initialization on remount
  const isInitializedRef = useRef(false);
  // Validate dates whenever they change
  useEffect(() => {
    const error = validateDates(startDate, endDate);
    setInternalError(error);
  }, [startDate, endDate]);

  const validateDates = (start: string, end: string): string | null => {
    // Check if both dates are provided
    if (!start || !end) {
      return null; // Don't show error if dates are not yet set
    }

    const startDateObj = new Date(start);
    const endDateObj = new Date(end);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if start date is in the future
    // if (startDateObj > today) {
    //   return 'Start date cannot be in the future';
    // }

    // Check if end date is in the future
    // if (endDateObj > today) {
    //   return 'End date cannot be in the future';
    // }

    // Check if end date is before start date
    if (endDateObj < startDateObj) {
      return 'End date cannot be before start date';
    }


    return null;
  };

  const handleQuickSelect = (
    days?: number,
    isThisMonth?: boolean,
    filterId?: string
  ) => {
    if (isInitializedRef.current) {
      isInitializedRef.current = false; // Allow re-selection
    }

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

  const handleStartDateChange = (date: string) => {
    onStartDateChange(date);
    // Reset quick filter when manually changing dates
    if (onQuickFilterChange) {
      onQuickFilterChange('');
    }
  };

  const handleEndDateChange = (date: string) => {
    onEndDateChange(date);
    // Reset quick filter when manually changing dates
    if (onQuickFilterChange) {
      onQuickFilterChange('');
    }
  };

  const displayError = externalError ?? internalError;
  const isValid = !displayError && startDate && endDate;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Calendar className="h-5 w-5 text-blue-600" />
          <span className="font-medium text-gray-900">Date Range Filter</span>
        </div>
        {/* {isValid && (
          <div className="flex items-center space-x-1 text-green-600">
            <CheckCircle className="h-4 w-4" />
            <span className="text-xs font-medium">Valid range</span>
          </div>
        )} */}
      </div>

      {displayError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-start space-x-2">
          <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-red-700 text-sm">{displayError}</p>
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
            onChange={(e) => handleStartDateChange(e.target.value)}
            disabled={false}
            className="w-full sm:flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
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
            min={startDate}
            onChange={(e) => handleEndDateChange(e.target.value)}
            disabled={!startDate}
            className="w-full sm:flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
          />
        </div>
      </div>

      {/* Info text */}
      {startDate && endDate && !displayError && (
        <div className="mt-3 text-xs text-gray-600">
          Selected range: {new Date(startDate).toLocaleDateString()} - {new Date(endDate).toLocaleDateString()}
          ({Math.floor((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24))} days)
        </div>
      )}
    </div>
  );
};