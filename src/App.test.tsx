import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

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

  it("starts from the defaults and shows the version", () => {
    render(<App />);

    expect(screen.getByTestId("current-soc-slider")).toHaveValue("50");
    expect(screen.getByTestId("target-soc-slider")).toHaveValue("80");
    expect(screen.getByTestId("charging-power-slider")).toHaveValue("2.3");
    expect(screen.getByTestId("results")).toHaveTextContent("200 km");
    expect(screen.getByTestId("results")).toHaveTextContent("9h 23m");
    expect(screen.getByText(/^v\d+\.\d+\.\d+/)).toBeInTheDocument();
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
    expect(screen.getByTestId("cost-results")).toHaveTextContent("£15.00");
    expect(screen.getByTestId("cost-results")).toHaveTextContent("£10.00 / 100 km");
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
    expect(screen.getByTestId("cost-results")).toHaveTextContent("€5.40");

    setSlider("current-soc-slider", "70");

    expect(screen.getByTestId("results")).toHaveTextContent("280 km");
    expect(screen.getByTestId("results")).toHaveTextContent("7.2 kWh");
    expect(screen.getByTestId("cost-results")).toHaveTextContent("€1.80");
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
    expect(results.getByText("Charging starts now and reaches 80% at 21:23.")).toBeInTheDocument();
    expect(results.getByText("Ready 21:23 · 80%")).toBeInTheDocument();

    const hour = screen.getByLabelText("Departure hour");
    fireEvent.change(hour, { target: { value: "07" } });
    expect(
      results.getByText("Charging starts at 21:36 and reaches 80% tomorrow at 07:00.")
    ).toBeInTheDocument();
    expect(results.getByText("Depart 07:00 · 80%")).toBeInTheDocument();
    expect(localStorage.getItem("departureTime")).toBe("07:00");

    fireEvent.change(hour, { target: { value: "" } });
    expect(results.getByText("Ready 21:23 · 80%")).toBeInTheDocument();
    expect(localStorage.getItem("departureTime")).toBeNull();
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
});
