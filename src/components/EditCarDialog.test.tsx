import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { t } from "../test/language";
import { render } from "../test/render";
import { DEFAULT_CAR } from "../utils/cars";
import EditCarDialog from "./EditCarDialog";

const van = { ...DEFAULT_CAR, name: "Van" };
const unnamed = { ...DEFAULT_CAR, id: 2 };
const handlers = { onRename: vi.fn(), onDelete: vi.fn(), onClose: vi.fn() };

const nameInput = () => screen.getByLabelText(t.carName);
const type = (value: string) => fireEvent.change(nameInput(), { target: { value } });
const button = (name: string) => screen.getByRole("button", { name });

describe("EditCarDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renames the car, without extra spaces, and closes", () => {
    render(<EditCarDialog {...handlers} car={van} cars={[van, unnamed]} />);
    expect(nameInput()).toHaveValue("Van");

    type("  Big   van ");
    fireEvent.click(button(t.done));
    expect(handlers.onRename).toHaveBeenCalledWith("Big van");
    expect(handlers.onClose).toHaveBeenCalledOnce();
  });

  it("shows the default name in the empty field of an unnamed car", () => {
    render(<EditCarDialog {...handlers} car={unnamed} cars={[van, unnamed]} />);
    expect(nameInput()).toHaveValue("");
    expect(nameInput()).toHaveAttribute("placeholder", t.defaultCarName(2));
    fireEvent.click(button(t.done));
    expect(handlers.onRename).toHaveBeenCalledWith("");
  });

  it("does not accept the name of another car, also with Enter", () => {
    render(<EditCarDialog {...handlers} car={unnamed} cars={[van, unnamed]} />);
    type("van ");

    expect(screen.getByText(t.carNameTaken("van"))).toBeInTheDocument();
    expect(nameInput()).toBeInvalid();
    expect(button(t.done)).toBeDisabled();
    fireEvent.submit(nameInput().closest("form")!);
    expect(handlers.onRename).not.toHaveBeenCalled();

    type("vans");
    expect(screen.queryByText(t.carNameTaken("van"))).not.toBeInTheDocument();
    expect(button(t.done)).toBeEnabled();
  });

  it("does not accept a blank name when another car has the default one", () => {
    const named = { ...DEFAULT_CAR, id: 3, name: t.defaultCarName(1) };
    render(<EditCarDialog {...handlers} car={van} cars={[van, named]} />);
    type(" ");
    expect(screen.getByText(t.carNameTaken(t.defaultCarName(1)))).toBeInTheDocument();
  });

  it("cancels without a change", () => {
    render(<EditCarDialog {...handlers} car={van} cars={[van, unnamed]} />);
    type("Bus");
    fireEvent.click(button(t.cancel));
    expect(handlers.onRename).not.toHaveBeenCalled();
    expect(handlers.onClose).toHaveBeenCalledOnce();
  });

  it("cannot delete the only car", () => {
    render(<EditCarDialog {...handlers} car={van} cars={[van]} />);
    expect(screen.queryByRole("button", { name: t.deleteCar })).not.toBeInTheDocument();
  });

  it("deletes only after a confirmation", () => {
    render(<EditCarDialog {...handlers} car={van} cars={[van, unnamed]} />);
    fireEvent.click(button(t.deleteCar));
    expect(screen.getByRole("dialog", { name: t.deleteCarQuestion("Van") })).toBeInTheDocument();
    expect(screen.getByText(t.deleteCarWarning)).toBeInTheDocument();
    expect(button(t.cancel)).toHaveFocus();
    expect(handlers.onDelete).not.toHaveBeenCalled();

    fireEvent.click(button(t.delete));
    expect(handlers.onDelete).toHaveBeenCalledOnce();
  });

  it("keeps the car when the confirmation is cancelled", () => {
    render(<EditCarDialog {...handlers} car={van} cars={[van, unnamed]} />);
    fireEvent.click(button(t.deleteCar));
    fireEvent.click(button(t.cancel));
    expect(handlers.onDelete).not.toHaveBeenCalled();
    expect(handlers.onClose).toHaveBeenCalledOnce();
  });
});
