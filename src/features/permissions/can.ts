import type { PrivilegeKey } from "./keys";
import type { PermissionMap, TeamRef } from "./types";

/**
 * Does the map hold `key`? Without a team: held anywhere. With a team: held globally, for its
 * department, or for that team. For menus and navigation only; the API makes the real decision (R2).
 */
export function holds(map: PermissionMap | undefined, key: PrivilegeKey, team?: TeamRef): boolean {
  const scope = map?.privileges[key];
  if (!scope) return false;
  if (!team) return true;
  return scope.global || scope.departmentIds.includes(team.departmentId) || scope.teamIds.includes(team.id);
}

export const holdsAny = (map: PermissionMap | undefined, keys: readonly PrivilegeKey[]) =>
  keys.some((k) => holds(map, k));

/** Held globally or for at least one whole department; a team-only grant does not count. */
export function holdsGlobalOrDepartment(map: PermissionMap | undefined, key: PrivilegeKey): boolean {
  const scope = map?.privileges[key];
  return !!scope && (scope.global || scope.departmentIds.length > 0);
}

export const holdsGlobal = (map: PermissionMap | undefined, key: PrivilegeKey) =>
  !!map?.privileges[key]?.global;

/** Held globally or for this whole department (a team-only grant does not count). Display only (R2). */
export function holdsForDepartment(map: PermissionMap | undefined, key: PrivilegeKey, departmentId: number): boolean {
  const scope = map?.privileges[key];
  return !!scope && (scope.global || scope.departmentIds.includes(departmentId));
}
