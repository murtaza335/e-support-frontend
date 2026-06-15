'use client';

import React from 'react';
import { LogOut, Loader2 } from 'lucide-react';
import { useState } from 'react';
import NotificationsComponent from './notifications';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { api } from '~/trpc/react';
import { useUserStore } from '~/store/user-metadata-store';

const Navbar = () => {
  const metadata = useUserStore((state) => state.metadata);
  const clearMetadata = useUserStore((state) => state.clearMetadata);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleSignOut = async () => {
    setLoggingOut(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    clearMetadata();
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
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center">
              <Image src="/nust-seeklogo.png" alt="NUST Logo" className="w-6 h-6 sm:w-8 sm:h-8" width={48} height={48} />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-xl font-bold text-gray-900">NSS</h1>
              <p className="text-xs text-gray-500">Support System</p>
            </div>
            <div className="block sm:hidden">
              <h1 className="text-lg font-bold text-gray-900">NSS</h1>
            </div>
          </div>
        </div>

        {/* Right Section */}
        {metadata && (
          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationsComponent />
            <div className="relative">
              <button
                className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300 transition disabled:opacity-50 disabled:cursor-not-allowed"
                title="Logout"
                onClick={handleSignOut}
                disabled={loggingOut}
              >
                {loggingOut
                  ? <Loader2 className="w-4 h-4 text-gray-600 animate-spin" />
                  : <LogOut className="w-4 h-4 text-gray-600" />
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