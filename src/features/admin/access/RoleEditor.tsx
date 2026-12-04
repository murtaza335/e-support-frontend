"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button, Dialog, Field, inputClass } from "~/components/ui";

import { ErrorLine } from "../common/ErrorLine";
import { usePreviewedAction } from "../impact/usePreviewedAction";
import { GLOBAL_ONLY_KEYS, accessKeys, createRole, updateRole, type AdminRole, type RoleBody } from "./api";
import { PrivilegePicker } from "./PrivilegePicker";

interface Props {
  open: boolean;
  onClose: () => void;
  /** null means a global role. */
  departmentId: number | null;
  /** Present when editing; absent when creating. */
  role?: AdminRole;
}

/** Create a role, or edit one. An edit is previewed first because it can remove people's access. */
export function RoleEditor({ open, onClose, departmentId, role }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [privileges, setPrivileges] = useState<string[]>(role?.privileges ?? []);
  const [problem, setProblem] = useState<string | null>(null);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: accessKeys.rolesAll });
  const create = useMutation({
    mutationFn: createRole,
    onSuccess: () => {
      refresh();
      onClose();
    },
  });
  const edit = usePreviewedAction<RoleBody>({
    title: "Save these changes?",
    confirmLabel: "Save changes",
    preview: (b) => updateRole(role!.id, b, true),
    apply: (b) => updateRole(role!.id, b),
    onDone: () => {
      refresh();
      onClose();
    },
  });

  const submit = () => {
    if (create.isPending || edit.loading) return;
    if (name.trim() === "") return setProblem("Enter a name.");
    if (privileges.length === 0) return setProblem("Choose at least one right.");
    setProblem(null);
    const clean = privileges.filter((k) => departmentId === null || !GLOBAL_ONLY_KEYS.includes(k));
    if (!role) {
      create.mutate({ departmentId, name: name.trim(), ...(description.trim() ? { description: description.trim() } : {}), privileges: clean });
      return;
    }
    // Send only what changed; the API answers 400 to an empty edit.
    const body: RoleBody = {};
    if (name.trim() !== role.name) body.name = name.trim();
    if (description.trim() !== (role.description ?? "")) body.description = description.trim();
    if (JSON.stringify([...clean].sort()) !== JSON.stringify([...role.privileges].sort())) body.privileges = clean;
    if (Object.keys(body).length === 0) return onClose();
    edit.start(body);
  };

  const busy = create.isPending || edit.loading;
  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(o) => !o && !busy && onClose()}
        title={role ? `Edit ${role.name}` : "New role"}
        size="lg"
        footer={
          // Messages live in the footer, not at the end of the long rights list: they would sit below
          // the fold and a click that fails would seem to do nothing.
          <div className="w-full space-y-2">
            {problem && (
              <p role="alert" className="text-sm text-red-600">
                {problem}
              </p>
            )}
            <ErrorLine error={create.error ?? edit.error} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose} disabled={busy}>
                Cancel
              </Button>
              <Button loading={busy} onClick={submit}>
                {role ? "Review changes" : "Create role"}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="Name" required>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Description">
            <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">Rights</p>
            <PrivilegePicker value={privileges} onChange={setPrivileges} departmentScope={departmentId !== null} />
          </div>
        </div>
      </Dialog>
      {edit.dialog}
    </>
  );
}
