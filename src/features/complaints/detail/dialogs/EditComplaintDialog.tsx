"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Button, Dialog, Field, Select, inputClass } from "~/components/ui";
import { PRIORITY_LABEL } from "~/lib/labels";

import { editComplaint } from "../../actions-api";
import { fetchLocations, fetchNodeForm } from "../../create/api";
import { DynamicFields } from "../../create/DynamicFields";
import { DESCRIPTION_MAX, TITLE_MAX, type Answers } from "../../create/form";
import { useDepartmentSettings } from "../../lookups";
import { PRIORITIES, type Priority } from "../../types";
import { errorText } from "../ActionDialogs";
import { useComplaintMutation } from "../useComplaintMutation";
import type { DialogProps } from "./AssignWorkersDialog";
import { buildEditBody, initialAnswers, splitAnswers } from "./edit-diff";

/** Edit title, description, priority, location and answers. Answers are checked against the form the complaint was filed with. */
export function EditComplaintDialog({ detail, open, onClose }: DialogProps) {
  const c = detail.complaint;
  const nodeId = c.nodePath[c.nodePath.length - 1]?.id;

  const [title, setTitle] = useState(c.title);
  const [description, setDescription] = useState(c.description ?? "");
  const [priority, setPriority] = useState<string>(c.priority);
  const [locationId, setLocationId] = useState(c.location ? String(c.location.id) : "");
  const [answers, setAnswers] = useState<Answers>(() => initialAnswers(c.customFields));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const settings = useDepartmentSettings(c.department.id, open);
  const locations = useQuery({ queryKey: ["locations"], queryFn: fetchLocations, staleTime: 5 * 60_000, enabled: open });
  const form = useQuery({
    queryKey: ["node-form", nodeId],
    queryFn: () => fetchNodeForm(nodeId!),
    enabled: open && nodeId !== undefined,
    retry: false,
  });

  const { editable, readOnly } = splitAnswers(c.customFields, form.data?.fields);
  const allowed = (settings.data?.settings?.allowedPriorities ?? PRIORITIES) as string[];
  const priorityOptions = Array.from(new Set([...allowed, c.priority])).map((p) => ({
    value: p,
    label: PRIORITY_LABEL[p as Priority] ?? p,
  }));

  const save = useComplaintMutation(c.id, (body: NonNullable<ReturnType<typeof buildEditBody>["body"]>) => editComplaint(c.id, body));

  const submit = () => {
    if (save.isPending) return;
    const { body, errors: found } = buildEditBody(c, c.version, { title, description, priority, locationId, answers }, editable);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (!body) return onClose(); // nothing changed: nothing to send
    save.mutate(body, { onSuccess: onClose });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !save.isPending && onClose()}
      title="Edit complaint"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Save changes
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Title" required error={errors.title}>
          <input className={inputClass} maxLength={TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Description" hint={`${description.length}/${DESCRIPTION_MAX}`}>
          <textarea className={inputClass} rows={4} maxLength={DESCRIPTION_MAX} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Priority">
            <Select value={priority} onChange={(e) => setPriority(e.target.value)} options={priorityOptions} />
          </Field>
          <Field label="Location">
            <Select
              placeholder={locations.isPending ? "Loading…" : "Choose a location"}
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              options={(locations.data?.locations ?? []).map((l) => ({ value: l.id, label: l.name }))}
            />
          </Field>
        </div>
        <DynamicFields
          fields={editable}
          answers={answers}
          errors={errors}
          onChange={(key, value) => {
            setAnswers((a) => ({ ...a, [key]: value }));
            setErrors(({ [key]: _gone, ...rest }) => rest);
          }}
        />
        {readOnly.length > 0 && (
          <dl className="space-y-1 rounded-lg bg-gray-50 p-3 text-sm">
            <dt className="text-xs font-medium text-gray-500">Answers that can no longer be edited</dt>
            {readOnly.map((a) => (
              <dd key={a.key} className="text-gray-700">
                {a.label}: <span className="font-medium">{a.valueLabel ?? (a.value === null ? "—" : String(a.value))}</span>
              </dd>
            ))}
          </dl>
        )}
        {save.isError && (
          <p role="alert" className="text-sm text-red-600">
            {errorText(save.error)}
          </p>
        )}
      </div>
    </Dialog>
  );
}
