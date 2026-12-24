import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { dayAndNight } from "../test/tariff";
import NightHoursField from "./NightHoursField";

const renderField = () => {
  const setDayNight = vi.fn();
  render(<NightHoursField dayNight={dayAndNight} setDayNight={setDayNight} />);

  return setDayNight;
};

const openDialog = (button: string, title: string) => {
  fireEvent.click(screen.getByRole("button", { name: button }));

  return within(screen.getByRole("dialog", { name: title }));
};

describe("NightHoursField", () => {
  it("shows the hours and how long the night is", () => {
    renderField();
    expect(screen.getByRole("group", { name: "Night hours" })).toHaveTextContent(
      "From 22:00To 06:00Night lasts 8h, the rest is day."
    );
  });

  it("sets when the night starts", () => {
    const setDayNight = renderField();
    const dialog = openDialog("From 22:00", "Night starts");
    expect(dialog.getByText("Night lasts 8h, until 06:00.")).toBeInTheDocument();

    fireEvent.click(within(dialog.getByRole("listbox", { name: "Hour" })).getByText("23"));
    fireEvent.click(within(dialog.getByRole("listbox", { name: "Minutes" })).getByText("30"));
    expect(dialog.getByText("Night lasts 6h 30m, until 06:00.")).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Done" }));

    expect(setDayNight).toHaveBeenCalledWith({ ...dayAndNight, nightStart: "23:30" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("sets when the night ends", () => {
    const setDayNight = renderField();
    const dialog = openDialog("To 06:00", "Night ends");

    fireEvent.click(within(dialog.getByRole("listbox", { name: "Hour" })).getByText("07"));
    expect(dialog.getByText("Night lasts 9h, from 22:00.")).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Done" }));

    expect(setDayNight).toHaveBeenCalledWith({ ...dayAndNight, nightEnd: "07:00" });
  });

  it("does not let the night start and end at the same time", () => {
    const setDayNight = renderField();
    const dialog = openDialog("To 06:00", "Night ends");
    const hours = dialog.getByRole("listbox", { name: "Hour" });

    fireEvent.click(within(hours).getByText("22"));
    expect(dialog.getByText("Night would start and end at the same time.")).toHaveClass(
      "departure-hint--warning"
    );
    expect(dialog.getByRole("button", { name: "Done" })).toBeDisabled();
    fireEvent.keyDown(hours, { key: "Enter" });

    expect(setDayNight).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
