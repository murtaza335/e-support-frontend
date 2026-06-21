'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '~/trpc/react';
import Image from 'next/image';
import {
  Users,
  ChevronDown, ChevronUp, UserMinus, User, Award, Star, Check,
  TrendingUp, Target, BarChart3, Edit
} from 'lucide-react';
import type { TeamWorker } from '~/types/teams/teamWorker';
import Loader from '../_components/Loader';
import Unauthorized from '../_components/unauthorized/unauthorized';
import { useUserStore } from '~/store/user-metadata-store';
import { useToast } from '../_components/ToastProvider';
import { add } from 'date-fns';

/* ==========================================================================
   REUSABLE SUB-COMPONENTS (Inlined for simplicity)
   ========================================================================== */

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color?: string;
  className?: string;
}

const StatCard = ({
  label,
  value,
  icon,
  color = 'text-gray-900',
  className = ''
}: StatCardProps) => (
  <div className={`bg-white p-4 rounded-lg shadow-sm border border-gray-200 ${className}`}>
    <div className="flex items-center justify-between">
      <div className="min-w-0">
        <p className="text-sm text-gray-500 truncate">{label}</p>
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
      </div>
      <div className="shrink-0 ml-2">
        {icon}
      </div>
    </div>
  </div>
);

interface InfoBlockProps {
  icon: React.ElementType;
  label: string;
  value?: string | number | null;
  className?: string;
}

const InfoBlock = ({
  icon: Icon,
  label,
  value,
  className = ''
}: InfoBlockProps) => (
  value ? (
    <div className={`flex items-start gap-3 p-3 bg-white rounded-md border border-gray-200 shadow-sm ${className}`}>
      <Icon className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-medium text-gray-900 truncate mt-0.5">{value}</p>
      </div>
    </div>
  ) : null
);

const LoadingUI = () => (
  <div className="flex flex-col items-center justify-center py-12">
    <div className="relative">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-200"></div>
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent absolute top-0 left-0"></div>
    </div>
    <p className="text-gray-600 mt-4 animate-pulse text-sm">Loading team information...</p>
  </div>
);

const ErrorUI = () => (
  <div className="text-center py-12">
    <div className="p-4 bg-red-100 rounded-lg w-16 h-16 mx-auto mb-4 flex items-center justify-center">
      <Users className="w-8 h-8 text-red-500" />
    </div>
    <p className="text-gray-600 font-medium">Error loading team data</p>
    <p className="text-gray-400 text-sm mt-1">Please refresh or try again later</p>
  </div>
);

const EmptyUI = () => (
  <div className="text-center py-12 px-4">
    <div className="p-4 bg-gray-100 rounded-lg w-16 h-16 mx-auto mb-4 flex items-center justify-center">
      <Users className="w-8 h-8 text-gray-400" />
    </div>
    <p className="text-gray-500 font-medium">No team assignment discovered</p>
    <p className="text-gray-400 text-sm mt-1 max-w-sm mx-auto">
      You are currently not registered under an active Team. If you believe this is an error, please contact your administrator.
    </p>
  </div>
);

/* ==========================================================================
   MAIN PAGE COMPONENT
   ========================================================================== */

