"use client";

import { Field, Select, inputClass, Button } from "~/components/ui";
import { PRIORITIES } from "../types";
import { PRIORITY_LABEL } from "~/lib/labels";
import { hasActiveFilters, type ComplaintFilters } from "../filters";

export interface ComplaintFiltersBarProps {
  filters: ComplaintFilters;
  onChange: (patch: Partial<ComplaintFilters>) => void;
  onClear: () => void;
  /** Extra controls for the team queue (team and category filters, task 3.1). */
  extra?: React.ReactNode;
}

export function ComplaintFiltersBar({ filters, onChange, onClear, extra }: ComplaintFiltersBarProps) {
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-3">
      <Field label="Priority" className="w-36">
        <Select
          placeholder="Any"
          value={filters.priority ?? ""}
          onChange={(e) => onChange({ priority: e.target.value || undefined, page: undefined })}
          options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))}
        />
      </Field>
      {extra}
      <Field label="From" className="w-40">
        <input
          type="date"
          className={inputClass}
          value={filters.from ?? ""}
          max={filters.to}
          onChange={(e) => onChange({ from: e.target.value || undefined, page: undefined })}
        />
      </Field>
      <Field label="To" className="w-40">
        <input
          type="date"
          className={inputClass}
          value={filters.to ?? ""}
          min={filters.from}
          onChange={(e) => onChange({ to: e.target.value || undefined, page: undefined })}
        />
      </Field>
      {hasActiveFilters(filters) && (
        <Button variant="ghost" size="sm" onClick={onClear}>
          Clear
        </Button>
      )}
    </div>
  );
}
