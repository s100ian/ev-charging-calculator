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
    expect(screen.getByLabelText("Day price per kWh")).toHaveValue("0.15458");
    expect(screen.getByLabelText("Night price per kWh")).toHaveValue("0.09226");
    expect(screen.getByTestId("cost-per-100-km")).toHaveTextContent("€2.78 day €1.66 night");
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
    expect(screen.getByTestId("results")).toHaveTextContent("£15.00");
    expect(screen.getByTestId("cost-per-100-km")).toHaveTextContent("£10.00");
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
    expect(screen.getByTestId("results")).toHaveTextContent("€5.40");

    setSlider("current-soc-slider", "70");

    expect(screen.getByTestId("results")).toHaveTextContent("280 km");
    expect(screen.getByTestId("results")).toHaveTextContent("7.2 kWh");
    expect(screen.getByTestId("results")).toHaveTextContent("€1.80");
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

    fireEvent.click(screen.getByRole("button", { name: "07:00" }));
    expect(
      results.getByText("Charging starts at 21:36 and reaches 80% tomorrow at 07:00.")
    ).toBeInTheDocument();
    expect(results.getByText("Depart 07:00 · 80%")).toBeInTheDocument();
    expect(localStorage.getItem("departureTime")).toBe("07:00");

    fireEvent.click(screen.getByRole("button", { name: "No departure time" }));
    expect(results.getByText("Ready 21:23 · 80%")).toBeInTheDocument();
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
    fireEvent.click(screen.getByRole("button", { name: "Other" }));
    const dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("option", { name: "35" }));
    fireEvent.click(dialog.getByRole("button", { name: "Done" }));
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
    expect(screen.getByTestId("results")).toHaveTextContent("€3.24");

    fireEvent.click(screen.getByRole("button", { name: "Day and night" }));
    expect(screen.getByLabelText("Night price per kWh")).toHaveValue("0.09226");
    fireEvent.change(screen.getByLabelText("Night price per kWh"), { target: { value: "" } });
    expect(screen.getByTestId("results")).toHaveTextContent("No night price");
    fireEvent.change(screen.getByLabelText("Night price per kWh"), { target: { value: "0.09" } });
    expect(screen.getByTestId("results")).toHaveTextContent("€2.15");
    expect(screen.getByTestId("cost-per-100-km")).toHaveTextContent("€2.70 day €1.62 night");

    unmount();
    render(<App />);
    expect(screen.getByTestId("results")).toHaveTextContent("€2.15");
    fireEvent.click(screen.getByRole("button", { name: "Single price" }));
    expect(screen.getByTestId("results")).toHaveTextContent("€3.24");
  });
});
