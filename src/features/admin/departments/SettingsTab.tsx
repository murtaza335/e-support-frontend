"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { Button, Field, Select, inputClass } from "~/components/ui";
import { isApiError } from "~/lib/api/errors";
import { PRIORITY_LABEL } from "~/lib/labels";

import { ALL_PRIORITIES, departmentKeys, saveSettings, setTriageTeam, type Department, type DepartmentSettings, type Team } from "./api";

const Check = ({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) => (
  <label className="flex items-center gap-2 text-sm text-gray-800">
    <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);

export function SettingsTab({
  department,
  teams,
  canEdit,
  saved = false,
  onSaved,
}: {
  department: Department;
  teams: Team[];
  canEdit: boolean;
  /** True for a few seconds after a save. Owned by the page, because this form is re-created on save. */
  saved?: boolean;
  onSaved?: () => void;
}) {
  const queryClient = useQueryClient();
  const initial = department.settings;
  const [draft, setDraft] = useState<DepartmentSettings | null>(initial ?? null);
  const [days, setDays] = useState(String(initial?.resolutionWindowDays ?? ""));
  const [problem, setProblem] = useState<string | null>(null);
  const [triage, setTriage] = useState(department.triageTeamId ? String(department.triageTeamId) : "");

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: departmentKeys.all });
    onSaved?.();
  };
  const save = useMutation({ mutationFn: (s: DepartmentSettings) => saveSettings(department.id, s), onSuccess: refresh });
  const triageSave = useMutation({ mutationFn: (id: number | null) => setTriageTeam(department.id, id), onSuccess: refresh });

  if (!draft) return <p className="text-sm text-gray-600">The settings of this department could not be read.</p>;

  const togglePriority = (p: string, on: boolean) => {
    const next = on ? [...draft.allowedPriorities, p] : draft.allowedPriorities.filter((x) => x !== p);
    // Keep the default among the allowed ones.
    const defaultPriority = next.includes(draft.defaultPriority) ? draft.defaultPriority : (next[0] ?? draft.defaultPriority);
    setDraft({ ...draft, allowedPriorities: ALL_PRIORITIES.filter((x) => next.includes(x)), defaultPriority });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (save.isPending) return;
    const n = Number(days);
    if (!Number.isInteger(n) || n < 1 || n > 30) return setProblem("The resolution window must be a whole number of days from 1 to 30.");
    if (draft.allowedPriorities.length === 0) return setProblem("Allow at least one priority.");
    setProblem(null);
    save.mutate({ ...draft, resolutionWindowDays: n });
  };

  const liveTeams = teams.filter((t) => !t.archivedAt);

  return (
    <div className="max-w-xl space-y-6">
      {saved && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          Saved.
        </p>
      )}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Resolution window (days)" hint="1 to 30" required>
          <input className={inputClass} inputMode="numeric" value={days} disabled={!canEdit} onChange={(e) => setDays(e.target.value)} />
        </Field>
        <fieldset className="space-y-1">
          <legend className="mb-1 text-sm font-medium text-gray-700">Allowed priorities</legend>
          {ALL_PRIORITIES.map((p) => (
            <Check key={p} label={PRIORITY_LABEL[p]} checked={draft.allowedPriorities.includes(p)} disabled={!canEdit} onChange={(on) => togglePriority(p, on)} />
          ))}
        </fieldset>
        <Field label="Default priority">
          <Select
            value={draft.defaultPriority}
            disabled={!canEdit}
            onChange={(e) => setDraft({ ...draft, defaultPriority: e.target.value })}
            options={draft.allowedPriorities.map((p) => ({ value: p, label: PRIORITY_LABEL[p as keyof typeof PRIORITY_LABEL] ?? p }))}
          />
        </Field>
        <Check label="Feedback is required before a complaint can be closed" checked={draft.feedbackRequiredToClose} disabled={!canEdit} onChange={(v) => setDraft({ ...draft, feedbackRequiredToClose: v })} />
        <fieldset className="space-y-1">
          <legend className="mb-1 text-sm font-medium text-gray-700">Who can file here</legend>
          <Check label="People can file for themselves" checked={draft.submission.selfService} disabled={!canEdit} onChange={(v) => setDraft({ ...draft, submission: { ...draft.submission, selfService: v } })} />
          <Check label="The complaint cell can file for others" checked={draft.submission.onBehalf} disabled={!canEdit} onChange={(v) => setDraft({ ...draft, submission: { ...draft.submission, onBehalf: v } })} />
        </fieldset>
        {problem && (
          <p role="alert" className="text-sm text-red-600">
            {problem}
          </p>
        )}
        {save.isError && (
          <p role="alert" className="text-sm text-red-600">
            {isApiError(save.error) ? save.error.message : "Could not save the settings."}
          </p>
        )}
        {canEdit && (
          <Button type="submit" loading={save.isPending}>
            Save settings
          </Button>
        )}
      </form>

      <div className="space-y-2 border-t border-gray-100 pt-4">
        <Field label="Triage team" hint="Complaints in categories with no team go here.">
          <Select
            placeholder="No triage team"
            value={triage}
            disabled={!canEdit}
            onChange={(e) => setTriage(e.target.value)}
            options={liveTeams.map((t) => ({ value: t.id, label: t.name }))}
          />
        </Field>
        {canEdit && (
          <Button
            variant="secondary"
            loading={triageSave.isPending}
            disabled={triage === (department.triageTeamId ? String(department.triageTeamId) : "")}
            onClick={() => triageSave.mutate(triage === "" ? null : Number(triage))}
          >
            Save triage team
          </Button>
        )}
        {triageSave.isError && (
          <p role="alert" className="text-sm text-red-600">
            {isApiError(triageSave.error) ? triageSave.error.message : "Could not save the triage team."}
          </p>
        )}
      </div>
    </div>
  );
}
