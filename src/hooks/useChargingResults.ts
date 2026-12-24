import { useMemo } from "react";
import {
  calculateChargingPowerAtSoC,
  calculateCostPer100Km,
  parseFixedTariffPricing,
} from "../utils/calculations";
import { type DayNightTariff, getTariffProblem } from "../utils/tariff";
import { normalizeCurrencySymbol } from "../utils/currency";

interface UseChargingResultsOptions {
  chargingPowerKw: number;
  consumption: number;
  currencySymbol: string;
  currentSoC: number;
  dayNight: DayNightTariff;
  pricePerKwh: string;
  usableCapacity: number;
}

export const useChargingResults = ({
  chargingPowerKw,
  consumption,
  currencySymbol,
  currentSoC,
  dayNight,
  pricePerKwh,
  usableCapacity,
}: UseChargingResultsOptions) => {
  const powerAtCurrentSoC = calculateChargingPowerAtSoC(chargingPowerKw, currentSoC);
  const chargingSpeedPercent = (powerAtCurrentSoC / usableCapacity) * 100;
  const chargingSpeedKm = (powerAtCurrentSoC / consumption) * 100;
  const totalRange = (usableCapacity / consumption) * 100;
  const currentRange = (totalRange * currentSoC) / 100;
  const displayCurrencySymbol = useMemo(() => {
    return normalizeCurrencySymbol(currencySymbol.trim());
  }, [currencySymbol]);
  const tariffProblem = getTariffProblem(pricePerKwh, dayNight);
  const getCostPer100Km = (price: string) => {
    const pricing = tariffProblem === null ? parseFixedTariffPricing(price) : null;

    return pricing ? calculateCostPer100Km(consumption, pricing) : null;
  };

  return {
    chargingSpeedKm,
    chargingSpeedPercent,
    costPer100Km: getCostPer100Km(pricePerKwh),
    currentRange,
    displayCurrencySymbol,
    nightCostPer100Km: dayNight.isEnabled
      ? getCostPer100Km(dayNight.nightPricePerKwh)
      : null,
    tariffProblem,
    totalRange,
  };
};
