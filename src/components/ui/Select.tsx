import type { SelectHTMLAttributes } from "react";

import { cn } from "~/lib/cn";

import { inputClass } from "./Field";

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  options: SelectOption[];
  /** Text of an empty first choice, for optional filters. */
  placeholder?: string;
}

/** Native select: accessible and works on phones. */
export function Select({ options, placeholder, className, ...rest }: SelectProps) {
  return (
    <select className={cn(inputClass, "pr-8", className)} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
