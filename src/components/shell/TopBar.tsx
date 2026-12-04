"use client";

import { Bell, Loader2, LogOut, UserCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "~/components/ui";
import { useUnreadCount } from "~/features/notifications/hooks";
import type { MetadataUser } from "~/features/permissions/types";

import { AvailabilitySwitch } from "./AvailabilitySwitch";

export interface TopBarProps {
  user: MetadataUser;
  canSetAvailability: boolean;
  signingOut: boolean;
  onSignOut: () => void;
}

export function TopBar({ user, canSetAvailability, signingOut, onSignOut }: TopBarProps) {
  const unread = useUnreadCount().data ?? 0;
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6">
      <Link href="/" className="flex items-center gap-2 hover:opacity-80">
        <Image src="/nust-seeklogo.png" alt="NUST logo" width={32} height={32} className="h-8 w-8" />
        <span className="hidden whitespace-nowrap text-lg font-bold text-gray-900 sm:inline">E-Support</span>
      </Link>
      <div className="flex items-center gap-2 sm:gap-3">
        {canSetAvailability && (
          <AvailabilitySwitch override={user.availability.override} effective={user.availability.effective} />
        )}
        <Link
          href="/notifications"
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          className="relative rounded-full p-2 text-gray-600 hover:bg-gray-100"
        >
          <Bell className="h-5 w-5" aria-hidden />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Link>
        <Link href="/profile" aria-label="Profile" className="rounded-full p-2 text-gray-600 hover:bg-gray-100">
          <UserCircle className="h-5 w-5" aria-hidden />
        </Link>
        <Button variant="ghost" size="sm" onClick={onSignOut} disabled={signingOut} aria-label="Sign out">
          {signingOut ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LogOut className="h-4 w-4" aria-hidden />}
        </Button>
      </div>
    </header>
  );
}
