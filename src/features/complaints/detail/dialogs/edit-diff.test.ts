import { describe, expect, it } from "vitest";

import type { FormField } from "../../create/form";
import type { ComplaintCore, CustomFieldAnswer } from "../../types";
import { buildEditBody, initialAnswers, splitAnswers } from "./edit-diff";

const answers: CustomFieldAnswer[] = [
  { key: "building", label: "Building", type: "select", value: "seecs", valueLabel: "SEECS" },
  { key: "floor", label: "Floor", type: "yes_no", value: true, valueLabel: "Yes" },
  { key: "since", label: "Since", type: "date", value: null, valueLabel: null },
  { key: "old", label: "Retired question", type: "text", value: "x", valueLabel: "x" },
];
const form: FormField[] = [
  { key: "building", label: "Building", helpText: null, type: "select", required: true, options: [{ value: "seecs", label: "SEECS" }, { value: "nbs", label: "NBS" }] },
  { key: "floor", label: "Floor", helpText: null, type: "yes_no", required: false, options: null },
  { key: "since", label: "Since", helpText: null, type: "date", required: false, options: null },
];
const original = {
  id: 1, title: "WiFi down", description: "Old text", priority: "medium", location: { id: 18, name: "A" },
  customFields: answers,
} as unknown as ComplaintCore;

const values = (over: Partial<Parameters<typeof buildEditBody>[2]> = {}) => ({
  title: "WiFi down", description: "Old text", priority: "medium", locationId: "18", answers: initialAnswers(answers), ...over,
});
const { editable } = splitAnswers(answers, form);

describe("splitAnswers (plan Q2)", () => {
  it("edits answers the current form still has, and keeps the others read-only", () => {
    const s = splitAnswers(answers, form);
    expect(s.editable.map((f) => f.key)).toEqual(["building", "floor", "since"]);
    expect(s.readOnly.map((a) => a.key)).toEqual(["old"]);
  });
  it("makes everything read-only when the form cannot be loaded", () => {
    expect(splitAnswers(answers, undefined).editable).toEqual([]);
  });
  it("does not edit an answer whose question changed type", () => {
    const changed = form.map((f) => (f.key === "floor" ? { ...f, type: "text" as const } : f));
    expect(splitAnswers(answers, changed).readOnly.map((a) => a.key)).toContain("floor");
  });
});

describe("buildEditBody", () => {
  it("sends nothing when nothing changed", () => {
    expect(buildEditBody(original, 4, values(), editable)).toEqual({ body: null, errors: {} });
  });

  it("sends only the changed fields plus the version", () => {
    const r = buildEditBody(original, 4, values({ title: "  New title ", priority: "high" }), editable);
    expect(r.body).toEqual({ version: 4, title: "New title", priority: "high" });
  });

  it("sends only changed custom answers", () => {
    const r = buildEditBody(original, 4, values({ answers: { ...initialAnswers(answers), building: "nbs" } }), editable);
    expect(r.body).toEqual({ version: 4, customFields: { building: "nbs" } });
  });

  it("clears a description with null and changes the location by id", () => {
    const r = buildEditBody(original, 4, values({ description: "  ", locationId: "31" }), editable);
    expect(r.body).toEqual({ version: 4, description: null, locationId: 31 });
  });

  it("reports an empty title and an emptied required answer instead of sending", () => {
    const r = buildEditBody(original, 4, values({ title: " ", answers: { ...initialAnswers(answers), building: "" } }), editable);
    expect(r.body).toBeNull();
    expect(Object.keys(r.errors).sort()).toEqual(["building", "title"]);
  });
});
