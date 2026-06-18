'use client';

import React, { useState, useEffect } from 'react';
import {
  Users, User, Crown, Search,
  ChevronDown, ChevronRight, Mail, Phone, Calendar, Clock,
  Edit, BarChart2, Shield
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

export interface AvailableManager {
  id: number;
  name: string;
  email: string;
  picUrl: string;
}

type FilterStatus = 'all' | 'active' | 'inactive';
type ModalType = 'addTeam' | 'editManager' | 'privileges' | 'addMember' | 'addManager' | 'editManagerDetails' | null;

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
  const metadata = useUserStore((state) => state.metadata);
  const user = metadata?.user;
  const isLoaded = useUserStore((state) => state.isLoaded);
  const isSignedIn = useUserStore((state) => state.isSignedIn());
  const isAdmin = useUserStore((state) => state.isAdmin());

  const [expandedTeams, setExpandedTeams] = useState<Set<number>>(new Set([1]));
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [selectedManager, setSelectedManager] = useState<Manager | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [editingManagersTeamId, setEditingManagersTeamId] = useState<number | null>(null);

  const { data: getTeamHierarchyResponse, isLoading } = api.teams.getTeamHierarchy.useQuery();
  const teamsData: Team[] = getTeamHierarchyResponse?.data?.teams ?? [];
  const managers : Manager[] = teamsData.flatMap(team => team.managers ?? []);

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

  const filteredTeams: Team[] = teamsData.filter((team: Team) => {
    const q = searchTerm.toLowerCase();
    return (
      team.name.toLowerCase().includes(q) ||
      team?.managers?.some((m) => m.name.toLowerCase().includes(q))
    );
  });

  const totalMembers: number = teamsData.reduce((acc, t) => acc + t.members.length, 0);
  const totalManagers: number = teamsData.reduce(
    (acc, t) => acc + (t.managers?.length ?? 0),
    0
  );

  return (
    <>
      <style>{`
        /* ── Reset & base ── */
        *, *::before, *::after { box-sizing: border-box; }

        /* ── Page shell ── */
        .tm-page {
          min-height: 100vh;
          background: #f4f5f7;
          padding: 28px 24px 48px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          color: #172b4d;
        }

        /* ── Header ── */
        .tm-header { margin-bottom: 28px; }
        .tm-title {
          font-size: 22px;
          font-weight: 700;
          color: #172b4d;
          margin: 0 0 4px;
          letter-spacing: -0.3px;
        }
        .tm-subtitle { font-size: 13px; color: #5e6c84; margin: 0; }

        /* ── Stat cards ── */
        .stat-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin-bottom: 24px;
        }
        @media (max-width: 768px) { .stat-grid { grid-template-columns: repeat(2, 1fr); } }
        .stat-card {
          background: #fff;
          border: 1px solid #dfe1e6;
          border-radius: 8px;
          padding: 16px 18px;
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .stat-icon {
          width: 40px; height: 40px;
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .stat-icon.blue  { background: #e8f0fe; color: #1a73e8; }
        .stat-icon.green { background: #e6f4ea; color: #188038; }
        .stat-icon.purple{ background: #f3e8fd; color: #7b2cbf; }
        .stat-icon.amber { background: #fef7e0; color: #b06000; }
        .stat-icon svg   { width: 18px; height: 18px; }
        .stat-label { font-size: 11px; color: #5e6c84; font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 2px; }
        .stat-value { font-size: 24px; font-weight: 700; color: #172b4d; line-height: 1; }

        /* ── Search bar ── */
        .search-row {
          background: #fff;
          border: 1px solid #dfe1e6;
          border-radius: 8px;
          padding: 12px 16px;
          margin-bottom: 20px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .search-row svg { color: #7a869a; width: 16px; height: 16px; flex-shrink: 0; }
        .search-input {
          border: none;
          outline: none;
          font-size: 14px;
          color: #172b4d;
          flex: 1;
          background: transparent;
        }
        .search-input::placeholder { color: #b3b9c4; }

        /* ── Team cards ── */
        .team-card {
          background: #fff;
          border: 1px solid #dfe1e6;
          border-radius: 8px;
          margin-bottom: 12px;
          overflow: hidden;
          transition: box-shadow 0.15s;
        }
        .team-card:hover { box-shadow: 0 2px 8px rgba(9,30,66,.12); }

        /* ── Team header row ── */
        .team-header {
          display: flex;
          align-items: center;
          padding: 14px 18px;
          cursor: pointer;
          gap: 12px;
          user-select: none;
        }
        .team-header:hover { background: #f8f9fa; }
        .chevron { color: #7a869a; width: 16px; height: 16px; flex-shrink: 0; transition: transform 0.15s; }
        .chevron.open { transform: rotate(0deg); }

        .team-icon-wrap {
          width: 38px; height: 38px;
          background: #e8f0fe;
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          color: #1a73e8;
        }
        .team-icon-wrap svg { width: 18px; height: 18px; }

        .team-meta { flex: 1; min-width: 0; }
        .team-name { font-size: 15px; font-weight: 700; color: #172b4d; margin: 0 0 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .team-desc { font-size: 12px; color: #5e6c84; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .team-date { font-size: 11px; color: #97a0af; margin-top: 3px; display: flex; align-items: center; gap: 4px; }
        .team-date svg { width: 11px; height: 11px; }

        .team-header-right {
          display: flex; align-items: center; gap: 8px; flex-shrink: 0;
        }
        .pill {
          font-size: 11px; font-weight: 600;
          padding: 3px 10px;
          border-radius: 20px;
          white-space: nowrap;
        }
        .pill-gray { background: #f1f2f4; color: #5e6c84; border: 1px solid #dfe1e6; }
        .pill-purple { background: #f3e8fd; color: #7b2cbf; border: 1px solid #d9b8f7; }

        .icon-btn {
          display: flex; align-items: center; gap: 6px;
          padding: 6px 12px;
          border-radius: 6px;
          border: 1px solid #dfe1e6;
          background: #fff;
          font-size: 12px;
          font-weight: 600;
          color: #42526e;
          cursor: pointer;
          transition: background 0.12s, border-color 0.12s;
          white-space: nowrap;
        }
        .icon-btn svg { width: 13px; height: 13px; }
        .icon-btn:hover { background: #f4f5f7; border-color: #c1c7d0; }
        .icon-btn.primary { background: #0052cc; color: #fff; border-color: #0052cc; }
        .icon-btn.primary:hover { background: #0747a6; border-color: #0747a6; }
        .icon-btn.amber-btn { color: #b06000; border-color: #ffe0b2; background: #fff8f0; }
        .icon-btn.amber-btn:hover { background: #fff3e0; }

        /* ── Expanded body ── */
        .team-body {
          border-top: 1px solid #f1f2f4;
          background: #f8f9fa;
          padding: 20px 18px 22px;
        }

        /* ── Section heading ── */
        .section-heading {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: #7a869a;
          margin: 0 0 12px;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .section-heading svg { width: 13px; height: 13px; }

        /* ── Managers row ── */
        .managers-section { margin-bottom: 22px; }
        .managers-header {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 10px;
        }
        .managers-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .manager-chip {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #fff;
          border: 1px solid #dfe1e6;
          border-radius: 8px;
          padding: 10px 14px;
          min-width: 220px;
          max-width: 300px;
          flex: 1;
        }
        .manager-chip-info { flex: 1; min-width: 0; }
        .manager-chip-name { font-size: 13px; font-weight: 700; color: #172b4d; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .manager-chip-sub { font-size: 11px; color: #5e6c84; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; display: flex; align-items: center; gap: 4px; }
        .manager-chip-sub svg { width: 10px; height: 10px; flex-shrink: 0; }
        .manager-crown { color: #f59e0b; width: 12px; height: 12px; }

        .no-managers {
          background: #fff;
          border: 1px dashed #c1c7d0;
          border-radius: 8px;
          padding: 20px;
          text-align: center;
          color: #7a869a;
          font-size: 13px;
        }

        /* ── Members grid ── */
        .members-section { }
        .members-header {
          display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 10px;
        }
        .members-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 10px;
        }
        .member-card {
          background: #fff;
          border: 1px solid #dfe1e6;
          border-radius: 8px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          transition: box-shadow 0.12s;
        }
        .member-card:hover { box-shadow: 0 2px 6px rgba(9,30,66,.1); }
        .member-top { display: flex; align-items: flex-start; gap: 10px; }
        .member-details { flex: 1; min-width: 0; }
        .member-name { font-size: 13px; font-weight: 700; color: #172b4d; margin: 0 0 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .member-contact { font-size: 11px; color: #5e6c84; display: flex; align-items: center; gap: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .member-contact svg { width: 10px; height: 10px; flex-shrink: 0; }
        .member-footer { display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #f1f2f4; padding-top: 10px; }
        .member-joined { font-size: 10px; color: #97a0af; display: flex; align-items: center; gap: 4px; }
        .member-joined svg { width: 10px; height: 10px; }

        /* ── Badge ── */
        .badge {
          display: inline-flex; align-items: center;
          font-size: 10px; font-weight: 700;
          padding: 2px 8px; border-radius: 20px;
          text-transform: uppercase; letter-spacing: 0.3px;
        }
        .badge-active { background: #e6f4ea; color: #188038; }
        .badge-busy   { background: #fce8e6; color: #c5221f; }

        /* ── Performance & action footer ── */
        .team-action-footer {
          margin-top: 18px;
          padding-top: 14px;
          border-top: 1px solid #dfe1e6;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          align-items: center;
        }

        /* ── Avatar ── */
        .avatar {
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-weight: 700; color: #fff;
          flex-shrink: 0; overflow: hidden;
        }
        .avatar-img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
        .avatar-blue   { background: #1a73e8; }
        .avatar-purple { background: #7b2cbf; }
        .avatar-teal   { background: #0d9488; }

        /* ── Performance btn ── */
        .perf-btn {
          display: inline-flex; align-items: center; gap: 5px;
          font-size: 11px; font-weight: 600;
          color: #0052cc;
          background: #e8f0fe;
          border: 1px solid #bed0f7;
          border-radius: 6px;
          padding: 5px 10px;
          cursor: pointer;
          transition: background 0.12s;
          white-space: nowrap;
        }
        .perf-btn svg { width: 12px; height: 12px; }
        .perf-btn:hover { background: #d2e3fc; }

        /* ── Empty states ── */
        .empty-state {
          background: #fff;
          border: 1px solid #dfe1e6;
          border-radius: 8px;
          padding: 56px 24px;
          text-align: center;
        }
        .empty-state-icon { color: #c1c7d0; width: 48px; height: 48px; margin: 0 auto 12px; }
        .empty-state-title { font-size: 16px; font-weight: 700; color: #172b4d; margin: 0 0 4px; }
        .empty-state-sub   { font-size: 13px; color: #5e6c84; margin: 0; }
        .no-members {
          background: #fff;
          border: 1px dashed #c1c7d0;
          border-radius: 8px;
          padding: 28px;
          text-align: center;
          color: #7a869a;
          font-size: 13px;
        }
      `}</style>

      <div className="tm-page">
        {/* Header */}
        <div className="tm-header">
          <h1 className="tm-title">Team Management</h1>
          <p className="tm-subtitle">View teams, managers, and member access across your organization</p>
        </div>

        {/* Stats */}
        {/* <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-icon blue"><Users /></div>
            <div>
              <div className="stat-label">Teams</div>
              <div className="stat-value">{teamsData.length}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><User /></div>
            <div>
              <div className="stat-label">Members</div>
              <div className="stat-value">{totalMembers}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon purple"><Crown /></div>
            <div>
              <div className="stat-label">Managers</div>
              <div className="stat-value">{totalManagers}</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon amber"><Clock /></div>
            <div>
              <div className="stat-label">Active</div>
              <div className="stat-value">100%</div>
            </div>
          </div>
        </div> */}

        {/* Search */}
        <div className="search-row">
          <Search />
          <input
            type="text"
            className="search-input"
            placeholder="Search teams or managers…"
            value={searchTerm}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Team list */}
        <div>
          {filteredTeams.map((team: Team) => {
            const isExpanded = expandedTeams.has(team.id);
            const managers: Manager[] = team.managers ?? [];
            const memberCount = team.members.length;

            // Check if THIS specific team is in manager edit mode
            const isEditingManagers = editingManagersTeamId === team.id;

            return (
              <div key={team.id} className="team-card">
                {/* Header row */}
                <div className="team-header" onClick={() => toggleTeamExpansion(team.id)}>
                  {isExpanded
                    ? <ChevronDown className="chevron open" />
                    : <ChevronRight className="chevron" />
                  }

                  <div className="team-icon-wrap"><Users /></div>

                  <div className="team-meta">
                    <div className="team-name">{team.name}</div>
                    {team.description && <div className="team-desc">{team.description}</div>}
                    <div className="team-date">
                      <Calendar />
                      Created {team.createdDate}
                    </div>
                  </div>

                  <div className="team-header-right">
                    <span className="pill pill-gray">{memberCount} {memberCount === 1 ? 'member' : 'members'}</span>
                    <span className="pill pill-purple">
                      {managers.length} {managers.length === 1 ? 'manager' : 'managers'}
                    </span>
                    <button
                      className={`icon-btn ${isEditingManagers ? 'active-btn' : ''}`}
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        // Toggle edit mode for this team
                        setEditingManagersTeamId(isEditingManagers ? null : team.id);
                        // Force expand the team so they can see the changes instantly
                        if (!isExpanded) toggleTeamExpansion(team.id);
                      }}
                      title="Edit managers for this team"
                    >
                      <Edit />
                      {isEditingManagers ? 'Done Editing' : 'Edit Managers'}
                    </button>
                  </div>
                </div>

                {/* Expanded body */}
                {isExpanded && (
                  <div className="team-body">

                    {/* Managers section */}
                    <div className="managers-section">
                      <div className="managers-header">
                        <div className="section-heading">
                          <Crown />
                          Team Managers
                        </div>
                        <button
                          className="icon-btn"
                          onClick={() => setEditingManagersTeamId(isEditingManagers ? null : team.id)}
                        >
                          <Edit />
                          {isEditingManagers ? 'Done' : 'Edit Managers'}
                        </button>
                      </div>

                      {/* Grid Wrapper - rendering if there are managers OR if we are adding one */}
                      {(managers.length > 0 || isEditingManagers) ? (
                        <div className="managers-grid">
                          {/* Existing Managers */}
                          {managers.map((manager: Manager) => (
                            <div key={manager.id} className="manager-chip">
                              <Avatar name={manager.name} picUrl={manager.picUrl} size="md" colorClass="avatar-purple" />
                              <div className="manager-chip-info">
                                <div className="manager-chip-name">{manager.name}</div>
                                <div className="manager-chip-sub">
                                  <Mail />
                                  {manager.email}
                                </div>
                                {manager.phone && (
                                  <div className="manager-chip-sub">
                                    <Phone />
                                    {manager.phone}
                                  </div>
                                )}
                              </div>

                              {/* CONDITIONAL BUTTONS BASED ON EDIT MODE */}
                              {isEditingManagers ? (
                                <div className="manager-edit-actions" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                  <button
                                    className="icon-btn edit-info-btn"
                                    style={{ padding: '4px 8px', fontSize: '12px' }}
                                    onClick={() => openModal('editManagerDetails', team, manager)} // Custom handler to edit existing info
                                  >
                                    Edit Info
                                  </button>
                                  <button
                                    className="icon-btn remove-btn"
                                    style={{ padding: '4px 8px', fontSize: '12px', color: 'red' }}
                                    onClick={() => {
                                      if (confirm(`Remove ${manager.name}?`)) {
                                        // Add your removal logic or modal here
                                      }
                                    }}
                                  >
                                    Remove
                                  </button>
                                </div>
                              ) : (
                                <button
                                  className="icon-btn"
                                  style={{ padding: '5px 8px' }}
                                  title="Edit privileges"
                                  onClick={() => openModal('privileges', undefined, manager)}
                                >
                                  <Shield style={{ width: 13, height: 13 }} />
                                </button>
                              )}
                            </div>
                          ))}

                          {/* ADD NEW MANAGER CARD (Only visible in Edit Mode) */}
                          {isEditingManagers && (
                            <div
                              className="manager-chip add-manager-card"
                              style={{
                                border: '2px dashed #9333ea',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                minHeight: '80px'
                              }}
                              onClick={() => openModal('addManager', team)} // Opens popup to fill details
                            >
                              <div style={{ textAlign: 'center', color: '#9333ea', fontWeight: 'bold' }}>
                                <span style={{ fontSize: '24px', display: 'block' }}>+</span>
                                Add New Manager
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="no-managers">
                          No managers assigned to this team yet.
                        </div>
                      )}
                    </div>

                    {/* Members section */}
                    <div className="members-section">
                      <div className="members-header">
                        <div className="section-heading">
                          <Users />
                          Members ({memberCount})
                        </div>
                      </div>

                      {memberCount > 0 ? (
                        <div className="members-grid">
                          {team.members.map((member: Member) => {
                            const badge = getStatusBadge(member.status);
                            return (
                              <div key={member.id} className="member-card">
                                <div className="member-top">
                                  <Avatar name={member.name} picUrl={member.picUrl} size="md" colorClass="avatar-blue" />
                                  <div className="member-details">
                                    <div className="member-name">{member.name}</div>
                                    <div className="member-contact"><Mail />{member.email}</div>
                                    <div className="member-contact"><Phone />{member.phone}</div>
                                  </div>
                                  <span className={badge.cls}>{badge.label}</span>
                                </div>
                                <div className="member-footer">
                                  <div className="member-joined">
                                    <Calendar />
                                    Joined {member.joinDate}
                                  </div>
                                  <button
                                    className="perf-btn"
                                    onClick={() => router.push(`/workerPerformance/${member.id}`)}
                                  >
                                    <BarChart2 />
                                    Performance
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="no-members">No members in this team yet.</div>
                      )}
                    </div>

                    {/* Action footer */}
                    <div className="team-action-footer">
                      <button
                        className="icon-btn amber-btn"
                        onClick={() => router.push(`/dashboard/admin/teamPerformance/${team.id}`)}
                      >
                        <BarChart2 />
                        Team Performance
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Empty state */}
        {filteredTeams.length === 0 && (
          <div className="empty-state">
            <Users className="empty-state-icon" />
            <div className="empty-state-title">No teams found</div>
            <p className="empty-state-sub">
              {searchTerm
                ? 'Try adjusting your search criteria.'
                : 'No teams have been created yet.'}
            </p>
          </div>
        )}

        {/* Modals */}
        {activeModal === 'privileges' && (
          <PrivilegesModal selectedManager={selectedManager ?? undefined} closeModal={closeModal} />
        )}
        {activeModal === 'addMember' && (
          <AddMemberModal teamsData={teamsData} closeModal={closeModal} />
        )}
        {activeModal === 'addManager' && selectedTeam && ( 
          <AddManagerModal currentManagers={managers} closeModal={closeModal} selectedTeam={selectedTeam} />
        )}
      </div>
    </>
  );
};

export default TeamManagementDashboard;