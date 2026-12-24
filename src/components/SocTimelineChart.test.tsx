import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { calculateSocTimeline } from "../utils/calculations";
import SocTimelineChart from "./SocTimelineChart";

const NOW_MS = new Date("2026-03-08T21:40:00").getTime();

const renderChart = (targetSoC: number, availableDurationHours: number | null, consumption = 18) => {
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
      hasDepartureTime={availableDurationHours !== null}
      nowMs={NOW_MS}
      usableCapacity={72}
      consumption={consumption}
    />
  );
  const svg = utils.container.querySelector("svg") as SVGSVGElement;

  svg.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 350, height: 210, right: 350, bottom: 210, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;

  return { ...utils, svg };
};

describe("SocTimelineChart", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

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

  it("jumps to now with Home and stays within the timeline", () => {
    renderChart(70, 35 / 6 + 4);
    const slider = screen.getByRole("slider");

    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider).toHaveAttribute("aria-valuenow", "15");

    fireEvent.keyDown(slider, { key: "Home" });
    expect(slider).toHaveAttribute("aria-valuenow", "0");

    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider).toHaveAttribute("aria-valuenow", "0");
  });

  it("hides the readout when focus leaves the chart", () => {
    renderChart(70, 35 / 6 + 4);
    const slider = screen.getByRole("slider");

    fireEvent.keyDown(slider, { key: "End" });
    expect(screen.getByTestId("soc-timeline-readout")).toBeInTheDocument();

    fireEvent.blur(slider);
    expect(screen.queryByTestId("soc-timeline-readout")).not.toBeInTheDocument();
  });

  it("leaves out the range when there is no consumption", () => {
    renderChart(70, 35 / 6 + 4, 0);
    const slider = screen.getByRole("slider");

    fireEvent.keyDown(slider, { key: "End" });

    expect(slider).toHaveAttribute("aria-valuetext", "07:30, 70%");
    expect(screen.getByTestId("soc-timeline-readout")).not.toHaveTextContent("range");
  });

  it.each([
    [3, ["22:00", "23:00", "00:00"]],
    // 22:00 is left out here because it would touch the axis.
    [10, ["00:00", "02:00", "04:00", "06:00"]],
    [20, ["00:00", "04:00", "08:00", "12:00", "16:00"]],
    [30, ["00:00", "06:00", "12:00", "18:00", "00:00"]],
  ])("spaces the time labels to fit a %d-hour timeline", (hours, labels) => {
    renderChart(60, hours);

    const shown = screen.getAllByText(/^\d{2}:00$/).map((label) => label.textContent);
    expect(shown).toEqual(labels);
  });

  it.each([
    // The first midnight is left out here because it would touch the axis.
    [72, ["10 Mar", "11 Mar"]],
    [240, ["10 Mar", "12 Mar", "14 Mar", "16 Mar", "18 Mar"]],
  ])("labels a %d-hour timeline with dates", (hours, labels) => {
    renderChart(60, hours);

    expect(screen.queryByText(/^\d{2}:00$/)).not.toBeInTheDocument();
    expect(screen.getAllByText(/^\d+ Mar$/).map((label) => label.textContent)).toEqual(labels);
  });

  it("runs from now until the target is reached without a departure time", () => {
    // 14.4 kWh at 2.3 kW takes 6h 15.6m
    renderChart(70, null);

    expect(screen.getByText("Ready 03:55 · 70%")).toBeInTheDocument();
    expect(screen.getByText("until 03:55")).toBeInTheDocument();
    expect(screen.queryByText("Waiting")).not.toBeInTheDocument();
    expect(screen.queryByText(/^Depart/)).not.toBeInTheDocument();
  });

  it("follows the width of its container, down to a minimum", () => {
    let resize: (width: number) => void = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: (entries: { contentRect: { width: number } }[]) => void) {
          resize = (width) => callback([{ contentRect: { width } }]);
        }
        observe = vi.fn();
        disconnect = disconnect;
      }
    );
    const { svg, unmount } = renderChart(70, 35 / 6 + 4);

    act(() => resize(500.4));
    expect(svg).toHaveAttribute("viewBox", "0 0 500 210");
    act(() => resize(100));
    expect(svg).toHaveAttribute("viewBox", "0 0 280 210");

    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
