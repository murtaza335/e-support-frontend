import { describe, expect, it } from "vitest";

import { safeCell, toCsv } from "./csv";

describe("safeCell", () => {
  it.each(["=SUM(A1)", "+1", "-2+3", "@cmd", "\tx", "\rx"])("neutralises %j", (v) => {
    expect(safeCell(v).startsWith("'")).toBe(true);
  });
  it("leaves ordinary text, numbers and empties alone", () => {
    expect(safeCell("Ali Khan")).toBe("Ali Khan");
    expect(safeCell(12)).toBe("12");
    expect(safeCell(null)).toBe("");
    expect(safeCell(undefined)).toBe("");
  });
});

describe("toCsv", () => {
  it("quotes cells, doubles inner quotes and keeps commas and newlines inside", () => {
    expect(toCsv(["a", "b"], [['say "hi", ok', "line1\nline2"]])).toBe('"a","b"\r\n"say ""hi"", ok","line1\nline2"');
  });
  it("neutralises a formula even after quoting", () => {
    expect(toCsv(["x"], [["=1+1"]])).toBe(`"x"\r\n"'=1+1"`);
  });
});
