import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { calculateSocTimeline, type SocTimeline } from "../utils/calculations";
import { dayAndNight } from "../test/tariff";
import SocTimelineChart from "./SocTimelineChart";
import { t } from "../test/language";
import { render } from "../test/render";

/** Finds a label by its text, whatever its time is. */
const textMatching = (label: (time: string) => string) => new RegExp(`^${label("\\d{2}:\\d{2}")}`);
const startLabel = textMatching(t.timelineStart);

const NOW_MS = new Date("2026-03-08T21:40:00").getTime();

const renderChart = (targetSoC: number, availableDurationHours: number | null, consumption = 18, currentSoC = 50) => {
  const timeline = calculateSocTimeline({
    usableCapacity: 72,
    currentSoC,
    targetSoC,
    chargingPowerKw: 2.3,
    availableDurationHours,
  });

  return renderTimeline(timeline, availableDurationHours !== null, consumption);
};

const renderTimeline = (timeline: SocTimeline, hasDepartureTime: boolean, consumption = 18, nightHours: typeof dayAndNight | null = null) => {
  const utils = render(
    <SocTimelineChart
      timeline={timeline}
      hasDepartureTime={hasDepartureTime}
      nowMs={NOW_MS}
      usableCapacity={72}
      consumption={consumption}
      nightHours={nightHours}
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

    expect(screen.getByText(t.timelineStart("01:14"))).toBeInTheDocument();
    expect(screen.getByText(t.timelineWaiting)).toBeInTheDocument();
    expect(screen.getByText(`${t.timelineDepart("07:30")} · 70%`)).toBeInTheDocument();
    expect(screen.getByText(t.timelineTarget("70%"))).toBeInTheDocument();
    expect(screen.getByText(t.timelineUntil("07:30"))).toBeInTheDocument();
  });

  it("starts charging now and shows the departure SoC when time is short", () => {
    renderChart(80, 25 / 3);

    expect(screen.queryByText(startLabel)).not.toBeInTheDocument();
    expect(screen.queryByText(t.timelineWaiting)).not.toBeInTheDocument();
    expect(screen.getByText(`${t.timelineDepart("06:00")} · 77%`)).toBeInTheDocument();
    expect(screen.getByText(t.timelineStartsNow)).toBeInTheDocument();
  });

  it("shows a readout while dragging and hides it on release", () => {
    const { svg } = renderChart(70, 35 / 6 + 4);

    // Plot runs from x=36 to x=330; the far right edge is departure.
    fireEvent.pointerDown(svg, { clientX: 330, pointerType: "touch" });

    const readout = screen.getByTestId("soc-timeline-readout");
    expect(readout).toHaveTextContent("07:30 · 70%");
    expect(readout).toHaveTextContent(t.timelineRange("280"));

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
    expect(slider).toHaveAttribute("aria-valuetext", `21:40, 50%, ${t.timelineRange("200")}`);

    fireEvent.keyDown(slider, { key: "End" });
    expect(slider).toHaveAttribute("aria-valuetext", `07:30, 70%, ${t.timelineRange("280")}`);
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
    expect(screen.getByTestId("soc-timeline-readout")).not.toHaveTextContent("km");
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
    [72, [10, 11]],
    [240, [10, 12, 14, 16, 18]],
  ])("labels a %d-hour timeline with dates", (hours, days) => {
    renderChart(60, hours);

    expect(screen.queryByText(/^\d{2}:00$/)).not.toBeInTheDocument();
    const labels = days.map((day) => t.date(new Date(2026, 2, day).getTime()));
    const month = labels[0].replace(/^\d+ /, "");
    expect(
      screen.getAllByText(new RegExp(`^\\d+ ${month}$`)).map((label) => label.textContent)
    ).toEqual(labels);
  });

  it("runs from now until the target is reached without a departure time", () => {
    // 14.4 kWh at 2.3 kW takes 6h 15.6m
    renderChart(70, null);

    expect(screen.getByText(`${t.timelineReady("03:55")} · 70%`)).toBeInTheDocument();
    expect(screen.getByText(t.timelineUntil("03:55"))).toBeInTheDocument();
    expect(screen.queryByText(t.timelineWaiting)).not.toBeInTheDocument();
    expect(screen.queryByText(textMatching(t.timelineDepart))).not.toBeInTheDocument();
  });

  it("follows the width of its container, down to a minimum", () => {
    let resize: (width: number | null) => void = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: (entries: { contentRect: { width: number } }[]) => void) {
          resize = (width) => callback(width === null ? [] : [{ contentRect: { width } }]);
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
    act(() => resize(null));
    expect(svg).toHaveAttribute("viewBox", "0 0 350 210");

    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("shows a readout for a mouse press without starting a touch drag", () => {
    const { svg } = renderChart(70, 35 / 6 + 4);

    fireEvent.pointerDown(svg, { clientX: 330, pointerType: "mouse" });
    expect(screen.getByTestId("soc-timeline-readout")).toHaveTextContent("07:30 · 70%");

    fireEvent.pointerMove(svg, { clientX: 36, pointerType: "touch" });
    expect(screen.getByTestId("soc-timeline-readout")).toHaveTextContent("07:30 · 70%");
  });

  it("leaves the readout alone for other keys", () => {
    renderChart(70, 35 / 6 + 4);
    const slider = screen.getByRole("slider");

    fireEvent.keyDown(slider, { key: "Tab" });
    expect(screen.queryByTestId("soc-timeline-readout")).not.toBeInTheDocument();

    fireEvent.keyDown(slider, { key: "End" });
    fireEvent.keyDown(slider, { key: "Tab" });
    expect(slider).toHaveAttribute("aria-valuetext", `07:30, 70%, ${t.timelineRange("280")}`);
  });

  it("moves the readout below the line where the SoC is near the top", () => {
    const { container, svg } = renderChart(100, null);
    const tooltipTop = () => Number(container.querySelector(".soc-timeline-tooltip")?.getAttribute("y"));
    const pointY = () =>
      Number(container.querySelector(".soc-timeline-cursor-dot")?.getAttribute("cy"));

    fireEvent.pointerDown(svg, { clientX: 36, pointerType: "mouse" });
    expect(tooltipTop()).toBeLessThan(pointY());

    fireEvent.pointerDown(svg, { clientX: 330, pointerType: "mouse" });
    expect(tooltipTop()).toBeGreaterThan(pointY());
  });

  it.each([
    [50, "below"],
    [45, "above"],
  ])("keeps the start label clear of the axis from %d%% (%s the line)", (currentSoC, side) => {
    const { container } = renderChart(70, 24, 18, currentSoC);
    const labelY = Number(screen.getByText(startLabel).getAttribute("y"));
    const lineY = Number(container.querySelector(".soc-timeline-now")?.getAttribute("cy"));

    expect(labelY > lineY ? "below" : "above").toBe(side);
    // The plot ends at 180, just above the time labels
    expect(labelY).toBeLessThanOrEqual(184);
  });

  it("stays at the current SoC when there is no time before departure", () => {
    const { container, svg } = renderChart(80, 0);

    fireEvent.pointerDown(svg, { clientX: 330, pointerType: "mouse" });

    expect(screen.getByTestId("soc-timeline-readout")).toHaveTextContent("21:40 · 50%");
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it("draws no line for a timeline without points", () => {
    const timeline = calculateSocTimeline({
      usableCapacity: 72,
      currentSoC: 50,
      targetSoC: 80,
      chargingPowerKw: 2.3,
      availableDurationHours: 5,
    });
    const { container } = renderTimeline({ ...timeline, points: [] }, true);

    expect(screen.queryByTestId("soc-timeline-line")).not.toBeInTheDocument();
    expect(container.querySelector("path[fill^='url']")).not.toBeInTheDocument();
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", `21:40, 50%, ${t.timelineRange("200")}`);
  });

  describe("night shading", () => {
    // From 21:40; the plot is 294 wide and starts at 36
    const renderNight = (targetSoC: number, hours: number, nightHours = dayAndNight) => {
      const timeline = calculateSocTimeline({
        usableCapacity: 72,
        currentSoC: 50,
        targetSoC,
        chargingPowerKw: 2.3,
        availableDurationHours: hours,
      });
      renderTimeline(timeline, true, 18, nightHours);

      return screen.queryAllByTestId("soc-timeline-night");
    };

    it("shades the night and names its hours", () => {
      const [night] = renderNight(70, 10);

      expect(Number(night.getAttribute("x"))).toBeCloseTo(36 + 294 / 30, 3);
      expect(Number(night.getAttribute("width"))).toBeCloseTo(294 * 0.8, 3);
      expect(screen.getByText(t.timelineNightHours("22:00", "06:00"))).toHaveAttribute("y", "34");
    });

    it("moves the label below a target label at the same height", () => {
      renderNight(90, 10);
      expect(Number(screen.getByText(t.timelineNightHours("22:00", "06:00")).getAttribute("y"))).toBeGreaterThan(45);
    });

    it("shortens the label, then drops it, as the night gets narrower", () => {
      expect(renderNight(60, 10, { ...dayAndNight, nightEnd: "00:00" })).toHaveLength(1);
      expect(screen.getByText(t.night)).toBeInTheDocument();
      cleanup();

      expect(renderNight(60, 10, { ...dayAndNight, nightEnd: "22:30" })).toHaveLength(1);
      expect(screen.queryByText(new RegExp(`^${t.timelineNight}`))).not.toBeInTheDocument();
    });

    it("shows no night when none falls on the timeline", () => {
      expect(renderNight(60, 10, { ...dayAndNight, nightStart: "13:00", nightEnd: "15:00" })).toEqual([]);
    });
  });
});
