import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";

import { cn } from "~/lib/cn";

export const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-gray-50 disabled:text-gray-500";

export interface FieldProps {
  label: string;
  /** One form control. It receives the id and accessibility attributes. */
  children: ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>;
  error?: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
}

/** Label, control, hint and error message, wired together for screen readers. */
export function Field({ label, children, error, hint, required, className }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const control = isValidElement(children)
    ? cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? noteId : undefined,
      })
    : children;

  return (
    <div className={cn("space-y-1", className)}>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="ml-0.5 text-red-500" aria-hidden>*</span>}
      </label>
      {control}
      {(error ?? hint) && (
        <p id={noteId} className={cn("text-xs", error ? "text-red-600" : "text-gray-500")} role={error ? "alert" : undefined}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
