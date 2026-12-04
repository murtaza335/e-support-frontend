"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { Badge, Button, Dialog, EmptyState, ErrorState, Field, Pagination, Select, Skeleton, Table, TBody, Td, Th, THead, Tr, inputClass } from "~/components/ui";
import { useMetadata, usePermissions } from "~/features/permissions/hooks";
import { isApiError } from "~/lib/api/errors";

import { ErrorLine } from "../common/ErrorLine";
import {
  USERS_PAGE_SIZE,
  deactivateUser,
  fetchUsers,
  reactivateUser,
  resetPassword,
  setUserAvailability,
  userKeys,
  type AdminUser,
  type AvailabilityValue,
  type CreatedUser,
} from "./api";
import { CreateUserDialog } from "./CreateUserDialog";
import { TempPasswordDialog } from "./TempPasswordDialog";

type Pending = { kind: "deactivate" | "reactivate" | "reset" | "availability"; user: AdminUser } | null;

const fullName = (u: { firstName: string; lastName: string }) => `${u.firstName} ${u.lastName}`.trim();

export function UsersScreen() {
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const me = useMetadata().data?.user.id;

  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [availability, setAvailability] = useState<string>("");
  // Held in state only, so closing the dialog drops it. Never cached or logged.
  const [temp, setTemp] = useState<{ name: string; password: string } | null>(null);

  const list = useQuery({ queryKey: userKeys.list(search, page), queryFn: () => fetchUsers(search, page) });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: userKeys.all });

  const act = useMutation({
    mutationFn: async (p: NonNullable<Pending>): Promise<CreatedUser | null> => {
      if (p.kind === "deactivate") await deactivateUser(p.user.id);
      else if (p.kind === "reactivate") await reactivateUser(p.user.id);
      else if (p.kind === "availability") await setUserAvailability(p.user.id, (availability === "" ? null : availability) as AvailabilityValue);
      else return resetPassword(p.user.id);
      return null;
    },
    onSuccess: (result, p) => {
      if (result?.temporaryPassword) setTemp({ name: fullName(p.user), password: result.temporaryPassword });
      setPending(null);
      act.reset();
      refresh();
    },
  });

  const open = (kind: NonNullable<Pending>["kind"], user: AdminUser) => {
    act.reset();
    setAvailability("");
    setPending({ kind, user });
  };
  const closePending = () => {
    if (act.isPending) return;
    setPending(null);
    act.reset();
  };

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(q.trim());
  };

  const copy = {
    deactivate: { title: "Deactivate this user?", confirm: "Deactivate", text: "They are signed out and cannot sign in. Their access is kept and returns if you reactivate them." },
    reactivate: { title: "Reactivate this user?", confirm: "Reactivate", text: "They can sign in again with their current password." },
    reset: { title: "Reset this password?", confirm: "Reset password", text: "A new temporary password is created and they are signed out. Their backup codes are kept." },
    availability: { title: "Set availability", confirm: "Save", text: "" },
  } as const;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-gray-900">Users</h1>
        {can("user.create") && <Button onClick={() => setCreating(true)}>New user</Button>}
      </div>

      <form onSubmit={submitSearch} className="flex max-w-lg items-end gap-2">
        <Field label="Search by name, email or phone" className="flex-1">
          <input className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {list.isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : list.isError ? (
        <ErrorState message={isApiError(list.error) ? list.error.message : undefined} onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <>
          <Table caption="Users">
            <THead>
              <Tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Phone</Th>
                <Th>Access</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </Tr>
            </THead>
            <TBody>
              {list.data.items.map((u) => {
                const own = u.id === me;
                const roles = (u.grants ?? []).map((g) => g.role.name);
                return (
                  <Tr key={u.id}>
                    <Td>
                      <span className="font-medium text-gray-900">{fullName(u)}</span>
                      {u.deactivated && <Badge tone="red" className="ml-2">Deactivated</Badge>}
                      {own && <Badge tone="blue" className="ml-2">You</Badge>}
                    </Td>
                    <Td>{u.email ?? "No sign-in"}</Td>
                    <Td>{u.phone}</Td>
                    <Td>{roles.length > 0 ? Array.from(new Set(roles)).join(", ") : "—"}</Td>
                    <Td>
                      {/* None of these apply to your own account: the API refuses them. */}
                      {!own && (
                        <span className="flex flex-wrap justify-end gap-1">
                          {can("user.deactivate") && (
                            <Button size="sm" variant="secondary" onClick={() => open(u.deactivated ? "reactivate" : "deactivate", u)} aria-label={`${u.deactivated ? "Reactivate" : "Deactivate"} ${fullName(u)}`}>
                              {u.deactivated ? "Reactivate" : "Deactivate"}
                            </Button>
                          )}
                          {can("user.create") && !u.deactivated && u.email && (
                            <Button size="sm" variant="secondary" onClick={() => open("reset", u)} aria-label={`Reset password of ${fullName(u)}`}>
                              Reset password
                            </Button>
                          )}
                          {can("availability.set.all") && !u.deactivated && (
                            <Button size="sm" variant="secondary" onClick={() => open("availability", u)} aria-label={`Set availability of ${fullName(u)}`}>
                              Availability
                            </Button>
                          )}
                        </span>
                      )}
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
          <Pagination page={page} limit={USERS_PAGE_SIZE} total={list.data.total} onPageChange={setPage} />
        </>
      )}

      <Dialog
        open={pending !== null}
        onOpenChange={(o) => !o && closePending()}
        title={pending ? copy[pending.kind].title : ""}
        description={pending ? fullName(pending.user) : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={closePending} disabled={act.isPending}>
              Cancel
            </Button>
            <Button variant={pending?.kind === "deactivate" ? "danger" : "primary"} loading={act.isPending} onClick={() => pending && !act.isPending && act.mutate(pending)}>
              {pending ? copy[pending.kind].confirm : ""}
            </Button>
          </>
        }
      >
        {pending?.kind === "availability" ? (
          <Field label="Availability">
            <Select
              placeholder="Back to automatic"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              options={[
                { value: "active", label: "Active" },
                { value: "busy", label: "Busy" },
                { value: "inactive", label: "Inactive" },
              ]}
            />
          </Field>
        ) : (
          <p className="text-sm text-gray-700">{pending ? copy[pending.kind].text : ""}</p>
        )}
        <div className="mt-3">
          <ErrorLine error={act.error} />
        </div>
      </Dialog>

      <CreateUserDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(r) => {
          setCreating(false);
          if (r.temporaryPassword) setTemp({ name: fullName(r.user), password: r.temporaryPassword });
        }}
      />
      <TempPasswordDialog name={temp?.name ?? ""} password={temp?.password ?? null} onClose={() => setTemp(null)} />
    </div>
  );
}
