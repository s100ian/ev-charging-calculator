import { calculateEnergyCost, parseFixedTariffPricing } from "./calculations";
import { normalizeDepartureTime } from "./departure";
import { HOUR_MS } from "./time";

/** The night part of the tariff. The day price is the price used when it is off. */
export interface DayNightTariff {
  isEnabled: boolean;
  nightPricePerKwh: string;
  nightStart: string;
  nightEnd: string;
}

/** Used until the user sets prices. In euros, so not for the other currencies. */
export const DEFAULT_DAY_PRICE_PER_KWH = "0.15458";
export const DEFAULT_NIGHT_PRICE_PER_KWH = "0.09226";
export const DEFAULT_NIGHT_START = "22:00";
export const DEFAULT_NIGHT_END = "06:00";

/** Valid "HH:MM" night hours; both defaults when either is missing or they are equal. */
export const normalizeNightHours = (
  start: string,
  end: string
): { nightStart: string; nightEnd: string } => {
  const nightStart = normalizeDepartureTime(start);
  const nightEnd = normalizeDepartureTime(end);

  return nightStart === "" || nightEnd === "" || nightStart === nightEnd
    ? { nightStart: DEFAULT_NIGHT_START, nightEnd: DEFAULT_NIGHT_END }
    : { nightStart, nightEnd };
};

const getMinutes = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
};

/** Clock hours between the two times, passing midnight when needed. */
export const getNightLengthHours = (nightStart: string, nightEnd: string): number =>
  ((getMinutes(nightEnd) - getMinutes(nightStart) + 24 * 60) % (24 * 60)) / 60;

export type TariffProblem = "noTariff" | "noDayPrice" | "noNightPrice";

/** Why there is no cost to show. */
export type CostProblem = TariffProblem | "noPower";

/** Null when every price is set. */
export const getTariffProblem = (
  pricePerKwh: string,
  dayNight: DayNightTariff
): TariffProblem | null => {
  const hasDayPrice = parseFixedTariffPricing(pricePerKwh) !== null;

  if (!dayNight.isEnabled) return hasDayPrice ? null : "noTariff";

  const hasNightPrice = parseFixedTariffPricing(dayNight.nightPricePerKwh) !== null;

  if (!hasDayPrice) return hasNightPrice ? "noDayPrice" : "noTariff";

  return hasNightPrice ? null : "noNightPrice";
};

export interface TimePeriod {
  startMs: number;
  endMs: number;
}

/** The nights, in local time, that fall between two moments, cut to fit between them. */
export const getNightPeriods = (
  startMs: number,
  endMs: number,
  { nightStart, nightEnd }: Pick<DayNightTariff, "nightStart" | "nightEnd">
): TimePeriod[] => {
  const periods: TimePeriod[] = [];
  const startMinutes = getMinutes(nightStart);
  const endMinutes = getMinutes(nightEnd);
  const night = new Date(startMs);
  // The night that began yesterday may still be running
  night.setDate(night.getDate() - 1);
  night.setHours(0, startMinutes, 0, 0);

  while (night.getTime() < endMs) {
    const morning = new Date(night);
    morning.setDate(morning.getDate() + (endMinutes <= startMinutes ? 1 : 0));
    morning.setHours(0, endMinutes, 0, 0);
    const period = {
      startMs: Math.max(startMs, night.getTime()),
      endMs: Math.min(endMs, morning.getTime()),
    };

    if (period.endMs > period.startMs) {
      periods.push(period);
    }

    night.setDate(night.getDate() + 1);
    night.setHours(0, startMinutes, 0, 0);
  }

  return periods;
};

/** Rounded as displayed, so that night and day always add up to the total. */
export interface CostBreakdown {
  nightEnergyKwh: number;
  dayEnergyKwh: number;
  totalEnergyKwh: number;
  nightCost: number;
  dayCost: number;
  totalCost: number;
  averagePricePerKwh: number;
}

interface CostBreakdownInput {
  startMs: number;
  chargingHours: number;
  /** The part of the charging hours, at the end, that runs at the slow power. */
  slowPhaseHours: number;
  chargingPowerKw: number;
  energyKwh: number;
  pricePerKwh: string;
  dayNight: DayNightTariff;
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));

/** Null when the prices are incomplete or there is no charging to price. */
export const calculateCostBreakdown = ({
  startMs,
  chargingHours,
  slowPhaseHours,
  chargingPowerKw,
  energyKwh,
  pricePerKwh,
  dayNight,
}: CostBreakdownInput): CostBreakdown | null => {
  const dayPricing = parseFixedTariffPricing(pricePerKwh);
  const nightPricing = parseFixedTariffPricing(dayNight.nightPricePerKwh);

  if (!dayPricing || !nightPricing || !Number.isFinite(chargingHours) || energyKwh <= 0) {
    return null;
  }

  const getNightHours = (fromMs: number, toMs: number) =>
    getNightPeriods(fromMs, toMs, dayNight).reduce(
      (total, period) => total + (period.endMs - period.startMs) / HOUR_MS,
      0
    );
  const fastHours = chargingHours - slowPhaseHours;
  const fastEndMs = startMs + fastHours * HOUR_MS;
  const endMs = startMs + chargingHours * HOUR_MS;
  const slowPowerKw =
    slowPhaseHours > 0 ? (energyKwh - fastHours * chargingPowerKw) / slowPhaseHours : 0;
  const nightEnergyKwh = Math.min(
    energyKwh,
    getNightHours(startMs, fastEndMs) * chargingPowerKw +
      getNightHours(fastEndMs, endMs) * slowPowerKw
  );
  const exactNightCost = calculateEnergyCost(nightEnergyKwh, nightPricing);
  const exactTotalCost =
    exactNightCost + calculateEnergyCost(energyKwh - nightEnergyKwh, dayPricing);
  const total = { energyKwh: round(energyKwh, 1), cost: round(exactTotalCost, 2) };
  const night = { energyKwh: round(nightEnergyKwh, 1), cost: round(exactNightCost, 2) };

  return {
    nightEnergyKwh: night.energyKwh,
    dayEnergyKwh: round(total.energyKwh - night.energyKwh, 1),
    totalEnergyKwh: total.energyKwh,
    nightCost: night.cost,
    dayCost: round(total.cost - night.cost, 2),
    totalCost: total.cost,
    averagePricePerKwh: exactTotalCost / energyKwh,
  };
};
