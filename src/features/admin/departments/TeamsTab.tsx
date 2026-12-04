"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { Badge, Button, EmptyState, Field, inputClass } from "~/components/ui";
import { isApiError } from "~/lib/api/errors";

import { usePreviewedAction } from "../impact/usePreviewedAction";
import { archiveTeam, createTeam, departmentKeys, updateTeam, type Team } from "./api";

const message = (e: unknown, fallback: string) => (isApiError(e) ? e.message : fallback);

export function TeamsTab({ departmentId, teams, canManage, departmentArchived }: { departmentId: number; teams: Team[]; canManage: boolean; departmentArchived: boolean }) {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: departmentKeys.all });
  const editable = canManage && !departmentArchived;

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<Team | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const create = useMutation({
    mutationFn: () => createTeam(departmentId, { name: name.trim(), ...(description.trim() ? { description: description.trim() } : {}) }),
    onSuccess: () => {
      setName("");
      setDescription("");
      setAdding(false);
      refresh();
    },
  });
  const update = useMutation({
    mutationFn: (t: Team) => updateTeam(t.id, { name: editName.trim(), description: editDescription.trim() }),
    onSuccess: () => {
      setEditing(null);
      refresh();
    },
  });
  const archive = usePreviewedAction<Team>({
    title: "Archive this team?",
    confirmLabel: "Archive team",
    danger: true,
    preview: (t) => archiveTeam(t.id, true),
    apply: (t) => archiveTeam(t.id),
    onDone: refresh,
  });

  const submitNew = (e: FormEvent) => {
    e.preventDefault();
    if (create.isPending || name.trim() === "") return;
    create.mutate();
  };

  const live = teams.filter((t) => !t.archivedAt);
  const archived = teams.filter((t) => t.archivedAt);

  return (
    <div className="max-w-3xl space-y-4">
      {editable && !adding && <Button onClick={() => setAdding(true)}>Add team</Button>}
      {adding && (
        <form onSubmit={submitNew} className="space-y-3 rounded-lg border border-gray-200 bg-white p-3">
          <Field label="Team name" required>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </Field>
          <Field label="Description">
            <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          {create.isError && (
            <p role="alert" className="text-sm text-red-600">
              {message(create.error, "Could not create the team.")}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" loading={create.isPending} disabled={name.trim() === ""}>
              Create team
            </Button>
            <Button variant="ghost" onClick={() => { setAdding(false); create.reset(); }} disabled={create.isPending}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {archive.error != null && (
        <p role="alert" className="text-sm text-red-600">
          {message(archive.error, "Could not check what archiving would do.")}
        </p>
      )}

      {live.length === 0 ? (
        <EmptyState title="No teams yet" />
      ) : (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          {live.map((t) =>
            editing?.id === t.id ? (
              <li key={t.id} className="space-y-3 p-3">
                <Field label="Team name" required>
                  <input className={inputClass} value={editName} onChange={(e) => setEditName(e.target.value)} />
                </Field>
                <Field label="Description">
                  <input className={inputClass} value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                </Field>
                {update.isError && (
                  <p role="alert" className="text-sm text-red-600">
                    {message(update.error, "Could not save the team.")}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button loading={update.isPending} disabled={editName.trim() === ""} onClick={() => update.mutate(t)}>
                    Save
                  </Button>
                  <Button variant="ghost" onClick={() => { setEditing(null); update.reset(); }} disabled={update.isPending}>
                    Cancel
                  </Button>
                </div>
              </li>
            ) : (
              <li key={t.id} className="flex items-center justify-between gap-3 p-3">
                <span>
                  <span className="block text-sm font-medium text-gray-900">{t.name}</span>
                  {t.description && <span className="block text-xs text-gray-500">{t.description}</span>}
                </span>
                {editable && (
                  <span className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => { setEditing(t); setEditName(t.name); setEditDescription(t.description ?? ""); update.reset(); }}>
                      Rename
                    </Button>
                    <Button size="sm" variant="secondary" loading={archive.loading} onClick={() => archive.start(t)} aria-label={`Archive ${t.name}`}>
                      Archive
                    </Button>
                  </span>
                )}
              </li>
            ),
          )}
        </ul>
      )}

      {archived.length > 0 && (
        <section>
          <h3 className="mb-1 text-sm font-medium text-gray-700">Archived teams</h3>
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-gray-50">
            {archived.map((t) => (
              <li key={t.id} className="flex items-center justify-between p-3 text-sm text-gray-600">
                {t.name}
                <Badge tone="gray">Archived</Badge>
              </li>
            ))}
          </ul>
        </section>
      )}
      {archive.dialog}
    </div>
  );
}
