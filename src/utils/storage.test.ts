import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dayAndNight, singlePrice } from "../test/tariff";
import {
  getInitialBooleanState,
  getInitialChargingPowerKw,
  getInitialDayNightTariff,
  getInitialRecentDepartureTimes,
  getInitialState,
  getInitialTextState,
  persistCalculatorState,
} from "./storage";

const makeStorageThrow = (method: "getItem" | "setItem") =>
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new Error("storage unavailable");
  });

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("getInitialBooleanState", () => {
  it("returns the default when nothing valid is stored", () => {
    expect(getInitialBooleanState("flag", true)).toBe(true);
    localStorage.setItem("flag", "maybe");
    expect(getInitialBooleanState("flag", true)).toBe(true);
  });

  it("returns the stored value over the default", () => {
    localStorage.setItem("flag", "false");
    expect(getInitialBooleanState("flag", true)).toBe(false);
    localStorage.setItem("flag", "true");
    expect(getInitialBooleanState("flag", false)).toBe(true);
  });

  it("returns the default when storage throws", () => {
    makeStorageThrow("getItem");
    expect(getInitialBooleanState("flag", true)).toBe(true);
  });
});

describe("getInitialState", () => {
  it("returns the stored number, including zero, over the default", () => {
    expect(getInitialState("currentSoC", 50)).toBe(50);
    localStorage.setItem("currentSoC", "62.5");
    expect(getInitialState("currentSoC", 50)).toBe(62.5);
    localStorage.setItem("currentSoC", "0");
    expect(getInitialState("currentSoC", 50)).toBe(0);
  });

  it.each(["", "abc", "NaN", "Infinity"])("returns the default for the corrupt value %j", (stored) => {
    localStorage.setItem("currentSoC", stored);
    expect(getInitialState("currentSoC", 50)).toBe(50);
  });

  it("returns the default when storage throws", () => {
    makeStorageThrow("getItem");
    expect(getInitialState("currentSoC", 50)).toBe(50);
  });
});

describe("getInitialTextState", () => {
  it("returns the stored text over the default", () => {
    expect(getInitialTextState("departureTime", "none")).toBe("none");
    localStorage.setItem("departureTime", "07:30");
    expect(getInitialTextState("departureTime", "none")).toBe("07:30");
  });

  it("returns the default when storage throws", () => {
    makeStorageThrow("getItem");
    expect(getInitialTextState("departureTime", "none")).toBe("none");
  });
});

describe("getInitialChargingPowerKw", () => {
  it("prefers the stored power over legacy volts and amps", () => {
    localStorage.setItem("chargingPowerKw", "7.4");
    localStorage.setItem("volts", "230");
    localStorage.setItem("amps", "10");
    expect(getInitialChargingPowerKw(2.3)).toBe(7.4);
  });

  it("converts legacy volts and amps when no valid power is stored", () => {
    localStorage.setItem("chargingPowerKw", "abc");
    localStorage.setItem("volts", "230");
    localStorage.setItem("amps", "16");
    expect(getInitialChargingPowerKw(2.3)).toBeCloseTo(3.68, 6);
  });

  it("returns the default when the legacy pair is incomplete or nothing is stored", () => {
    expect(getInitialChargingPowerKw(2.3)).toBe(2.3);
    localStorage.setItem("volts", "230");
    expect(getInitialChargingPowerKw(2.3)).toBe(2.3);
  });

  it("returns the default when storage throws", () => {
    makeStorageThrow("getItem");
    expect(getInitialChargingPowerKw(2.3)).toBe(2.3);
  });
});

describe("getInitialRecentDepartureTimes", () => {
  it.each([
    [null, ["07:00", "06:00", "08:00"]],
    ['["09:05"]', ["09:05", "07:00", "06:00"]],
    ['["09:07","09:05","soon",null]', ["09:05", "07:00", "06:00"]],
    ['{"a":1}', ["07:00", "06:00", "08:00"]],
    ["not json", ["07:00", "06:00", "08:00"]],
  ])("reads %j", (stored, expected) => {
    if (stored !== null) localStorage.setItem("recentDepartureTimes", stored);
    expect(getInitialRecentDepartureTimes()).toEqual(expected);
  });
});

describe("getInitialDayNightTariff", () => {
  it("is off with the default hours when nothing is stored or storage throws", () => {
    expect(getInitialDayNightTariff()).toEqual(singlePrice);
    makeStorageThrow("getItem");
    expect(getInitialDayNightTariff()).toEqual(singlePrice);
  });
});

describe("persistCalculatorState", () => {
  const state = {
    chargingPowerKw: 7.4,
    consumption: 17.5,
    currencySymbol: "£",
    currentSoC: 35,
    dayNight: { ...dayAndNight, nightStart: "23:00", nightEnd: "07:00" },
    departureTime: "07:30",
    isCarInfoExpanded: false,
    isChargingDetailsExpanded: false,
    pricePerKwh: "0.25",
    recentDepartureTimes: ["07:30", "06:00", "09:05"],
    targetSoC: 90,
    usableCapacity: 64,
  };

  it("stores values that the getters read back", () => {
    persistCalculatorState(state);

    expect(getInitialState("usableCapacity", 0)).toBe(64);
    expect(getInitialState("consumption", 0)).toBe(17.5);
    expect(getInitialState("currentSoC", 0)).toBe(35);
    expect(getInitialState("targetSoC", 0)).toBe(90);
    expect(getInitialChargingPowerKw(0)).toBe(7.4);
    expect(getInitialBooleanState("carInfoExpanded", true)).toBe(false);
    expect(getInitialBooleanState("chargingDetailsExpanded", true)).toBe(false);
    expect(getInitialTextState("pricePerKwh", "")).toBe("0.25");
    expect(getInitialTextState("departureTime", "")).toBe("07:30");
    expect(getInitialTextState("currencySymbol", "")).toBe("£");
    expect(getInitialRecentDepartureTimes()).toEqual(["07:30", "06:00", "09:05"]);
    expect(getInitialDayNightTariff()).toEqual(state.dayNight);
  });

  it("removes optional values once they are blank", () => {
    persistCalculatorState(state);
    persistCalculatorState({
      ...state,
      currencySymbol: "",
      dayNight: { ...state.dayNight, nightPricePerKwh: "" },
      departureTime: " ",
      pricePerKwh: "",
    });

    expect(localStorage.getItem("currencySymbol")).toBeNull();
    expect(localStorage.getItem("departureTime")).toBeNull();
    expect(localStorage.getItem("pricePerKwh")).toBeNull();
    expect(localStorage.getItem("nightPricePerKwh")).toBeNull();
  });

  it("removes legacy values", () => {
    ["volts", "amps", "duration"].forEach((key) => localStorage.setItem(key, "10"));
    persistCalculatorState(state);
    ["volts", "amps", "duration"].forEach((key) => expect(localStorage.getItem(key)).toBeNull());
  });

  it("does not throw when storage is full or unavailable", () => {
    makeStorageThrow("setItem");
    expect(() => persistCalculatorState(state)).not.toThrow();
  });
});
