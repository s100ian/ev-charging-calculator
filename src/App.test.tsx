import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { dayPriceLabel, nightPriceLabel, t } from "./test/language";

const setSlider = (testId: string, value: string) =>
  fireEvent.change(screen.getByTestId(testId), { target: { value } });

describe("App", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("starts from the defaults, without a version", () => {
    render(<App />);

    expect(screen.getByTestId("current-soc-slider")).toHaveValue("50");
    expect(screen.getByTestId("target-soc-slider")).toHaveValue("80");
    expect(screen.getByTestId("charging-power-slider")).toHaveValue("2.3");
    expect(screen.getByTestId("results")).toHaveTextContent("200 km");
    expect(screen.getByTestId("results")).toHaveTextContent(t.duration(9, 23));
    expect(screen.getByLabelText(dayPriceLabel)).toHaveValue(t.decimal("0.15458"));
    expect(screen.getByLabelText(nightPriceLabel)).toHaveValue(t.decimal("0.09226"));
    expect(screen.getByTestId("cost-per-100-km")).toHaveTextContent(`${t.dayPrice(t.money("2.78", "€"))} ${t.nightPrice(t.money("1.66", "€"))}`);
    expect(screen.queryByText(/\d+\.\d+\.\d+/)).not.toBeInTheDocument();
  });

  it("restores stored inputs", () => {
    localStorage.setItem("usableCapacity", "60");
    localStorage.setItem("consumption", "20");
    localStorage.setItem("currentSoC", "40");
    localStorage.setItem("targetSoC", "90");
    localStorage.setItem("pricePerKwh", "0.5");
    localStorage.setItem("currencySymbol", "£");
    render(<App />);

    expect(screen.getByTestId("target-soc-slider")).toHaveValue("90");
    expect(screen.getByTestId("results")).toHaveTextContent("120 km");
    // 50% of 60 kWh at £0.50
    expect(screen.getByTestId("results")).toHaveTextContent(t.money("15.00", "£"));
    expect(screen.getByTestId("cost-per-100-km")).toHaveTextContent(t.money("10.00", "£"));
  });

  it.each([
    ["150", "100"],
    ["-20", "0"],
  ])("limits a stored target of %s%% to %s%%", (stored, limited) => {
    localStorage.setItem("targetSoC", stored);
    render(<App />);
    expect(localStorage.getItem("targetSoC")).toBe(limited);
  });

  it("replaces corrupt stored numbers with the defaults", () => {
    ["usableCapacity", "consumption", "currentSoC", "targetSoC"].forEach((key) =>
      localStorage.setItem(key, "NaN")
    );
    const { container } = render(<App />);

    expect(container).not.toHaveTextContent("NaN");
    expect(screen.getByTestId("results")).toHaveTextContent("200 km");
    expect(localStorage.getItem("usableCapacity")).toBe("72");
    expect(localStorage.getItem("targetSoC")).toBe("80");
  });

  it("updates every result section and saves when an input changes", () => {
    localStorage.setItem("pricePerKwh", "0.25");
    render(<App />);
    expect(screen.getByTestId("results")).toHaveTextContent(t.money("5.40", "€"));

    setSlider("current-soc-slider", "70");

    expect(screen.getByTestId("results")).toHaveTextContent("280 km");
    expect(screen.getByTestId("results")).toHaveTextContent(`${t.decimal("7.2")} kWh`);
    expect(screen.getByTestId("results")).toHaveTextContent(t.money("1.80", "€"));
    expect(localStorage.getItem("currentSoC")).toBe("70");
  });

  it("raises the shown target with the current SoC but keeps the chosen one", () => {
    render(<App />);

    setSlider("current-soc-slider", "90");
    expect(screen.getByTestId("target-soc-slider")).toHaveValue("90");
    expect(localStorage.getItem("targetSoC")).toBe("80");

    setSlider("current-soc-slider", "50");
    expect(screen.getByTestId("target-soc-slider")).toHaveValue("80");
  });

  it("always shows the plan, starting now unless a departure time is set", () => {
    vi.useFakeTimers({ now: new Date("2026-03-08T12:00:00"), toFake: ["Date"] });
    render(<App />);
    const results = within(screen.getByTestId("results"));
    expect(results.getByText(t.planStartsNow("80%", "today", "21:23"))).toBeInTheDocument();
    expect(results.getByText(`${t.timelineReady("21:23")} · 80%`)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "07:00" }));
    expect(
      results.getByText(t.planStartsLater("today", "21:36", "80%", "tomorrow", "07:00"))
    ).toBeInTheDocument();
    expect(results.getByText(`${t.timelineDepart("07:00")} · 80%`)).toBeInTheDocument();
    expect(localStorage.getItem("departureTime")).toBe("07:00");

    fireEvent.click(screen.getByRole("button", { name: t.noDepartureTime }));
    expect(results.getByText(`${t.timelineReady("21:23")} · 80%`)).toBeInTheDocument();
    expect(localStorage.getItem("departureTime")).toBeNull();
  });

  it("remembers the last three departure times", () => {
    const times = () =>
      within(screen.getByTestId("departure-time-group"))
        .getAllByRole("button", { name: /^\d/ })
        .map((button) => button.textContent);
    const { unmount } = render(<App />);
    expect(times()).toEqual(["06:00", "07:00", "08:00"]);

    fireEvent.click(screen.getByRole("button", { name: "08:00" }));
    fireEvent.click(screen.getByRole("button", { name: t.otherTime }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("option", { name: "35" }));
    fireEvent.click(dialog.getByRole("button", { name: t.done }));
    expect(times()).toEqual(["07:00", "08:00", "08:35"]);

    unmount();
    render(<App />);
    expect(times()).toEqual(["07:00", "08:00", "08:35"]);
    expect(screen.getByRole("button", { name: "08:35" })).toHaveAttribute("aria-pressed", "true");
  });

  it("offers a departure time stored by an earlier version, in 5-minute steps", () => {
    localStorage.setItem("departureTime", "06:32");
    render(<App />);

    expect(screen.getByRole("button", { name: "06:30" })).toHaveAttribute("aria-pressed", "true");
  });

  it("still works when storage is unavailable", () => {
    const throwError = () => {
      throw new Error("storage unavailable");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(throwError);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(throwError);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(throwError);
    render(<App />);

    setSlider("current-soc-slider", "75");

    expect(screen.getByTestId("results")).toHaveTextContent("300 km");
  });

  it("prices a charge by day and night, and restores the tariff", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-08T18:30:00"));
    localStorage.setItem("pricePerKwh", "0.15");
    localStorage.setItem("departureTime", "07:30");
    const { unmount } = render(<App />);
    expect(screen.getByTestId("results")).toHaveTextContent(t.money("3.24", "€"));

    fireEvent.click(screen.getByRole("button", { name: t.dayAndNight }));
    expect(screen.getByLabelText(nightPriceLabel)).toHaveValue(t.decimal("0.09226"));
    fireEvent.change(screen.getByLabelText(nightPriceLabel), { target: { value: "" } });
    expect(screen.getByTestId("results")).toHaveTextContent(t.costProblems.noNightPrice);
    fireEvent.change(screen.getByLabelText(nightPriceLabel), { target: { value: "0.09" } });
    expect(screen.getByTestId("results")).toHaveTextContent(t.money("2.15", "€"));
    expect(screen.getByTestId("cost-per-100-km")).toHaveTextContent(`${t.dayPrice(t.money("2.70", "€"))} ${t.nightPrice(t.money("1.62", "€"))}`);

    unmount();
    render(<App />);
    expect(screen.getByTestId("results")).toHaveTextContent(t.money("2.15", "€"));
    fireEvent.click(screen.getByRole("button", { name: t.singlePrice }));
    expect(screen.getByTestId("results")).toHaveTextContent(t.money("3.24", "€"));
  });
});
