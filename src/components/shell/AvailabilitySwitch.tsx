"use client";

import { Select } from "~/components/ui";
import { useSetMyAvailability } from "~/features/permissions/availability";
import type { Availability } from "~/features/permissions/types";

const LABEL: Record<Availability, string> = { active: "Active", busy: "Busy", inactive: "Inactive" };

export interface AvailabilitySwitchProps {
  override: Availability | null;
  effective: Availability;
}

/** Shows the effective value; choosing "Automatic" clears the override with null (guide 5.5). */
export function AvailabilitySwitch({ override, effective }: AvailabilitySwitchProps) {
  const set = useSetMyAvailability();
  return (
    <Select
      aria-label="Availability"
      className="w-auto py-1.5 text-xs sm:text-sm"
      disabled={set.isPending}
      value={override ?? "auto"}
      onChange={(e) => set.mutate(e.target.value === "auto" ? null : (e.target.value as Availability))}
      options={[
        { value: "auto", label: `Automatic (${LABEL[effective]})` },
        { value: "active", label: LABEL.active },
        { value: "busy", label: LABEL.busy },
        { value: "inactive", label: LABEL.inactive },
      ]}
    />
  );
}
