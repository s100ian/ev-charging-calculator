import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ChargePlanning from "./ChargePlanning";
import { t } from "../test/language";
import { render } from "../test/render";

const defaultProps = {
  currentSoC: 50,
  setCurrentSoC: vi.fn(),
  targetSoC: 80,
  setTargetSoC: vi.fn(),
  departureTime: "",
  setDepartureTime: vi.fn(),
  recentDepartureTimes: ["07:00", "06:00", "08:00"],
  nowMs: 0,
  timeToTargetHours: 1,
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
        recentDepartureTimes={["18:30", "07:00", "06:00"]}
        nowMs={0}
        timeToTargetHours={1}
      />
    );

    expect(screen.getByTestId("target-soc-slider")).toHaveValue("80");
    expect(screen.getByRole("group", { name: t.departureTime })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "18:30" })).toHaveAttribute("aria-pressed", "true");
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
        recentDepartureTimes={["18:30", "07:00", "06:00"]}
        nowMs={0}
        timeToTargetHours={1}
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
        recentDepartureTimes={["18:30", "07:00", "06:00"]}
        nowMs={0}
        timeToTargetHours={1}
      />
    );

    const eightyPercentButton = screen.getByRole("button", { name: "80" });

    expect(eightyPercentButton).toBeDisabled();

    fireEvent.click(eightyPercentButton);

    expect(setTargetSoC).not.toHaveBeenCalled();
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
});
