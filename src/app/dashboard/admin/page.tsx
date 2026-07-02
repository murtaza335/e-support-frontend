'use client';

import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  FileText, CheckCircle, XCircle, RotateCcw, User,
  Clock, GitCommit, ListOrdered, type LucideIcon
} from 'lucide-react';
import { api } from '~/trpc/react';
import Loader from '~/app/_components/Loader';
import Unauthorized from '~/app/_components/unauthorized/unauthorized';
import { useUserStore } from '~/store/user-metadata-store';
import { DateRangeFilter } from '~/app/_components/dateRangeFilter';
import { useRouter } from 'next/navigation';

// Types
interface StatCardProps {
  title: string;
  value: number;
  percentage?: number;
  icon: LucideIcon;
  bgColor: string;
  textColor: string;
  iconColor: string;
  isHovered: boolean;
  isDimmed: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

interface ChartDataItem {
  key: string;
  name: string;
  value: number;
  color: string;
}

interface CustomBarShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: ChartDataItem;
}

// Components
const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  percentage,
  textColor = "text-gray-900",
  isHovered,
  isDimmed,
  onMouseEnter,
  onMouseLeave
}) => (
  <div
    onMouseEnter={onMouseEnter}
    onMouseLeave={onMouseLeave}
    className={`bg-white rounded-md p-2.5 shadow-sm border border-gray-100 flex flex-col justify-between min-w-0 h-[68px] transition-all duration-200 cursor-pointer ${isHovered ? 'ring-2 ring-blue-500 scale-[1.02] z-10' : ''
      } ${isDimmed ? 'opacity-35' : 'opacity-100'}`}
  >
    {/* Title Header */}
    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider truncate">
      {title}
    </p>

    {/* Metrics Row */}
    <div className="flex items-baseline gap-1.5 min-w-0 overflow-hidden">
      <span className={`text-xl font-bold tracking-tight ${textColor} leading-none`}>
        {value.toLocaleString()}
      </span>

      {percentage !== undefined && (
        <span className="text-[11px] text-gray-400 font-semibold bg-gray-50 px-1 py-0.5 rounded whitespace-nowrap truncate">
          {percentage}%
        </span>
      )}
    </div>
  </div>
);

// Map corresponding HEX colors matching your exported Tailwind utility classes exactly
const STATUS_HEX_COLORS: Record<string, string> = {
  waiting_assignment: '#6B7280', // bg-gray-500
  in_queue: '#0D9488',           // bg-teal-600
  in_progress: '#CA8A04',        // bg-yellow-600
  resolved: '#16A34A',           // bg-green-600
  closed: '#1F2937',             // bg-gray-800
  escalated_level_1: '#EA580C',  // bg-orange-600
  escalated_level_2: '#DC2626',  // bg-red-600
  reopened: '#9333EA',           // bg-purple-600
  default: '#9CA3AF'             // bg-gray-400
};

const StatCardSkeleton: React.FC = () => (
  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 animate-pulse flex items-center justify-between">
    <div className="flex-1 space-y-2">
      <div className="h-3 bg-gray-200 rounded w-20"></div>
      <div className="h-7 bg-gray-200 rounded w-14"></div>
    </div>
    <div className="w-11 h-11 bg-gray-200 rounded-xl shrink-0"></div>
  </div>
);

const ChartSkeleton: React.FC = () => (
  <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100 animate-pulse">
    <div className="h-5 bg-gray-200 rounded w-36 mb-6"></div>
    <div className="h-[280px] sm:h-[320px] bg-gray-100 rounded-lg"></div>
  </div>
);

const getDefaultDateRange = () => {
  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
  return {
    startDate: thirtyDaysAgo.toISOString().split('T')[0] ?? '',
    endDate: today.toISOString().split('T')[0] ?? '',
  };
};

