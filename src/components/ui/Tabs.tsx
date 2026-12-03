import type { ReactNode } from "react";

import { cn } from "~/lib/cn";

export interface TabItem {
  id: string;
  label: string;
  /** Optional count shown beside the label. */
  count?: number;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  trailing?: ReactNode;
}

/** Controlled tab bar. The caller renders the matching panel. */
export function Tabs({ items, value, onChange, label, trailing }: TabsProps) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-gray-200">
      <div role="tablist" aria-label={label} className="-mb-px flex gap-1 overflow-x-auto">
        {items.map((t) => {
          const active = t.id === value;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onChange(t.id)}
              className={cn(
                "whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30",
                active ? "border-blue-600 text-blue-700" : "border-transparent text-gray-500 hover:text-gray-700",
              )}
            >
              {t.label}
              {t.count !== undefined && (
                <span className="ml-1.5 rounded-full bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">{t.count}</span>
              )}
            </button>
          );
        })}
      </div>
      {trailing}
    </div>
  );
}
