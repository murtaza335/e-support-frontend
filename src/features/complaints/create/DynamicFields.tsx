"use client";

import { Field, Select, inputClass } from "~/components/ui";

import { TEXT_MAX, type Answers, type FormField } from "./form";

export interface DynamicFieldsProps {
  fields: FormField[];
  answers: Answers;
  errors: Record<string, string>;
  onChange: (key: string, value: string) => void;
}

/** Renders each question by its type. Errors are keyed by the question's `key`. */
export function DynamicFields({ fields, answers, errors, onChange }: DynamicFieldsProps) {
  if (fields.length === 0) return null;
  return (
    <div className="space-y-4">
      {fields.map((f) => {
        const value = answers[f.key] ?? "";
        return (
          <Field key={f.key} label={f.label} required={f.required} hint={f.helpText ?? undefined} error={errors[f.key]}>
            {f.type === "select" ? (
              <Select
                placeholder="Choose…"
                value={value}
                onChange={(e) => onChange(f.key, e.target.value)}
                options={(f.options ?? []).map((o) => ({ value: o.value, label: o.label }))}
              />
            ) : f.type === "yes_no" ? (
              <Select
                placeholder="Choose…"
                value={value}
                onChange={(e) => onChange(f.key, e.target.value)}
                options={[
                  { value: "yes", label: "Yes" },
                  { value: "no", label: "No" },
                ]}
              />
            ) : (
              <input
                className={inputClass}
                type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                inputMode={f.type === "number" ? "decimal" : undefined}
                maxLength={f.type === "text" ? TEXT_MAX : undefined}
                value={value}
                onChange={(e) => onChange(f.key, e.target.value)}
              />
            )}
          </Field>
        );
      })}
    </div>
  );
}
