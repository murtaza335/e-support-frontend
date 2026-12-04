import { describe, expect, it } from "vitest";

import { DASH, formatCount, formatDuration, formatRate, formatScore } from "./format";

describe("format", () => {
  it("shows a dash for null and never 0", () => {
    expect(formatDuration(null)).toBe(DASH);
    expect(formatRate(null)).toBe(DASH);
    expect(formatCount(undefined)).toBe(DASH);
    expect(formatScore(null)).toBe(DASH);
  });
  it("keeps a real zero", () => {
    expect(formatDuration(0)).toBe("0s");
    expect(formatRate(0)).toBe("0%");
    expect(formatCount(0)).toBe("0");
  });
  it("formats durations from whole seconds", () => {
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(720)).toBe("12m");
    expect(formatDuration(3600)).toBe("1h");
    expect(formatDuration(14700)).toBe("4h 5m");
    expect(formatDuration(86400)).toBe("1d");
    expect(formatDuration(97200)).toBe("1d 3h");
  });
  it("formats rates from 0 to 1", () => {
    expect(formatRate(0.5)).toBe("50%");
    expect(formatRate(0.1234)).toBe("12.3%");
    expect(formatRate(1)).toBe("100%");
  });
  it("formats scores to one decimal", () => expect(formatScore(4.25)).toBe("4.3"));
});
