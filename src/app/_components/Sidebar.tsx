'use client';

import { Home, Users, Ticket, UserCircle, Plus, Menu, X, TrendingUp, Building2, BarChart2 } from 'lucide-react';
import '~/styles/globals.css';
import { useRouter, usePathname } from 'next/navigation'; // 1. Import usePathname
import { useUser } from '@clerk/nextjs';
import { useState } from 'react';
import { useUserStore } from '~/store/user-metadata-store';
import type { UserRoles } from '~/types/enums';

const Sidebar = () => {
  const router = useRouter();
  const pathname = usePathname(); // 2. Retrieve the current path
  const metadata = useUserStore((state) => state.metadata);
  const [isExpanded, setIsExpanded] = useState(false);

  const user = metadata?.user;
  const userRole: string =
    typeof user?.role === 'string'
      ? user.role
      : 'user';

  // Helper function to resolve dynamic Home route based on role
  const getHomeRoute = (role: string) => {
    if (role === 'employee') return '/dashboard/employee';
    if (role === 'worker') return '/dashboard/worker';
    if (role === 'manager') return '/dashboard/manager';
    if (role === 'admin') return '/dashboard/admin';
    return '/';
  };

  // 3. Added a 'path' property to each item to match the active URL
  const navItems = [
    {
      name: 'New Complaint',
      icon: Plus,
      color: 'blue',
      size: 20,
      path: '/newTicket',
      onClick: () => {
        router.push('/newTicket');
        setIsExpanded(false);
      },
      roles: ['employee'],
    },
    {
      name: userRole === 'employee' ? 'My Complaints' : 'Home',
      icon: Home,
      color: 'black',
      size: 20,
      path: getHomeRoute(userRole),
      onClick: () => {
        router.push(getHomeRoute(userRole));
        setIsExpanded(false);
      },
      roles: ['employee', 'worker', 'admin', 'manager'],
    },
    {
      name: 'Tickets Overview',
      icon: Ticket,
      color: 'black',
      size: 20,
      path: '/dashboard/admin/view-tickets',
      onClick: () => {
        router.push('/dashboard/admin/view-tickets');
        setIsExpanded(false);
      },
      roles: ['admin'],
    },
    {
      name: 'Users',
      icon: Users,
      color: 'black',
      size: 20,
      path: '/dashboard/admin/allUsers',
      onClick: () => {
        router.push('/dashboard/admin/allUsers');
        setIsExpanded(false);
      },
      roles: ['admin'],
    },
    {
      name: 'My Team',
      icon: Users,
      color: 'black',
      size: 20,
      path: '/MyTeam',
      onClick: () => {
        router.push('/MyTeam');
        setIsExpanded(false);
      },
      roles: ['manager', 'worker']
    },
    {
      name: 'Team Management',
      icon: Building2,
      color: 'purple',
      size: 20,
      path: '/dashboard/admin/teams-management',
      onClick: () => {
        router.push('/dashboard/admin/teams-management');
        setIsExpanded(false);
      },
      roles: ['admin'],
    },
    {
      name: 'My Account',
      icon: UserCircle,
      color: 'black',
      size: 20,
      path: '/MyProfile',
      onClick: () => {
        router.push('/MyProfile');
        setIsExpanded(false);
      },
      roles: ['employee', 'worker', 'admin', 'manager'],
    },
    {
      name: 'Team Comparison',
      icon: BarChart2,
      color: 'orange',
      size: 20,
      path: '/dashboard/admin/teamComparison',
      onClick: () => {
        router.push('/dashboard/admin/teamComparison');
        setIsExpanded(false);
      },
      roles: ['admin'],
    },
  ];

  const toggleSidebar = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <>
      {metadata && (metadata?.user?.role !== ('user' as UserRoles)) && (
        <div>
          <button
            onClick={toggleSidebar}
            className="hidden md:block fixed top-4 left-4 z-50 p-2 rounded-md bg-white shadow-md hover:bg-gray-50 transition-colors"
          >
            {isExpanded ? (
              <X size={20} className="text-gray-600" />
            ) : (
              <Menu size={20} className="text-gray-600" />
            )}
          </button>

          {isExpanded && (
            <div
              className="hidden md:block fixed inset-0 bg-opacity-50 z-30"
              onClick={() => setIsExpanded(false)}
            />
          )}

          {/* Desktop Sidebar */}
          <aside className={`hidden md:flex fixed left-0 top-0 h-screen bg-white z-40 flex-col transition-all duration-300 ${isExpanded ? 'w-64 shadow-xl' : 'w-16 shadow-lg'
            }`}>
            <div className="h-16 flex items-center justify-center">
              {/* Space for hamburger button */}
            </div>

            <nav className="flex-1 px-2 py-4 space-y-2">
              {navItems
                .filter(item => item.roles.includes(userRole))
                .map(({ name, icon: Icon, color, size, path, onClick }) => {
                  // Check if current active path matches the navigation item path
                  const isActive = pathname === path;
                  
                  return (
                    <button
                      key={name}
                      onClick={onClick}
                      className={`flex items-center w-full gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        isActive 
                          ? 'bg-gray-300 text-gray-900' 
                          : 'text-gray-800 hover:bg-gray-200'
                      }`}
                    >
                      <Icon
                        className="flex-shrink-0"
                        size={size}
                        color={color}
                      />
                      <span className={`whitespace-nowrap transition-all duration-300 ${isExpanded ? 'opacity-100 scale-100' : 'opacity-0 scale-95 w-0 overflow-hidden'
                        }`}>
                        {name}
                      </span>
                    </button>
                  );
                })}
            </nav>
          </aside>

          {/* Mobile Bottom Navigation */}
          <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 z-50">
            <div className="flex justify-around items-center max-w-screen-sm mx-auto">
              {navItems
                .filter(item => item.roles.includes(userRole))
                .map(({ name, icon: Icon, color, size, path, onClick }) => {
                  // Active check for mobile as well
                  const isActive = pathname === path;
                  
                  return (
                    <button
                      key={name}
                      onClick={onClick}
                      className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors min-w-0 ${
                        isActive 
                          ? 'bg-gray-100 text-blue-600 font-semibold' 
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      <Icon
                        className="mb-1"
                        size={size}
                        color={isActive ? undefined : color} // Highlights icon with Tailwind if active, otherwise original
                      />
                      <span className="text-[10px] font-medium truncate">
                        {name}
                      </span>
                    </button>
                  );
                })}
            </div>
          </nav>
        </div>
      )}
    </>
  );
};

export default Sidebar;