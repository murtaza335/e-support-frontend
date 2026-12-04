import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Refreshed } from "./Stat";

afterEach(cleanup);

describe("Refreshed", () => {
  const now = new Date("2026-12-04T13:00:00Z");

  it("says when the figures were taken, how long ago, and that newer work is not counted", () => {
    render(<Refreshed at="2026-12-04T12:25:00Z" now={now} />);
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent("Figures refreshed");
    expect(note).toHaveTextContent("35 minutes ago");
    expect(note).toHaveTextContent("Work done since then is not counted yet.");
  });

  it("uses hours and days for older figures", () => {
    render(<Refreshed at="2026-12-04T09:00:00Z" now={now} />);
    expect(screen.getByRole("note")).toHaveTextContent("4 hours ago");
    cleanup();
    render(<Refreshed at="2026-11-30T13:00:00Z" now={now} />);
    expect(screen.getByRole("note")).toHaveTextContent("4 days ago");
  });

  it("says so when the figures were never refreshed", () => {
    render(<Refreshed at={null} now={now} />);
    expect(screen.getByText("Figures have not been refreshed yet.")).toBeInTheDocument();
  });
});
