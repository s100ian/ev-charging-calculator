import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { calculateSocTimeline } from "../utils/calculations";
import PlanningResults from "./PlanningResults";

describe("PlanningResults", () => {
  it("renders formatted target-planning values", () => {
    render(
      <PlanningResults
        batteryEnergyToTargetKwh={21.6}
        wallEnergyToTargetKwh={24}
        timeToTargetHours={2.5}
        readyAtLabel="18:40"
        rangeAtTargetKm={320}
        rangeAddedKm={120}
        planningSummary={null}
        isTargetReachable={true}
        departureTime=""
        isReachableByDeparture={null}
        socAtDeparturePercent={null}
        socShortfallPercent={null}
      />
    );

    expect(screen.getByText("2h 30m")).toBeInTheDocument();
    expect(screen.getByText("18:40")).toBeInTheDocument();
    expect(screen.getByText("21.6 kWh")).toBeInTheDocument();
    expect(screen.getByText("24.0 kWh")).toBeInTheDocument();
    expect(screen.getByText("320 km")).toBeInTheDocument();
    expect(screen.getByText("120 km")).toBeInTheDocument();
  });

  it("renders placeholders when target timing is not reachable", () => {
    render(
      <PlanningResults
        batteryEnergyToTargetKwh={21.6}
        wallEnergyToTargetKwh={24}
        timeToTargetHours={Infinity}
        readyAtLabel={null}
        rangeAtTargetKm={320}
        rangeAddedKm={120}
        planningSummary={null}
        isTargetReachable={false}
        departureTime=""
        isReachableByDeparture={null}
        socAtDeparturePercent={null}
        socShortfallPercent={null}
      />
    );

    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
  });

  it("renders departure readiness details when a departure time is set", () => {
    render(
      <PlanningResults
        batteryEnergyToTargetKwh={21.6}
        wallEnergyToTargetKwh={24}
        timeToTargetHours={2.5}
        readyAtLabel="18:40"
        rangeAtTargetKm={320}
        rangeAddedKm={120}
        planningSummary="At departure, you'll reach about 76% and remain 4% short of your target."
        isTargetReachable={true}
        departureTime="19:00"
        isReachableByDeparture={false}
        socAtDeparturePercent={76}
        socShortfallPercent={4}
      />
    );

    expect(
      screen.getByText(
        "At departure, you'll reach about 76% and remain 4% short of your target."
      )
    ).toBeInTheDocument();
    expect(screen.getByText("No")).toBeInTheDocument();
    expect(screen.getByText("76 %")).toBeInTheDocument();
    expect(screen.getByText("4 %")).toBeInTheDocument();
  });

  it("replaces Ready at with Start charging and shows the timeline when scheduled", () => {
    const socTimeline = calculateSocTimeline({
      usableCapacity: 72,
      currentSoC: 50,
      targetSoC: 70,
      chargingPowerKw: 2.3,
      availableDurationHours: 10,
    });

    render(
      <PlanningResults
        batteryEnergyToTargetKwh={14.4}
        wallEnergyToTargetKwh={14.4}
        timeToTargetHours={6.26}
        readyAtLabel="04:00"
        rangeAtTargetKm={280}
        rangeAddedKm={80}
        planningSummary="Charging starts at 01:44 and reaches 70% right at departure, 08:00."
        isTargetReachable={true}
        departureTime="08:00"
        isReachableByDeparture={true}
        socAtDeparturePercent={70}
        socShortfallPercent={0}
        socTimeline={socTimeline}
        startChargingLabel="01:44"
        nowMs={new Date("2026-03-08T22:00:00").getTime()}
        usableCapacity={72}
        consumption={18}
      />
    );

    expect(screen.getByText("Start charging")).toBeInTheDocument();
    expect(screen.queryByText("Ready at")).not.toBeInTheDocument();
    expect(screen.getByTestId("soc-timeline")).toBeInTheDocument();
  });

  it("hides the timeline without a departure time", () => {
    render(
      <PlanningResults
        batteryEnergyToTargetKwh={21.6}
        wallEnergyToTargetKwh={24}
        timeToTargetHours={2.5}
        readyAtLabel="18:40"
        rangeAtTargetKm={320}
        rangeAddedKm={120}
        planningSummary={null}
        isTargetReachable={true}
        departureTime=""
        isReachableByDeparture={null}
        socAtDeparturePercent={null}
        socShortfallPercent={null}
        socTimeline={null}
      />
    );

    expect(screen.queryByTestId("soc-timeline")).not.toBeInTheDocument();
    expect(screen.getByText("Ready at")).toBeInTheDocument();
  });

  const defaultProps = {
    batteryEnergyToTargetKwh: 21.6,
    wallEnergyToTargetKwh: 24,
    timeToTargetHours: 2.5,
    readyAtLabel: "18:40",
    rangeAtTargetKm: 320,
    rangeAddedKm: 120,
    planningSummary: null,
    isTargetReachable: true,
    departureTime: "",
    isReachableByDeparture: null,
    socAtDeparturePercent: null,
    socShortfallPercent: null,
  };

  const tileValue = (label: string) => screen.getByText(label).nextElementSibling;

  it.each([
    [0, "0m"],
    [0.75, "45m"],
    [3, "3h"],
    [1.999, "2h"],
  ])("formats a duration of %d hours as %s", (timeToTargetHours, text) => {
    render(<PlanningResults {...defaultProps} timeToTargetHours={timeToTargetHours} />);
    expect(tileValue("Time to target")).toHaveTextContent(text);
  });

  it("shows placeholders for unknown ranges and departure values", () => {
    render(
      <PlanningResults
        {...defaultProps}
        departureTime="19:00"
        rangeAtTargetKm={null}
        rangeAddedKm={null}
      />
    );

    ["Range at target", "Range added", "SoC at departure", "Shortfall"].forEach((label) => {
      expect(tileValue(label)).toHaveTextContent("—");
    });
  });
});
