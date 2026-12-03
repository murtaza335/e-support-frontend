"use client";

import { useQuery } from "@tanstack/react-query";

import { Field, Select } from "~/components/ui";
import { usePermissions } from "~/features/permissions/hooks";

import { fetchDepartmentTree } from "../create/api";
import type { MenuNode } from "../create/form";
import type { ComplaintFilters } from "../filters";

/** Every category with its full path as the label, so the list stays flat. */
export function flattenTree(nodes: MenuNode[], prefix = ""): { value: number; label: string }[] {
  return nodes.flatMap((n) => {
    const label = prefix ? `${prefix} › ${n.name}` : n.name;
    return [{ value: n.id, label }, ...flattenTree(n.children, label)];
  });
}

interface Props {
  filters: ComplaintFilters;
  onChange: (patch: Partial<ComplaintFilters>) => void;
}

/** Team and category filters for the team queue (3.1). */
export function TeamFilters({ filters, onChange }: Props) {
  const { map } = usePermissions();
  const teams = map?.teams ?? [];

  // The category tree belongs to one department: the chosen team's, or the only one on offer.
  const chosen = teams.find((t) => String(t.id) === filters.teamId);
  const departmentIds = Array.from(new Set(teams.map((t) => t.departmentId)));
  const departmentId = chosen?.departmentId ?? (departmentIds.length === 1 ? departmentIds[0] : undefined);

  const tree = useQuery({
    queryKey: ["department-tree", departmentId],
    queryFn: () => fetchDepartmentTree(departmentId!),
    enabled: departmentId !== undefined,
    retry: false,
    staleTime: 5 * 60_000,
  });
  const categories = tree.data ? flattenTree(tree.data.nodes) : [];

  return (
    <>
      {teams.length > 0 && (
        <Field label="Team" className="w-44">
          <Select
            placeholder="All teams"
            value={filters.teamId ?? ""}
            onChange={(e) => onChange({ teamId: e.target.value || undefined, nodeId: undefined, page: undefined })}
            options={teams.map((t) => ({ value: t.id, label: t.name }))}
          />
        </Field>
      )}
      {/* No tree (no access, or none loaded): the control is hidden rather than broken (plan Q3). */}
      {categories.length > 0 && (
        <Field label="Category" className="w-56">
          <Select
            placeholder="All categories"
            value={filters.nodeId ?? ""}
            onChange={(e) => onChange({ nodeId: e.target.value || undefined, page: undefined })}
            options={categories}
          />
        </Field>
      )}
    </>
  );
}
