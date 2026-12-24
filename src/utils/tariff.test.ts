import { describe, expect, it } from "vitest";
import { dayAndNight, singlePrice } from "../test/tariff";
import {
  calculateCostBreakdown,
  getNightLengthHours,
  getNightPeriods,
  getTariffProblem,
  normalizeNightHours,
} from "./tariff";
import { formatClockTime, HOUR_MS } from "./time";

const at = (value: string) => new Date(value).getTime();

describe("normalizeNightHours", () => {
  it("keeps valid hours and replaces the rest with the defaults", () => {
    const defaults = { nightStart: "22:00", nightEnd: "06:00" };

    expect(normalizeNightHours("23:00", "07:02")).toEqual({ nightStart: "23:00", nightEnd: "07:00" });
    expect(normalizeNightHours("", "07:00")).toEqual(defaults);
    expect(normalizeNightHours("23:00", "25:00")).toEqual(defaults);
    expect(normalizeNightHours("07:00", "07:00")).toEqual(defaults);
  });
});

describe("getNightLengthHours", () => {
  it.each([
    ["22:00", "06:00", 8],
    ["01:00", "05:30", 4.5],
    ["06:00", "05:00", 23],
  ])("from %s to %s is %d h", (start, end, hours) => {
    expect(getNightLengthHours(start, end)).toBe(hours);
  });
});

describe("getTariffProblem", () => {
  it.each([
    ["0.15", singlePrice, null],
    ["", singlePrice, "No tariff set"],
    [".", singlePrice, "No tariff set"],
    ["0.15", dayAndNight, null],
    ["0.15", { ...dayAndNight, nightPricePerKwh: "0" }, null],
    ["", dayAndNight, "No day price"],
    ["0.15", { ...dayAndNight, nightPricePerKwh: "" }, "No night price"],
    ["", { ...dayAndNight, nightPricePerKwh: "" }, "No tariff set"],
  ])("for the day price %j and %j is %j", (price, dayNight, problem) => {
    expect(getTariffProblem(price, dayNight)).toBe(problem);
  });
});

describe("getNightPeriods", () => {
  const periods = (start: string, end: string, nightStart = "22:00", nightEnd = "06:00") =>
    getNightPeriods(at(start), at(end), { nightStart, nightEnd }).map(
      ({ startMs, endMs }) => `${formatClockTime(startMs)}-${formatClockTime(endMs)}`
    );

  it("cuts the nights to fit", () => {
    expect(periods("2026-03-08T18:30", "2026-03-09T07:30")).toEqual(["22:00-06:00"]);
    expect(periods("2026-03-08T23:00", "2026-03-09T05:00")).toEqual(["23:00-05:00"]);
  });

  it("includes a night that began the day before", () => {
    expect(periods("2026-03-08T02:00", "2026-03-08T12:00")).toEqual(["02:00-06:00"]);
  });

  it("finds every night of a long charge", () => {
    expect(periods("2026-03-08T12:00", "2026-03-10T23:00")).toEqual([
      "22:00-06:00",
      "22:00-06:00",
      "22:00-23:00",
    ]);
  });

  it("handles night hours within one day and none in range", () => {
    expect(periods("2026-03-08T12:00", "2026-03-08T20:00", "13:00", "15:00")).toEqual(["13:00-15:00"]);
    expect(periods("2026-03-08T08:00", "2026-03-08T20:00")).toEqual([]);
  });
});

describe("calculateCostBreakdown", () => {
  const input = {
    startMs: at("2026-03-09T07:30") - (21.6 / 2.3) * HOUR_MS,
    chargingHours: 21.6 / 2.3,
    slowPhaseHours: 0,
    chargingPowerKw: 2.3,
    energyKwh: 21.6,
    pricePerKwh: "0.15",
    dayNight: dayAndNight,
  };

  it("prices the energy by the hours in which it is used", () => {
    // 22:06–06:00 at night and 90 minutes by day
    const breakdown = calculateCostBreakdown(input)!;

    expect(breakdown).toMatchObject({
      dayCost: 0.52,
      nightCost: 1.63,
      totalCost: 2.15,
      totalEnergyKwh: 21.6,
    });
    expect(breakdown.averagePricePerKwh).toBeCloseTo(2.151 / 21.6, 6);
  });

  it("uses the slow power for the last 1%", () => {
    // 05:00–06:00 at 7.4 kW by night, then an hour at 1.15 kW by day
    const breakdown = calculateCostBreakdown({
      ...input,
      startMs: at("2026-03-09T05:00"),
      chargingHours: 2,
      slowPhaseHours: 1,
      chargingPowerKw: 7.4,
      energyKwh: 8.55,
    })!;

    expect(breakdown.nightEnergyKwh).toBe(7.4);
    expect(breakdown.nightCost).toBe(0.67);
    expect(breakdown.totalCost).toBe(0.84);

    // The same charge an hour later and with the night around its slow part
    const slowAtNight = calculateCostBreakdown({
      ...input,
      startMs: at("2026-03-09T21:00"),
      chargingHours: 2,
      slowPhaseHours: 1,
      chargingPowerKw: 7.4,
      energyKwh: 8.55,
    })!;
    expect(slowAtNight.nightCost).toBe(0.1);
  });

  it("always shows parts that add up to the total", () => {
    for (let minutes = 0; minutes < 24 * 60; minutes += 5) {
      const breakdown = calculateCostBreakdown({
        ...input,
        startMs: at("2026-03-08T00:00") + minutes * 60 * 1000,
      })!;
      const { dayCost, dayEnergyKwh, nightCost, nightEnergyKwh, totalCost, totalEnergyKwh } = breakdown;

      expect((nightCost + dayCost).toFixed(2)).toBe(totalCost.toFixed(2));
      expect((nightEnergyKwh + dayEnergyKwh).toFixed(1)).toBe(totalEnergyKwh.toFixed(1));
      expect(dayCost).toBeGreaterThanOrEqual(0);
      expect(dayEnergyKwh).toBeGreaterThanOrEqual(0);
    }
  });

  it.each([
    ["the day price", { pricePerKwh: "" }],
    ["the night price", { dayNight: { ...dayAndNight, nightPricePerKwh: "" } }],
    ["an end to the charge", { chargingHours: Infinity }],
    ["anything to charge", { energyKwh: 0 }],
  ])("is null without %s", (_, overrides) => {
    expect(calculateCostBreakdown({ ...input, ...overrides })).toBeNull();
  });
});
