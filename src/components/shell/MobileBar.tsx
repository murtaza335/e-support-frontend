"use client";

import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Dialog } from "~/components/ui";
import { cn } from "~/lib/cn";
import type { MenuItem } from "~/features/permissions/menu";

import { isActivePath, splitMobileMenu } from "./menu-layout";

export function MobileBar({ items }: { items: MenuItem[] }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const { bar, more } = splitMobileMenu(items);

  const cell = "flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium focus:outline-none focus-visible:bg-blue-50";

  return (
    <>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-gray-200 bg-white md:hidden">
        {bar.map((item) => {
          const active = isActivePath(pathname, item.href);
          return (
            <Link key={item.id} href={item.href} aria-current={active ? "page" : undefined} className={cn(cell, active ? "text-blue-700" : "text-gray-500")}>
              <item.icon className="h-5 w-5" aria-hidden />
              <span className="max-w-full truncate px-1">{item.label}</span>
            </Link>
          );
        })}
        {more.length > 0 && (
          <button type="button" onClick={() => setMoreOpen(true)} className={cn(cell, "text-gray-500")}>
            <MoreHorizontal className="h-5 w-5" aria-hidden />
            <span className="max-w-full truncate px-1">More</span>
          </button>
        )}
      </nav>
      <Dialog open={moreOpen} onOpenChange={setMoreOpen} title="More" size="sm">
        <ul className="space-y-1">
          {more.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <item.icon className="h-4 w-4" aria-hidden />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}
