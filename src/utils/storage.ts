import { parseFixedTariffPricing } from "./calculations";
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
  chargingPowerKw: number;
  consumption: number;
  currencySymbol: string;
  currentSoC: number;
  dayNight: DayNightTariff;
  departureTime: string;
  isCarInfoExpanded: boolean;
  isChargingDetailsExpanded: boolean;
  pricePerKwh: string;
  recentDepartureTimes: string[];
  targetSoC: number;
  usableCapacity: number;
}

export const persistCalculatorState = ({
  chargingPowerKw,
  consumption,
  currencySymbol,
  currentSoC,
  dayNight,
  departureTime,
  isCarInfoExpanded,
  isChargingDetailsExpanded,
  pricePerKwh,
  recentDepartureTimes,
  targetSoC,
  usableCapacity,
}: PersistCalculatorStateOptions): void => {
  try {
    localStorage.setItem("usableCapacity", usableCapacity.toString());
    localStorage.setItem("consumption", consumption.toString());
    localStorage.setItem("chargingPowerKw", chargingPowerKw.toString());
    localStorage.setItem("currentSoC", currentSoC.toString());
    localStorage.setItem("targetSoC", targetSoC.toString());
    localStorage.setItem("carInfoExpanded", isCarInfoExpanded.toString());
    localStorage.setItem("chargingDetailsExpanded", isChargingDetailsExpanded.toString());
    localStorage.setItem("recentDepartureTimes", JSON.stringify(recentDepartureTimes));
    localStorage.setItem("dayNightTariff", dayNight.isEnabled.toString());
    localStorage.setItem("nightStart", dayNight.nightStart);
    localStorage.setItem("nightEnd", dayNight.nightEnd);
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
