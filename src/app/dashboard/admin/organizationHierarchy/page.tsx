'use client';

import React, { useState, useEffect } from 'react';
import {
  Users, User, Crown, Search,
  ChevronDown, ChevronRight, Mail, Phone, Calendar, Clock,
  Edit, BarChart2, Shield, Settings2, X, FolderTree, CheckCircle2, AlertCircle
} from 'lucide-react';
import { api } from '~/trpc/react';
import Image from 'next/image';
import { PrivilegesModal } from './PrivilegesModal';
import { AddMemberModal } from './AddMemeberModal';
import { AddManagerModal } from './addManagerModal';
import type { Team } from '~/types/responseTypes/adminDashResponses/adminDashResponses';
import type { Manager } from '~/types/responseTypes/adminDashResponses/adminDashResponses';
import type { Member } from '~/types/responseTypes/adminDashResponses/adminDashResponses';
import Unauthorized from '~/app/_components/unauthorized/unauthorized';
import Loader from '~/app/_components/Loader';
import { useRouter } from 'next/navigation';
import { useUserStore } from '~/store/user-metadata-store';
import { useToast } from '~/app/_components/ToastProvider';
import { TeamFormModal } from './createTeamModal';

export interface AvailableManager {
  id: number;
  name: string;
  email: string;
  picUrl: string;
}

interface IssueOption {
  id: string;
  name: string;
}

interface Subcategory {
  id: string;
  name: string;
  issues: IssueOption[];
}

// Global scope configuration structure
const GLOBAL_SCOPES_MATRIX: Subcategory[] = [
  {
    id: "sub-1",
    name: "Hardware/Peripherals",
    issues: [
      { id: "iss-1", name: "Printer Installation & Driver Errors" },
      { id: "iss-2", name: "Broken Screen / Monitor Replacement" },
      { id: "iss-3", name: "Keyboard & Mouse Malfunctions" },
    ]
  },
  {
    id: "sub-2",
    name: "Software & OS",
    issues: [
      { id: "iss-4", name: "Operating System Crash / Blue Screen" },
      { id: "iss-5", name: "License Activation Issues" },
      { id: "iss-6", name: "Antivirus & Security Firewall Block" },
    ]
  },
  {
    id: "sub-3",
    name: "Network & Fibre Connectivity",
    issues: [
      { id: "iss-7", name: "Campus Wi-Fi Dropout" },
      { id: "iss-8", name: "Fibre Link Physical Damage" },
      { id: "iss-9", name: "Static IP Configuration Request" },
    ]
  }
];

type FilterStatus = 'all' | 'active' | 'inactive';
type ModalType = 'addTeam' | 'editManager' | 'privileges' | 'addMember' | 'addManager' | 'editManagerDetails' | 'createTeam' | 'editTeam' | null;