const AdminDashboard: React.FC = () => {
  const metadata = useUserStore((state) => state.metadata);
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isAdmin = useUserStore((state) => state.isAdmin());
  const router = useRouter();

  const [startDate, setStartDate] = useState(() => getDefaultDateRange().startDate);
  const [endDate, setEndDate] = useState(() => getDefaultDateRange().endDate);
  const [dateError] = useState<string | null>(null);
  const [selectedQuickFilter, setSelectedQuickFilter] = useState<string>('30days');

  // Track global active hover target
  const [activeHoverKey, setActiveHoverKey] = useState<string | null>(null);

  useEffect(() => {
    if (isLoaded && !metadata) {
      router.push('/signin');
    }
  }, [isLoaded, metadata, router]);

  const {
    data: overviewStats,
    isLoading,
    error,
    refetch
  } = api.performanceMetrics.getOverallStats.useQuery({ startDate, endDate }, {
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
    retry: 3,
  });

  const calculatePercentage = (value: number, total: number): number => {
    return total > 0 ? Math.round((value / total) * 100) : 0;
  };

  const total = Number(overviewStats?.data?.total ?? 0);

  const statsCards = [
    {
      key: 'total',
      title: 'Total Tickets',
      value: total,
      icon: FileText,
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600',
      iconColor: 'text-blue-500'
    },
    {
      key: 'waiting_assignment',
      title: 'Waiting Assignment',
      value: Number(overviewStats?.data?.waiting_assignment ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.waiting_assignment ?? 0), total),
      icon: Clock,
      bgColor: 'bg-gray-100',
      textColor: 'text-gray-700',
      iconColor: 'text-gray-500'
    },
    {
      key: 'in_queue',
      title: 'In Queue',
      value: Number(overviewStats?.data?.in_queue ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.in_queue ?? 0), total),
      icon: ListOrdered,
      bgColor: 'bg-teal-50',
      textColor: 'text-teal-700',
      iconColor: 'text-teal-600'
    },
    {
      key: 'in_progress',
      title: 'In Progress',
      value: Number(overviewStats?.data?.in_progress ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.in_progress ?? 0), total),
      icon: User,
      bgColor: 'bg-yellow-50',
      textColor: 'text-yellow-700',
      iconColor: 'text-yellow-600'
    },
    {
      key: 'resolved',
      title: 'Resolved',
      value: Number(overviewStats?.data?.resolved ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.resolved ?? 0), total),
      icon: CheckCircle,
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
      iconColor: 'text-green-600'
    },
    {
      key: 'closed',
      title: 'Closed',
      value: Number(overviewStats?.data?.closed ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.closed ?? 0), total),
      icon: XCircle,
      bgColor: 'bg-gray-200',
      textColor: 'text-gray-900',
      iconColor: 'text-gray-800'
    },
    {
      key: 'reopened',
      title: 'Reopened',
      value: Number(overviewStats?.data?.reopened ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.reopened ?? 0), total),
      icon: RotateCcw,
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-700',
      iconColor: 'text-purple-600'
    },
    {
      key: 'reopened_transitions',
      title: 'Reopen Cycles',
      value: Number(overviewStats?.data?.reopened_transitions ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.reopened_transitions ?? 0), total),
      icon: GitCommit,
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-700',
      iconColor: 'text-purple-600'
    }
  ];

  const chartData: ChartDataItem[] = statsCards
    .filter(stat => stat.key !== 'total')
    .map(stat => ({
      key: stat.key,
      name: stat.title,
      value: stat.value,
      color: STATUS_HEX_COLORS[stat.key] ?? STATUS_HEX_COLORS.default ?? '#9CA3AF'
    }));

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4">
        <Loader />
        <p className="text-gray-500 mt-4 text-sm font-medium animate-pulse">Verifying credentials...</p>
      </div>
    );
  }

  if (isLoaded && metadata && !isAdmin) {
    return <Unauthorized />;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <div className="text-center max-w-sm bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-red-500 font-medium text-sm mb-4">Error: {error.message}</p>
          <button onClick={() => refetch()} className="w-full px-5 py-2.5 bg-blue-600 text-white font-medium text-sm rounded-lg hover:bg-blue-700 transition-colors">
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 pb-12 font-sans antialiased">
      <div className="sticky top-0 bg-white border-b border-slate-200 z-30">
        <div className="mx-auto px-6 py-3">
          <div className="grid grid-cols-2 items-center gap-4">
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight">System Stats</h1>
            </div>
            <div className="relative justify-self-end w-full sm:w-80 md:w-[450px]">
              <DateRangeFilter
                startDate={startDate}
                endDate={endDate}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
                dateError={dateError}
                selectedQuickFilter={selectedQuickFilter}
                onQuickFilterChange={setSelectedQuickFilter}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto px-4 sm:px-6">
        {/* Scaled Responsive Grid */}
        <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-4 lg:grid-cols-8">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <StatCardSkeleton key={`skeleton-${i}`} />
            ))
          ) : (
            statsCards.map(({ key, ...stat }) => ( // <--- Extract key here
              <StatCard
                key={key}                            // <--- Explicitly assign key
                {...stat}                            // <--- Spread remaining props safely
                isHovered={activeHoverKey === key}
                isDimmed={activeHoverKey !== null && activeHoverKey !== key}
                onMouseEnter={() => {
                  if (key !== 'total' && key !== 'reopened_transitions') {
                    setActiveHoverKey(key);
                  }
                }}
                onMouseLeave={() => setActiveHoverKey(null)}
              />
            ))
          )}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {isLoading ? (
            <>
              <ChartSkeleton />
              <ChartSkeleton />
            </>
          ) : (
            <>
              {/* Bar Chart */}
              <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
                <h3 className="text-base font-semibold text-gray-800 mb-4">Tickets by Status</h3>
                <div className="w-full h-[300px] sm:h-[350px] text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 45 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                      <XAxis
                        dataKey="name"
                        tickLine={false}
                        axisLine={false}
                        interval={0}
                        angle={-35}
                        textAnchor="end"
                        height={65}
                        stroke="#6B7280"
                      />
                      <YAxis tickLine={false} axisLine={false} stroke="#6B7280" />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#FFF', borderRadius: '8px', border: '1px solid #E5E7EB' }}
                      />
                      <Bar
                        dataKey="value"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={30}
                        // Handle events natively via the Bar container component
                        onMouseEnter={(data) => {
                          if (data?.key) {
                            setActiveHoverKey(String(data.key));
                          }
                        }}
                        onMouseLeave={() => setActiveHoverKey(null)}
                        // Custom shape only dictates visual layout styling
                        shape={(props: CustomBarShapeProps) => {
                          const { x, y, width, height, payload } = props;
                          if (!payload) return null;

                          const itemKey = payload.key;
                          const itemColor = payload.color;

                          const isCurrentHovered = activeHoverKey === itemKey;
                          const isAnyHovered = activeHoverKey !== null;
                          const fillOpacity = isAnyHovered && !isCurrentHovered ? 0.4 : 1;

                          return (
                            <rect
                              x={x}
                              y={y}
                              width={width}
                              height={height}
                              fill={itemColor}
                              fillOpacity={fillOpacity}
                              rx={4}
                              ry={4}
                              style={{
                                transition: 'fill-opacity 0.2s ease',
                                cursor: 'pointer',
                                pointerEvents: 'none' // Prevents the element from blocking the parent's pointer system
                              }}
                            />
                          );
                        }}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie Chart */}
              <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
                <h3 className="text-base font-semibold text-gray-800 mb-4">Proportion of Tickets</h3>
                <div className="w-full h-[300px] sm:h-[350px] text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="42%"
                        outerRadius="75%"
                        innerRadius="48%"
                        label={false}
                      >
                        {chartData.map((entry, index) => {
                          const isCurrentHovered = activeHoverKey === entry.key;
                          const isAnyHovered = activeHoverKey !== null;
                          return (
                            <Cell
                              key={`pie-cell-${index}`}
                              fill={entry.color}
                              fillOpacity={isAnyHovered && !isCurrentHovered ? 0.4 : 1}
                              style={{ transition: 'fill-opacity 0.2s ease' }}
                              onMouseEnter={() => setActiveHoverKey(entry.key)}
                              onMouseLeave={() => setActiveHoverKey(null)}
                            />
                          );
                        })}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#FFF', borderRadius: '8px', border: '1px solid #E5E7EB' }} />
                      <Legend
                        verticalAlign="bottom"
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: '11px', paddingTop: '15px', lineHeight: '18px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;