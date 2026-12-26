import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dayAndNight } from "../test/tariff";
import { DEFAULT_CAR } from "./cars";
import {
  getInitialBooleanState,
  getInitialCars,
  getInitialChargingPowerKw,
  getInitialDayNightTariff,
  getInitialPricePerKwh,
  getInitialRecentDepartureTimes,
  getInitialSelectedCarId,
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
  const defaults = { ...dayAndNight, nightPricePerKwh: "0.09226" };

  it("is on with the default price and hours when nothing is stored or storage throws", () => {
    expect(getInitialPricePerKwh()).toBe("0.15458");
    expect(getInitialDayNightTariff()).toEqual(defaults);
    makeStorageThrow("getItem");
    expect(getInitialPricePerKwh()).toBe("0.15458");
    expect(getInitialDayNightTariff()).toEqual(defaults);
  });

  it.each([
    // [day, night, on, currency] stored, then the same three values as read
    ["no prices, saved by an earlier version", [null, null, "false", "€"], ["0.15458", "0.09226", true]],
    ["unusable prices", [".", "abc", "false", "€"], ["0.15458", "0.09226", true]],
    ["a single price", ["0.25", null, "false", "€"], ["0.25", "0.09226", false]],
    ["a free single price", ["0", null, "false", "€"], ["0", "0.09226", false]],
    ["only a night price", [null, "0.05", "false", "€"], ["0.15458", "0.05", false]],
    ["day and night prices", ["0.25", "0.05", "true", "€"], ["0.25", "0.05", true]],
    ["no prices in another currency", [null, null, "false", "$"], ["", "", false]],
    ["no night price in another currency", ["0.25", null, "true", "£"], ["0.25", "", true]],
  ])("fills in only what is missing: %s", (_, stored, [day, night, isEnabled]) => {
    ["pricePerKwh", "nightPricePerKwh", "dayNightTariff", "currencySymbol"].forEach((key, index) => {
      const value = stored[index];
      if (value !== null) localStorage.setItem(key, value);
    });

    expect(getInitialPricePerKwh()).toBe(day);
    expect(getInitialDayNightTariff()).toMatchObject({ isEnabled, nightPricePerKwh: night });
  });
});

describe("getInitialCars", () => {
  it("starts with the default car", () => {
    expect(getInitialCars()).toEqual([DEFAULT_CAR]);
  });

  it("turns the values of an earlier version into the first car", () => {
    localStorage.setItem("usableCapacity", "60");
    localStorage.setItem("consumption", "20");
    localStorage.setItem("currentSoC", "85");
    localStorage.setItem("targetSoC", "70");
    expect(getInitialCars()).toEqual([
      { id: 1, name: "", usableCapacity: 60, consumption: 20, currentSoC: 85, targetSoC: 70 },
    ]);
  });

  it.each(["not json", "{}", "[]", "null", '[null, 5, {"name": "No id"}]'])(
    "falls back to the values of an earlier version when the cars are %s",
    (stored) => {
      localStorage.setItem("cars", stored);
      localStorage.setItem("usableCapacity", "60");
      expect(getInitialCars()).toEqual([{ ...DEFAULT_CAR, usableCapacity: 60 }]);
    }
  );

  it("repairs invalid values and skips repeated and extra cars", () => {
    const cars = Array.from({ length: 12 }, (_, index) => ({ ...DEFAULT_CAR, id: index + 1 }));
    localStorage.setItem(
      "cars",
      JSON.stringify([
        { id: 1, name: 7, usableCapacity: "60", consumption: null, targetSoC: 150 },
        { ...DEFAULT_CAR, name: "Repeated" },
        { ...DEFAULT_CAR, id: 2, name: `  ${"x".repeat(40)}` },
        ...cars.slice(2),
      ])
    );
    const stored = getInitialCars();
    expect(stored).toHaveLength(10);
    expect(stored[0]).toEqual({ ...DEFAULT_CAR, targetSoC: 100 });
    expect(stored[1].name).toBe("x".repeat(24));
  });
});

describe("getInitialSelectedCarId", () => {
  it.each([null, "9", "abc"])("selects the first car when %s is stored", (stored) => {
    if (stored !== null) localStorage.setItem("selectedCarId", stored);
    expect(getInitialSelectedCarId([{ ...DEFAULT_CAR, id: 3 }, DEFAULT_CAR])).toBe(3);
  });
});

describe("persistCalculatorState", () => {
  const state = {
    cars: [
      { ...DEFAULT_CAR, name: "Van", usableCapacity: 64, consumption: 17.5 },
      { ...DEFAULT_CAR, id: 4, currentSoC: 35, targetSoC: 90 },
    ],
    chargingPowerKw: 7.4,
    currencySymbol: "£",
    dayNight: { ...dayAndNight, nightStart: "23:00", nightEnd: "07:00" },
    departureTime: "07:30",
    isCarInfoExpanded: false,
    isChargingDetailsExpanded: false,
    pricePerKwh: "0.25",
    recentDepartureTimes: ["07:30", "06:00", "09:05"],
    selectedCarId: 4,
  };

  it("stores values that the getters read back", () => {
    persistCalculatorState(state);

    expect(getInitialCars()).toEqual(state.cars);
    expect(getInitialSelectedCarId(state.cars)).toBe(4);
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
    const keys = [
      "volts",
      "amps",
      "duration",
      "usableCapacity",
      "consumption",
      "currentSoC",
      "targetSoC",
    ];
    keys.forEach((key) => localStorage.setItem(key, "10"));
    persistCalculatorState(state);
    keys.forEach((key) => expect(localStorage.getItem(key)).toBeNull());
  });

  it("keeps the single car of an earlier version when the cars cannot be stored", () => {
    localStorage.setItem("usableCapacity", "60");
    makeStorageThrow("setItem");
    persistCalculatorState(state);
    expect(localStorage.getItem("usableCapacity")).toBe("60");
  });

  it("does not throw when storage is full or unavailable", () => {
    makeStorageThrow("setItem");
    expect(() => persistCalculatorState(state)).not.toThrow();
  });
});
