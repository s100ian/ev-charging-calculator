import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi, afterEach } from "vitest";
import { dayAndNight, singlePrice } from "../test/tariff";
import { useChargePlan } from "./useChargePlan";

describe("useChargePlan", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("derives charge-plan results and target cost from the planner inputs", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-08T12:00:00"));

    const { result } = renderHook(() =>
      useChargePlan({
        chargingPowerKw: 2.3,
        consumption: 18,
        currentSoC: 50,
        departureTime: "",
        dayNight: singlePrice,
        pricePerKwh: "0.25",
        targetSoC: 80,
        usableCapacity: 72,
      })
    );

    expect(result.current.chargePlan.targetSoC).toBe(80);
    expect(result.current.chargePlan.batteryEnergyToTargetKwh).toBeCloseTo(21.6, 3);
    expect(result.current.rangeAtTargetKm).toBeCloseTo(320, 3);
    expect(result.current.rangeAddedKm).toBeCloseTo(120, 3);
    expect(result.current.targetCost).toBeCloseTo(5.4, 3);
    expect(result.current.planningSummary).toEqual({
      text: "Charging starts now and reaches 80% at 21:23.",
      isWarning: false,
    });
    expect(result.current.readyAtLabel).toBe("21:23");
  });

  it("reports the slow phase when the target is past 99%", () => {
    const { result } = renderHook(() =>
      useChargePlan({
        chargingPowerKw: 7.4,
        consumption: 18,
        currentSoC: 50,
        departureTime: "",
        dayNight: singlePrice,
        pricePerKwh: "",
        targetSoC: 100,
        usableCapacity: 72,
      })
    );

    expect(result.current.slowPhaseHours).toBeCloseTo(0.72 / 1.15, 5);
  });

  it("produces a departure summary and rolls past times to the next day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-08T22:30:00"));

    const { result } = renderHook(() =>
      useChargePlan({
        chargingPowerKw: 2.3,
        consumption: 18,
        currentSoC: 50,
        departureTime: "22:00",
        dayNight: singlePrice,
        pricePerKwh: "0.25",
        targetSoC: 80,
        usableCapacity: 72,
      })
    );

    expect(result.current.availableDurationHours).toBeCloseTo(23.5, 3);
    expect(result.current.chargePlan.isReachableByDeparture).toBe(true);
    // 21.6 kWh at 2.3 kW takes 9h 23.5m, so charging starts 9h 23.5m before 22:00.
    expect(result.current.startChargingLabel).toBe("12:36");
    expect(result.current.socTimeline?.isScheduled).toBe(true);
    expect(result.current.readyAtLabel).toBe("22:00");
    expect(result.current.planningSummary).toEqual({
      text: "Charging starts tomorrow at 12:36 and reaches 80% at 22:00.",
      isWarning: false,
    });
  });

  it("starts now and ends at the target without a departure time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-08T12:00:00"));

    const { result } = renderHook(() =>
      useChargePlan({
        chargingPowerKw: 2.3,
        consumption: 18,
        currentSoC: 50,
        departureTime: "",
        dayNight: singlePrice,
        pricePerKwh: "",
        targetSoC: 80,
        usableCapacity: 72,
      })
    );

    expect(result.current.hasDepartureTime).toBe(false);
    expect(result.current.socTimeline?.isScheduled).toBe(false);
    expect(result.current.socTimeline?.totalHours).toBeCloseTo(21.6 / 2.3, 6);
    expect(result.current.startChargingLabel).toBe("Now");
  });

  it("refreshes time-based results every minute", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-08T12:00:00"));

    const { result } = renderHook(() =>
      useChargePlan({
        chargingPowerKw: 2.3,
        consumption: 18,
        currentSoC: 50,
        departureTime: "13:00",
        dayNight: singlePrice,
        pricePerKwh: "",
        targetSoC: 80,
        usableCapacity: 72,
      })
    );

    expect(result.current.availableDurationHours).toBeCloseTo(1, 6);
    expect(result.current.readyAtLabel).toBe("21:23");

    act(() => {
      vi.advanceTimersByTime(60 * 1000);
    });

    expect(result.current.availableDurationHours).toBeCloseTo(59 / 60, 6);
    expect(result.current.readyAtLabel).toBe("21:24");
  });

  it("returns an unreachable departure summary when time is insufficient", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-08T12:00:00"));

    const { result } = renderHook(() =>
      useChargePlan({
        chargingPowerKw: 2.3,
        consumption: 18,
        currentSoC: 50,
        departureTime: "13:00",
        dayNight: singlePrice,
        pricePerKwh: "0.25",
        targetSoC: 90,
        usableCapacity: 72,
      })
    );

    expect(result.current.chargePlan.isReachableByDeparture).toBe(false);
    expect(result.current.startChargingLabel).toBe("Now");
    // 28.8 kWh at 2.3 kW takes 12h 31m, well past departure
    expect(result.current.readyAtLabel).toBe("00:31");
    expect(result.current.socTimeline?.startDelayHours).toBe(0);
    expect(result.current.planningSummary).toEqual({
      text: "At departure, you'll reach about 53% and remain 37% short of your target.",
      isWarning: true,
    });
    expect(result.current.targetCost).toBeCloseTo(7.2, 3);
  });

  const defaultOptions = {
    chargingPowerKw: 2.3,
    consumption: 18,
    currentSoC: 50,
    departureTime: "",
    dayNight: singlePrice,
    pricePerKwh: "",
    targetSoC: 80,
    usableCapacity: 72,
  };

  it.each(["24:00", "12:60", "-1:00", "soon"])("ignores the invalid departure time %s", (departureTime) => {
    const { result } = renderHook(() => useChargePlan({ ...defaultOptions, departureTime }));

    expect(result.current.availableDurationHours).toBeNull();
    expect(result.current.hasDepartureTime).toBe(false);
    expect(result.current.planningSummary.text).toMatch(/^Charging starts now and reaches 80%/);
  });

  it.each(["", "07:30"])("asks for charging power when it is 0 (departure %j)", (departureTime) => {
    const { result } = renderHook(() =>
      useChargePlan({ ...defaultOptions, chargingPowerKw: 0, departureTime })
    );

    expect(result.current.socTimeline).toBeNull();
    expect(result.current.startChargingLabel).toBeNull();
    expect(result.current.readyAtLabel).toBeNull();
    expect(result.current.planningSummary).toEqual({
      text: "Set a charging power above 0 to see when the car is ready.",
      isWarning: true,
    });
  });

  it.each(["", "07:30"])("needs no charging at the target (departure %j)", (departureTime) => {
    const { result } = renderHook(() =>
      useChargePlan({ ...defaultOptions, currentSoC: 85, departureTime })
    );

    expect(result.current.socTimeline).toBeNull();
    expect(result.current.startChargingLabel).toBeNull();
    expect(result.current.readyAtLabel).toBe("Now");
    expect(result.current.planningSummary).toEqual({
      text: "Already at 85%, no charging needed.",
      isWarning: false,
    });
  });

  it.each([
    // 21.6 kWh at 2.3 kW takes 9h 23m
    ["20:00", {}, "Charging starts now and reaches 80% tomorrow at 05:23.", null, "Tomorrow"],
    [
      "20:00",
      { departureTime: "07:00" },
      "Charging starts at 21:36 and reaches 80% tomorrow at 07:00.",
      null,
      "Tomorrow",
    ],
    [
      "20:00",
      { currentSoC: 0, targetSoC: 90, chargingPowerKw: 1 },
      "Charging starts now and reaches 90% on 11 Mar at 12:48.",
      null,
      "11 Mar",
    ],
  ])("names the day when it is not today (%#)", (time, options, text, startDay, readyDay) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(`2026-03-08T${time}:00`));
    const { result } = renderHook(() => useChargePlan({ ...defaultOptions, ...options }));

    expect(result.current.planningSummary.text).toBe(text);
    expect(result.current.startChargingDay).toBe(startDay);
    expect(result.current.readyAtDay).toBe(readyDay);
  });

  it("has no ranges without a consumption", () => {
    const { result } = renderHook(() => useChargePlan({ ...defaultOptions, consumption: 0 }));

    expect(result.current.rangeAtTargetKm).toBeNull();
    expect(result.current.rangeAddedKm).toBeNull();
  });

  describe("with day and night prices", () => {
    // 21.6 kWh at 2.3 kW takes 9h 23m, so charging starts at 22:06 to be ready at 07:30
    const renderDayAndNight = (
      overrides: Partial<Parameters<typeof useChargePlan>[0]> = {},
      now = "2026-03-08T18:30:00"
    ) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(now));

      return renderHook(() =>
        useChargePlan({
          chargingPowerKw: 2.3,
          consumption: 18,
          currentSoC: 50,
          dayNight: dayAndNight,
          departureTime: "07:30",
          pricePerKwh: "0.15",
          targetSoC: 80,
          usableCapacity: 72,
          ...overrides,
        })
      ).result.current;
    };

    it("prices each part of a scheduled charge by when it happens", () => {
      const { costBreakdown, targetCost } = renderDayAndNight();

      expect(targetCost).toBe(2.15);
      expect(costBreakdown).toMatchObject({ nightCost: 1.63, dayCost: 0.52, totalCost: 2.15 });
    });

    it("starts from now without a departure time", () => {
      // From 12:00 to 21:23, before the night starts
      const { costBreakdown, targetCost } = renderDayAndNight(
        { departureTime: "" },
        "2026-03-08T12:00:00"
      );

      expect(targetCost).toBe(3.24);
      expect(costBreakdown?.nightEnergyKwh).toBe(0);
    });

    it("prices a charge that starts now by day and ends at night", () => {
      // 3.5 h by day from 18:30, then at night until 03:53
      const { costBreakdown, targetCost } = renderDayAndNight({ departureTime: "" });

      expect(targetCost).toBe(2.43);
      expect(costBreakdown).toMatchObject({ dayCost: 1.21, nightCost: 1.22 });
    });

    it("has no cost and says why when a price or the power is missing", () => {
      const withoutNightPrice = renderDayAndNight({
        dayNight: { ...dayAndNight, nightPricePerKwh: "" },
      });
      expect(withoutNightPrice.targetCost).toBeNull();
      expect(withoutNightPrice.costProblem).toBe("No night price");

      const withoutPower = renderDayAndNight({ chargingPowerKw: 0 });
      expect(withoutPower.targetCost).toBeNull();
      expect(withoutPower.costProblem).toBe("No charging power");
    });

    it("costs nothing when the target is already reached", () => {
      const { costBreakdown, targetCost } = renderDayAndNight({ currentSoC: 80 });

      expect(targetCost).toBe(0);
      expect(costBreakdown).toBeNull();
    });
  });
});
