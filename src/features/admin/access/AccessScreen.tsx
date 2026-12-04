"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ErrorState, Field, Select, Skeleton, Tabs } from "~/components/ui";
import { holdsForDepartment, holdsGlobal } from "~/features/permissions/can";
import { usePermissions } from "~/features/permissions/hooks";
import { isApiError } from "~/lib/api/errors";

import { departmentKeys, fetchDepartments } from "../departments/api";
import { GrantsTab } from "./GrantsTab";
import { RolesTab } from "./RolesTab";

/** Roles and grants for one scope: a department, or global when the caller holds a global right. */
export function AccessScreen() {
  const { map } = usePermissions();
  const [tab, setTab] = useState("roles");
  const [scope, setScope] = useState<string>("");

  const departments = useQuery({ queryKey: departmentKeys.list(), queryFn: fetchDepartments });
  const globalAllowed = holdsGlobal(map, "role.manage") || holdsGlobal(map, "role.assign");
  const live = (departments.data?.items ?? []).filter((d) => !d.archivedAt);

  // Default to the first thing the caller can see.
  const effective = scope !== "" ? scope : globalAllowed ? "global" : live[0] ? String(live[0].id) : "";
  const departmentId = effective === "" || effective === "global" ? null : Number(effective);

  const canManage = departmentId === null ? holdsGlobal(map, "role.manage") : holdsForDepartment(map, "role.manage", departmentId);
  const canAssign = departmentId === null ? holdsGlobal(map, "role.assign") : holdsForDepartment(map, "role.assign", departmentId);

  if (departments.isPending) return <Skeleton className="h-40 w-full max-w-3xl" />;
  if (departments.isError) return <ErrorState message={isApiError(departments.error) ? departments.error.message : undefined} onRetry={() => void departments.refetch()} />;

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold text-gray-900">Roles and access</h1>
      <Field label="Where" className="max-w-xs">
        <Select
          value={effective}
          onChange={(e) => setScope(e.target.value)}
          options={[...(globalAllowed ? [{ value: "global", label: "Global" }] : []), ...live.map((d) => ({ value: d.id, label: d.name }))]}
        />
      </Field>
      <Tabs
        label="Access sections"
        value={tab}
        onChange={setTab}
        items={[
          { id: "roles", label: "Roles" },
          { id: "grants", label: "Who has access" },
        ]}
      />
      {effective === "" ? null : tab === "roles" ? (
        <RolesTab key={effective} departmentId={departmentId} canManage={canManage} departments={live} canCopyToGlobal={holdsGlobal(map, "role.manage")} />
      ) : (
        <GrantsTab key={effective} departmentId={departmentId} canAssign={canAssign} />
      )}
    </div>
  );
}
