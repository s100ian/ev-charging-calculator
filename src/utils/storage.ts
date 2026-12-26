import { parseFixedTariffPricing } from "./calculations";
import {
  type Car,
  DEFAULT_CAR,
  MAX_CAR_NAME_LENGTH,
  MAX_CARS,
  normalizeCarName,
} from "./cars";
import { getInitialCurrencySymbol } from "./currency";
import {
  type DayNightTariff,
  DEFAULT_DAY_PRICE_PER_KWH,
  DEFAULT_NIGHT_PRICE_PER_KWH,
  normalizeNightHours,
} from "./tariff";
import {
  addRecentDepartureTime,
  DEFAULT_RECENT_DEPARTURE_TIMES,
  normalizeDepartureTime,
} from "./departure";

const getStoredNumber = (key: string): number | null => {
  try {
    const storedValue = localStorage.getItem(key);

    if (storedValue === null) {
      return null;
    }

    const parsedValue = parseFloat(storedValue);

    return Number.isFinite(parsedValue) ? parsedValue : null;
  } catch {
    return null;
  }
};

export const getInitialState = (key: string, defaultValue: number): number =>
  getStoredNumber(key) ?? defaultValue;

export const getInitialChargingPowerKw = (defaultValue: number): number => {
  const storedChargingPowerKw = getStoredNumber("chargingPowerKw");

  if (storedChargingPowerKw !== null) {
    return storedChargingPowerKw;
  }

  const storedVolts = getStoredNumber("volts");
  const storedAmps = getStoredNumber("amps");

  if (storedVolts !== null && storedAmps !== null) {
    return (storedVolts * storedAmps) / 1000;
  }

  return defaultValue;
};

export const getInitialTextState = (key: string, defaultValue: string): string => {
  try {
    return localStorage.getItem(key) ?? defaultValue;
  } catch {
    return defaultValue;
  }
};

export const getInitialBooleanState = (key: string, defaultValue: boolean): boolean => {
  try {
    const storedValue = localStorage.getItem(key);

    if (storedValue === "true") return true;
    if (storedValue === "false") return false;

    return defaultValue;
  } catch {
    return defaultValue;
  }
};

const clampSoC = (soc: number): number => Math.min(100, Math.max(0, soc));

/** The single car saved before there could be several. */
const getInitialSingleCar = (): Car => ({
  ...DEFAULT_CAR,
  usableCapacity: getInitialState("usableCapacity", DEFAULT_CAR.usableCapacity),
  consumption: getInitialState("consumption", DEFAULT_CAR.consumption),
  currentSoC: getInitialState("currentSoC", DEFAULT_CAR.currentSoC),
  targetSoC: clampSoC(getInitialState("targetSoC", DEFAULT_CAR.targetSoC)),
});

const parseCar = (storedCar: unknown): Car | null => {
  const car = (storedCar ?? {}) as Record<string, unknown>;
  const getNumber = (key: "usableCapacity" | "consumption" | "currentSoC" | "targetSoC") =>
    Number.isFinite(car[key]) ? (car[key] as number) : DEFAULT_CAR[key];

  if (!Number.isInteger(car.id)) return null;

  return {
    id: car.id as number,
    name:
      typeof car.name === "string"
        ? normalizeCarName(car.name).slice(0, MAX_CAR_NAME_LENGTH)
        : "",
    usableCapacity: getNumber("usableCapacity"),
    consumption: getNumber("consumption"),
    currentSoC: getNumber("currentSoC"),
    targetSoC: clampSoC(getNumber("targetSoC")),
  };
};

/** The stored cars; invalid ones are skipped. Never empty. */
export const getInitialCars = (): Car[] => {
  try {
    const storedCars: unknown = JSON.parse(localStorage.getItem("cars") ?? "[]");
    const cars = (Array.isArray(storedCars) ? storedCars : [])
      .map(parseCar)
      .filter((car) => car !== null)
      .filter((car, index, all) => all.findIndex(({ id }) => id === car.id) === index)
      .slice(0, MAX_CARS);

    return cars.length > 0 ? cars : [getInitialSingleCar()];
  } catch {
    return [getInitialSingleCar()];
  }
};

export const getInitialSelectedCarId = (cars: Car[]): number => {
  const storedId = getStoredNumber("selectedCarId");

  return cars.find((car) => car.id === storedId)?.id ?? cars[0].id;
};

