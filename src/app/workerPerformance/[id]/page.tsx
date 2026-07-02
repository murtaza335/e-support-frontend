'use client';

import React, { useRef, useState } from 'react';
import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Clock, User, Star, AlertTriangle, CheckCircle, Target, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Area, AreaChart } from 'recharts';
import { api } from '~/trpc/react';
import { DateRangeFilter } from '~/app/_components/dateRangeFilter';
import { useRouter } from 'next/navigation';
import Loader from '~/app/_components/Loader';
import Unauthorized from '~/app/_components/unauthorized/unauthorized';
import { useUserStore } from '~/store/user-metadata-store';

interface TooltipPayloadEntry {
    color: string;
    name: string;
    value: number | string;
    dataKey: string;
    payload: Record<string, unknown>;
}

interface CustomTooltipProps {
    active?: boolean;
    payload?: TooltipPayloadEntry[];
    label?: string;
}

// Skeleton Loader Component
const SkeletonLoader = () => {
    return (
        <div className="min-h-screen bg-gray-50 p-4">
            <div className="max-w-7xl mx-auto">
                {/* Header Skeleton */}
                <div className="mb-6">
                    <div className="flex items-center justify-between">
                        <div className="flex-1">
                            <div className="h-9 w-80 bg-gray-200 rounded-md animate-pulse mb-2"></div>
                            <div className="h-8 w-96 bg-gray-200 rounded-md animate-pulse"></div>
                        </div>
                        <div className="text-right">
                            <div className="h-5 w-20 bg-gray-200 rounded-md animate-pulse mb-1"></div>
                            <div className="h-6 w-16 bg-gray-200 rounded-md animate-pulse"></div>
                        </div>
                    </div>
                </div>

                {/* Worker Info Card Skeleton */}
                <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4 mb-5">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 bg-gray-200 rounded-full animate-pulse"></div>
                            <div>
                                <div className="h-6 w-32 bg-gray-200 rounded-md animate-pulse mb-2"></div>
                                <div className="h-4 w-48 bg-gray-200 rounded-md animate-pulse"></div>
                            </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <div className="text-right">
                                <div className="h-8 w-16 bg-gray-200 rounded-md animate-pulse mb-1"></div>
                                <div className="h-4 w-12 bg-gray-200 rounded-md animate-pulse"></div>
                            </div>
                            <div className="w-20 h-8 bg-gray-200 rounded-full animate-pulse"></div>
                        </div>
                    </div>
                </div>

                {/* Key Metrics Grid Skeleton */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                            <div className="flex items-center">
                                <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse"></div>
                                <div className="ml-3 flex-1">
                                    <div className="h-7 w-16 bg-gray-200 rounded-md animate-pulse mb-2"></div>
                                    <div className="h-4 w-24 bg-gray-200 rounded-md animate-pulse"></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Charts Section Skeleton */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
                    {[1, 2].map((i) => (
                        <div key={i} className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                            <div className="h-6 w-48 bg-gray-200 rounded-md animate-pulse mb-3"></div>
                            <div className="h-[300px] bg-gray-100 rounded-md animate-pulse"></div>
                        </div>
                    ))}
                </div>

                {/* Second Charts Row Skeleton */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
                    {[1, 2].map((i) => (
                        <div key={i} className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                            <div className="h-6 w-48 bg-gray-200 rounded-md animate-pulse mb-3"></div>
                            <div className="h-[300px] bg-gray-100 rounded-md animate-pulse"></div>
                        </div>
                    ))}
                </div>

                {/* Quality Metrics Section Skeleton */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
                    {[1, 2].map((i) => (
                        <div key={i} className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                            <div className="h-6 w-48 bg-gray-200 rounded-md animate-pulse mb-3"></div>
                            <div className="h-[300px] bg-gray-100 rounded-md animate-pulse"></div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const WorkerPerformanceDashboard: React.FC = () => {

    // const { user, isLoaded, isSignedIn } = useUser();
    const metadata = useUserStore((state) => state.metadata);
    const user = metadata?.user;
    const isLoaded = useUserStore((state) => state.isLoaded);
    const isSignedIn = useUserStore((state) => state.isSignedIn());
    const isAdmin = useUserStore((state) => state.isAdmin());

    const router = useRouter();
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [dateError, setDateError] = useState('');
    const [selectedQuickFilter, setSelectedQuickFilter] = useState('');

    const params = useParams();
    const workerId = params?.id as string || '16';

    // Add this ref to track initialization
    const isInitializedRef = useRef(false);

    // Initialize date range with last 30 days
    useEffect(() => {

        if (isInitializedRef.current) return; // Skip if already initialized

        const initializeDates = () => {
            const today = new Date();
            const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
            const todayStr = today.toISOString().split('T')[0];
            const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

            setStartDate(thirtyDaysAgoStr ?? '');
            setEndDate(todayStr ?? '');
        };

        initializeDates();
        isInitializedRef.current = true; // Mark as initialized
    }, []);
    // api call for the worker performance metrics
    const { data: getWorkerPerformanceMetricsResponse, refetch, isLoading, error: queryError } =
        api.performanceMetrics.getWorkerPerformanceMetrics.useQuery(
            { workerId, startDate: startDate ?? null, endDate: endDate ?? null },
            {
                enabled: false, // Disable automatic query on mount
            }
        );


    //  extracting the data object from the response
    const workerPerformance = getWorkerPerformanceMetricsResponse?.data;

    // Trigger refetch when dates are actually set
    useEffect(() => {
        if (startDate && endDate) {
            void refetchData();
        }
    }, [startDate, endDate, refetch]);
    // initially set the date range from the worker performance data
    useEffect(() => {
        if (workerPerformance?.dateRange) {
            setStartDate(workerPerformance?.dateRange?.startDate.split('T')[0] ?? '');
            setEndDate(workerPerformance?.dateRange?.endDate.split('T')[0] ?? '');
        }
    }, [workerPerformance]);

    const refetchData = () => {
        void refetch();
    };



    // Auth checks
    // useeffect to redirect if not signed in: will run once the clerk is loaded completely
    useEffect(() => {
        if (isLoaded && !isSignedIn) {
            router.push('/')
        }
    }, [isLoaded, isSignedIn, router])

    // add the check for the user loading from clerk
    // below 4 if's are used to handle the loading state, unauthorized access, and user role verification
    // and the same is being used in all the dashboard pages
    if (!isLoaded) {
        return <div className="flex min-h-screen items-center justify-center">
            <Loader />
            <p className="text-gray-500 pl-5">Please wait, while we authorize you...</p>
        </div>;
    }
    if (!isSignedIn) {
        // Redirect handled in useEffect
        return null
    }

    if (!user) {
        // Clerk user still hydrating
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Loader />
            </div>
        )
    }

    if (!isAdmin) {
        return <Unauthorized />
    }

    if (queryError) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                    <p className="text-red-600 font-medium">{queryError?.message ?? 'Failed to fetch team comparison data'}</p>
                    <button
                        onClick={() => refetch()}
                        className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return <SkeletonLoader />
    }


    // Prepare chart data
    const statusChartData = [
        { name: 'Resolved', value: parseInt(String(workerPerformance?.statusCounts?.resolved ?? '0')), color: '#10b981' },
        { name: 'In Queue', value: parseInt(String(workerPerformance?.statusCounts?.inQueue ?? '0')), color: '#f59e0b' },
        { name: 'Active', value: parseInt(String(workerPerformance?.statusCounts?.active ?? '0')), color: '#3b82f6' }
    ].filter(item => item.value > 0);

    const priorityChartData = workerPerformance?.priorityBreakdown?.map(item => ({
        priority: item.priority.charAt(0).toUpperCase() + item.priority.slice(1),
        count: parseInt(item.count),
        avgHours: parseFloat(item.avg_hours ?? '0'),
        color: {
            'Urgent': '#ef4444',
            'High': '#f97316',
            'Medium': '#eab308',
            'Low': '#22c55e'
        }[item.priority.charAt(0).toUpperCase() + item.priority.slice(1)] ?? '#6b7280'
    }));

    const resolutionTimeData = [
        { name: 'Minimum', hours: workerPerformance?.timeMetrics.minResolutionHours },
        { name: 'Average', hours: workerPerformance?.timeMetrics.averageResolutionHours },
        { name: 'Maximum', hours: workerPerformance?.timeMetrics.maxResolutionHours }
    ];

    const qualityMetricsData = [
        { name: 'Completed Successfully', value: parseInt(String(workerPerformance?.reopenMetrics?.totalResolved ?? '0')) - parseInt(String(workerPerformance?.reopenMetrics?.reopenedCount ?? '0')) },
        { name: 'Reopened', value: parseInt(String(workerPerformance?.reopenMetrics?.reopenedCount ?? '0')) }
    ];

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'busy': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'available': return 'bg-green-100 text-green-800 border-green-200';
            case 'offline': return 'bg-gray-100 text-gray-800 border-gray-200';
            default: return 'bg-blue-100 text-blue-800 border-blue-200';
        }
    };


    const formatHours = (hours: number | string | null) => {
        if (hours === null || hours === undefined || (typeof hours === 'string' && hours.trim() === '')) {
            return 'N/A';
        }
        const numHours = typeof hours === 'string' ? parseFloat(hours) : hours;
        return `${numHours.toFixed(1)}h`;
    };


    //   tooltip for all the graphs
    const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
        if (active && payload?.length) {
            return (
                <div className="bg-white p-2.5 border border-gray-200 rounded-lg shadow-md">
                    <p className="font-medium">{label}</p>
                    {payload.map((entry, index) => (
                        <p key={index} style={{ color: entry.color }}>
                            {entry.name}: {entry.name === 'avgHours' ? formatHours(entry.value) : entry.value}
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <div className="min-h-screen bg-gray-50 p-4">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900 mb-2">Worker Performance Dashboard</h1>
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
                        {/* <div className="text-right">
                            <p className="text-sm text-gray-500">Worker ID</p>
                            <p className="text-lg font-semibold text-blue-600">{workerId}</p>
                        </div> */}
                    </div>
                </div>

                {/* Worker Info Card */}
                <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4 mb-5">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                            <div className="bg-blue-100 p-2.5 rounded-full shadow-sm">
                                <User className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-gray-900">Worker #{workerPerformance?.worker?.teamWorkerId}</h2>
                                <p className="text-gray-600">Team ID: {workerPerformance?.worker?.teamId} • Worker ID: {workerId}</p>
                            </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <div className="text-right">
                                <p className="text-2xl font-bold text-blue-600">{workerPerformance?.worker?.points}</p>
                                <p className="text-sm text-gray-500">Points</p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium shadow-sm ${getStatusColor(workerPerformance?.worker?.currentStatus ?? '')}`}>
                                {workerPerformance?.worker?.currentStatus ?? 'N/A'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                    <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                        <div className="flex items-center">
                            <CheckCircle className="h-7 w-7 text-green-600" />
                            <div className="ml-3">
                                <p className="text-2xl font-bold text-gray-900">{workerPerformance?.timeMetrics.totalCompleted}</p>
                                <p className="text-sm text-gray-600">Total Completed</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                        <div className="flex items-center">
                            <Clock className="h-7 w-7 text-blue-600" />
                            <div className="ml-3">
                                <p className="text-2xl font-bold text-gray-900">{formatHours(workerPerformance?.timeMetrics?.averageResolutionHours ?? 0)}</p>
                                <p className="text-sm text-gray-600">Avg Resolution Time</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                        <div className="flex items-center">
                            <Target className="h-7 w-7 text-purple-600" />
                            <div className="ml-3">
                                <p className="text-2xl font-bold text-gray-900">{workerPerformance?.statusCounts?.totalAssigned}</p>
                                <p className="text-sm text-gray-600">Total Assigned</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                        <div className="flex items-center">
                            <AlertTriangle className="h-7 w-7 text-orange-600" />
                            <div className="ml-3">
                                <p className="text-2xl font-bold text-gray-900">{(workerPerformance?.reopenMetrics.reopenPercentage ?? 0).toFixed(1)}%</p>
                                <p className="text-sm text-gray-600">Reopen Rate</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Charts Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
                    {/* Task Status Chart */}
                    <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Task Status Distribution</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={statusChartData}
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={80}
                                    dataKey="value"
                                    label={({ name, value }) => `${name}: ${value}`}
                                >
                                    {statusChartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Priority Breakdown Chart */}
                    <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Priority Breakdown</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={priorityChartData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="priority" />
                                <YAxis />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="count" name="Task Count" fill="#3b82f6" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
                    {/* Resolution Time Analysis */}
                    <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Resolution Time Analysis</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={resolutionTimeData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip formatter={(value) => [formatHours(value as number), 'Hours']} />
                                <Area type="monotone" dataKey="hours" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Priority vs Time Chart */}
                    <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Priority vs Average Resolution Time</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={priorityChartData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="priority" />
                                <YAxis />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="avgHours" name="avgHours" fill="#f59e0b" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Quality Metrics Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
                    {/* Task Quality Chart */}
                    <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Task Quality Overview</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={qualityMetricsData}
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={80}
                                    dataKey="value"
                                    label={({ name, value, percent }) => `${name}: ${value}${typeof percent === 'number' ? ` (${(percent * 100).toFixed(0)}%)` : ''}`}
                                >
                                    <Cell fill="#22c55e" />
                                    <Cell fill="#ef4444" />
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Ratings & Detailed Metrics */}
                    <div className="bg-white rounded-lg shadow-md border border-gray-100 p-4">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">Performance Summary</h3>
                        <div className="space-y-3">
                            {/* Performance Score Visual */}
                            <div className="text-center mb-4">
                                {parseInt(String(workerPerformance?.ratings.totalRatings ?? '0')) === 0 ? (
                                    <div className="text-gray-500">
                                        <Star className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                                        <p>No ratings available yet</p>
                                    </div>
                                ) : (
                                    <div>
                                        <div className="flex justify-center items-center mb-2">
                                            <Star className="h-6 w-6 text-yellow-400 fill-current" />
                                            <span className="text-2xl font-bold ml-2">{workerPerformance?.ratings?.averageRating ?? '0'}</span>
                                        </div>
                                        <p className="text-gray-600">{workerPerformance?.ratings?.totalRatings ?? '0'} ratings</p>
                                    </div>
                                )}
                            </div>

                            {/* Key Metrics */}
                            <div className="space-y-2">
                                <div className="flex justify-between items-center p-2.5 bg-gray-50 rounded-md shadow-sm">
                                    <span className="text-gray-600">Total Tasks</span>
                                    <span className="font-semibold">{workerPerformance?.statusCounts?.totalAssigned ?? '0'}</span>
                                </div>
                                <div className="flex justify-between items-center p-2.5 bg-green-50 rounded-md shadow-sm">
                                    <span className="text-gray-600">Completion Rate</span>
                                    <span className="font-semibold text-green-600">
                                        {((parseInt(String(workerPerformance?.statusCounts?.resolved ?? '0')) / parseInt(String(workerPerformance?.statusCounts?.totalAssigned ?? '0'))) * 100).toFixed(1)}%
                                    </span>
                                </div>
                                <div className="flex justify-between items-center p-2.5 bg-blue-50 rounded-md shadow-sm">
                                    <span className="text-gray-600">Average Resolution</span>
                                    <span className="font-semibold text-blue-600">{formatHours(workerPerformance?.timeMetrics?.averageResolutionHours ?? 0)}</span>
                                </div>
                                <div className={`flex justify-between items-center p-2.5 rounded-md shadow-sm ${workerPerformance?.reopenMetrics?.reopenPercentage ?? 0 > 50 ? 'bg-red-50' : workerPerformance?.reopenMetrics?.reopenPercentage ?? 0 > 25 ? 'bg-yellow-50' : 'bg-green-50'}`}>
                                    <span className="text-gray-600">Reopen Rate</span>
                                    <span className={`font-semibold ${workerPerformance?.reopenMetrics?.reopenPercentage ?? 0 > 50 ? 'text-red-600' : workerPerformance?.reopenMetrics?.reopenPercentage ?? 0 > 25 ? 'text-yellow-600' : 'text-green-600'}`}>
                                        {workerPerformance?.reopenMetrics?.reopenPercentage?.toFixed(1)}%
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WorkerPerformanceDashboard;