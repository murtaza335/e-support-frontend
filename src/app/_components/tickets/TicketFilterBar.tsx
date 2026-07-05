'use client';

import { useState, useRef, useEffect } from 'react';
import { Search, Filter, X, ChevronDown, ArrowUp, ArrowDown } from 'lucide-react';
import { useUserStore } from '~/store/user-metadata-store';
import { complaintStatusColorMap } from '~/lib/statusColorMap';
import { priorityColorMap } from '~/lib/PriorityColorMap';

interface TicketFilters {
  priority: string;
  status: string;
  date: string;
  search: string;
  sortBy?: 'createdAt' | 'status' | 'priority';
  sortOrder?: 'asc' | 'desc';
}

interface TicketFilterBarProps {
  onFiltersChange?: (filters: TicketFilters) => void;
}

const TicketFilterBar = ({ onFiltersChange }: TicketFilterBarProps) => {
  const metadata = useUserStore((state) => state.metadata);
  const [filters, setFilters] = useState<TicketFilters>({
    priority: '',
    status: '',
    date: '',
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [isExpanded, setIsExpanded] = useState(false);

  // Dropdown UI Toggle States
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [sortByOpen, setSortByOpen] = useState(false);

  const priorityRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const sortByRef = useRef<HTMLDivElement>(null);

  // Consolidated click outside event handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (priorityRef.current && !priorityRef.current.contains(target)) setPriorityOpen(false);
      if (statusRef.current && !statusRef.current.contains(target)) setStatusOpen(false);
      if (sortByRef.current && !sortByRef.current.contains(target)) setSortByOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFilterChange = (field: keyof TicketFilters, value: any) => {
    const updated = { ...filters, [field]: value };
    setFilters(updated);
    onFiltersChange?.(updated);
  };

  const toggleSortOrder = () => {
    const nextOrder = filters.sortOrder === 'desc' ? 'asc' : 'desc';
    handleFilterChange('sortOrder', nextOrder);
  };

  const resetFilters = () => {
    const cleared: TicketFilters = {
      priority: '',
      status: '',
      date: '',
      search: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };
    setFilters(cleared);
    onFiltersChange?.(cleared);
  };

  const hasActiveFilters =
    filters.priority !== '' ||
    filters.status !== '' ||
    filters.date !== '' ||
    filters.search !== '';

  const activeFilterCount = [
    filters.priority,
    filters.status,
    filters.date,
    filters.search,
  ].filter(value => value !== '' && value !== undefined).length;

  const formatLabel = (str: string) => {
    return str.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const sortMetricsMap = {
    createdAt: 'Date Created',
    status: 'Status Order',
    priority: 'Priority Order',
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-1 sm:px-2 lg:px-4 py-1 sm:py-2 relative z-10">
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm backdrop-blur-sm">
        <div className="p-2 sm:p-3">
          {/* Top Row: Search bar & Filter trigger */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Search tickets by ID, title, employee..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="w-full pl-8 sm:pl-10 pr-3 py-2 sm:py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
              <Search className="absolute left-2 sm:left-3 top-2 sm:top-2.5 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
            </div>

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center justify-center sm:justify-start space-x-2 px-3 py-2 sm:py-2.5 bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 transition-all duration-200 whitespace-nowrap min-h-[40px]"
            >
              <Filter className="w-4 h-4" />
              <span className="inline sm:hidden md:inline">Filters & Sorting</span>
              {activeFilterCount > 0 && (
                <span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full min-w-[18px] text-center">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Expandable Panel */}
          <div className={`transition-all duration-300 ${isExpanded ? 'max-h-[1000px] opacity-100 mt-3 sm:mt-4' : 'max-h-0 opacity-0 overflow-hidden'}`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 pb-2 sm:pb-3 relative z-30">
              
              {/* 1. Custom Priority Dropdown */}
              <div className="space-y-1.5 relative z-40" ref={priorityRef}>
                <label className="text-sm font-medium text-gray-700 block">Priority</label>
                <button
                  type="button"
                  onClick={() => setPriorityOpen(!priorityOpen)}
                  className={`w-full flex items-center justify-between px-3 sm:px-3.5 py-2 sm:py-2.5 border rounded-lg text-sm bg-white hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[40px] text-left transition-all ${
                    filters.priority ? 'text-gray-900 border-gray-300' : 'text-gray-500 border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {filters.priority && (
                      <span className={`w-2.5 h-2.5 rounded-full ${priorityColorMap[filters.priority] || priorityColorMap.default}`} />
                    )}
                    <span>{filters.priority ? formatLabel(filters.priority) : 'All Priorities'}</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>

                {priorityOpen && (
                  <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-[90] py-1 max-h-60 overflow-auto">
                    <button
                      onClick={() => { handleFilterChange('priority', ''); setPriorityOpen(false); }}
                      className="w-full text-left px-3.5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                    >
                      All Priorities
                    </button>
                    {['low', 'medium', 'high', 'urgent'].map((p) => (
                      <button
                        key={p}
                        onClick={() => { handleFilterChange('priority', p); setPriorityOpen(false); }}
                        className="w-full flex items-center gap-2 text-left px-3.5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${priorityColorMap[p]}`} />
                        <span>{formatLabel(p)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Custom Status Dropdown */}
              <div className="space-y-1.5 relative z-40" ref={statusRef}>
                <label className="text-sm font-medium text-gray-700 block">Status</label>
                <button
                  type="button"
                  onClick={() => setStatusOpen(!statusOpen)}
                  className={`w-full flex items-center justify-between px-3 sm:px-3.5 py-2 sm:py-2.5 border rounded-lg text-sm bg-white hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[40px] text-left transition-all ${
                    filters.status ? 'text-gray-900 border-gray-300' : 'text-gray-500 border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {filters.status && (
                      <span className={`w-2.5 h-2.5 rounded-full ${complaintStatusColorMap[filters.status] || complaintStatusColorMap.default}`} />
                    )}
                    <span>{filters.status ? formatLabel(filters.status) : 'All Statuses'}</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>

                {statusOpen && (
                  <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-[90] py-1 max-h-60 overflow-auto">
                    <button
                      onClick={() => { handleFilterChange('status', ''); setStatusOpen(false); }}
                      className="w-full text-left px-3.5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                    >
                      All Statuses
                    </button>
                    {Object.keys(complaintStatusColorMap).map((statusKey) => {
                      if (statusKey === 'default') return null;
                      if (statusKey === 'need_attention' && metadata?.user?.role !== 'manager') return null;
                      
                      return (
                        <button
                          key={statusKey}
                          onClick={() => { handleFilterChange('status', statusKey); setStatusOpen(false); }}
                          className="w-full flex items-center gap-2 text-left px-3.5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                        >
                          <span className={`w-2.5 h-2.5 rounded-full ${complaintStatusColorMap[statusKey]}`} />
                          <span>{formatLabel(statusKey)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. Date Input */}
              <div className="space-y-1.5 relative z-30">
                <label className="text-sm font-medium text-gray-700 block">Date Created</label>
                <input
                  type="date"
                  value={filters.date}
                  onChange={(e) => handleFilterChange('date', e.target.value)}
                  className="w-full px-3 sm:px-3.5 py-2 sm:py-2.5 border border-gray-200 rounded-lg text-sm bg-white hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all min-h-[40px]"
                />
              </div>

              {/* 4. Custom Sort Metric Dropdown */}
              <div className="space-y-1.5 relative z-30" ref={sortByRef}>
                <label className="text-sm font-medium text-gray-700 block">Sort Metric</label>
                <button
                  type="button"
                  onClick={() => setSortByOpen(!sortByOpen)}
                  className="w-full flex items-center justify-between px-3 sm:px-3.5 py-2 sm:py-2.5 border border-gray-200 rounded-lg text-sm bg-white hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[40px] text-left text-gray-900"
                >
                  <span>{sortMetricsMap[filters.sortBy || 'createdAt']}</span>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>

                {sortByOpen && (
                  <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-[90] py-1">
                    {Object.entries(sortMetricsMap).map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => { handleFilterChange('sortBy', key); setSortByOpen(false); }}
                        className="w-full text-left px-3.5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 5. Sort Direction Toggle Button */}
              <div className="space-y-1.5 relative z-20">
                <label className="text-sm font-medium text-gray-700 block">Sort Order</label>
                <button
                  type="button"
                  onClick={toggleSortOrder}
                  className="w-full flex items-center justify-between px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium bg-white hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[40px] text-left text-gray-900 transition-all"
                >
                  <span>
                    {filters.sortOrder === 'desc' ? 'Newest / Highest' : 'Oldest / Lowest'}
                  </span>
                  {filters.sortOrder === 'desc' ? (
                    <ArrowDown className="w-4 h-4 text-blue-500 animate-fade-in" />
                  ) : (
                    <ArrowUp className="w-4 h-4 text-blue-500 animate-fade-in" />
                  )}
                </button>
              </div>

              {/* 6. Reset Control Button */}
              <div className="space-y-1.5 flex flex-col justify-end relative z-10">
                <button
                  onClick={resetFilters}
                  disabled={!hasActiveFilters}
                  className={`flex items-center justify-center space-x-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-lg text-sm font-medium transition-all duration-200 min-h-[40px] ${hasActiveFilters
                    ? 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                    : 'bg-gray-50 text-gray-400 border border-gray-100 cursor-not-allowed'
                    }`}
                >
                  <X className="w-4 h-4" />
                  <span>Clear Filters</span>
                </button>
              </div>
            </div>

            {/* Active Filters Panel Summary */}
            {hasActiveFilters && (
              <div className="flex flex-wrap gap-1 sm:gap-1.5 pt-2 sm:pt-3 border-t border-gray-100 relative z-10">
                <span className="text-xs sm:text-sm text-gray-600 mr-1 sm:mr-2 mb-1">Active filters:</span>
                
                {filters.priority && (
                  <span className={`inline-flex items-center space-x-1 px-2 sm:px-2.5 py-0.5 rounded-full text-xs font-medium text-white ${
                    priorityColorMap[filters.priority] || priorityColorMap.default
                  }`}>
                    <span>Priority: {formatLabel(filters.priority)}</span>
                    <button
                      onClick={() => handleFilterChange('priority', '')}
                      className="ml-1 hover:bg-black hover:bg-opacity-20 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                
                {filters.status && (
                  <span className={`inline-flex items-center space-x-1 px-2 sm:px-2.5 py-0.5 rounded-full text-xs font-medium text-white ${
                    complaintStatusColorMap[filters.status] || complaintStatusColorMap.default
                  }`}>
                    <span>Status: {formatLabel(filters.status)}</span>
                    <button
                      onClick={() => handleFilterChange('status', '')}
                      className="ml-1 hover:bg-black hover:bg-opacity-20 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                
                {filters.date && (
                  <span className="inline-flex items-center space-x-1 px-2 sm:px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                    <span>Date: {filters.date}</span>
                    <button
                      onClick={() => handleFilterChange('date', '')}
                      className="ml-1 hover:bg-gray-200 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                
                {filters.search && (
                  <span className="inline-flex items-center space-x-1 px-2 sm:px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                    <span>Search: &quot;{filters.search}&quot;</span>
                    <button
                      onClick={() => handleFilterChange('search', '')}
                      className="ml-1 hover:bg-blue-100 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketFilterBar;