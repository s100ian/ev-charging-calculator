import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ChargePlanning from "./ChargePlanning";

const defaultProps = {
  currentSoC: 50,
  setCurrentSoC: vi.fn(),
  targetSoC: 80,
  setTargetSoC: vi.fn(),
  departureTime: "",
  setDepartureTime: vi.fn(),
};

describe("ChargePlanning", () => {
  it("renders the current target and departure time", () => {
    render(
      <ChargePlanning
        currentSoC={50}
        setCurrentSoC={vi.fn()}
        targetSoC={80}
        setTargetSoC={vi.fn()}
        departureTime="18:30"
        setDepartureTime={vi.fn()}
      />
    );

    expect(screen.getByTestId("target-soc-slider")).toHaveValue("80");
    expect(screen.getByRole("group", { name: "Departure time" })).toBeInTheDocument();
    expect(screen.getByLabelText("Departure hour")).toHaveValue("18");
    expect(screen.getByLabelText("Departure minute")).toHaveValue("30");
    expect(screen.getByRole("button", { name: "80" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("calls setTargetSoC when the slider changes", () => {
    const setTargetSoC = vi.fn();

    render(
      <ChargePlanning
        currentSoC={50}
        setCurrentSoC={vi.fn()}
        targetSoC={80}
        setTargetSoC={setTargetSoC}
        departureTime=""
        setDepartureTime={vi.fn()}
      />
    );

    fireEvent.change(screen.getByTestId("target-soc-slider"), {
      target: { value: "90" },
    });

    expect(setTargetSoC).toHaveBeenCalledWith(90);
  });

  it("disables quick targets below the current SoC", () => {
    const setTargetSoC = vi.fn();

    render(
      <ChargePlanning
        currentSoC={85}
        setCurrentSoC={vi.fn()}
        targetSoC={90}
        setTargetSoC={setTargetSoC}
        departureTime=""
        setDepartureTime={vi.fn()}
      />
    );

    const eightyPercentButton = screen.getByRole("button", { name: "80" });

    expect(eightyPercentButton).toBeDisabled();

    fireEvent.click(eightyPercentButton);

    expect(setTargetSoC).not.toHaveBeenCalled();
  });

  it("sets the departure hour, defaulting minutes to 00", () => {
    const setDepartureTime = vi.fn();

    render(
      <ChargePlanning
        currentSoC={50}
        setCurrentSoC={vi.fn()}
        targetSoC={80}
        setTargetSoC={vi.fn()}
        departureTime=""
        setDepartureTime={setDepartureTime}
      />
    );

    expect(screen.getByLabelText("Departure minute")).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Departure hour"), {
      target: { value: "19" },
    });

    expect(setDepartureTime).toHaveBeenCalledWith("19:00");
  });

  it("offers minutes in 5-minute steps", () => {
    const setDepartureTime = vi.fn();

    render(
      <ChargePlanning
        currentSoC={50}
        setCurrentSoC={vi.fn()}
        targetSoC={80}
        setTargetSoC={vi.fn()}
        departureTime="19:00"
        setDepartureTime={setDepartureTime}
      />
    );

    const minuteSelect = screen.getByLabelText("Departure minute");
    const minuteValues = Array.from(
      minuteSelect.querySelectorAll("option"),
      (option) => option.value
    );

    expect(minuteValues).toEqual([
      "00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55",
    ]);

    fireEvent.change(minuteSelect, { target: { value: "45" } });

    expect(setDepartureTime).toHaveBeenCalledWith("19:45");
  });

  it("snaps a stored off-step departure time down to 5 minutes", () => {
    render(
      <ChargePlanning
        currentSoC={50}
        setCurrentSoC={vi.fn()}
        targetSoC={80}
        setTargetSoC={vi.fn()}
        departureTime="07:32"
        setDepartureTime={vi.fn()}
      />
    );

    expect(screen.getByLabelText("Departure hour")).toHaveValue("07");
    expect(screen.getByLabelText("Departure minute")).toHaveValue("30");
  });

  it("clears the departure time when the hour is reset", () => {
    const setDepartureTime = vi.fn();

    render(
      <ChargePlanning
        currentSoC={50}
        setCurrentSoC={vi.fn()}
        targetSoC={80}
        setTargetSoC={vi.fn()}
        departureTime="19:45"
        setDepartureTime={setDepartureTime}
      />
    );

    fireEvent.change(screen.getByLabelText("Departure hour"), {
      target: { value: "" },
    });

    expect(setDepartureTime).toHaveBeenCalledWith("");
  });

  it("displays current SoC value", () => {
    render(<ChargePlanning {...defaultProps} />);
    expect(screen.getByTestId("current-soc-group")).toHaveTextContent("50");
  });

  it("SoC + button calls setCurrentSoC with value + 1", () => {
    const setCurrentSoC = vi.fn();
    render(<ChargePlanning {...defaultProps} setCurrentSoC={setCurrentSoC} />);
    const plusButton = within(screen.getByTestId("current-soc-group")).getByText("+");
    fireEvent.click(plusButton);
    expect(setCurrentSoC).toHaveBeenCalledWith(51);
  });

  it("SoC - button clamps at minimum (0)", () => {
    const setCurrentSoC = vi.fn();
    render(<ChargePlanning {...defaultProps} currentSoC={0} setCurrentSoC={setCurrentSoC} />);
    const minusButton = within(screen.getByTestId("current-soc-group")).getByText("-");
    fireEvent.click(minusButton);
    expect(setCurrentSoC).toHaveBeenCalledWith(0);
  });

  it("SoC + button clamps at maximum (100)", () => {
    const setCurrentSoC = vi.fn();
    render(<ChargePlanning {...defaultProps} currentSoC={100} setCurrentSoC={setCurrentSoC} />);
    const plusButton = within(screen.getByTestId("current-soc-group")).getByText("+");
    fireEvent.click(plusButton);
    expect(setCurrentSoC).toHaveBeenCalledWith(100);
  });

  it("SoC slider onChange calls setCurrentSoC with parsed int", () => {
    const setCurrentSoC = vi.fn();
    render(<ChargePlanning {...defaultProps} setCurrentSoC={setCurrentSoC} />);
    const slider = screen.getByTestId("current-soc-slider");
    fireEvent.change(slider, { target: { value: "75" } });
    expect(setCurrentSoC).toHaveBeenCalledWith(75);
  });

  it("steps the target by 1%", () => {
    const setTargetSoC = vi.fn();
    render(<ChargePlanning {...defaultProps} setTargetSoC={setTargetSoC} />);
    const group = within(screen.getByTestId("target-soc-group"));

    fireEvent.click(group.getByText("+"));
    expect(setTargetSoC).toHaveBeenLastCalledWith(81);
    fireEvent.click(group.getByText("-"));
    expect(setTargetSoC).toHaveBeenLastCalledWith(79);
  });

  it("keeps the target between the current SoC and 100%", () => {
    const setTargetSoC = vi.fn();
    const props = { ...defaultProps, setTargetSoC };
    const { rerender } = render(<ChargePlanning {...props} targetSoC={50} />);
    const group = within(screen.getByTestId("target-soc-group"));

    fireEvent.click(group.getByText("-"));
    expect(setTargetSoC).toHaveBeenLastCalledWith(50);

    rerender(<ChargePlanning {...props} targetSoC={100} />);
    fireEvent.click(group.getByText("+"));
    expect(setTargetSoC).toHaveBeenLastCalledWith(100);
  });

  it("ignores a minute while no hour is chosen", () => {
    const setDepartureTime = vi.fn();
    render(<ChargePlanning {...defaultProps} setDepartureTime={setDepartureTime} />);

    fireEvent.change(screen.getByLabelText("Departure minute"), { target: { value: "30" } });

    expect(setDepartureTime).not.toHaveBeenCalled();
  });
});
