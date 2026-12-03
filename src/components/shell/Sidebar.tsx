"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "~/lib/cn";
import type { MenuItem } from "~/features/permissions/menu";

import { groupMenu, isActivePath } from "./menu-layout";

export function Sidebar({ items }: { items: MenuItem[] }) {
  const pathname = usePathname();
  return (
    <aside className="fixed bottom-0 left-0 top-16 z-40 hidden w-56 overflow-y-auto border-r border-gray-200 bg-white py-4 md:block">
      <nav aria-label="Main" className="space-y-5 px-3">
        {groupMenu(items).map((g) => (
          <div key={g.group}>
            <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">{g.label}</p>
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30",
                        active ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
