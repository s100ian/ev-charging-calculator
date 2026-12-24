import { fireEvent, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";
import DepartureTimeField from "./DepartureTimeField";
import { t } from "../test/language";
import { render } from "../test/render";

const renderField = (departureTime = "") => {
  const setDepartureTime = vi.fn();
  render(
    <DepartureTimeField
      departureTime={departureTime}
      setDepartureTime={setDepartureTime}
      recentDepartureTimes={["07:00", "06:35", "08:00"]}
      nowMs={new Date("2026-12-24T20:10:00").getTime()}
      timeToTargetHours={9.39}
      targetSoC={80}
    />
  );
  return setDepartureTime;
};

const openDialog = () => {
  fireEvent.click(screen.getByRole("button", { name: t.otherTime }));
  return within(screen.getByRole("dialog", { name: t.departureTime }));
};

const selected = (wheel: HTMLElement) =>
  within(wheel).getByRole("option", { selected: true }).textContent;

describe("DepartureTimeField", () => {
  it("offers the recent times in clock order and marks the selected one", () => {
    renderField("07:00");
    const buttons = within(screen.getByRole("group", { name: t.departureTime })).getAllByRole(
      "button"
    );

    expect(buttons.map((button) => button.textContent)).toEqual([
      t.noDepartureTime,
      "06:35",
      "07:00",
      "08:00",
      t.otherTime,
    ]);
    expect(screen.getAllByRole("button", { pressed: true })).toEqual([buttons[2]]);
    expect(screen.getByTestId("departure-hint")).toHaveTextContent(t.youLeave("tomorrow", "07:00"));
  });

  it("sets a recent time and clears it", () => {
    const setDepartureTime = renderField();
    expect(screen.getByRole("button", { name: t.noDepartureTime })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    fireEvent.click(screen.getByRole("button", { name: "06:35" }));
    expect(setDepartureTime).toHaveBeenLastCalledWith("06:35");
    fireEvent.click(screen.getByRole("button", { name: t.noDepartureTime }));
    expect(setDepartureTime).toHaveBeenLastCalledWith("");
  });

  it("warns when the time is too early", () => {
    renderField("05:00");
    expect(screen.getByTestId("departure-hint")).toHaveClass("departure-hint--warning");
  });

  it.each([
    ["08:00", "08", "00"],
    ["", "07", "00"],
  ])("opens the wheels from %j", (departureTime, hour, minute) => {
    renderField(departureTime);
    const dialog = openDialog();

    expect(selected(dialog.getByRole("listbox", { name: t.hour }))).toBe(hour);
    expect(selected(dialog.getByRole("listbox", { name: t.minutes }))).toBe(minute);
  });

  it("offers minutes in 5-minute steps", () => {
    renderField();
    const minutes = within(openDialog().getByRole("listbox", { name: t.minutes }));

    expect(minutes.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55",
    ]);
  });

  it("sets the time chosen by scrolling and tapping", () => {
    const setDepartureTime = renderField("07:00");
    const dialog = openDialog();
    const hour = dialog.getByRole("listbox", { name: t.hour });
    expect(hour.scrollTop).toBe(7 * 44);

    fireEvent.scroll(hour, { target: { scrollTop: 5 * 44 + 10 } });
    expect(selected(hour)).toBe("05");
    expect(dialog.getByText(t.tooEarly("80%", "tomorrow", "05:35"))).toHaveClass("departure-hint--warning");

    fireEvent.click(dialog.getByRole("option", { name: "35" }));
    expect(dialog.getByRole("listbox", { name: t.minutes }).scrollTop).toBe(7 * 44);
    expect(setDepartureTime).not.toHaveBeenCalled();

    fireEvent.click(dialog.getByRole("button", { name: t.done }));
    expect(setDepartureTime).toHaveBeenCalledExactlyOnceWith("05:35");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the popup once when effects run twice in strict mode", () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, "showModal");
    render(
      <StrictMode>
        <DepartureTimeField
          departureTime=""
          setDepartureTime={vi.fn()}
          recentDepartureTimes={["07:00"]}
          nowMs={0}
          timeToTargetHours={1}
          targetSoC={80}
        />
      </StrictMode>
    );
    openDialog();
    expect(showModal).toHaveBeenCalledOnce();
    showModal.mockRestore();
  });

  it("can be used with the keyboard", () => {
    const setDepartureTime = renderField("07:00");
    const hour = openDialog().getByRole("listbox", { name: t.hour });

    for (const [key, expected] of [
      ["ArrowDown", "08"],
      ["PageDown", "11"],
      ["ArrowUp", "10"],
      ["PageUp", "07"],
      ["Home", "00"],
      ["ArrowUp", "00"],
      ["End", "23"],
      ["ArrowDown", "23"],
      ["a", "23"],
    ]) {
      fireEvent.keyDown(hour, { key });
      expect(selected(hour)).toBe(expected);
    }
    expect(hour).toHaveAttribute(
      "aria-activedescendant",
      within(hour).getByRole("option", { selected: true }).id
    );

    fireEvent.keyDown(hour, { key: "Enter" });
    expect(setDepartureTime).toHaveBeenCalledExactlyOnceWith("23:00");
  });

  it("closes without a change from Cancel and the backdrop only", () => {
    const setDepartureTime = renderField("07:00");
    let dialog = openDialog();
    fireEvent.click(dialog.getByRole("option", { name: "09" }));
    fireEvent.click(dialog.getByRole("button", { name: t.cancel }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    dialog = openDialog();
    fireEvent.click(dialog.getByRole("heading"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(setDepartureTime).not.toHaveBeenCalled();
  });
});