/** The stored times, topped up with the defaults; invalid entries are skipped. */
export const getInitialRecentDepartureTimes = (): string[] => {
  try {
    const storedTimes: unknown = JSON.parse(localStorage.getItem("recentDepartureTimes") ?? "[]");

    return (Array.isArray(storedTimes) ? storedTimes : [])
      .map((time) => normalizeDepartureTime(String(time)))
      .reverse()
      .reduce(addRecentDepartureTime, DEFAULT_RECENT_DEPARTURE_TIMES);
  } catch {
    return DEFAULT_RECENT_DEPARTURE_TIMES;
  }
};

const hasStoredPrice = (key: string): boolean =>
  parseFixedTariffPricing(getInitialTextState(key, "")) !== null;

/** The stored price, or the default when none is set and the currency is the euro. */
const getInitialPrice = (key: string, defaultPrice: string): string =>
  hasStoredPrice(key) || getInitialCurrencySymbol() !== "€"
    ? getInitialTextState(key, "")
    : defaultPrice;

export const getInitialPricePerKwh = (): string =>
  getInitialPrice("pricePerKwh", DEFAULT_DAY_PRICE_PER_KWH);

/** On when both prices are the defaults, so that both apply; otherwise as stored. */
const getInitialIsDayNightEnabled = (): boolean =>
  getInitialBooleanState("dayNightTariff", false) ||
  (getInitialCurrencySymbol() === "€" &&
    !hasStoredPrice("pricePerKwh") &&
    !hasStoredPrice("nightPricePerKwh"));

export const getInitialDayNightTariff = (): DayNightTariff => ({
  isEnabled: getInitialIsDayNightEnabled(),
  nightPricePerKwh: getInitialPrice("nightPricePerKwh", DEFAULT_NIGHT_PRICE_PER_KWH),
  ...normalizeNightHours(
    getInitialTextState("nightStart", ""),
    getInitialTextState("nightEnd", "")
  ),
});

interface PersistCalculatorStateOptions {
  cars: Car[];
  chargingPowerKw: number;
  currencySymbol: string;
  dayNight: DayNightTariff;
  departureTime: string;
  isCarInfoExpanded: boolean;
  isChargingDetailsExpanded: boolean;
  pricePerKwh: string;
  recentDepartureTimes: string[];
  selectedCarId: number;
}

export const persistCalculatorState = ({
  cars,
  chargingPowerKw,
  currencySymbol,
  dayNight,
  departureTime,
  isCarInfoExpanded,
  isChargingDetailsExpanded,
  pricePerKwh,
  recentDepartureTimes,
  selectedCarId,
}: PersistCalculatorStateOptions): void => {
  try {
    localStorage.setItem("cars", JSON.stringify(cars));
    localStorage.setItem("selectedCarId", selectedCarId.toString());
    localStorage.setItem("chargingPowerKw", chargingPowerKw.toString());
    localStorage.setItem("carInfoExpanded", isCarInfoExpanded.toString());
    localStorage.setItem("chargingDetailsExpanded", isChargingDetailsExpanded.toString());
    localStorage.setItem("recentDepartureTimes", JSON.stringify(recentDepartureTimes));
    localStorage.setItem("dayNightTariff", dayNight.isEnabled.toString());
    localStorage.setItem("nightStart", dayNight.nightStart);
    localStorage.setItem("nightEnd", dayNight.nightEnd);
    // Now part of "cars"
    localStorage.removeItem("usableCapacity");
    localStorage.removeItem("consumption");
    localStorage.removeItem("currentSoC");
    localStorage.removeItem("targetSoC");
    localStorage.removeItem("volts");
    localStorage.removeItem("amps");
    localStorage.removeItem("duration");

    if (pricePerKwh.trim() === "") {
      localStorage.removeItem("pricePerKwh");
    } else {
      localStorage.setItem("pricePerKwh", pricePerKwh);
    }

    if (dayNight.nightPricePerKwh.trim() === "") {
      localStorage.removeItem("nightPricePerKwh");
    } else {
      localStorage.setItem("nightPricePerKwh", dayNight.nightPricePerKwh);
    }

    if (departureTime.trim() === "") {
      localStorage.removeItem("departureTime");
    } else {
      localStorage.setItem("departureTime", departureTime);
    }

    if (currencySymbol.trim() === "") {
      localStorage.removeItem("currencySymbol");
    } else {
      localStorage.setItem("currencySymbol", currencySymbol);
    }
  } catch {
    return;
  }
};
