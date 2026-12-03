"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";

import { Button, Field, inputClass } from "~/components/ui";
import { request } from "~/lib/api/client";
import { isApiError } from "~/lib/api/errors";

const candidatesSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      firstName: z.string(),
      lastName: z.string(),
      email: z.string().nullable(),
      phone: z.string(),
      directorate: z.string().nullable().optional(),
      locationId: z.number().nullable().optional(),
      deactivated: z.boolean().optional(),
    }),
  ),
});
export type Candidate = z.infer<typeof candidatesSchema>["items"][number];

export interface NewRequesterInput {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  directorate?: string;
}

/** Who the complaint is for: a person found by lookup, or a new walk-in. */
export type Requester = { kind: "existing"; candidate: Candidate } | { kind: "new"; value: NewRequesterInput };

export const lookupRequester = (by: "email" | "phone", value: string) =>
  request("/complaints/requester-lookup", { query: { [by]: value }, schema: candidatesSchema });

interface Props {
  value: Requester | null;
  onChange: (r: Requester | null) => void;
  error?: string;
  /** Set by the screen when a new person's email already exists (409): back to lookup. */
  notice?: string | null;
}

export function RequesterStep({ value, onChange, error, notice }: Props) {
  const [by, setBy] = useState<"email" | "phone">("email");
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [draft, setDraft] = useState<NewRequesterInput>({ firstName: "", lastName: "", phone: "" });
  const [draftErrors, setDraftErrors] = useState<Record<string, string>>({});

  const lookup = useMutation({ mutationFn: () => lookupRequester(by, query.trim()), onMutate: () => setSearched(false), onSuccess: () => setSearched(true) });
  const candidates = lookup.data?.items ?? [];

  const search = () => {
    if (lookup.isPending || query.trim() === "") return;
    onChange(null);
    setRegistering(false);
    lookup.mutate();
  };

  const saveNew = () => {
    const errs: Record<string, string> = {};
    if (!draft.firstName.trim()) errs.firstName = "Enter a first name.";
    if (!draft.lastName.trim()) errs.lastName = "Enter a last name.";
    if (!draft.phone.trim()) errs.phone = "Enter a phone number.";
    setDraftErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const clean = (s?: string) => (s?.trim() ? s.trim() : undefined);
    onChange({
      kind: "new",
      value: {
        firstName: draft.firstName.trim(),
        lastName: draft.lastName.trim(),
        phone: draft.phone.trim(),
        ...(clean(draft.email) ? { email: clean(draft.email) } : {}),
        ...(clean(draft.directorate) ? { directorate: clean(draft.directorate) } : {}),
      },
    });
  };

  if (value) {
    const name = value.kind === "existing" ? `${value.candidate.firstName} ${value.candidate.lastName}` : `${value.value.firstName} ${value.value.lastName} (new)`;
    return (
      <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3">
        <p className="text-sm">
          Filing for <span className="font-medium">{name}</span>
        </p>
        <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
          Change
        </Button>
      </div>
    );
  }

  return (
    <fieldset className="space-y-3 rounded-lg border border-gray-200 bg-white p-3">
      <legend className="px-1 text-sm font-medium text-gray-700">Who is this for?</legend>
      {notice && (
        <p role="alert" className="text-sm text-red-600">
          {notice}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Find by" className="w-28">
          <select className={inputClass} value={by} onChange={(e) => setBy(e.target.value as "email" | "phone")}>
            <option value="email">Email</option>
            <option value="phone">Phone</option>
          </select>
        </Field>
        <Field label={by === "email" ? "Email address" : "Phone number"} className="min-w-48 flex-1" error={error}>
          <input
            className={inputClass}
            type={by === "email" ? "email" : "tel"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                search();
              }
            }}
          />
        </Field>
        <Button variant="secondary" loading={lookup.isPending} onClick={search} disabled={query.trim() === ""}>
          Search
        </Button>
      </div>

      {lookup.isError && (
        <p role="alert" className="text-sm text-red-600">
          {isApiError(lookup.error) ? lookup.error.message : "The search failed. Try again."}
        </p>
      )}

      {searched && candidates.length > 0 && (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
          {candidates.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 p-2 text-sm">
              <span>
                <span className="font-medium">
                  {c.firstName} {c.lastName}
                </span>
                <span className="block text-xs text-gray-500">
                  {[c.email, c.phone, c.directorate].filter(Boolean).join(" · ")}
                </span>
                {c.deactivated && <span className="text-xs text-red-600">Deactivated account</span>}
              </span>
              <Button size="sm" variant="secondary" disabled={c.deactivated} onClick={() => onChange({ kind: "existing", candidate: c })}>
                Choose
              </Button>
            </li>
          ))}
        </ul>
      )}

      {searched && candidates.length === 0 && !registering && (
        <div className="text-sm text-gray-600">
          Nobody was found.{" "}
          <Button variant="ghost" size="sm" onClick={() => { setRegistering(true); setDraft((d) => ({ ...d, ...(by === "email" ? { email: query.trim() } : { phone: query.trim() }) })); }}>
            Register a new person
          </Button>
        </div>
      )}

      {registering && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="First name" required error={draftErrors.firstName}>
            <input className={inputClass} value={draft.firstName} onChange={(e) => setDraft({ ...draft, firstName: e.target.value })} />
          </Field>
          <Field label="Last name" required error={draftErrors.lastName}>
            <input className={inputClass} value={draft.lastName} onChange={(e) => setDraft({ ...draft, lastName: e.target.value })} />
          </Field>
          <Field label="Phone" required error={draftErrors.phone}>
            <input className={inputClass} type="tel" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
          </Field>
          <Field label="Email">
            <input className={inputClass} type="email" value={draft.email ?? ""} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
          </Field>
          <Field label="Directorate" className="sm:col-span-2">
            <input className={inputClass} value={draft.directorate ?? ""} onChange={(e) => setDraft({ ...draft, directorate: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Button onClick={saveNew}>Use this person</Button>
          </div>
        </div>
      )}
    </fieldset>
  );
}
