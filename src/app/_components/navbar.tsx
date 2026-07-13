'use client';

import React, { useEffect, useState, useRef } from 'react';
import { LogOut, Loader2, ChevronDown, Check, Building2 } from 'lucide-react';
import NotificationsComponent from './notifications';
import Image from 'next/image';
import { useUserStore } from '~/store/user-metadata-store';
import Link from 'next/link';

// Simple client-side cookie helpers
const getCookie = (name: string) => {
  if (typeof document === 'undefined') return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift() ?? null;
  return null;
};

const setCookie = (name: string, value: string, days = 7) => {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/`;
};

const Navbar = () => {
  const metadata = useUserStore((state) => state.metadata);
  const clearMetadata = useUserStore((state) => state.clearMetadata);
  const [loggingOut, setLoggingOut] = useState(false);

  // Custom dropdown states
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Extract user details safely
  const user = metadata?.user;
  const teams = user?.teams ?? [];
  const showTeamSwitcher = user && (user.role === 'worker' || user.role === 'manager') && teams.length > 0;

  const [selectedTeamId, setSelectedTeamId] = useState<string>('');

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync cookie with state on mount
  useEffect(() => {
    if (showTeamSwitcher) {
      const savedTeamId = getCookie('selected_team_id');

      // If there's a saved valid cookie, use it; otherwise default to the first team
      const isValidSavedTeam = teams.some(t => String(t.id) === savedTeamId);
      if (savedTeamId && isValidSavedTeam) {
        setSelectedTeamId(savedTeamId);
      } else if (teams[0]) {
        const defaultId = String(teams[0].id);
        setSelectedTeamId(defaultId);
        setCookie('selected_team_id', defaultId);
      }
    }
  }, [showTeamSwitcher, teams]);

  // Find the currently active team object safely
  const currentTeam = teams.find(t => String(t.id) === selectedTeamId) ?? teams[0];

  const handleTeamSelect = (teamId: string) => {
    if (teamId === selectedTeamId) {
      setDropdownOpen(false);
      return;
    }

    setSelectedTeamId(teamId);
    setCookie('selected_team_id', teamId);
    setDropdownOpen(false);

    // If there are more than 1 teams, reload the window to apply changes across the app
    if (teams.length > 1) {
      // we have to redirect to the home page
      window.location.href = '/';
    }
  };

  const handleSignOut = async () => {
    setLoggingOut(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    clearMetadata();
    // Clear team cookie on logout
    document.cookie = 'selected_team_id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    window.location.href = '/signin';
  };

  return (
    <>
      {/* Full page overlay when logging out */}
      {loggingOut && (
        <div className="fixed inset-0 z-[9999] bg-white/60 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-gray-600 animate-spin" />
          <p className="text-sm text-gray-600 font-medium">Signing out...</p>
        </div>
      )}

      <header className="w-full fixed top-0 h-16 bg-white px-4 sm:px-6 flex items-center justify-between z-50 md:left-16 md:w-[calc(100%-4rem)] border-b border-gray-200">

        {/* Left Section */}
        <div className="flex items-center gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2 sm:gap-3 hover:opacity-80 transition-opacity cursor-pointer">
            <div className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center">
              <Image src="/nust-seeklogo.png" alt="NUST Logo" className="w-6 h-6 sm:w-8 sm:h-8" width={48} height={48} />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-xl font-bold text-gray-900">E-Support</h1>
              {/* <p className="text-xs text-gray-500">Support System</p> */}
            </div>
            <div className="block sm:hidden">
              <h1 className="text-lg font-bold text-gray-900">E-Support</h1>
            </div>
          </Link>
        </div>

        {/* Right Section */}
        {metadata && (
          <div className="flex items-center gap-3 sm:gap-4">

            {/* Team Switcher UI */}
            {showTeamSwitcher && currentTeam && (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center justify-between gap-2 max-w-[160px] sm:max-w-[220px] bg-gray-50 border border-gray-300 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-700 hover:bg-gray-100/60 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition duration-150 text-left select-none"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Building2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate">{currentTeam.name}</span>
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Custom Floating Dropdown Menu Panel */}
                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-[60] origin-top-right animate-in fade-in slide-in-from-top-1 duration-100">
                    <div className="px-3 py-1 border-b border-gray-100 mb-1">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Switch Team</p>
                    </div>
                    <div className="max-h-60 overflow-y-auto px-1">
                      {teams.map((team) => {
                        const isSelected = String(team.id) === selectedTeamId;
                        return (
                          <button
                            key={team.id}
                            type="button"
                            onClick={() => handleTeamSelect(String(team.id))}
                            className={`w-full flex items-center justify-between px-2.5 py-2 text-left rounded-md text-xs sm:text-sm font-medium transition-colors ${isSelected
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                              }`}
                          >
                            <span className="truncate pr-4">{team.name}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <NotificationsComponent />

            {/* Elegant Partition Divider */}
            <div className="w-px h-5 bg-gray-200 hidden sm:block" />

            {/* Logout Action Button */}
            <div className="relative">
              <button
                className="w-8 h-8 bg-gray-200 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-full flex items-center justify-center transition disabled:opacity-50 disabled:cursor-not-allowed"
                title="Logout"
                onClick={handleSignOut}
                disabled={loggingOut}
              >
                {loggingOut
                  ? <Loader2 className="w-4 h-4 animate-spin" />
                  : <LogOut className="w-4 h-4" />
                }
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
};

export default Navbar;