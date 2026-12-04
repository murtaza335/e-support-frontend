"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Badge, Button, Dialog, EmptyState, ErrorState, Field, Select, Skeleton, inputClass } from "~/components/ui";
import { isApiError } from "~/lib/api/errors";

import { ErrorLine } from "../common/ErrorLine";
import { fetchTaxonomy, flattenLive, taxonomyKeys } from "../taxonomy/api";
import {
  FIELD_TYPES,
  TYPE_LABEL,
  createField,
  fetchForm,
  formKeys,
  reorderFields,
  retireField,
  updateField,
  type AdminField,
  type FieldEdit,
  type FieldType,
} from "./api";

type Dialogs = { kind: "add" } | { kind: "edit"; field: AdminField } | { kind: "retire"; field: AdminField } | null;

export function FormsTab({ departmentId, canManage, archived }: { departmentId: number; canManage: boolean; archived: boolean }) {
  const queryClient = useQueryClient();
  const [showRetired, setShowRetired] = useState(false);
  const [dialog, setDialog] = useState<Dialogs>(null);
  const editable = canManage && !archived;

  const form = useQuery({ queryKey: formKeys.one(departmentId, showRetired), queryFn: () => fetchForm(departmentId, showRetired) });
  // Category names are a nicety: a form manager without taxonomy rights still gets the fields.
  const tree = useQuery({ queryKey: taxonomyKeys.tree(departmentId), queryFn: () => fetchTaxonomy(departmentId), retry: false });
  const categories = tree.data ? flattenLive(tree.data.nodes) : [];
  const labelOf = (nodeId: number | null) => (nodeId === null ? "Every category in this department" : (categories.find((c) => c.id === nodeId)?.label ?? `Category ${nodeId}`));

  const refresh = () => void queryClient.invalidateQueries({ queryKey: formKeys.all(departmentId) });
  const reorder = useMutation({
    mutationFn: ({ nodeId, ids }: { nodeId: number | null; ids: number[] }) => reorderFields(departmentId, nodeId, ids),
    onSuccess: refresh,
  });

  if (form.isPending) return <Skeleton className="h-40 w-full" />;
  if (form.isError) return <ErrorState message={isApiError(form.error) ? form.error.message : undefined} onRetry={() => void form.refetch()} />;

  const move = (nodeId: number | null, live: AdminField[], index: number, delta: -1 | 1) => {
    const ids = live.map((f) => f.id);
    const j = index + delta;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j]!, ids[index]!];
    reorder.mutate({ nodeId, ids });
  };

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={showRetired} onChange={(e) => setShowRetired(e.target.checked)} />
          Show retired questions
        </label>
        {editable && <Button onClick={() => setDialog({ kind: "add" })}>Add question</Button>}
      </div>
      <ErrorLine error={reorder.error} />

      {form.data.groups.every((g) => g.fields.length === 0) ? (
        <EmptyState title="No questions yet" />
      ) : (
        form.data.groups
          .filter((g) => g.fields.length > 0)
          .map((g) => {
            const live = g.fields.filter((f) => !f.retiredAt);
            return (
              <section key={g.nodeId ?? "all"}>
                <h3 className="mb-1 text-sm font-medium text-gray-700">{labelOf(g.nodeId)}</h3>
                <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
                  {g.fields.map((f) => {
                    const index = live.findIndex((l) => l.id === f.id);
                    return (
                      <li key={f.id} className="flex flex-wrap items-start justify-between gap-2 p-3">
                        <span className="text-sm">
                          <span className={f.retiredAt ? "text-gray-400 line-through" : "font-medium text-gray-900"}>{f.label}</span>{" "}
                          <Badge tone="gray">{TYPE_LABEL[f.type]}</Badge> {f.required && <Badge tone="blue">Required</Badge>} {f.retiredAt && <Badge tone="gray">Retired</Badge>}
                          <span className="block font-mono text-xs text-gray-500">{f.key}</span>
                        </span>
                        {editable && !f.retiredAt && (
                          <span className="flex gap-1">
                            <Button size="sm" variant="ghost" disabled={index <= 0 || reorder.isPending} onClick={() => move(g.nodeId, live, index, -1)} aria-label={`Move ${f.label} up`}>
                              ↑
                            </Button>
                            <Button size="sm" variant="ghost" disabled={index === live.length - 1 || reorder.isPending} onClick={() => move(g.nodeId, live, index, 1)} aria-label={`Move ${f.label} down`}>
                              ↓
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => setDialog({ kind: "edit", field: f })} aria-label={`Edit ${f.label}`}>
                              Edit
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => setDialog({ kind: "retire", field: f })} aria-label={`Retire ${f.label}`}>
                              Retire
                            </Button>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })
      )}

      {dialog?.kind === "add" && <AddDialog departmentId={departmentId} categories={categories} onClose={() => setDialog(null)} onDone={refresh} />}
      {dialog?.kind === "edit" && <EditDialog field={dialog.field} onClose={() => setDialog(null)} onDone={refresh} />}
      {dialog?.kind === "retire" && <RetireDialog field={dialog.field} onClose={() => setDialog(null)} onDone={refresh} />}
    </div>
  );
}

type OptionRow = { value?: string; label: string };

function OptionsEditor({ rows, onChange }: { rows: OptionRow[]; onChange: (r: OptionRow[]) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium text-gray-700">Choices</legend>
      {rows.map((r, i) => (
        <div key={r.value ?? `new-${i}`} className="flex gap-2">
          <input className={inputClass} aria-label={`Choice ${i + 1}`} value={r.label} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
          <Button variant="ghost" size="sm" onClick={() => onChange(rows.filter((_x, j) => j !== i))} aria-label={`Remove choice ${i + 1}`}>
            Remove
          </Button>
        </div>
      ))}
      <Button variant="secondary" size="sm" onClick={() => onChange([...rows, { label: "" }])}>
        Add choice
      </Button>
    </fieldset>
  );
}

function AddDialog({ departmentId, categories, onClose, onDone }: { departmentId: number; categories: { id: number; label: string }[]; onClose: () => void; onDone: () => void }) {
  const [nodeId, setNodeId] = useState("all");
  const [label, setLabel] = useState("");
  const [help, setHelp] = useState("");
  const [type, setType] = useState<FieldType>("text");
  const [required, setRequired] = useState(false);
  const [options, setOptions] = useState<OptionRow[]>([{ label: "" }, { label: "" }]);
  const [problem, setProblem] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () =>
      createField(departmentId, {
        nodeId: nodeId === "all" ? null : Number(nodeId),
        label: label.trim(),
        ...(help.trim() ? { helpText: help.trim() } : {}),
        type,
        required,
        ...(type === "select" ? { options: options.map((o) => ({ label: o.label.trim() })) } : {}),
      }),
    onSuccess: () => {
      onDone();
      onClose();
    },
  });

  const submit = () => {
    if (save.isPending) return;
    if (label.trim() === "") return setProblem("Enter the question.");
    if (type === "select") {
      const labels = options.map((o) => o.label.trim());
      if (labels.length === 0 || labels.some((l) => l === "")) return setProblem("Give every choice a name, or remove the empty ones.");
      if (new Set(labels.map((l) => l.toLowerCase())).size !== labels.length) return setProblem("Choices must have different names.");
    }
    setProblem(null);
    save.mutate();
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && !save.isPending && onClose()}
      title="Add a question"
      description="The type cannot be changed after the question is created."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Add question
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Asked in">
          <Select value={nodeId} onChange={(e) => setNodeId(e.target.value)} options={[{ value: "all", label: "Every category in this department" }, ...categories.map((c) => ({ value: c.id, label: c.label }))]} />
        </Field>
        <Field label="Question" required>
          <input className={inputClass} value={label} onChange={(e) => setLabel(e.target.value)} />
        </Field>
        <Field label="Help text">
          <input className={inputClass} value={help} onChange={(e) => setHelp(e.target.value)} />
        </Field>
        <Field label="Type">
          <Select value={type} onChange={(e) => setType(e.target.value as FieldType)} options={FIELD_TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }))} />
        </Field>
        {type === "select" && <OptionsEditor rows={options} onChange={setOptions} />}
        <label className="flex items-center gap-2 text-sm text-gray-800">
          <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} />
          An answer is required
        </label>
        {problem && (
          <p role="alert" className="text-sm text-red-600">
            {problem}
          </p>
        )}
        <ErrorLine error={save.error} />
      </div>
    </Dialog>
  );
}

