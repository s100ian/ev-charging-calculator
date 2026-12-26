import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { dayPriceLabel, nightPriceLabel, t } from "./test/language";

const setSlider = (testId: string, value: string) =>
  fireEvent.change(screen.getByTestId(testId), { target: { value } });

const storedCars = () => JSON.parse(localStorage.getItem("cars")!);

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
    expect(storedCars()[0].targetSoC).toBe(Number(limited));
  });

  it("replaces corrupt stored numbers with the defaults", () => {
    ["usableCapacity", "consumption", "currentSoC", "targetSoC"].forEach((key) =>
      localStorage.setItem(key, "NaN")
    );
    const { container } = render(<App />);

    expect(container).not.toHaveTextContent("NaN");
    expect(screen.getByTestId("results")).toHaveTextContent("200 km");
    expect(storedCars()[0]).toMatchObject({ usableCapacity: 72, targetSoC: 80 });
  });

  it("updates every result section and saves when an input changes", () => {
    localStorage.setItem("pricePerKwh", "0.25");
    render(<App />);
    expect(screen.getByTestId("results")).toHaveTextContent(t.money("5.40", "€"));

    setSlider("current-soc-slider", "70");

    expect(screen.getByTestId("results")).toHaveTextContent("280 km");
    expect(screen.getByTestId("results")).toHaveTextContent(`${t.decimal("7.2")} kWh`);
    expect(screen.getByTestId("results")).toHaveTextContent(t.money("1.80", "€"));
    expect(storedCars()[0].currentSoC).toBe(70);
  });

  it("raises the shown target with the current SoC but keeps the chosen one", () => {
    render(<App />);

    setSlider("current-soc-slider", "90");
    expect(screen.getByTestId("target-soc-slider")).toHaveValue("90");
    expect(storedCars()[0].targetSoC).toBe(80);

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

  describe("with several cars", () => {
    const button = (name: string) => screen.getByRole("button", { name });
    const addCar = () => fireEvent.click(document.querySelector("button.add-car-card")!);
    const position = () => document.querySelector(".car-nav [role=status]")!.textContent;

    it("keeps the values of each car, and shares the charging details", () => {
      const { unmount } = render(<App />);
      setSlider("current-soc-slider", "20");
      expect(screen.getByRole("heading", { name: t.chargePlanning })).toBeInTheDocument();

      addCar();
      expect(position()).toBe(t.carPosition(t.defaultCarName(2), 2, 2));
      expect(button(t.editCarNamed(t.defaultCarName(2)))).toHaveFocus();
      expect(screen.getByTestId("current-soc-slider")).toHaveValue("50");
      setSlider("current-soc-slider", "70");
      setSlider("target-soc-slider", "90");
      setSlider("charging-power-slider", "4.6");
      fireEvent.change(screen.getAllByTestId("usable-capacity-slider")[1], {
        target: { value: "36" },
      });
      fireEvent.change(screen.getAllByTestId("consumption-slider")[1], {
        target: { value: "12" },
      });
      expect(screen.getAllByTestId("total-range").map((range) => range.textContent)).toEqual([
        `${t.totalRange}400 km`,
        `${t.totalRange}300 km`,
      ]);
      // 70% of 300 km
      expect(screen.getByTestId("results")).toHaveTextContent("210 km");

      fireEvent.click(button(t.previousCar));
      expect(screen.getByTestId("current-soc-slider")).toHaveValue("20");
      expect(screen.getByTestId("target-soc-slider")).toHaveValue("80");
      expect(screen.getByTestId("charging-power-slider")).toHaveValue("4.6");
      expect(
        screen.getByRole("heading", { name: `${t.chargePlanning} · ${t.defaultCarName(1)}` })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: `${t.results} · ${t.defaultCarName(1)}` })
      ).toBeInTheDocument();

      fireEvent.click(button(t.nextCar));
      unmount();
      render(<App />);
      expect(position()).toBe(t.carPosition(t.defaultCarName(2), 2, 2));
      expect(screen.getByTestId("current-soc-slider")).toHaveValue("70");
    });

    it("hides the sections of a car while the add card is in view, also for ten cars", () => {
      const { container } = render(<App />);
      const isAdding = () => container.querySelector(".calculator-container--adding-car") !== null;
      const next = () =>
        fireEvent.click(container.querySelector(".car-nav-button:last-of-type")!);

      next();
      expect(isAdding()).toBe(true);
      for (let count = 2; count <= 10; count += 1) addCar();
      expect(isAdding()).toBe(false);
      expect(storedCars()).toHaveLength(10);
      expect(container.querySelector("button.add-car-card")).toBeNull();
      next();
      expect(isAdding()).toBe(true);
    });

    it("renames a car everywhere, but not to the name of another car", () => {
      render(<App />);
      addCar();
      const rename = (from: string, to: string) => {
        fireEvent.click(button(t.editCarNamed(from)));
        fireEvent.change(screen.getByLabelText(t.carName), { target: { value: to } });
      };

      rename(t.defaultCarName(2), "Van");
      fireEvent.click(button(t.done));
      expect(position()).toBe(t.carPosition("Van", 2, 2));
      expect(screen.getByRole("heading", { name: `${t.results} · Van` })).toBeInTheDocument();
      expect(storedCars()[1].name).toBe("Van");

      fireEvent.click(button(t.previousCar));
      rename(t.defaultCarName(1), "VAN");
      expect(button(t.done)).toBeDisabled();
    });

    it("deletes a car and shows the one that takes its place", () => {
      render(<App />);
      addCar();
      addCar();
      fireEvent.click(button(t.previousCar));
      const deleteShownCar = (number: number) => {
        fireEvent.click(button(t.editCarNamed(t.defaultCarName(number))));
        fireEvent.click(button(t.deleteCar));
        fireEvent.click(button(t.delete));
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      };

      // The middle one; the names of the others stay
      deleteShownCar(2);
      expect(position()).toBe(t.carPosition(t.defaultCarName(3), 2, 2));
      expect(button(t.editCarNamed(t.defaultCarName(3)))).toHaveFocus();

      // The last one
      deleteShownCar(3);
      expect(position()).toBe(t.carPosition(t.defaultCarName(1), 1, 1));
      fireEvent.click(button(t.editCarNamed(t.defaultCarName(1))));
      expect(screen.queryByRole("button", { name: t.deleteCar })).not.toBeInTheDocument();
    });
  });
});
