'use client';

import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { FileText, CheckCircle, XCircle, RotateCcw, User, Clock, type LucideIcon } from 'lucide-react';
import { api } from '~/trpc/react';
import Loader from '~/app/_components/Loader';
import Unauthorized from '~/app/_components/unauthorized/unauthorized';
import { useUserStore } from '~/store/user-metadata-store';
import { DateRangeFilter } from '~/app/_components/dateRangeFilter';
import StatusHeader from '~/app/_components/statusHeader';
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
}

// Components
const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  percentage,
  icon: Icon,
  bgColor,
  textColor,
  iconColor
}) => (
  <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-600 mb-1">{title}</p>
        <p className={`text-3xl font-bold ${textColor}`}>{value.toLocaleString()}</p>
        {percentage !== undefined && (
          <p className="text-sm text-gray-500 mt-1">{percentage}%</p>
        )}
      </div>
      <div className={`p-3 rounded-lg ${bgColor}`}>
        <Icon className={`w-6 h-6 ${iconColor}`} />
      </div>
    </div>
  </div>
);

const COLORS = ['#3B82F6', '#10B981', '#F43F5E', '#F59E0B', '#6366F1', '#FB923C'];


// loader components for this page
const StatCardSkeleton: React.FC = () => (
  <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-200 animate-pulse">
    <div className="flex items-center justify-between">
      <div className="flex-1">
        <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
        <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
        <div className="h-3 bg-gray-200 rounded w-12"></div>
      </div>
      <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
    </div>
  </div>
);

const ChartSkeleton: React.FC = () => (
  <div className="bg-white p-6 rounded shadow-sm border border-gray-200 animate-pulse">
    <div className="h-6 bg-gray-200 rounded w-40 mb-4"></div>
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-12 bg-gray-200 rounded"></div>
      ))}
    </div>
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

// main admin dashboard component
const AdminDashboard: React.FC = () => {


  //   this verifies if the user has the right permissions to access this page
  // const { user, isLoaded, isSignedIn } = useUser();
  const metadata = useUserStore((state) => state.metadata);
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isAdmin = useUserStore((state) => state.isAdmin());

  const user = metadata?.user;
  console.log("user metadata in admin dashboard: ", user);

  const router = useRouter();
  // state for date range filter
  const [startDate, setStartDate] = useState(() => getDefaultDateRange().startDate);
  const [endDate, setEndDate] = useState(() => getDefaultDateRange().endDate);
  const [dateError, setDateError] = useState<string | null>(null);
  const [selectedQuickFilter, setSelectedQuickFilter] = useState<string>('30days');

  // Initialize date range with last 30 days
  useEffect(() => {
    const initializeDates = () => {
      const today = new Date();
      const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
      const todayStr = today.toISOString().split('T')[0];
      const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

      setStartDate(thirtyDaysAgoStr ?? '');
      setEndDate(todayStr ?? '');
    };

    initializeDates();
  }, []);

  useEffect(() => {
    if (isLoaded && !metadata) {
      router.push('/signin');
    }
  }, [isLoaded, metadata]);

  // api for the overall stats : this api is feching all the data to display on the admin dashboard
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
      title: 'Total Tickets',
      value: total,
      icon: FileText,
      bgColor: 'bg-blue-100',
      textColor: 'text-blue-600',
      iconColor: 'text-blue-600'
    },
    {
      title: 'Resolved',
      value: Number(overviewStats?.data?.resolved ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.resolved ?? 0), total),
      icon: CheckCircle,
      bgColor: 'bg-green-100',
      textColor: 'text-green-600',
      iconColor: 'text-green-600'
    },
    {
      title: 'Closed',
      value: Number(overviewStats?.data?.closed ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.closed ?? 0), total),
      icon: XCircle,
      bgColor: 'bg-green-100',
      textColor: 'text-green-600',
      iconColor: 'text-green-600'
    },
    {
      title: 'Reopened',
      value: Number(overviewStats?.data?.reopened ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.reopened ?? 0), total),
      icon: RotateCcw,
      bgColor: 'bg-yellow-100',
      textColor: 'text-yellow-600',
      iconColor: 'text-yellow-600'
    },
    {
      title: 'Assigned',
      value: Number(overviewStats?.data?.in_progress ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.in_progress ?? 0), total),
      icon: User,
      bgColor: 'bg-blue-100',
      textColor: 'text-blue-600',
      iconColor: 'text-blue-600'
    },
    {
      title: 'Waiting',
      value: Number(overviewStats?.data?.waiting_assignment ?? 0),
      percentage: calculatePercentage(Number(overviewStats?.data?.waiting_assignment ?? 0), total),
      icon: Clock,
      bgColor: 'bg-orange-100',
      textColor: 'text-orange-600',
      iconColor: 'text-orange-600'
    }
  ];

  // Prepare chart data
  const chartData = statsCards
    .filter(stat => stat.title !== 'Total Tickets')
    .map(stat => ({
      name: stat.title,
      value: stat.value
    }));



  // 1. Still hydrating — show spinner
  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
        <p className="text-gray-500 pl-5">Please wait, while we authorize you...</p>
      </div>
    );
  }

  // 3. Loaded, has user, wrong role
  if (isLoaded && metadata && !isAdmin) {
    return <Unauthorized />;
  }

  // 4. Error fetching page data
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 font-semibold">Error: {error.message}</p>
          <button onClick={() => refetch()} className="mt-2 px-4 py-2 bg-blue-600 text-white rounded">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (

    <div className="min-h-screen bg-gray-50">
      {/* header */}
      <StatusHeader
        heading="Admin Dashboard"
        pageInfo="View overall ticket statistics, performance metrics, and system health"
        isSticky={true}
      />

      <div className='px-4'>
        <div className="flex items-center space-x-4 py-4">
          {/* reusable date component added*/}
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

        {/* Stats cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mb-8">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => <StatCardSkeleton key={i} />)
          ) : (
            statsCards.map((stat, i) => (
              <StatCard key={i} {...stat} />
            ))
          )}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 py-4">
          {isLoading ? (
            <>
              <ChartSkeleton />
              <ChartSkeleton />
            </>
          ) : (
            <>
              {/* Bar Chart */}
              <div className="bg-white p-6 rounded shadow-sm border border-gray-200">
                <h3 className="text-lg font-medium mb-4">Tickets by Status</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3B82F6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Pie Chart */}
              <div className="bg-white p-6 rounded shadow-sm border border-gray-200">
                <h3 className="text-lg font-medium mb-4">Proportion of Tickets</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label
                    >
                      {chartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>

      </div>


    </div>
  );
};

export default AdminDashboard;