function EditDialog({ field, onClose, onDone }: { field: AdminField; onClose: () => void; onDone: () => void }) {
  const [label, setLabel] = useState(field.label);
  const [help, setHelp] = useState(field.helpText ?? "");
  const [required, setRequired] = useState(field.required);
  const live = (field.options ?? []).filter((o) => !o.retired);
  const [options, setOptions] = useState<OptionRow[]>(live.map((o) => ({ value: o.value, label: o.label })));
  const [problem, setProblem] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: (body: FieldEdit) => updateField(field.id, body),
    onSuccess: () => {
      onDone();
      onClose();
    },
  });

  const submit = () => {
    if (save.isPending) return;
    if (label.trim() === "") return setProblem("Enter the question.");
    const body: FieldEdit = {};
    if (label.trim() !== field.label) body.label = label.trim();
    if (help.trim() !== (field.helpText ?? "")) body.helpText = help.trim() === "" ? null : help.trim();
    if (required !== field.required) body.required = required;
    if (field.type === "select") {
      const labels = options.map((o) => o.label.trim());
      if (labels.length === 0 || labels.some((l) => l === "")) return setProblem("Give every choice a name, or remove the empty ones.");
      if (new Set(labels.map((l) => l.toLowerCase())).size !== labels.length) return setProblem("Choices must have different names.");
      const before = JSON.stringify(live.map((o) => [o.value, o.label]));
      const after = JSON.stringify(options.map((o) => [o.value, o.label.trim()]));
      // The whole list is sent. A choice left out is retired for good; one without a value is new.
      if (before !== after) body.options = options.map((o) => ({ ...(o.value !== undefined ? { value: o.value } : {}), label: o.label.trim() }));
    }
    if (Object.keys(body).length === 0) return onClose();
    setProblem(null);
    save.mutate(body);
  };

  const removed = live.filter((o) => !options.some((x) => x.value === o.value));

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && !save.isPending && onClose()}
      title={`Edit ${field.label}`}
      description={`${TYPE_LABEL[field.type]}. The type cannot be changed.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Question" required>
          <input className={inputClass} value={label} onChange={(e) => setLabel(e.target.value)} />
        </Field>
        <Field label="Help text">
          <input className={inputClass} value={help} onChange={(e) => setHelp(e.target.value)} />
        </Field>
        {field.type === "select" && <OptionsEditor rows={options} onChange={setOptions} />}
        {removed.length > 0 && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Removing a choice retires it for good. Older complaints keep their answer.</p>}
        <label className="flex items-center gap-2 text-sm text-gray-800">
          <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} />
          An answer is required
        </label>
        {problem && (
          <p role="alert" className="text-sm text-red-600">
            {problem}
          </p>
        )}
        <ErrorLine error={save.error} />
      </div>
    </Dialog>
  );
}

function RetireDialog({ field, onClose, onDone }: { field: AdminField; onClose: () => void; onDone: () => void }) {
  const retire = useMutation({
    mutationFn: () => retireField(field.id),
    onSuccess: () => {
      onDone();
      onClose();
    },
  });
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && !retire.isPending && onClose()}
      title={`Retire ${field.label}?`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={retire.isPending}>
            Cancel
          </Button>
          <Button variant="danger" loading={retire.isPending} onClick={() => !retire.isPending && retire.mutate()}>
            Retire question
          </Button>
        </>
      }
    >
      <p className="text-sm text-gray-700">People will no longer be asked this. This is final: a retired question cannot be brought back. Answers already given are kept.</p>
      <div className="mt-3">
        <ErrorLine error={retire.error} />
      </div>
    </Dialog>
  );
}
