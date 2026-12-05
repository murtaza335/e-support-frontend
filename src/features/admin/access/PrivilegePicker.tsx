"use client";

import { PRIVILEGE_KEYS } from "~/features/permissions/keys";
import { privilegeDescription, privilegeLabel } from "~/features/permissions/labels";

import { GLOBAL_ONLY_KEYS } from "./api";

const GROUP_LABEL: Record<string, string> = {
  complaint: "Complaints",
  taxonomy: "Categories",
  form: "Forms",
  department: "Departments",
  team: "Teams",
  role: "Roles and access",
  user: "Users",
  availability: "Availability",
  analytics: "Analytics",
  audit: "Audit",
  access_review: "Access review",
};

const groupOf = (key: string) => key.split(".")[0]!;

export const PRIVILEGE_GROUPS: { id: string; label: string; keys: string[] }[] = Object.values(
  PRIVILEGE_KEYS.reduce<Record<string, { id: string; label: string; keys: string[] }>>((acc, k) => {
    const id = groupOf(k);
    (acc[id] ??= { id, label: GROUP_LABEL[id] ?? id, keys: [] }).keys.push(k);
    return acc;
  }, {}),
);

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
  /** A department role cannot hold global-only keys. */
  departmentScope: boolean;
  disabled?: boolean;
}

export function PrivilegePicker({ value, onChange, departmentScope, disabled }: Props) {
  const selected = new Set(value);
  const toggle = (key: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(key);
    else next.delete(key);
    onChange(PRIVILEGE_KEYS.filter((k) => next.has(k)));
  };
  return (
    <div className="space-y-3">
      {PRIVILEGE_GROUPS.map((g) => (
        <fieldset key={g.id}>
          <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{g.label}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {g.keys.map((k) => {
              const blocked = departmentScope && GLOBAL_ONLY_KEYS.includes(k);
              const description = privilegeDescription(k);
              return (
                <label key={k} className={`flex items-start gap-2 text-sm ${blocked ? "text-gray-400" : "text-gray-800"}`} title={blocked ? "Only for global roles" : undefined}>
                  <input className="mt-1" type="checkbox" checked={selected.has(k) && !blocked} disabled={disabled === true || blocked} onChange={(e) => toggle(k, e.target.checked)} />
                  <span>
                    <span className="block font-medium">{privilegeLabel(k)}</span>
                    {description ? <span className="block text-xs text-gray-500">{description}</span> : null}
                    <span className="block font-mono text-[11px] text-gray-400">{k}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
