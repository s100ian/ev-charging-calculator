import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { calculateSocTimeline } from "../utils/calculations";
import SocTimelineChart from "./SocTimelineChart";

const NOW_MS = new Date("2026-03-08T21:40:00").getTime();

const renderChart = (targetSoC: number, availableDurationHours: number) => {
  const timeline = calculateSocTimeline({
    usableCapacity: 72,
    currentSoC: 50,
    targetSoC,
    chargingPowerKw: 2.3,
    availableDurationHours,
  });

  const utils = render(
    <SocTimelineChart
      timeline={timeline}
      nowMs={NOW_MS}
      usableCapacity={72}
      consumption={18}
    />
  );
  const svg = utils.container.querySelector("svg") as SVGSVGElement;

  svg.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 350, height: 210, right: 350, bottom: 210, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;

  return { ...utils, svg };
};

describe("SocTimelineChart", () => {
  it("labels the scheduled start and departure", () => {
    // Departure 07:30; 14.4 kWh at 2.3 kW takes 6h 15.6m, so charging starts at 01:14.
    renderChart(70, 35 / 6 + 4);

    expect(screen.getByText("Start 01:14")).toBeInTheDocument();
    expect(screen.getByText("Waiting")).toBeInTheDocument();
    expect(screen.getByText("Depart 07:30 · 70%")).toBeInTheDocument();
    expect(screen.getByText("Target 70%")).toBeInTheDocument();
    expect(screen.getByText("until 07:30")).toBeInTheDocument();
  });

  it("starts charging now and shows the departure SoC when time is short", () => {
    renderChart(80, 25 / 3);

    expect(screen.queryByText(/^Start /)).not.toBeInTheDocument();
    expect(screen.queryByText("Waiting")).not.toBeInTheDocument();
    expect(screen.getByText("Depart 06:00 · 77%")).toBeInTheDocument();
    expect(screen.getByText("charging starts now")).toBeInTheDocument();
  });

  it("shows a readout while dragging and hides it on release", () => {
    const { svg } = renderChart(70, 35 / 6 + 4);

    // Plot runs from x=36 to x=330; the far right edge is departure.
    fireEvent.pointerDown(svg, { clientX: 330, pointerType: "touch" });

    const readout = screen.getByTestId("soc-timeline-readout");
    expect(readout).toHaveTextContent("07:30 · 70%");
    expect(readout).toHaveTextContent("280 km range");

    fireEvent.pointerMove(svg, { clientX: 36, pointerType: "touch" });
    expect(screen.getByTestId("soc-timeline-readout")).toHaveTextContent("21:40 · 50%");

    fireEvent.pointerUp(svg, { clientX: 36, pointerType: "touch" });
    expect(screen.queryByTestId("soc-timeline-readout")).not.toBeInTheDocument();
  });

  it("ignores touch moves without a press but follows the mouse", () => {
    const { svg } = renderChart(70, 35 / 6 + 4);

    fireEvent.pointerMove(svg, { clientX: 200, pointerType: "touch" });
    expect(screen.queryByTestId("soc-timeline-readout")).not.toBeInTheDocument();

    fireEvent.pointerMove(svg, { clientX: 200, pointerType: "mouse" });
    expect(screen.getByTestId("soc-timeline-readout")).toBeInTheDocument();

    fireEvent.pointerLeave(svg, { pointerType: "mouse" });
    expect(screen.queryByTestId("soc-timeline-readout")).not.toBeInTheDocument();
  });

  it("steps through time with the keyboard", () => {
    renderChart(70, 35 / 6 + 4);

    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("aria-valuetext", "21:40, 50%, 200 km range");

    fireEvent.keyDown(slider, { key: "End" });
    expect(slider).toHaveAttribute("aria-valuetext", "07:30, 70%, 280 km range");
    expect(screen.getByTestId("soc-timeline-readout")).toBeInTheDocument();

    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider).toHaveAttribute("aria-valuenow", String(Math.round((35 / 6 + 4) * 60) - 15));

    fireEvent.keyDown(slider, { key: "Escape" });
    expect(screen.queryByTestId("soc-timeline-readout")).not.toBeInTheDocument();
  });
});
