"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import { AttachmentPicker } from "~/components/attachments/AttachmentPicker";
import { useAttachmentDrafts } from "~/components/attachments/useAttachmentDrafts";
import { Button, EmptyState, ErrorState, Field, Select, Skeleton, inputClass } from "~/components/ui";
import { useMetadata, useSubmittable } from "~/features/permissions/hooks";
import { getInvalidFields, hasStatus, isApiError } from "~/lib/api/errors";

import { createComplaint, fetchDepartmentTree, fetchLocations, fetchNodeForm } from "./api";
import { CategoryPicker } from "./CategoryPicker";
import { DynamicFields } from "./DynamicFields";
import { RequesterStep, type Requester } from "./RequesterStep";
import {
  DESCRIPTION_MAX,
  TITLE_MAX,
  buildCustomFields,
  chosenNode,
  invalidFieldMessage,
  type Answers,
} from "./form";

export function CreateComplaintScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const submittable = useSubmittable();
  const user = useMetadata().data?.user;
  const drafts = useAttachmentDrafts();

  const [departmentId, setDepartmentId] = useState<number | null>(null);
  const [path, setPath] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Answers>({});
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationId, setLocationId] = useState<string>("");
  const [mode, setMode] = useState<"self" | "on_behalf">("self");
  const [requester, setRequester] = useState<Requester | null>(null);
  const [requesterNotice, setRequesterNotice] = useState<string | null>(null);

  // Only departments that accept the chosen way of filing.
  const canOnBehalf = (submittable.data ?? []).some((d) => d.modes.includes("on_behalf"));
  const canSelf = (submittable.data ?? []).some((d) => d.modes.includes("self"));
  const departments = useMemo(() => (submittable.data ?? []).filter((d) => d.modes.includes(mode)), [submittable.data, mode]);
  useEffect(() => {
    if (departments.length === 1 && departmentId !== departments[0]!.id) setDepartmentId(departments[0]!.id);
    if (departmentId !== null && !departments.some((d) => d.id === departmentId)) setDepartmentId(null);
  }, [departments, departmentId]);
  // Staff who can only file for others start in that mode.
  useEffect(() => {
    if (submittable.data && !canSelf && canOnBehalf) setMode("on_behalf");
  }, [submittable.data, canSelf, canOnBehalf]);

  // Prefill the location from the user's own, once.
  const userLocation = user?.locationId;
  useEffect(() => {
    if (locationId === "" && userLocation) setLocationId(String(userLocation));
  }, [userLocation, locationId]);

  const tree = useQuery({
    queryKey: ["department-tree", departmentId],
    queryFn: () => fetchDepartmentTree(departmentId!),
    enabled: departmentId !== null,
  });
  const locations = useQuery({ queryKey: ["locations"], queryFn: fetchLocations, staleTime: 5 * 60_000 });
  const node = tree.data ? chosenNode(tree.data.nodes, path) : null;
  const form = useQuery({
    queryKey: ["node-form", node?.id],
    queryFn: () => fetchNodeForm(node!.id),
    enabled: node !== null,
  });
  const fields = form.data?.fields ?? [];

  const create = useMutation({
    mutationFn: createComplaint,
    onSuccess: async (created) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["complaints", "list"] }),
        queryClient.invalidateQueries({ queryKey: ["complaints", "counts"] }),
      ]);
      router.replace(`/complaints/${created.id}`);
    },
    onError: (e) => {
      // 409 for a new person means their email already exists: go back to lookup (guide 5.3).
      if (hasStatus(e, 409) && requester?.kind === "new") {
        setRequester(null);
        setRequesterNotice(isApiError(e) ? `${e.message}. Search for them and choose the existing person.` : null);
        return;
      }
      const invalid = getInvalidFields(e);
      if (invalid.length > 0) {
        // Mark every bad answer by key, keep everything else, and refetch the form in case it changed.
        setServerErrors(Object.fromEntries(invalid.map((f) => [f.key, invalidFieldMessage(f.code)])));
        void form.refetch();
      }
    },
  });

  const setAnswer = (key: string, value: string) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setServerErrors(({ [key]: _gone, ...rest }) => rest);
    setLocalErrors(({ [key]: _gone, ...rest }) => rest);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (create.isPending || drafts.uploading) return; // R4: no idempotency keys
    const errors: Record<string, string> = {};
    if (mode === "on_behalf" && !requester) errors.requester = "Find the person this complaint is for.";
    if (!node) errors.category = "Choose a category you can file under.";
    if (title.trim().length < 1) errors.title = "Enter a title.";
    if (locationId === "") errors.location = "Choose a location.";
    const custom = buildCustomFields(fields, answers);
    setLocalErrors({ ...errors, ...custom.errors });
    setServerErrors({});
    if (Object.keys(errors).length > 0 || Object.keys(custom.errors).length > 0 || !node) return;

    create.mutate({
      nodeId: node.id,
      mode,
      ...(mode === "on_behalf" && requester
        ? requester.kind === "existing"
          ? { requesterId: requester.candidate.id }
          : { newRequester: requester.value }
        : {}),
      title: title.trim(),
      ...(description.trim() ? { description: description.trim() } : {}),
      locationId: Number(locationId),
      ...(Object.keys(custom.values).length > 0 ? { customFields: custom.values } : {}),
      ...(drafts.inputs.length > 0 ? { attachments: drafts.inputs } : {}),
    });
  };

  if (submittable.isLoading) return <Skeleton className="h-64 w-full max-w-2xl" />;
  if (departments.length === 0 && !canOnBehalf) {
    return <EmptyState title="No department accepts complaints from you directly" description="Ask the complaint cell to file on your behalf." />;
  }

  const fieldErrors = { ...localErrors, ...serverErrors };
  const failureMessage = create.isError && !requesterNotice && getInvalidFields(create.error).length === 0 && isApiError(create.error) ? create.error.message : null;

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-5" noValidate>
      <h1 className="text-xl font-semibold text-gray-900">File a complaint</h1>

      {canSelf && canOnBehalf && (
        <div role="radiogroup" aria-label="Who is this for" className="flex gap-4 text-sm">
          {(["self", "on_behalf"] as const).map((m) => (
            <label key={m} className="flex items-center gap-2">
              <input
                type="radio"
                name="mode"
                checked={mode === m}
                onChange={() => {
                  setMode(m);
                  setRequester(null);
                  setPath([]);
                  setAnswers({});
                }}
              />
              {m === "self" ? "Myself" : "Someone else"}
            </label>
          ))}
        </div>
      )}

      {mode === "on_behalf" && <RequesterStep value={requester} onChange={(r) => { setRequester(r); setRequesterNotice(null); setLocalErrors(({ requester: _x, ...rest }) => rest); }} error={fieldErrors.requester} notice={requesterNotice} />}

      {departments.length > 1 && (
        <Field label="Department" required>
          <Select
            placeholder="Choose a department"
            value={departmentId ?? ""}
            onChange={(e) => {
              setDepartmentId(e.target.value === "" ? null : Number(e.target.value));
              setPath([]);
              setAnswers({});
            }}
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
          />
        </Field>
      )}

      {departmentId !== null &&
        (tree.isPending ? (
          <Skeleton className="h-10 w-full" />
        ) : tree.isError ? (
          <ErrorState message={isApiError(tree.error) ? tree.error.message : undefined} onRetry={() => void tree.refetch()} />
        ) : (
          <CategoryPicker
            tree={tree.data.nodes}
            path={path}
            error={fieldErrors.category}
            onChange={(p) => {
              setPath(p);
              setAnswers({});
              setServerErrors({});
            }}
          />
        ))}

      {node && (
        <>
          {form.isPending ? (
            <Skeleton className="h-24 w-full" />
          ) : form.isError ? (
            <ErrorState message={isApiError(form.error) ? form.error.message : undefined} onRetry={() => void form.refetch()} />
          ) : (
            <DynamicFields fields={fields} answers={answers} errors={fieldErrors} onChange={setAnswer} />
          )}

          <Field label="Title" required error={fieldErrors.title}>
            <input className={inputClass} maxLength={TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Description" hint={`${description.length}/${DESCRIPTION_MAX}`}>
            <textarea className={inputClass} rows={5} maxLength={DESCRIPTION_MAX} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Field label="Location" required error={fieldErrors.location}>
            <Select
              placeholder={locations.isPending ? "Loading…" : "Choose a location"}
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              options={(locations.data?.locations ?? []).map((l) => ({ value: l.id, label: l.name }))}
            />
          </Field>

          <div>
            <p className="mb-1 text-sm font-medium text-gray-700">Attachments</p>
            <AttachmentPicker drafts={drafts} />
          </div>

          {failureMessage && (
            <p role="alert" className="text-sm text-red-600">
              {failureMessage}
            </p>
          )}
          {Object.keys(serverErrors).length > 0 && (
            <p role="alert" className="text-sm text-red-600">
              Some answers need attention. Your other answers were kept.
            </p>
          )}

          <Button type="submit" loading={create.isPending} disabled={drafts.uploading || form.isPending}>
            Submit complaint
          </Button>
        </>
      )}
    </form>
  );
}
