import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useChargingResults } from "./useChargingResults";

const defaultOptions = {
  chargingPowerKw: 7.2,
  consumption: 18,
  currencySymbol: "$",
  currentSoC: 50,
  pricePerKwh: "0.25",
  usableCapacity: 72,
};

const renderResults = (overrides: Partial<typeof defaultOptions> = {}) =>
  renderHook(() => useChargingResults({ ...defaultOptions, ...overrides })).result.current;

describe("useChargingResults", () => {
  it("derives range, speed and cost from the inputs", () => {
    const results = renderResults();

    expect(results.totalRange).toBeCloseTo(400, 6);
    expect(results.currentRange).toBeCloseTo(200, 6);
    expect(results.chargingPower).toBe(7.2);
    expect(results.chargingSpeedPercent).toBeCloseTo(10, 6);
    expect(results.chargingSpeedKm).toBeCloseTo(40, 6);
    expect(results.costPer100Km).toBeCloseTo(4.5, 6);
    expect(results.displayCurrencySymbol).toBe("$");
  });

  it("uses the trickle power for speed at 99%, but still reports the set power", () => {
    const results = renderResults({ currentSoC: 99 });

    expect(results.chargingPower).toBe(7.2);
    expect(results.chargingSpeedPercent).toBeCloseTo((1.15 / 72) * 100, 6);
    expect(results.chargingSpeedKm).toBeCloseTo((1.15 / 18) * 100, 6);
  });

  it.each(["", "abc"])("has no cost for the tariff %j", (pricePerKwh) => {
    expect(renderResults({ pricePerKwh }).costPer100Km).toBeNull();
  });

  it("trims the currency symbol and falls back to euros", () => {
    expect(renderResults({ currencySymbol: " £ " }).displayCurrencySymbol).toBe("£");
    expect(renderResults({ currencySymbol: "¥" }).displayCurrencySymbol).toBe("€");
  });
});
