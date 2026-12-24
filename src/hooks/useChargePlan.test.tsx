import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi, afterEach } from "vitest";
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
    expect(result.current.planningSummary).toBeNull();
    expect(result.current.readyAtLabel).toBe("21:23");
  });

  it("reports the slow phase when the target is past 99%", () => {
    const { result } = renderHook(() =>
      useChargePlan({
        chargingPowerKw: 7.4,
        consumption: 18,
        currentSoC: 50,
        departureTime: "",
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
    expect(result.current.planningSummary).toBe(
      "Charging starts at 12:36 and reaches 80% right at departure, 22:00."
    );
  });

  it("has no timeline or start time without a departure time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-08T12:00:00"));

    const { result } = renderHook(() =>
      useChargePlan({
        chargingPowerKw: 2.3,
        consumption: 18,
        currentSoC: 50,
        departureTime: "",
        pricePerKwh: "",
        targetSoC: 80,
        usableCapacity: 72,
      })
    );

    expect(result.current.socTimeline).toBeNull();
    expect(result.current.startChargingLabel).toBeNull();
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
        pricePerKwh: "",
        targetSoC: 50,
        usableCapacity: 72,
      })
    );

    expect(result.current.availableDurationHours).toBeCloseTo(1, 6);
    expect(result.current.readyAtLabel).toBe("12:00");

    act(() => {
      vi.advanceTimersByTime(60 * 1000);
    });

    expect(result.current.availableDurationHours).toBeCloseTo(59 / 60, 6);
    expect(result.current.readyAtLabel).toBe("12:01");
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
        pricePerKwh: "0.25",
        targetSoC: 90,
        usableCapacity: 72,
      })
    );

    expect(result.current.chargePlan.isReachableByDeparture).toBe(false);
    expect(result.current.startChargingLabel).toBeNull();
    expect(result.current.socTimeline?.startDelayHours).toBe(0);
    expect(result.current.planningSummary).toContain("remain");
    expect(result.current.targetCost).toBeCloseTo(7.2, 3);
  });

  const defaultOptions = {
    chargingPowerKw: 2.3,
    consumption: 18,
    currentSoC: 50,
    departureTime: "",
    pricePerKwh: "",
    targetSoC: 80,
    usableCapacity: 72,
  };

  it.each(["24:00", "12:60", "-1:00", "soon"])("ignores the invalid departure time %s", (departureTime) => {
    const { result } = renderHook(() => useChargePlan({ ...defaultOptions, departureTime }));

    expect(result.current.availableDurationHours).toBeNull();
    expect(result.current.socTimeline).toBeNull();
    expect(result.current.planningSummary).toBeNull();
  });

  it("has no ready time when the charger delivers no power", () => {
    const { result } = renderHook(() => useChargePlan({ ...defaultOptions, chargingPowerKw: 0 }));

    expect(result.current.chargePlan.isTargetReachable).toBe(false);
    expect(result.current.readyAtLabel).toBeNull();
  });

  it("has no ranges without a consumption", () => {
    const { result } = renderHook(() => useChargePlan({ ...defaultOptions, consumption: 0 }));

    expect(result.current.rangeAtTargetKm).toBeNull();
    expect(result.current.rangeAddedKm).toBeNull();
  });
});
