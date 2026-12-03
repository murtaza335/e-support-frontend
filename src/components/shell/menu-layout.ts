import type { MenuGroup, MenuItem } from "~/features/permissions/menu";

export const GROUP_LABELS: Record<MenuGroup, string> = {
  complaints: "Complaints",
  insights: "Insights",
  administration: "Administration",
};

/** Sidebar sections in display order, skipping empty ones. */
export function groupMenu(items: MenuItem[]): { group: MenuGroup; label: string; items: MenuItem[] }[] {
  return (["complaints", "insights", "administration"] as const)
    .map((group) => ({ group, label: GROUP_LABELS[group], items: items.filter((i) => i.group === group) }))
    .filter((g) => g.items.length > 0);
}

/**
 * Phone bottom bar: up to 4 items, then "More". With 5 or fewer items everything fits, so no "More".
 * A super admin has far too many items for the bar.
 */
export function splitMobileMenu(items: MenuItem[], slots = 4): { bar: MenuItem[]; more: MenuItem[] } {
  if (items.length <= slots + 1) return { bar: items, more: [] };
  return { bar: items.slice(0, slots), more: items.slice(slots) };
}

export const isActivePath = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);
