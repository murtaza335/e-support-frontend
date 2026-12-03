import {
  BarChart3,
  Building2,
  ClipboardCheck,
  FilePlus2,
  FileSearch,
  Gauge,
  Inbox,
  KeyRound,
  ListChecks,
  Send,
  Users,
  type LucideIcon,
} from "lucide-react";

import { holds, holdsAny, holdsGlobalOrDepartment } from "./can";
import type { PermissionMap } from "./types";

export type MenuGroup = "complaints" | "insights" | "administration";

/** What a rule may look at. `hasSubmittable` comes from GET /departments/submittable. */
export interface MenuContext {
  map: PermissionMap | undefined;
  hasSubmittable: boolean;
}

export interface MenuItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  group: MenuGroup;
  show: (ctx: MenuContext) => boolean;
}

/** Single source for the sidebar, the mobile bar and the page guards (guide 5.1). */
export const MENU: readonly MenuItem[] = [
  { id: "new", label: "File a complaint", href: "/complaints/new", icon: FilePlus2, group: "complaints", show: (c) => c.hasSubmittable },
  { id: "mine", label: "My complaints", href: "/complaints/mine", icon: Inbox, group: "complaints", show: () => true },
  {
    id: "submitted",
    label: "Filed for others",
    href: "/complaints/submitted",
    icon: Send,
    group: "complaints",
    show: (c) => holdsAny(c.map, ["complaint.create.on_behalf", "complaint.act_for_requester"]),
  },
  { id: "assigned", label: "Assigned to me", href: "/complaints/assigned", icon: ListChecks, group: "complaints", show: (c) => holds(c.map, "complaint.view.assigned") },
  { id: "team", label: "Team queue", href: "/complaints/team", icon: Users, group: "complaints", show: (c) => holds(c.map, "complaint.view.all") },
  { id: "performance", label: "My performance", href: "/performance", icon: Gauge, group: "insights", show: (c) => holds(c.map, "analytics.view.own") },
  { id: "analytics", label: "Analytics", href: "/analytics", icon: BarChart3, group: "insights", show: (c) => holds(c.map, "analytics.view.all") },
  {
    id: "departments",
    label: "Departments",
    href: "/admin/departments",
    icon: Building2,
    group: "administration",
    show: (c) =>
      holdsAny(c.map, [
        "department.manage",
        "department.settings.manage",
        "team.manage",
        "taxonomy.manage",
        "form.manage",
      ]),
  },
  { id: "access", label: "Roles and access", href: "/admin/access", icon: KeyRound, group: "administration", show: (c) => holdsAny(c.map, ["role.manage", "role.assign"]) },
  { id: "users", label: "Users", href: "/admin/users", icon: Users, group: "administration", show: (c) => holdsAny(c.map, ["user.view", "user.create"]) },
  // A team-only grant is not enough for the audit log (guide 5.1).
  { id: "audit", label: "Audit log", href: "/admin/audit-log", icon: FileSearch, group: "administration", show: (c) => holdsGlobalOrDepartment(c.map, "audit.view") },
  { id: "access-review", label: "Access review", href: "/admin/access-review", icon: ClipboardCheck, group: "administration", show: (c) => holds(c.map, "access_review.view") },
];

export const visibleMenu = (ctx: MenuContext): MenuItem[] => MENU.filter((m) => m.show(ctx));

/** Where "/" should land: team queue, then assigned, then mine (design section 3). */
export function landingPath(ctx: MenuContext): string {
  const visible = new Set(visibleMenu(ctx).map((m) => m.id));
  const first = ["team", "assigned", "mine"].find((id) => visible.has(id)) ?? "mine";
  return MENU.find((m) => m.id === first)!.href;
}

/** Longest menu path that prefixes `pathname`, for page guards. */
export function menuItemForPath(pathname: string): MenuItem | undefined {
  return [...MENU]
    .sort((a, b) => b.href.length - a.href.length)
    .find((m) => pathname === m.href || pathname.startsWith(`${m.href}/`));
}
