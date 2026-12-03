import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Button, Dialog, Field, Pagination, pageWindow } from ".";

afterEach(cleanup);

describe("pageWindow", () => {
  it("keeps first, last and neighbours, with gaps", () => {
    expect(pageWindow(5, 9)).toEqual([1, null, 4, 5, 6, null, 9]);
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
  });
});

describe("Button", () => {
  it("blocks clicks while loading", async () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Field", () => {
  it("links label, control and error", () => {
    render(
      <Field label="Title" error="Required">
        <input />
      </Field>,
    );
    const input = screen.getByLabelText("Title");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Required");
  });
});

describe("Pagination", () => {
  it("renders nothing for one page and reports clicks otherwise", async () => {
    const onPageChange = vi.fn();
    const { container, rerender } = render(<Pagination page={1} limit={20} total={10} onPageChange={onPageChange} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Pagination page={1} limit={20} total={60} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  });
});

describe("Dialog", () => {
  it("shows its title and footer when open", () => {
    render(
      <Dialog open onOpenChange={() => undefined} title="Confirm" footer={<Button>OK</Button>}>
        body
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "Confirm" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "OK" })).toBeInTheDocument();
  });
});
