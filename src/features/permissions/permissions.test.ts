import { describe, expect, it } from "vitest";

import { holds, holdsGlobalOrDepartment } from "./can";
import { PRIVILEGE_KEYS, type PrivilegeKey } from "./keys";
import { landingPath, menuItemForPath, visibleMenu } from "./menu";
import type { PermissionMap } from "./types";

interface Scope {
  global: boolean;
  departmentIds: number[];
  teamIds: number[];
}
const none: Scope = { global: false, departmentIds: [], teamIds: [] };
const mk = (privileges: Partial<Record<PrivilegeKey, Partial<Scope>>>): PermissionMap => ({
  privileges: Object.fromEntries(Object.entries(privileges).map(([k, v]) => [k, { ...none, ...v }])),
  computed: { selfServiceDepartmentIds: [], memberDepartmentIds: [] },
  departments: [],
  teams: [],
});
const ids = (map: PermissionMap, hasSubmittable = false) => visibleMenu({ map, hasSubmittable }).map((m) => m.id);

describe("catalog", () => {
  it("has the 32 keys, each once", () => {
    expect(PRIVILEGE_KEYS).toHaveLength(32);
    expect(new Set(PRIVILEGE_KEYS).size).toBe(32);
  });
});

describe("holds", () => {
  const team = { id: 4, departmentId: 1 };
  it("is false for a missing key or missing map", () => {
    expect(holds(mk({}), "complaint.assign")).toBe(false);
    expect(holds(undefined, "complaint.assign")).toBe(false);
  });
  it("without a team, any scope counts", () => {
    expect(holds(mk({ "complaint.assign": { teamIds: [9] } }), "complaint.assign")).toBe(true);
  });
  it("matches global, department and team grants", () => {
    expect(holds(mk({ "complaint.assign": { global: true } }), "complaint.assign", team)).toBe(true);
    expect(holds(mk({ "complaint.assign": { departmentIds: [1] } }), "complaint.assign", team)).toBe(true);
    expect(holds(mk({ "complaint.assign": { teamIds: [4] } }), "complaint.assign", team)).toBe(true);
    expect(holds(mk({ "complaint.assign": { departmentIds: [2], teamIds: [5] } }), "complaint.assign", team)).toBe(false);
  });
  it("audit needs global or department, not a team", () => {
    expect(holdsGlobalOrDepartment(mk({ "audit.view": { teamIds: [4] } }), "audit.view")).toBe(false);
    expect(holdsGlobalOrDepartment(mk({ "audit.view": { departmentIds: [1] } }), "audit.view")).toBe(true);
  });
});

describe("menu", () => {
  it("a plain requester sees only My complaints", () => {
    expect(ids(mk({}))).toEqual(["mine"]);
    expect(ids(mk({}), true)).toEqual(["new", "mine"]);
  });
  it("a worker sees Assigned to me", () => {
    expect(ids(mk({ "complaint.view.assigned": { teamIds: [4] } }))).toEqual(["mine", "assigned"]);
  });
  it("a manager sees the team queue and analytics", () => {
    const m = mk({ "complaint.view.all": { teamIds: [4] }, "analytics.view.all": { teamIds: [4] } });
    expect(ids(m)).toEqual(["mine", "team", "analytics"]);
  });
  it("the cell sees Filed for others", () => {
    expect(ids(mk({ "complaint.create.on_behalf": { departmentIds: [2] } }))).toContain("submitted");
  });
  it("an auditor sees audit and access review, and a team-only audit grant hides the log", () => {
    const a = mk({ "audit.view": { global: true }, "access_review.view": { global: true } });
    expect(ids(a)).toEqual(["mine", "audit", "access-review"]);
    expect(ids(mk({ "audit.view": { teamIds: [4] } }))).not.toContain("audit");
  });
  it("super admin sees every item", () => {
    const all = mk(Object.fromEntries(PRIVILEGE_KEYS.map((k) => [k, { global: true }])));
    expect(ids(all, true)).toHaveLength(12);
  });
  it("lands on team, then assigned, then mine", () => {
    expect(landingPath({ map: mk({ "complaint.view.all": { global: true } }), hasSubmittable: false })).toBe("/complaints/team");
    expect(landingPath({ map: mk({ "complaint.view.assigned": { global: true } }), hasSubmittable: false })).toBe("/complaints/assigned");
    expect(landingPath({ map: mk({}), hasSubmittable: false })).toBe("/complaints/mine");
  });
  it("maps a path to its menu item for guards", () => {
    expect(menuItemForPath("/complaints/team")?.id).toBe("team");
    expect(menuItemForPath("/admin/departments/3")?.id).toBe("departments");
    expect(menuItemForPath("/profile")).toBeUndefined();
  });
});
