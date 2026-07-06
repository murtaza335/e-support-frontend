'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { Search, SlidersHorizontal, X, ArrowUp, ArrowDown } from 'lucide-react';
import { useUserStore } from '~/store/user-metadata-store';

interface TicketFilters {
  search?: string;
  status?: string;
  priority?: string; 
  date?: string;
  sortBy?: 'createdAt' | 'status' | 'priority';
  sortOrder?: 'asc' | 'desc';
}

interface TicketFilterBarProps {
  onFiltersChange?: (filters: TicketFilters) => void;
}

const TicketFilterBar = ({ onFiltersChange }: TicketFilterBarProps) => {
  const metadata = useUserStore((state) => state.metadata);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  
  // 1. Core structural filters that sync directly to the API
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    search: '',
    date: '',
    sortBy: 'createdAt' as 'createdAt' | 'status' | 'priority',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  // 2. Local scratchpad state just for the search input to allow smooth, fast typing
  const [localSearch, setLocalSearch] = useState('');
  
  const [isExpanded, setIsExpanded] = useState(false);

  // Centralized state updater that builds the target object for your strict Zod schemas
  const updateFilters = (nextFields: Partial<typeof filters>) => {
    const nextState = { ...filters, ...nextFields };
    setFilters(nextState);

    const apiPayload: TicketFilters = {
      sortBy: nextState.sortBy,
      sortOrder: nextState.sortOrder,
    };

    if (nextState.status) apiPayload.status = nextState.status;
    if (nextState.priority) apiPayload.priority = nextState.priority;
    if (nextState.search.trim()) apiPayload.search = nextState.search;
    if (nextState.date) apiPayload.date = nextState.date;

    onFiltersChange?.(apiPayload);
  };

  const handleStatusChange = (statusKey: string) => {
    updateFilters({ status: statusKey });
  };

  const handlePrioritySelect = (priorityKey: string) => {
    updateFilters({ priority: priorityKey });
  };

  // Clears active timers and sets up the 500ms typing pause constraint
  const handleSearchChange = (value: string) => {
    setLocalSearch(value);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      updateFilters({ search: value });
    }, 500); // 500ms debounce timeout interval
  };

  const handleInputChange = (field: 'date' | 'sortBy', value: string) => {
    updateFilters({ [field]: value });
  };

  const toggleSortOrder = () => {
    const nextOrder = filters.sortOrder === 'desc' ? 'asc' : 'desc';
    updateFilters({ sortOrder: nextOrder });
  };

  const resetFilters = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setLocalSearch('');
    setFilters({
      status: '',
      priority: '',
      search: '',
      date: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
    onFiltersChange?.({ sortBy: 'createdAt', sortOrder: 'desc' });
  };

  // Clean up any stray timers if the component unmounts unexpectedly
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const hasActiveFilters = useMemo(() => {
    return (
      filters.priority !== '' ||
      filters.status !== '' ||
      filters.date !== '' ||
      localSearch !== ''
    );
  }, [filters, localSearch]);

  const statusTabs = useMemo(() => {
    const rawTabs = [
      { key: '', label: 'All', shortLabel: 'All' },
      { key: 'waiting_assignment', label: 'Waiting Assignment', shortLabel: 'Waiting' },
      { key: 'in_queue', label: 'In Queue', shortLabel: 'Queue' },
      { key: 'in_progress', label: 'In Progress', shortLabel: 'Progress' },
      { key: 'need_attention', label: 'Need Attention', shortLabel: 'Attention' },
      { key: 'resolved', label: 'Resolved', shortLabel: 'Resolved' },
    ];

    return rawTabs.filter((tab) => {
      if (tab.key === 'need_attention' && metadata?.user?.role !== 'manager') return false;
      return true;
    });
  }, [metadata?.user?.role]);

  const priorityOptions = [
    { key: '', label: 'All' },
    { key: 'low', label: 'Low' },
    { key: 'medium', label: 'Medium' },
    { key: 'high', label: 'High' },
    { key: 'urgent', label: 'Urgent' }
  ];

  return (
    <div className="w-full max-w-7xl mx-auto px-1 sm:px-2 lg:px-4 py-2 relative z-10 text-gray-700">
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        
        {/* 1. STATUS TABS ROW */}
        <div className="border-b border-gray-100 px-3 sm:px-4 bg-white">
          <div className="flex items-center overflow-x-auto scrollbar-none gap-4 md:gap-6 -mb-px">
            {statusTabs.map((tab) => {
              const isActive = filters.status === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleStatusChange(tab.key)}
                  className={`py-3 flex items-center border-b-2 text-sm font-medium transition-all whitespace-nowrap outline-none ${
                    isActive
                      ? 'border-gray-900 text-gray-900 font-semibold'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="inline md:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. SUB-BAR ACTIONS ROW */}
        <div className="p-3 sm:p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between bg-white">
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto scrollbar-none py-0.5">
            <span className="text-sm text-gray-500 mr-2 whitespace-nowrap">
              Priority
            </span>
            
            {priorityOptions.map((opt) => {
              const isSelected = filters.priority === opt.key;
              return (
                <label
                  key={opt.key}
                  className={`flex items-center gap-2 px-3 py-1.5 sm:py-1 rounded-full sm:rounded-lg text-sm cursor-pointer transition-all select-none border ${
                    isSelected
                      ? 'bg-blue-50 border-blue-200 text-blue-700 font-medium'
                      : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="ticket-priority"
                    checked={isSelected}
                    onChange={() => handlePrioritySelect(opt.key)}
                    className="sr-only sm:not-sr-only sm:w-3.5 sm:h-3.5 rounded-full border-gray-300 text-blue-600 focus:ring-0 focus:ring-offset-0"
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              aria-label="Advanced search"
              className={`flex items-center gap-2 px-3 py-2 border rounded-lg text-sm font-medium transition-all ${
                isExpanded
                  ? 'bg-gray-100 border-gray-300 text-gray-900'
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 text-gray-500" />
              <span className="hidden sm:inline">Advanced search</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1 px-2.5 py-2 text-sm font-medium text-gray-500 hover:text-red-600 transition-all"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. ADVANCED SEARCH DRAWER */}
        <div 
          className={`transition-all duration-200 ease-in-out bg-gray-50 border-t border-gray-100 ${
            isExpanded ? 'max-h-[500px] opacity-100 p-3 sm:p-4' : 'max-h-0 opacity-0 overflow-hidden'
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 sm:gap-4">
            
            {/* Search tied to user-responsive local state handling debouncing triggers */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">Search</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by ID, title, employee.."
                  value={localSearch}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-gray-300 transition-all"
                />
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">Date Created</label>
              <input
                type="date"
                value={filters.date}
                onChange={(e) => handleInputChange('date', e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:border-gray-300 transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 md:col-span-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-500">Sort Metric</label>
                <select
                  value={filters.sortBy}
                  onChange={(e) => handleInputChange('sortBy', e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:border-gray-300 transition-all cursor-pointer text-gray-700 bg-no-repeat"
                >
                  <option value="createdAt">Date Created</option>
                  <option value="status">Status Order</option>
                  <option value="priority">Priority Order</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-500">Sort Order</label>
                <button
                  type="button"
                  onClick={toggleSortOrder}
                  className="w-full flex items-center justify-between px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-800 hover:bg-gray-50 focus:outline-none transition-all text-left"
                >
                  <span className="truncate">
                    {filters.sortOrder === 'desc' ? 'Newest / Highest' : 'Oldest / Lowest'}
                  </span>
                  {filters.sortOrder === 'desc' ? (
                    <ArrowDown className="w-4 h-4 text-blue-600 shrink-0" />
                  ) : (
                    <ArrowUp className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default TicketFilterBar;