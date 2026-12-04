"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Badge, Button, ErrorState, Field, Skeleton, Tabs, inputClass } from "~/components/ui";
import { holdsForDepartment, holdsGlobal } from "~/features/permissions/can";
import { usePermissions } from "~/features/permissions/hooks";
import { isApiError } from "~/lib/api/errors";

import { usePreviewedAction } from "../impact/usePreviewedAction";
import { archiveDepartment, departmentKeys, fetchDepartment, fetchTeams, renameDepartment } from "./api";
import { FormsTab } from "../forms/FormsTab";
import { CategoriesTab } from "../taxonomy/CategoriesTab";
import { SettingsTab } from "./SettingsTab";
import { TeamsTab } from "./TeamsTab";

export function DepartmentScreen({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const { map } = usePermissions();
  const [tab, setTab] = useState("settings");
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  // Lives here, not in the settings form: that form is re-created after every save to pick up the
  // saved values, which would wipe its own "saved" message.
  const [settingsSaved, setSettingsSaved] = useState(false);
  useEffect(() => {
    if (!settingsSaved) return;
    const t = setTimeout(() => setSettingsSaved(false), 5000);
    return () => clearTimeout(t);
  }, [settingsSaved]);

  const department = useQuery({ queryKey: departmentKeys.one(id), queryFn: () => fetchDepartment(id) });
  const teams = useQuery({ queryKey: departmentKeys.teams(id), queryFn: () => fetchTeams(id) });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: departmentKeys.all });
  const rename = useMutation({
    mutationFn: () => renameDepartment(id, name.trim()),
    onSuccess: () => {
      setRenaming(false);
      refresh();
    },
  });
  const archive = usePreviewedAction<number>({
    title: "Archive this department?",
    confirmLabel: "Archive department",
    danger: true,
    preview: (d) => archiveDepartment(d, true),
    apply: (d) => archiveDepartment(d),
    onDone: refresh,
  });

  if (department.isPending) return <Skeleton className="h-40 w-full max-w-3xl" />;
  if (department.isError) {
    return <ErrorState message={isApiError(department.error) ? department.error.message : undefined} onRetry={() => void department.refetch()} />;
  }

  const d = department.data;
  const failure = rename.error ?? archive.error;
  const archived = !!d.archivedAt;
  const isGlobalAdmin = holdsGlobal(map, "department.manage");
  const canSettings = holdsForDepartment(map, "department.settings.manage", id) && !archived;
  const canTeams = holdsForDepartment(map, "team.manage", id);
  const canTaxonomy = holdsForDepartment(map, "taxonomy.manage", id);
  const canForms = holdsForDepartment(map, "form.manage", id);

  return (
    <div className="max-w-3xl space-y-4">
      <Link href="/admin/departments" className="text-sm text-blue-600 hover:underline">
        ← All departments
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {renaming ? (
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Department name">
              <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            </Field>
            <Button loading={rename.isPending} disabled={name.trim() === "" || name.trim() === d.name} onClick={() => rename.mutate()}>
              Save
            </Button>
            <Button variant="ghost" onClick={() => { setRenaming(false); rename.reset(); }} disabled={rename.isPending}>
              Cancel
            </Button>
          </div>
        ) : (
          <h1 className="flex items-center gap-2 text-xl font-semibold text-gray-900">
            {d.name}
            {archived && <Badge tone="gray">Archived</Badge>}
          </h1>
        )}
        {isGlobalAdmin && !archived && !renaming && (
          <span className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => { setName(d.name); setRenaming(true); }}>
              Rename
            </Button>
            <Button variant="danger" size="sm" loading={archive.loading} onClick={() => archive.start(id)}>
              Archive
            </Button>
          </span>
        )}
      </div>

      {failure != null && (
        <p role="alert" className="text-sm text-red-600">
          {isApiError(failure) ? failure.message : "That did not work. Try again."}
        </p>
      )}

      <Tabs
        label="Department sections"
        value={tab}
        onChange={setTab}
        items={[
          { id: "settings", label: "Settings" },
          { id: "teams", label: "Teams", count: teams.data?.filter((t) => !t.archivedAt).length },
          ...(canTaxonomy ? [{ id: "categories", label: "Categories" }] : []),
          ...(canForms ? [{ id: "forms", label: "Forms" }] : []),
        ]}
      />

      {tab === "settings" && (
        <SettingsTab
          key={JSON.stringify([d.settings, d.triageTeamId])}
          department={d}
          teams={teams.data ?? []}
          canEdit={canSettings}
          saved={settingsSaved}
          onSaved={() => setSettingsSaved(true)}
        />
      )}
      {tab === "teams" &&
        (teams.isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : teams.isError ? (
          <ErrorState message={isApiError(teams.error) ? teams.error.message : undefined} onRetry={() => void teams.refetch()} />
        ) : (
          <TeamsTab departmentId={id} teams={teams.data} canManage={canTeams} departmentArchived={archived} />
        ))}
      {tab === "categories" && canTaxonomy && <CategoriesTab departmentId={id} canManage={canTaxonomy} archived={archived} />}
      {tab === "forms" && canForms && <FormsTab departmentId={id} canManage={canForms} archived={archived} />}
      {archive.dialog}
    </div>
  );
}
