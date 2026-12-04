"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button, Dialog, Field, Select, inputClass } from "~/components/ui";
import { fetchLocations } from "~/features/complaints/create/api";
import { fetchDepartments, fetchTeams, departmentKeys } from "../departments/api";
import { ErrorLine } from "../common/ErrorLine";

import { createUser, fetchRoles, userKeys, type CreatedUser, type NewUserBody } from "./api";

const EMPTY = { firstName: "", lastName: "", phone: "", email: "", officeNumber: "", directorate: "", designation: "", locationId: "" };

export function CreateUserDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (r: CreatedUser) => void }) {
  const queryClient = useQueryClient();
  const [f, setF] = useState(EMPTY);
  const [login, setLogin] = useState(true);
  const [grant, setGrant] = useState(false);
  const [departmentId, setDepartmentId] = useState("");
  const [roleId, setRoleId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const locations = useQuery({ queryKey: ["locations"], queryFn: fetchLocations, staleTime: 5 * 60_000, enabled: open });
  const departments = useQuery({ queryKey: departmentKeys.list(), queryFn: fetchDepartments, enabled: open && grant });
  const dept = departmentId === "" ? undefined : Number(departmentId);
  const roles = useQuery({ queryKey: ["admin", "roles", dept], queryFn: () => fetchRoles(dept), enabled: open && grant && dept !== undefined });
  const teams = useQuery({ queryKey: departmentKeys.teams(dept ?? 0), queryFn: () => fetchTeams(dept!), enabled: open && grant && dept !== undefined });

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const create = useMutation({
    mutationFn: createUser,
    onSuccess: (r) => {
      void queryClient.invalidateQueries({ queryKey: userKeys.all });
      reset();
      onCreated(r);
    },
  });

  const reset = () => {
    setF(EMPTY);
    setLogin(true);
    setGrant(false);
    setDepartmentId("");
    setRoleId("");
    setTeamId("");
    setErrors({});
    create.reset();
  };
  const close = () => {
    reset();
    onClose();
  };

  const submit = () => {
    if (create.isPending) return;
    const e: Record<string, string> = {};
    if (!f.firstName.trim()) e.firstName = "Enter a first name.";
    if (!f.lastName.trim()) e.lastName = "Enter a last name.";
    if (!f.phone.trim()) e.phone = "Enter a phone number.";
    if (login && !f.email.trim()) e.email = "An email is needed so they can sign in.";
    if (grant && roleId === "") e.role = "Choose a role.";
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    const opt = (s: string) => (s.trim() ? s.trim() : undefined);
    const body: NewUserBody = {
      firstName: f.firstName.trim(),
      lastName: f.lastName.trim(),
      phone: f.phone.trim(),
      login,
      ...(opt(f.email) ? { email: opt(f.email) } : {}),
      ...(opt(f.officeNumber) ? { officeNumber: opt(f.officeNumber) } : {}),
      ...(opt(f.directorate) ? { directorate: opt(f.directorate) } : {}),
      ...(opt(f.designation) ? { designation: opt(f.designation) } : {}),
      ...(f.locationId ? { locationId: Number(f.locationId) } : {}),
      ...(grant ? { initialGrant: { roleId: Number(roleId), ...(teamId ? { teamId: Number(teamId) } : {}) } } : {}),
    };
    create.mutate(body);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !create.isPending && close()}
      title="New user"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={create.isPending}>
            Cancel
          </Button>
          <Button loading={create.isPending} onClick={submit}>
            Create user
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="First name" required error={errors.firstName}>
            <input className={inputClass} value={f.firstName} onChange={set("firstName")} />
          </Field>
          <Field label="Last name" required error={errors.lastName}>
            <input className={inputClass} value={f.lastName} onChange={set("lastName")} />
          </Field>
          <Field label="Phone" required error={errors.phone}>
            <input className={inputClass} type="tel" value={f.phone} onChange={set("phone")} />
          </Field>
          <Field label="Email" required={login} error={errors.email}>
            <input className={inputClass} type="email" value={f.email} onChange={set("email")} />
          </Field>
          <Field label="Directorate">
            <input className={inputClass} value={f.directorate} onChange={set("directorate")} />
          </Field>
          <Field label="Designation">
            <input className={inputClass} value={f.designation} onChange={set("designation")} />
          </Field>
          <Field label="Office">
            <input className={inputClass} value={f.officeNumber} onChange={set("officeNumber")} />
          </Field>
          <Field label="Location">
            <Select
              placeholder="Choose a location"
              value={f.locationId}
              onChange={(e) => setF({ ...f, locationId: e.target.value })}
              options={(locations.data?.locations ?? []).map((l) => ({ value: l.id, label: l.name }))}
            />
          </Field>
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-800">
          <input type="checkbox" checked={login} onChange={(e) => setLogin(e.target.checked)} />
          Can sign in (a temporary password is created)
        </label>

        <label className="flex items-center gap-2 text-sm text-gray-800">
          <input type="checkbox" checked={grant} onChange={(e) => setGrant(e.target.checked)} />
          Give a first role
        </label>
        {grant && (
          <div className="grid gap-3 rounded-lg bg-gray-50 p-3 sm:grid-cols-3">
            <Field label="Department">
              <Select
                placeholder="Choose"
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  setRoleId("");
                  setTeamId("");
                }}
                options={(departments.data?.items ?? []).filter((d) => !d.archivedAt).map((d) => ({ value: d.id, label: d.name }))}
              />
            </Field>
            <Field label="Role" required error={errors.role}>
              <Select placeholder="Choose" value={roleId} onChange={(e) => setRoleId(e.target.value)} options={(roles.data ?? []).map((r) => ({ value: r.id, label: r.name }))} />
            </Field>
            <Field label="Team (optional)">
              <Select
                placeholder="Whole department"
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                options={(teams.data ?? []).filter((t) => !t.archivedAt).map((t) => ({ value: t.id, label: t.name }))}
              />
            </Field>
          </div>
        )}
        <ErrorLine error={create.error} fallback="Could not create the user." />
      </div>
    </Dialog>
  );
}
