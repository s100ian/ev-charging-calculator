import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { dayAndNight } from "../test/tariff";
import NightHoursField from "./NightHoursField";
import { t } from "../test/language";
import { render } from "../test/render";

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
    expect(screen.getByRole("group", { name: t.nightHours })).toHaveTextContent(
      `${t.from} 22:00${t.to} 06:00${t.nightLength(t.duration(8, 0))}`
    );
  });

  it("sets when the night starts", () => {
    const setDayNight = renderField();
    const dialog = openDialog(`${t.from} 22:00`, t.nightStarts);
    expect(dialog.getByText(t.nightLengthUntil(t.duration(8, 0), "06:00"))).toBeInTheDocument();

    fireEvent.click(within(dialog.getByRole("listbox", { name: t.hour })).getByText("23"));
    fireEvent.click(within(dialog.getByRole("listbox", { name: t.minutes })).getByText("30"));
    expect(dialog.getByText(t.nightLengthUntil(t.duration(6, 30), "06:00"))).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: t.done }));

    expect(setDayNight).toHaveBeenCalledWith({ ...dayAndNight, nightStart: "23:30" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("sets when the night ends", () => {
    const setDayNight = renderField();
    const dialog = openDialog(`${t.to} 06:00`, t.nightEnds);

    fireEvent.click(within(dialog.getByRole("listbox", { name: t.hour })).getByText("07"));
    expect(dialog.getByText(t.nightLengthFrom(t.duration(9, 0), "22:00"))).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: t.done }));

    expect(setDayNight).toHaveBeenCalledWith({ ...dayAndNight, nightEnd: "07:00" });
  });

  it("does not let the night start and end at the same time", () => {
    const setDayNight = renderField();
    const dialog = openDialog(`${t.to} 06:00`, t.nightEnds);
    const hours = dialog.getByRole("listbox", { name: t.hour });

    fireEvent.click(within(hours).getByText("22"));
    expect(dialog.getByText(t.nightIsEmpty)).toHaveClass(
      "departure-hint--warning"
    );
    expect(dialog.getByRole("button", { name: t.done })).toBeDisabled();
    fireEvent.keyDown(hours, { key: "Enter" });

    expect(setDayNight).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
