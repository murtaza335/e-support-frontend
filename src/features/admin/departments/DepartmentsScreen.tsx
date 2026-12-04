"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Badge, Button, EmptyState, ErrorState, Field, Skeleton, inputClass } from "~/components/ui";
import { holdsGlobal } from "~/features/permissions/can";
import { usePermissions } from "~/features/permissions/hooks";
import { isApiError } from "~/lib/api/errors";

import { createDepartment, departmentKeys, fetchDepartments } from "./api";

export function DepartmentsScreen() {
  const queryClient = useQueryClient();
  const { map } = usePermissions();
  const canCreate = holdsGlobal(map, "department.manage");
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);

  const list = useQuery({ queryKey: departmentKeys.list(), queryFn: fetchDepartments });
  const create = useMutation({
    mutationFn: createDepartment,
    onSuccess: () => {
      setName("");
      setAdding(false);
      void queryClient.invalidateQueries({ queryKey: departmentKeys.all });
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (create.isPending || name.trim() === "") return;
    create.mutate(name.trim());
  };

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-gray-900">Departments</h1>
        {canCreate && !adding && <Button onClick={() => setAdding(true)}>New department</Button>}
      </div>

      {adding && (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-2 rounded-lg border border-gray-200 bg-white p-3">
          <Field label="Department name" required className="min-w-56 flex-1">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </Field>
          <Button type="submit" loading={create.isPending} disabled={name.trim() === ""}>
            Create
          </Button>
          <Button variant="ghost" onClick={() => { setAdding(false); create.reset(); }} disabled={create.isPending}>
            Cancel
          </Button>
          {create.isError && (
            <p role="alert" className="w-full text-sm text-red-600">
              {isApiError(create.error) ? create.error.message : "Could not create the department."}
            </p>
          )}
        </form>
      )}

      {list.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : list.isError ? (
        <ErrorState message={isApiError(list.error) ? list.error.message : undefined} onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No departments you can manage" />
      ) : (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          {list.data.items.map((d) => (
            <li key={d.id}>
              <Link href={`/admin/departments/${d.id}`} className="flex items-center justify-between gap-2 p-3 hover:bg-gray-50">
                <span className="text-sm font-medium text-gray-900">{d.name}</span>
                {d.archivedAt && <Badge tone="gray">Archived</Badge>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
