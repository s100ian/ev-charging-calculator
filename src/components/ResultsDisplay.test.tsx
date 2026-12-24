import { screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { calculateSocTimeline } from "../utils/calculations";
import { dayAndNight } from "../test/tariff";
import ResultsDisplay from "./ResultsDisplay";
import { t } from "../test/language";
import { render } from "../test/render";

const defaultProps = {
  currentSoC: 85,
  currentRange: 272,
  chargingSpeedPercent: 12.5,
  chargingSpeedKm: 45.3,
  energyToTargetKwh: 21.6,
  targetCost: 7.2,
  costProblem: null,
  costBreakdown: null,
  nightHours: null,
  currencySymbol: "£",
  timeToTargetHours: 2.5,
  slowPhaseHours: 0,
  startChargingDay: null,
  startChargingLabel: t.now,
  readyAtDay: null,
  readyAtLabel: "18:40",
  rangeAtTargetKm: 320,
  rangeAddedKm: 48,
  planningSummary: { text: "Charging starts now and reaches 100% at 18:40.", isWarning: false },
  socTimeline: calculateSocTimeline({
    usableCapacity: 72,
    currentSoC: 50,
    targetSoC: 80,
    chargingPowerKw: 7.4,
    availableDurationHours: null,
  }),
  hasDepartureTime: false,
  nowMs: new Date("2026-03-08T16:10:00").getTime(),
  usableCapacity: 72,
  consumption: 18,
};

const tileValue = (label: string) => screen.getByText(label).nextElementSibling;

describe("ResultsDisplay", () => {
  it("renders current range", () => {
    render(<ResultsDisplay {...defaultProps} />);
    expect(screen.getByText("272 km")).toBeInTheDocument();
  });

  it("renders the plan tiles", () => {
    render(<ResultsDisplay {...defaultProps} />);
    expect(tileValue(t.startCharging)).toHaveTextContent(t.now);
    expect(tileValue(t.readyAt)).toHaveTextContent("18:40");
    expect(tileValue(t.timeToTarget)).toHaveTextContent(t.duration(2, 30));
    expect(tileValue(t.energyNeeded)).toHaveTextContent(`${t.decimal("21.6")} kWh`);
  });

  it("shows the cost to target, or that no tariff is set", () => {
    const { rerender } = render(<ResultsDisplay {...defaultProps} />);
    const tile = screen.getByText(t.costToTarget).closest(".result-tile");
    expect(tile?.querySelector(".result-value")).toHaveTextContent(t.money("7.20", "£"));
    expect(tile?.querySelector(".result-detail")).not.toBeInTheDocument();

    rerender(<ResultsDisplay {...defaultProps} targetCost={null} costProblem="noTariff" />);
    expect(tile?.querySelector(".result-value")).toHaveTextContent("—");
    expect(tile?.querySelector(".result-detail")).toHaveTextContent(t.costProblems.noTariff);
  });

  it("splits the cost by tariff only when there are two prices", () => {
    const { rerender } = render(<ResultsDisplay {...defaultProps} />);
    expect(screen.queryByTestId("cost-by-tariff")).not.toBeInTheDocument();
    expect(screen.queryByTestId("soc-timeline-night")).not.toBeInTheDocument();

    rerender(
      <ResultsDisplay
        {...defaultProps}
        targetCost={2.15}
        // The chart runs from 16:10 to 19:05
        nightHours={{ ...dayAndNight, nightStart: "18:00" }}
        costBreakdown={{
          nightEnergyKwh: 18.2,
          dayEnergyKwh: 3.4,
          totalEnergyKwh: 21.6,
          nightCost: 1.63,
          dayCost: 0.52,
          totalCost: 2.15,
          averagePricePerKwh: 0.09958,
        }}
      />
    );
    expect(screen.getByTestId("soc-timeline-night")).toBeInTheDocument();
    expect(screen.getByText(t.averagePrice(t.money("0.100", "£")))).toBeInTheDocument();
    const rows = screen
      .getAllByRole("row")
      .map((row) =>
        [...(row as HTMLTableRowElement).cells]
          .map((cell) => cell.textContent)
          .join(" ")
          .replace(/\u00a0/g, " ")
      );
    expect(rows).toContain(`${t.night} ${t.decimal("18.2")} kWh ${t.money("1.63", "£")}`);
    expect(rows).toContain(`${t.day} ${t.decimal("3.4")} kWh ${t.money("0.52", "£")}`);
    expect(rows).toContain(`${t.total} ${t.decimal("21.6")} kWh ${t.money("2.15", "£")}`);
    expect(screen.queryByText(t.nightNotUsed)).not.toBeInTheDocument();
  });

  it("says when the charge does not use the night price", () => {
    render(
      <ResultsDisplay
        {...defaultProps}
        costBreakdown={{
          nightEnergyKwh: 0,
          dayEnergyKwh: 21.6,
          totalEnergyKwh: 21.6,
          nightCost: 0,
          dayCost: 3.24,
          totalCost: 3.24,
          averagePricePerKwh: 0.15,
        }}
      />
    );
    expect(screen.getByText(t.nightNotUsed)).toBeInTheDocument();
  });

  it("shows the day under times that are not today", () => {
    render(
      <ResultsDisplay
        {...defaultProps}
        startChargingDay={t.dayLabel("tomorrow")}
        startChargingLabel="22:00"
        readyAtDay="26 Dec"
      />
    );
    const detail = (label: string) =>
      screen.getByText(label).closest(".result-tile")?.querySelector(".result-detail");
    expect(detail(t.startCharging)).toHaveTextContent(t.dayLabel("tomorrow")!);
    expect(detail(t.readyAt)).toHaveTextContent("26 Dec");
  });

  it("shows the range added as a detail of the range at target", () => {
    render(<ResultsDisplay {...defaultProps} />);
    const tile = screen.getByText(t.rangeAtTarget).closest(".result-tile");
    expect(tile?.querySelector(".result-value")).toHaveTextContent("320 km");
    expect(tile?.querySelector(".result-detail")).toHaveTextContent("+48 km");
  });

  it("shows the summary and the timeline", () => {
    render(<ResultsDisplay {...defaultProps} />);
    expect(screen.getByText(defaultProps.planningSummary.text)).toHaveClass(
      "planning-summary--success"
    );
    expect(screen.getByTestId("soc-timeline")).toBeInTheDocument();
  });

  it("shows a warning and placeholders when there is no plan", () => {
    render(
      <ResultsDisplay
        {...defaultProps}
        timeToTargetHours={Infinity}
        slowPhaseHours={Infinity}
        startChargingLabel={null}
        readyAtLabel={null}
        rangeAtTargetKm={null}
        rangeAddedKm={null}
        planningSummary={{ text: "Set a charging power.", isWarning: true }}
        socTimeline={null}
      />
    );
    expect(screen.getByText("Set a charging power.")).toHaveClass("planning-summary--warning");
    expect(screen.queryByTestId("soc-timeline")).not.toBeInTheDocument();
    expect(screen.queryByTestId("slow-phase-note")).not.toBeInTheDocument();
    [t.startCharging, t.readyAt, t.timeToTarget, t.rangeAtTarget].forEach((label) => {
      expect(tileValue(label)).toHaveTextContent("—");
    });
  });

  it.each([
    [0, t.duration(0, 0)],
    [0.75, t.duration(0, 45)],
    [3, t.duration(3, 0)],
    [1.999, t.duration(2, 0)],
  ])("formats a duration of %d hours as %s", (timeToTargetHours, text) => {
    render(<ResultsDisplay {...defaultProps} timeToTargetHours={timeToTargetHours} />);
    expect(tileValue(t.timeToTarget)).toHaveTextContent(text);
  });

  it("renders charging speed as one tile, with km/h as a detail of %/h", () => {
    render(<ResultsDisplay {...defaultProps} />);
    const tile = screen.getByText(t.chargingSpeed).closest(".result-tile");
    expect(tile?.querySelector(".result-value")).toHaveTextContent(`${t.decimal("12.5")} %/h`);
    expect(tile?.querySelector(".result-detail")).toHaveTextContent(`${t.decimal("45.3")} km/h`);
  });

  it("adds no detail to tiles without one", () => {
    const { container } = render(<ResultsDisplay {...defaultProps} />);
    expect(container.querySelectorAll(".result-tile")).toHaveLength(8);
    expect(container.querySelectorAll(".result-detail")).toHaveLength(3);
  });

  it("sets battery level width based on SoC", () => {
    const { container } = render(<ResultsDisplay {...defaultProps} />);
    const batteryLevel = container.querySelector(".battery-level");
    expect(batteryLevel).toHaveStyle({ width: "85%" });
  });

  it("shows green battery color for high SoC", () => {
    const { container } = render(<ResultsDisplay {...defaultProps} />);
    const batteryLevel = container.querySelector(".battery-level");
    expect(batteryLevel).toHaveStyle({ backgroundColor: "#4dff4d" });
  });

  it("shows yellow battery color for medium SoC", () => {
    const { container } = render(
      <ResultsDisplay {...defaultProps} currentSoC={50} />
    );
    const batteryLevel = container.querySelector(".battery-level");
    expect(batteryLevel).toHaveStyle({ backgroundColor: "#ffcc00" });
  });

  it("shows red battery color for low SoC", () => {
    const { container } = render(
      <ResultsDisplay {...defaultProps} currentSoC={15} />
    );
    const batteryLevel = container.querySelector(".battery-level");
    expect(batteryLevel).toHaveStyle({ backgroundColor: "#ff4d4d" });
  });

  // Boundary: soc < 20 is red, soc >= 20 is yellow
  it("shows yellow battery color at exactly 20% SoC (boundary)", () => {
    const { container } = render(
      <ResultsDisplay {...defaultProps} currentSoC={20} />
    );
    const batteryLevel = container.querySelector(".battery-level");
    expect(batteryLevel).toHaveStyle({ backgroundColor: "#ffcc00" });
  });

  it("shows red battery color at 19% SoC (just below boundary)", () => {
    const { container } = render(
      <ResultsDisplay {...defaultProps} currentSoC={19} />
    );
    const batteryLevel = container.querySelector(".battery-level");
    expect(batteryLevel).toHaveStyle({ backgroundColor: "#ff4d4d" });
  });

  // Boundary: soc < 80 is yellow, soc >= 80 is green
  it("shows green battery color at exactly 80% SoC (boundary)", () => {
    const { container } = render(
      <ResultsDisplay {...defaultProps} currentSoC={80} />
    );
    const batteryLevel = container.querySelector(".battery-level");
    expect(batteryLevel).toHaveStyle({ backgroundColor: "#4dff4d" });
  });

  it("shows yellow battery color at 79% SoC (just below boundary)", () => {
    const { container } = render(
      <ResultsDisplay {...defaultProps} currentSoC={79} />
    );
    const batteryLevel = container.querySelector(".battery-level");
    expect(batteryLevel).toHaveStyle({ backgroundColor: "#ffcc00" });
  });

  it("shows 0% battery width at SoC 0", () => {
    const { container } = render(
      <ResultsDisplay {...defaultProps} currentSoC={0} />
    );
    const batteryLevel = container.querySelector(".battery-level");
    expect(batteryLevel).toHaveStyle({ width: "0%" });
    expect(batteryLevel).toHaveStyle({ backgroundColor: "#ff4d4d" });
  });

  it("shows 100% battery width at SoC 100", () => {
    const { container } = render(
      <ResultsDisplay {...defaultProps} currentSoC={100} />
    );
    const batteryLevel = container.querySelector(".battery-level");
    expect(batteryLevel).toHaveStyle({ width: "100%" });
    expect(batteryLevel).toHaveStyle({ backgroundColor: "#4dff4d" });
  });

  it("formats charging speed percent with 1 decimal place", () => {
    render(<ResultsDisplay {...defaultProps} chargingSpeedPercent={3.0} />);
    expect(screen.getByText(`${t.decimal("3.0")} %/h`)).toBeInTheDocument();
  });
});