const Avatar: React.FC<{ name: string; picUrl?: string | null; size?: 'sm' | 'md' | 'lg'; colorClass?: string }> = ({
  name,
  picUrl,
  size = 'md',
  colorClass = 'avatar-blue',
}) => {
  const sizeMap = { sm: 32, md: 40, lg: 48 };
  const px = sizeMap[size];
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className={`avatar ${colorClass}`}
      style={{ width: px, height: px, minWidth: px, fontSize: px * 0.36 }}
    >
      {picUrl ? (
        <Image src={picUrl} alt={name} width={px} height={px} className="avatar-img" />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
};

const TeamManagementDashboard: React.FC = () => {
  const router = useRouter();
  const utils = api.useUtils();
  const { addToast } = useToast();
  const metadata = useUserStore((state) => state.metadata);
  const user = metadata?.user;
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isSignedIn = useUserStore((state) => state.isSignedIn());
  const isAdmin = useUserStore((state) => state.isAdmin());

  const [expandedTeams, setExpandedTeams] = useState<Set<number>>(new Set([]));
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [selectedManager, setSelectedManager] = useState<Manager | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [editingManagersTeamId, setEditingManagersTeamId] = useState<number | null>(null);

  // --- Side Drawer States ---
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [scopedTeam, setScopedTeam] = useState<Team | null>(null);
  const [selectedIssueIds, setSelectedIssueIds] = useState<Set<string>>(new Set());
  const [selectedSubcategoryIds, setSelectedSubcategoryIds] = useState<Set<string>>(new Set());
  const [isSavingScopes, setIsSavingScopes] = useState<boolean>(false);

  const { data: getTeamHierarchyResponse, isLoading } = api.teams.getTeamHierarchy.useQuery();
  const teamsData: Team[] = getTeamHierarchyResponse?.data?.teams ?? [];
  const managers: Manager[] = teamsData.flatMap(team => team.managers ?? []);
  
  const removeManagerFromTeamMutation = api.teams.removeManagerFromTeam.useMutation({
    onSuccess: async () => {
      await utils.teams.getTeamHierarchy.invalidate();
      addToast('Manager removed successfully.', 'success');
      setEditingManagersTeamId(null);
    },
    onError: (error) => {
      addToast('Failed to remove manager. Please try again.', 'error');
    }
  });

  const upsertCategory = api.teams.upsertCategory.useMutation({
    onSuccess: async () => {
      const message = activeModal === 'editTeam' ? 'Team Updated Successfully.' : 'Team Created Successfully.';
      await utils.teams.getTeamHierarchy.invalidate();
      addToast(message, 'success');
      setActiveModal(null);
      setSelectedTeam(null);
    },
    onError: () => {
      addToast('An error occurred.', 'error');
    }
  });

  useEffect(() => {
    if (isLoaded && !isSignedIn) router.push('/');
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
  if (!metadata) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader />
      </div>
    );
  }
  if (isAdmin === false) return <Unauthorized />;

  const toggleTeamExpansion = (teamId: number): void => {
    const next = new Set(expandedTeams);
    next.has(teamId) ? next.delete(teamId) : next.add(teamId);
    setExpandedTeams(next);
  };

  const getStatusBadge = (status: 'active' | 'busy') => {
    return status === 'active'
      ? { label: 'Active', cls: 'badge badge-active' }
      : { label: 'Busy', cls: 'badge badge-busy' };
  };

  const closeModal = (): void => {
    setActiveModal(null);
    setSelectedTeam(null);
    setSelectedManager(null);
  };

  const openModal = (modalType: ModalType, team?: Team, manager?: Manager | null): void => {
    setActiveModal(modalType);
    if (team) setSelectedTeam(team);
    if (manager) setSelectedManager(manager);
  };

  // --- Side Drawer Scopes Handlers ---
  const openScopeDrawer = (team: Team) => {
    setScopedTeam(team);
    // In a full implementation, load from team context data if available (e.g., team.assignedIssueIds)
    const mockAssignedIssues = new Set<string>(['iss-1', 'iss-4']);
    const mockAssignedSubs = new Set<string>(['sub-1', 'sub-2']);
    setSelectedIssueIds(mockAssignedIssues);
    setSelectedSubcategoryIds(mockAssignedSubs);
    setIsDrawerOpen(true);
  };

  const closeScopeDrawer = () => {
    setIsDrawerOpen(false);
    setScopedTeam(null);
  };

  const handleToggleIssue = (issueId: string, subcategoryId: string) => {
    const newIssues = new Set(selectedIssueIds);
    if (newIssues.has(issueId)) {
      newIssues.delete(issueId);
    } else {
      newIssues.add(issueId);
    }
    setSelectedIssueIds(newIssues);

    const parentSub = GLOBAL_SCOPES_MATRIX.find(s => s.id === subcategoryId);
    if (parentSub) {
      const hasAnyIssueChecked = parentSub.issues.some(iss => newIssues.has(iss.id));
      const newSubs = new Set(selectedSubcategoryIds);
      if (hasAnyIssueChecked) {
        newSubs.add(subcategoryId);
      } else {
        newSubs.delete(subcategoryId);
      }
      setSelectedSubcategoryIds(newSubs);
    }
  };

  const handleToggleSubcategory = (subcategoryId: string) => {
    const newSubs = new Set(selectedSubcategoryIds);
    const newIssues = new Set(selectedIssueIds);
    const subcategory = GLOBAL_SCOPES_MATRIX.find(s => s.id === subcategoryId);

    if (!subcategory) return;

    if (newSubs.has(subcategoryId)) {
      newSubs.delete(subcategoryId);
      subcategory.issues.forEach(iss => newIssues.delete(iss.id));
    } else {
      newSubs.add(subcategoryId);
      subcategory.issues.forEach(iss => newIssues.add(iss.id));
    }

    setSelectedSubcategoryIds(newSubs);
    setSelectedIssueIds(newIssues);
  };

  const handleSaveScopes = async () => {
    if (!scopedTeam) return;
    setIsSavingScopes(true);
    try {
      // Logic placeholder for your save rules mutation dispatch
      console.log('Saving scopes configuration payload:', {
        teamId: scopedTeam.id,
        subcategories: Array.from(selectedSubcategoryIds),
        issues: Array.from(selectedIssueIds)
      });
      await new Promise((resolve) => setTimeout(resolve, 700));
      addToast('Team configurations saved successfully.', 'success');
      closeScopeDrawer();
    } catch (err) {
      addToast('Failed to save team configurations.', 'error');
    } finally {
      setIsSavingScopes(false);
    }
  };

  const filteredTeams: Team[] = teamsData.filter((team: Team) => {
    const q = searchTerm.toLowerCase();
    return (
      team.name.toLowerCase().includes(q) ||
      team?.managers?.some((m) => m.name.toLowerCase().includes(q))
    );
  });

  const handleRemoveManager = (teamId: number, managerId: string) => () => {
    if (confirm('Are you sure you want to remove this manager from the team?')) {
      removeManagerFromTeamMutation.mutate({ teamId, managerId });
    }
  };

  const handleUpsertTeam = (name: string, id?: number, description?: string) => {
    upsertCategory.mutate({ name, id, description });
  };

  const totalMembers: number = teamsData.reduce((acc, t) => acc + t.members.length, 0);
  const totalManagers: number = teamsData.reduce(
    (acc, t) => acc + (t.managers?.length ?? 0),
    0
  );

  return (
    <>
      <div className="min-h-screen bg-[#f4f5f7] px-4 sm:px-6 md:px-8 pt-6 pb-12 font-sans antialiased text-[#172b4d]">

        {/* Dashboard Topbar Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-[22px] font-bold text-[#172b4d] tracking-tight m-0">
              Teams Management
            </h1>
            <p className="text-xs sm:text-[13px] text-[#5e6c84] m-0 mt-0.5">
              View teams, managers, and member access across your organization
            </p>
          </div>

          <button
            onClick={() => { setSelectedTeam(null); setActiveModal("createTeam"); }}
            className="w-full sm:w-auto text-center px-4 py-2 bg-[#0052cc] hover:bg-[#0747a6] text-white text-[14px] font-medium rounded transition-colors duration-150 shadow-sm flex-shrink-0"
          >
            Create Team
          </button>
        </div>

        {/* Global Context Search Filter */}
        <div className="bg-white border border-slate-200 rounded px-3.5 py-2.5 mb-5 flex items-center gap-3 shadow-sm focus-within:border-[#0052cc] focus-within:ring-1 focus-within:ring-[#0052cc] transition-all">
          <Search className="text-slate-400 w-4 h-4 flex-shrink-0" />
          <input
            type="text"
            className="border-none outline-none text-sm text-[#172b4d] flex-1 bg-transparent placeholder-slate-400"
            placeholder="Search teams or managers…"
            value={searchTerm}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Primary Teams Feed */}
        <div className="space-y-3">
          {filteredTeams.map((team: Team) => {
            const isExpanded = expandedTeams.has(team.id);
            const managers: Manager[] = team.managers ?? [];
            const memberCount = team.members.length;
            const isEditingManagers = editingManagersTeamId === team.id;

            return (
              <div
                key={team.id}
                className={`bg-white border rounded transition-all duration-150 overflow-hidden ${isExpanded
                  ? 'border-slate-300 shadow-md'
                  : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                  }`}
              >
                {/* Interactive Row Entry */}
                <div
                  className={`flex flex-col md:flex-row md:items-center px-4 py-3.5 cursor-pointer gap-4 select-none transition-colors ${isExpanded ? 'bg-slate-50/50' : 'hover:bg-slate-50/30'
                    }`}
                  onClick={() => toggleTeamExpansion(team.id)}
                >
                  {/* Accordion Toggle indicator & Core Identity metadata */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="text-slate-400 p-0.5 hover:bg-slate-100 rounded transition-colors flex-shrink-0">
                      {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </div>

                    <div className="w-9 h-9 bg-blue-50 text-[#0052cc] rounded flex items-center justify-center flex-shrink-0">
                      <Users className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-[#172b4d] leading-snug truncate">
                        {team.name}
                      </div>
                      {team.description ? (
                        <p className="text-xs text-[#5e6c84] truncate m-0 mt-0.5">
                          {team.description}
                        </p>
                      ) : (
                        <p className="text-xs italic text-slate-400 truncate m-0 mt-0.5">
                          No description provided
                        </p>
                      )}
                      <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5 font-medium">
                        <Calendar className="w-3 h-3 flex-shrink-0" />
                        Created {team.createdDate}
                      </div>
                    </div>
                  </div>

                  {/* Quantitative Badges & Component Controls */}
                  <div className="flex items-center justify-between md:justify-end gap-2.5 pt-3 md:pt-0 border-t md:border-none border-slate-100 flex-shrink-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-[#5e6c84] uppercase tracking-wider">
                        {memberCount} {memberCount === 1 ? 'member' : 'members'}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded border border-purple-100 bg-purple-50 text-purple-700 uppercase tracking-wider">
                        {managers.length} {managers.length === 1 ? 'manager' : 'managers'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold border transition-all ${isEditingManagers
                          ? 'bg-[#0052cc] text-white border-[#0052cc] hover:bg-[#0747a6]'
                          : 'bg-white text-[#42526e] border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                          }`}
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          setEditingManagersTeamId(isEditingManagers ? null : team.id);
                          if (!isExpanded) toggleTeamExpansion(team.id);
                        }}
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>{isEditingManagers ? 'Done' : 'Edit Managers'}</span>
                      </button>

                      {/* Inline Form Parameter Trigger */}
                      <button
                        className="flex items-center justify-center p-1.5 rounded border border-slate-200 bg-white text-[#42526e] hover:bg-slate-50 hover:border-slate-300 transition-colors"
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          setSelectedTeam(team);
                          setActiveModal("editTeam");
                        }}
                        title="Edit team details"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>

                      {/* Side Drawer Scope Trigger Action */}
                      <button
                        className="flex items-center justify-center p-1.5 rounded border border-slate-200 bg-white text-[#42526e] hover:bg-slate-50 hover:border-slate-300 transition-colors"
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          openScopeDrawer(team);
                        }}
                        title="Configure Handled Scopes & Issue Options"
                      >
                        <Settings2 className="w-3.5 h-3.5 text-[#5e6c84] hover:text-[#0052cc]" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Collapsible Meta Block Wrapper */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/50 px-4 py-5 sm:px-5 space-y-6 animate-fadeIn">

                    {/* Operational Managers Grid Matrix */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#5e6c84] flex items-center gap-1.5">
                          <Crown className="w-3.5 h-3.5 text-amber-500" />
                          <span>Team Managers</span>
                        </div>
                      </div>

                      {(managers.length > 0 || isEditingManagers) ? (
                        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                          {managers.map((manager: Manager) => (
                            <div key={manager.id} className="flex items-start gap-3 bg-white border border-slate-200 rounded p-3 relative group hover:border-slate-300 shadow-sm">
                              <Avatar name={manager.name} picUrl={manager.picUrl} size="md" colorClass="avatar-purple" />
                              <div className="flex-1 min-w-0 pr-6">
                                <div className="text-xs font-bold text-[#172b4d] truncate">{manager.name}</div>
                                <div className="text-[11px] text-[#5e6c84] truncate mt-0.5 flex items-center gap-1">
                                  <Mail className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                  <span>{manager.email}</span>
                                </div>
                                {manager.phone && (
                                  <div className="text-[11px] text-[#5e6c84] truncate mt-0.5 flex items-center gap-1">
                                    <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                    <span>{manager.phone}</span>
                                  </div>
                                )}
                              </div>

                              {/* Context Action Matrix */}
                              <div className="absolute right-2.5 top-2.5 flex items-center gap-1">
                                {isEditingManagers ? (
                                  <button
                                    className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                                    onClick={() => handleRemoveManager(team.id, manager.id)()}
                                    title="Remove manager from team"
                                  >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                ) : (
                                  <button
                                    className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors"
                                    title="Edit privileges"
                                    onClick={() => openModal('privileges', undefined, manager)}
                                  >
                                    <Shield className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}

                          {/* Dashed Add Manager Interactive Frame */}
                          {isEditingManagers && (
                            <button
                              type="button"
                              className="flex flex-col items-center justify-center bg-purple-50/20 hover:bg-purple-50/50 border-2 border-dashed border-purple-300 hover:border-purple-400 rounded p-4 text-center group transition-all h-full min-h-[92px]"
                              onClick={() => openModal('addManager', team)}
                            >
                              <span className="text-purple-600 font-bold text-sm flex items-center gap-1.5 transition-transform group-hover:scale-102">
                                <span className="text-base font-normal">+</span> Add New Manager
                              </span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="bg-white border border-dashed border-slate-200 rounded p-6 text-center text-slate-400 text-xs shadow-sm">
                          No managers assigned to this team yet.
                        </div>
                      )}
                    </div>

                    {/* Standard Members Collection Segment */}
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#5e6c84] flex items-center gap-1.5 mb-3">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>Members ({memberCount})</span>
                      </div>

                      {memberCount > 0 ? (
                        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                          {team.members.map((member: Member) => {
                            const badge = getStatusBadge(member.status);
                            return (
                              <div key={member.id} className="bg-white border border-slate-200 rounded p-3.5 flex flex-col justify-between gap-3 shadow-sm hover:border-slate-300 transition-all">
                                <div className="flex items-start gap-2.5">
                                  <Avatar name={member.name} picUrl={member.picUrl} size="md" colorClass="avatar-blue" />
                                  <div className="flex-1 min-w-0">
                                    <div className="text-xs font-bold text-[#172b4d] truncate">{member.name}</div>
                                    <div className="text-[11px] text-[#5e6c84] flex items-center gap-1 mt-0.5 truncate">
                                      <Mail className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                      <span>{member.email}</span>
                                    </div>
                                    <div className="text-[11px] text-[#5e6c84] flex items-center gap-1 mt-0.5 truncate">
                                      <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                      <span>{member.phone}</span>
                                    </div>
                                  </div>
                                  <span className={`${badge.cls} text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded border flex-shrink-0`}>
                                    {badge.label}
                                  </span>
                                </div>

                                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                                  <div className="text-[10px] text-slate-400 flex items-center gap-1 font-medium">
                                    <Calendar className="w-3 h-3 text-slate-300" />
                                    <span>Joined {member.joinDate}</span>
                                  </div>
                                  <button
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0052cc] bg-blue-50 border border-blue-100 rounded px-2.5 py-1 hover:bg-blue-100 transition-colors"
                                    onClick={() => router.push(`/workerPerformance/${member.id}`)}
                                  >
                                    <BarChart2 className="w-3 h-3" />
                                    <span>Performance</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="bg-white border border-dashed border-slate-200 rounded p-6 text-center text-slate-400 text-xs shadow-sm">
                          No members in this team yet.
                        </div>
                      )}
                    </div>

                    {/* Explicit Workflow Actions Footer */}
                    <div className="pt-3 border-t border-slate-200 flex items-center justify-end">
                      <button
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-amber-200 bg-amber-50/50 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors"
                        onClick={() => router.push(`/dashboard/admin/teamPerformance/${team.id}`)}
                      >
                        <BarChart2 className="w-3.5 h-3.5" />
                        <span>Analyze Team Performance</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Structured Empty Search Feedback State */}
        {filteredTeams.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-lg py-14 px-4 text-center max-w-md mx-auto mt-6 shadow-sm">
            <Users className="text-slate-300 w-10 h-10 mx-auto mb-3" />
            <div className="text-sm font-bold text-[#172b4d] mb-0.5">No teams found</div>
            <p className="text-xs text-[#5e6c84] m-0">
              {searchTerm ? 'Try adjusting your query criteria keywords.' : 'No active operational groups registered yet.'}
            </p>
          </div>
        )}

        {/* Global Modals Stack */}
        {activeModal === 'privileges' && (
          <PrivilegesModal selectedManager={selectedManager ?? undefined} closeModal={closeModal} />
        )}
        {activeModal === 'addMember' && (
          <AddMemberModal teamsData={teamsData} closeModal={closeModal} />
        )}
        {activeModal === 'addManager' && selectedTeam && (
          <AddManagerModal currentManagers={managers} closeModal={closeModal} selectedTeam={selectedTeam} />
        )}

        <TeamFormModal
          isOpen={activeModal === "createTeam" || activeModal === "editTeam"}
          onClose={() => { setActiveModal(null); setSelectedTeam(null); }}
          onSubmit={handleUpsertTeam}
          isSubmitting={upsertCategory.isPending}
          initialData={selectedTeam}
        />

        {/* --- DETACHED SIDE DRAWER COMPONENT LAYOUT --- */}
        {isDrawerOpen && (
          <div 
            className="fixed inset-0 bg-slate-900/40 z-40 backdrop-blur-[2px] transition-opacity duration-200" 
            onClick={closeScopeDrawer} 
          />
        )}

        <div className={`fixed top-0 right-0 h-full w-full sm:max-w-md md:max-w-lg bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col border-l border-slate-200 ${
          isDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}>
          {/* Drawer Header Layout Context */}
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderTree className="w-5 h-5 text-[#0052cc]" />
              <div>
                <h2 className="text-sm font-bold text-[#172b4d] m-0">Configure Handled Scopes</h2>
                <p className="text-[11px] text-[#5e6c84] m-0 mt-0.5 truncate max-w-[280px] sm:max-w-xs">
                  Managing rules context for <strong className="text-[#172b4d]">{scopedTeam?.name}</strong>
                </p>
              </div>
            </div>
            <button 
              onClick={closeScopeDrawer} 
              className="p-1.5 rounded hover:bg-slate-200 text-[#42526e] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Configuration Grid Selection Tree Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-white">
            <div className="bg-blue-50/50 border border-blue-100 rounded p-3 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#0052cc] mt-0.5 flex-shrink-0" />
              <p className="text-[11px] leading-normal text-[#42526e] m-0">
                Checking a parent subcategory selects all nested rules. Tickets created under chosen categories are automatically distributed to this workspace.
              </p>
            </div>

            <div className="space-y-4">
              {GLOBAL_SCOPES_MATRIX.map((sub: Subcategory) => {
                const isSubChecked = selectedSubcategoryIds.has(sub.id);
                return (
                  <div key={sub.id} className="border border-slate-200 rounded overflow-hidden shadow-sm">
                    {/* Parent Level Entity Segment row */}
                    <div className={`px-4 py-2.5 flex items-center justify-between border-b border-slate-100 transition-colors ${
                      isSubChecked ? 'bg-slate-50/80' : 'bg-white'
                    }`}>
                      <label className="flex items-center gap-2.5 cursor-pointer select-none flex-1 py-1">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded text-[#0052cc] focus:ring-[#0052cc] border-slate-300 cursor-pointer"
                          checked={isSubChecked}
                          onChange={() => handleToggleSubcategory(sub.id)}
                        />
                        <span className="text-xs font-bold text-[#172b4d]">{sub.name}</span>
                      </label>
                    </div>

                    {/* Child Granular Options Box Matrix */}
                    <div className="bg-slate-50/30 px-4 py-2 divide-y divide-slate-100/60">
                      {sub.issues.map((issue: IssueOption) => {
                        const isIssueChecked = selectedIssueIds.has(issue.id);
                        return (
                          <label key={issue.id} className="flex items-start gap-2.5 py-2 cursor-pointer select-none group">
                            <input
                              type="checkbox"
                              className="w-3.5 h-3.5 rounded text-[#0052cc] focus:ring-[#0052cc] border-slate-300 mt-0.5 cursor-pointer"
                              checked={isIssueChecked}
                              onChange={() => handleToggleIssue(issue.id, sub.id)}
                            />
                            <span className="text-xs text-[#42526e] group-hover:text-[#172b4d] transition-colors leading-tight">
                              {issue.name}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form Action Controls Base sticky section */}
          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
            <button
              onClick={closeScopeDrawer}
              disabled={isSavingScopes}
              className="px-3.5 py-2 border border-slate-200 bg-white text-xs font-semibold text-[#42526e] rounded hover:bg-slate-100 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveScopes}
              disabled={isSavingScopes}
              className="px-4 py-2 bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-semibold rounded shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSavingScopes ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save Configuration</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </>
  );
};

export default TeamManagementDashboard;