export default function MyTeamPage() {
  const router = useRouter();
  const metadata = useUserStore((state) => state.metadata);
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isSignedIn = useUserStore((state) => state.isSignedIn());
  const user = metadata?.user;
  const utils = api.useUtils();
  const { addToast } = useToast();

  const userRole = user?.role ?? 'user';

  const [expandedMember, setExpandedMember] = useState<number | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [workers, setWorkers] = useState<TeamWorker[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  // Check if user has at least 1 team in their assigned metadata array
  const hasTeams = user?.teams && user.teams.length > 0;

  // Get the team id from the cookie selected_team_id
  const selectedTeamId = typeof document !== 'undefined'
    ? document.cookie.split('; ').find(row => row.startsWith('selected_team_id='))?.split('=')[1]
    : undefined;

  // 1. Gated API: Only call if user metadata is fully authorized and they have teams assigned
  const { data: getTeamWorkersResponse, isLoading, isError } = api.teams.myTeam.useQuery(
    { teamId: selectedTeamId },
    {
      enabled: isLoaded && isSignedIn && !!hasTeams,
    }
  );

  const currentTeamIdFromApiResponse = getTeamWorkersResponse?.data?.team?.id;

  // const addWorkerToTeamMutation = api.teams.addWorkerToTeam.useMutation({
  //   onSuccess: () => {
  //     utils.teams.myTeam.invalidate();
  //   }
  // });

  const removeWorkerFromTeamMutation = api.teams.removeWorkerFromTeam.useMutation({
    onSuccess: async () => {
      await utils.teams.myTeam.invalidate();
      addToast("Worker removed from team successfully.", "success");
    },
    onError: (error) => {
      // here add the toast
      addToast("Error Removing worker from team.", "error");
    },
  });



  // Convert cookie string to number for explicit array matching
  const cookieTeamIdNumber = selectedTeamId ? parseInt(selectedTeamId, 10) : undefined;

  // Locate matching team metadata name inside the current user's assigned teams array
  const userAssignedTeamName = user?.teams?.find(t => t.id === cookieTeamIdNumber)?.name;

  // Fallback priority sequence for UI consistency
  const MyTeam = userAssignedTeamName
    || (getTeamWorkersResponse?.data?.team && 'name' in getTeamWorkersResponse.data.team ? getTeamWorkersResponse.data.team.name : undefined)
    || "No Team Assigned";

  const { data: userInfo, isLoading: isUserInfoLoading } = api.users.getUserInfo.useQuery(
    { id: selectedUserId ?? '' },
    {
      enabled: !!selectedUserId && isLoaded && isSignedIn && !!hasTeams,
    }
  );

  useEffect(() => {
    if (getTeamWorkersResponse?.data?.workers) {
      setWorkers(getTeamWorkersResponse.data.workers.filter((w): w is TeamWorker => w !== undefined));
    } else {
      setWorkers([]);
    }
  }, [getTeamWorkersResponse]);

  const toggleMemberExpansion = (memberId: number, userId: string) => {
    const isExpanding = expandedMember !== memberId;
    setExpandedMember(isExpanding ? memberId : null);
    setSelectedUserId(isExpanding ? userId : null);
  };

  const getStatusColor = (status: string) => {
    if (status === 'active') return 'bg-green-100 text-green-800 border-green-200';
    if (status === 'busy') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-red-100 text-red-800 border-red-200';
  };

  const getRoleColor = (role: string) => {
    const colors = {
      admin: 'bg-purple-100 text-purple-800 border-purple-200',
      manager: 'bg-blue-100 text-blue-800 border-blue-200',
      employee: 'bg-gray-100 text-gray-800 border-gray-200',
      worker: 'bg-orange-100 text-orange-800 border-orange-200'
    };
    return colors[role as keyof typeof colors] ?? colors.employee;
  };

  const getPerformanceLevel = (points: number) => {
    if (points >= 100) return {
      level: 'Exceptional', color: 'text-amber-700', bgColor: 'bg-amber-50', borderColor: 'border-amber-200',
      barColor: 'bg-gradient-to-r from-amber-500 to-amber-600', icon: TrendingUp, description: 'Outstanding Performance'
    };
    if (points >= 75) return {
      level: 'Excellent', color: 'text-emerald-700', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-200',
      barColor: 'bg-gradient-to-r from-emerald-500 to-emerald-600', icon: Target, description: 'Above Average Performance'
    };
    if (points >= 50) return {
      level: 'Good', color: 'text-blue-700', bgColor: 'bg-blue-50', borderColor: 'border-blue-200',
      barColor: 'bg-gradient-to-r from-blue-500 to-blue-600', icon: BarChart3, description: 'Meeting Expectations'
    };
    if (points >= 25) return {
      level: 'Developing', color: 'text-slate-700', bgColor: 'bg-slate-50', borderColor: 'border-slate-200',
      barColor: 'bg-gradient-to-r from-slate-500 to-slate-600', icon: Award, description: 'Growing Performance'
    };
    return {
      level: 'Starting', color: 'text-gray-700', bgColor: 'bg-gray-50', borderColor: 'border-gray-200',
      barColor: 'bg-gradient-to-r from-gray-400 to-gray-500', icon: User, description: 'Beginning Journey'
    };
  };

  const getCompactPointsDisplay = (points: number) => {
    const performance = getPerformanceLevel(points);
    return {
      className: `px-3 py-1.5 text-sm font-semibold rounded-lg ${performance.bgColor} ${performance.color} ${performance.borderColor} border shadow-sm`,
      content: `${points} Points`
    };
  };

  const getInitials = (firstName: string, lastName: string) => {
    const firstInitial = firstName?.[0] ?? '';
    const lastInitial = lastName?.[0] ?? '';
    return (firstInitial + lastInitial).toUpperCase();
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const formatLastUpdated = (date: Date) => {
    const now = new Date();
    const updated = new Date(date);
    const diffInHours = Math.floor((now.getTime() - updated.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return formatDate(updated);
  };

  // Helper handler execution block
  const handleRemoveWorker = async (workerId: string) => {
    const confirmed = window.confirm("Are you sure you want to remove this member from the team?");
    if (!confirmed) return;
    await removeWorkerFromTeamMutation.mutateAsync({ workerId, teamId: currentTeamIdFromApiResponse! });

  };


  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/');
    }
  }, [isLoaded, isSignedIn, router]);

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
        <p className="text-gray-500 pl-5">Please wait, while we authorize you...</p>
      </div>
    );
  }

  if (!isSignedIn) return null;

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (user?.role !== 'manager' && user?.role !== 'worker') {
    return <Unauthorized />;
  }

  // 2. Team Structural Evaluation UI Gate
  if (!hasTeams) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 text-center">
        <div className="max-w-md rounded-lg bg-white p-6 shadow-md">
          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">No Teams Assigned</h2>
          <p className="text-gray-600">You do not have any operational teams assigned to your account yet. Please contact administration.</p>
        </div>
      </div>
    );
  }

  // Calculate statistics safely
  const roleStats = {
    total: workers.length,
    active: workers.filter(w => w.status === 'active').length
  };

  const pointsStats = workers.reduce((acc, worker) => {
    const points = worker.Points ?? 0;
    acc.totalPoints += points;
    acc.averagePoints = workers.length > 0 ? Math.round(acc.totalPoints / workers.length) : 0;
    acc.highestPoints = Math.max(acc.highestPoints, points);
    return acc;
  }, { totalPoints: 0, averagePoints: 0, highestPoints: 0 });

  // Extract managers array safely
  const managersArray = getTeamWorkersResponse?.data?.managers ?? [];
  const hasManagers = managersArray.length > 0;
  const teamManagersList = hasManagers ? managersArray.map(m => m?.name).join(', ') : '';

  return (
    <div className="min-h-screen bg-slate-50/50 pb-16">
      <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">

        {/* ==================== DASHBOARD HEADER ==================== */}
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200/60 pb-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
              <Users className="h-5 w-5 text-slate-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">My Team</h1>
              <p className="text-sm font-medium text-slate-500 mt-0.5">{MyTeam}</p>
            </div>
          </div>
          {/* {userRole === 'manager' && (
            <p className="text-xs font-medium text-slate-400 self-end sm:self-center bg-slate-100 px-3 py-1.5 rounded-md border border-slate-200/50">
              Manager Control Environment
            </p>
          )} */}
        </div>

        {/* ==================== ANALYTICS SUMMARY CARDS ==================== */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Total Members"
            value={roleStats.total}
            icon={<Users className="h-5 w-5 text-blue-600" />}
            className="bg-white border border-slate-200 shadow-sm rounded-xl"
          />
          {userRole === 'manager' && (
            <>
              {/* <StatCard
                label="Active Duty"
                value={roleStats.active}
                icon={<UserCheck className="h-5 w-5 text-emerald-600" />}
                color="text-emerald-700"
                className="bg-white border border-slate-200 shadow-sm rounded-xl"
              /> */}
              {/* <StatCard
                label="Accumulated Pool"
                value={pointsStats.totalPoints}
                icon={<Award className="h-5 w-5 text-amber-600" />}
                color="text-amber-700"
                className="bg-white border border-slate-200 shadow-sm rounded-xl"
              />
              <StatCard
                label="Mean Multiplier"
                value={pointsStats.averagePoints}
                icon={<Star className="h-5 w-5 text-indigo-600" />}
                color="text-indigo-700"
                className="bg-white border border-slate-200 shadow-sm rounded-xl"
              /> */}
            </>
          )}
        </div>

        {/* ==================== MAIN WORKSPACE CARD ==================== */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* Workspace Card Header */}
          <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Left Side: Title and Edit Button Alignment Group */}
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold text-slate-900">Team Members</h2>

              {userRole === 'manager' && (
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${isEditing
                      ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                      : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                    }`}
                >
                  {isEditing ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Done</span>
                    </>
                  ) : (
                    <>
                      <Edit className="h-4 w-4" />
                      <span>Edit</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Right Side: Leadership Context Ribbon */}
            {hasManagers && (
              <div className="flex flex-col gap-0.5 rounded-md border border-slate-200 bg-white p-2.5 text-xs text-slate-600 min-w-[160px]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {managersArray.length > 1 ? 'Co-Management Pool' : 'Lead Overseer'}
                </span>
                <div className="flex flex-col font-medium text-slate-700">
                  {managersArray.map((manager, index) => (
                    <span key={index} className="truncate">
                      {manager?.name} {manager?.id === user?.id && <span className="text-slate-400 font-normal text-[10px]">(You)</span>}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dynamic List Render Matrix */}

          <div className="p-6">
            {isLoading ? (
              <LoadingUI />
            ) : isError ? (
              <ErrorUI />
            ) : workers.length === 0 ? (
              <EmptyUI />
            ) : (


              <div className="space-y-3">

                {userRole === 'manager' && isEditing && (
                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="w-full flex items-center justify-center gap-3 p-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/30 transition-all group duration-200"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-slate-200 group-hover:border-blue-200 shadow-xs transition-colors">
                      <span className="text-xl font-semibold text-slate-400 group-hover:text-blue-500">+</span>
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold text-slate-600 group-hover:text-blue-600">Add Team Member</p>
                      {/* <p className="text-xs text-slate-400 mt-0.5">Assign an available worker to this operational team environment</p> */}
                    </div>
                  </button>
                )}

                {workers.map(member => {
                  const points = member.Points ?? 0;
                  const performance = getPerformanceLevel(points);
                  const compactDisplay = getCompactPointsDisplay(points);
                  const isExpanded = expandedMember === member.workerId;

                  return (
                    <div
                      key={member.workerId}
                      className={`group rounded-xl border transition-all duration-200 ${isExpanded
                        ? 'border-slate-300 bg-slate-50/40 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 hover:shadow-sm bg-white'
                        }`}
                    >
                      {/* Member Summary Row Block */}
                      <div
                        onClick={() => {
                          // Prevent expanding/collapsing nodes if the manager is trying to edit/delete
                          if (userRole === 'manager' && !isEditing) {
                            toggleMemberExpansion(member.workerId, member.workerUserId);
                          }
                        }}
                        className={`flex items-center justify-between gap-4 p-4 ${userRole === 'manager' && !isEditing ? 'cursor-pointer select-none' : ''
                          }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          {/* Avatar Wrapper Panel */}
                          <div className="relative shrink-0">
                            {userInfo?.data?.picUrl && isExpanded ? (
                              <Image
                                src={userInfo.data.picUrl}
                                alt={member.workerName}
                                width={44}
                                height={44}
                                className="h-11 w-11 rounded-xl object-cover ring-1 ring-slate-200"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            ) : (
                              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200/60">
                                <span className="text-xs font-semibold text-slate-600">
                                  {getInitials(member.workerName.split(' ')[0] ?? '', member.workerName.split(' ')[1] ?? '')}
                                </span>
                              </div>
                            )}
                            <div className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${member.status === 'active' ? 'bg-emerald-500' : member.status === 'busy' ? 'bg-amber-500' : 'bg-rose-500'
                              }`} />
                          </div>

                          {/* Text and Status Segment */}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <h3 className="text-sm font-semibold text-slate-900 truncate">{member.workerName}</h3>
                              <span className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium rounded border tracking-wider uppercase ${getStatusColor(member.status)}`}>
                                {member.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">ID: #{member.workerId}</p>
                          </div>
                        </div>

                        {/* Right Hand Control Panel */}
                        <div className="flex items-center gap-3 shrink-0">

                          {/* CONDITIONAL ACTION GROUP FOR REMOVAL OPERATION */}
                          {userRole === 'manager' && isEditing ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation(); // Stop row clicks triggering unintended selection
                                handleRemoveWorker(String(member.workerId));
                              }}
                              // disabled={removeWorkerMutation.isPending}
                              className="flex items-center justify-center h-8 w-8 rounded-md bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 hover:text-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              title="Remove from Team"
                            >
                              <UserMinus className="h-4 w-4" />
                            </button>
                          ) : (
                            // Default View (Show points pill when not editing)
                            (!isExpanded || userRole !== 'manager') && (
                              <div className={`${compactDisplay.className} text-xs font-medium px-2.5 py-1`}>
                                {compactDisplay.content}
                              </div>
                            )
                          )}

                          {userRole === 'manager' && !isEditing && (
                            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white shadow-2xs group-hover:bg-slate-50 transition-colors">
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4 text-slate-500" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-slate-500" />
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* ==================== REFINE DETAILS VIEW ==================== */}
                      {isExpanded && userRole === 'manager' && !isEditing && (
                        <div className="border-t border-slate-200 bg-white p-5 rounded-b-xl">
                          {isUserInfoLoading ? (
                            <div className="flex items-center gap-3 py-4 text-xs font-medium text-slate-400 italic">
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-b-indigo-600"></div>
                              Loading Information...
                            </div>
                          ) : userInfo?.data ? (
                            <div className="grid gap-6 lg:grid-cols-12 items-start">

                              {/* Performance Graphics Segment */}
                              <div className="lg:col-span-5 space-y-5">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                  <div className="flex items-center gap-2">
                                    <performance.icon className={`h-4 w-4 ${performance.color}`} />
                                    <div>
                                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Target Analytics</h4>
                                      <p className="text-sm text-slate-500 italic mt-0.5">{performance.description}</p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <span className="text-2xl font-black tracking-tight text-slate-900">{points}</span>
                                    <span className="text-xs font-bold uppercase text-slate-400 block -mt-0.5">Points</span>
                                  </div>
                                </div>

                                <div className="space-y-3">
                                  <div className="flex items-center justify-between text-sm">
                                    <span className={`font-semibold ${performance.color}`}>
                                      {performance.level} Rating
                                    </span>
                                    <span className="font-semibold text-slate-600">
                                      {Math.round((points / 100) * 100)}% Cap
                                    </span>
                                  </div>

                                  <div className="space-y-1.5">
                                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                      <div
                                        className={`h-full transition-all duration-500 ease-out ${performance.barColor}`}
                                        style={{ width: `${Math.min((points / 100) * 100, 100)}%` }}
                                      ></div>
                                    </div>
                                    <div className="flex justify-between text-xs text-slate-400 font-medium">
                                      <span>Base Threshold</span>
                                      <span>Progress Limit (100 Max)</span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* FLAT CORE METADATA GRID PANEL */}
                              <div className="lg:col-span-7 space-y-4">
                                <div className="divide-y divide-slate-100 border-b border-slate-100 pb-2">
                                  <div className="flex py-3 text-sm">
                                    <span className="w-1/3 font-medium text-slate-400">Full Name</span>
                                    <span className="w-2/3 font-semibold text-slate-800">{userInfo.data.firstName} {userInfo.data.lastName}</span>
                                  </div>

                                  <div className="flex py-3 text-sm">
                                    <span className="w-1/3 font-medium text-slate-400">Email Address</span>
                                    <span className="w-2/3 font-medium text-slate-700 truncate">{userInfo.data.email}</span>
                                  </div>

                                  <div className="flex py-3 text-sm">
                                    <span className="w-1/3 font-medium text-slate-400">Contact</span>
                                    <span className="w-2/3 font-medium text-slate-700">{userInfo.data.phone ?? 'Unspecified'}</span>
                                  </div>

                                  <div className="flex py-3 text-sm">
                                    <span className="w-1/3 font-medium text-slate-400">Onboarding</span>
                                    <span className="w-2/3 font-medium text-slate-700">{formatDate(new Date(userInfo.data.createdAt))}</span>
                                  </div>

                                  <div className="flex py-3 text-sm">
                                    <span className="w-1/3 font-medium text-slate-400">Last Updated</span>
                                    <span className="w-2/3 font-medium text-slate-700">{formatLastUpdated(new Date(userInfo.data.updatedAt))}</span>
                                  </div>

                                  <div className="flex py-3 text-sm">
                                    <span className="w-1/3 font-medium text-slate-400">Performance</span>
                                    <span className={`w-2/3 font-semibold ${performance.color}`}>{performance.level}</span>
                                  </div>
                                </div>
                              </div>

                            </div>
                          ) : (
                            <p className="p-2 text-xs font-medium text-slate-400 italic">
                              No secondary extended operational records assigned to this entity index.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

              </div>
            )}
          </div>


        </div>
      </div>
    </div>
  );
}