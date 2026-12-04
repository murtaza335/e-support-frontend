import { describe, expect, it } from "vitest";

import { PRIVILEGE_KEYS } from "./keys";
import { privilegeLabel } from "./labels";

describe("privilegeLabel", () => {
  it("has a readable name for every key in the catalog", () => {
    for (const key of PRIVILEGE_KEYS) {
      const label = privilegeLabel(key);
      expect(label, key).not.toBe(key);
      expect(label).not.toMatch(/\./);
    }
  });

  it("shows an unknown key as it is", () => {
    expect(privilegeLabel("future.thing")).toBe("future.thing");
  });
});
