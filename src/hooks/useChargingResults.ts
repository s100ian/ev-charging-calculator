import { useMemo } from "react";
import {
  calculateChargingPowerAtSoC,
  calculateCostPer100Km,
  calculateEnergyCost,
  calculateFullChargeWallEnergy,
  parseFixedTariffPricing,
} from "../utils/calculations";
import { normalizeCurrencySymbol } from "../utils/currency";

interface UseChargingResultsOptions {
  chargingPowerKw: number;
  consumption: number;
  currencySymbol: string;
  currentSoC: number;
  pricePerKwh: string;
  usableCapacity: number;
}

export const useChargingResults = ({
  chargingPowerKw,
  consumption,
  currencySymbol,
  currentSoC,
  pricePerKwh,
  usableCapacity,
}: UseChargingResultsOptions) => {
  const chargingPower = chargingPowerKw;
  const powerAtCurrentSoC = calculateChargingPowerAtSoC(chargingPowerKw, currentSoC);
  const chargingSpeedPercent = (powerAtCurrentSoC / usableCapacity) * 100;
  const chargingSpeedKm = (powerAtCurrentSoC / consumption) * 100;
  const totalRange = (usableCapacity / consumption) * 100;
  const currentRange = (totalRange * currentSoC) / 100;
  const fixedTariffPricing = useMemo(() => {
    return parseFixedTariffPricing(pricePerKwh);
  }, [pricePerKwh]);
  const displayCurrencySymbol = useMemo(() => {
    return normalizeCurrencySymbol(currencySymbol.trim());
  }, [currencySymbol]);
  const fullChargeWallEnergyKwh = useMemo(() => {
    return calculateFullChargeWallEnergy(usableCapacity, currentSoC);
  }, [currentSoC, usableCapacity]);
  const fullChargeCost = useMemo(() => {
    return fixedTariffPricing
      ? calculateEnergyCost(fullChargeWallEnergyKwh, fixedTariffPricing)
      : null;
  }, [fixedTariffPricing, fullChargeWallEnergyKwh]);
  const costPer100Km = useMemo(() => {
    return fixedTariffPricing
      ? calculateCostPer100Km(consumption, fixedTariffPricing)
      : null;
  }, [consumption, fixedTariffPricing]);

  return {
    chargingPower,
    chargingSpeedKm,
    chargingSpeedPercent,
    costPer100Km,
    currentRange,
    displayCurrencySymbol,
    fullChargeCost,
    totalRange,
  };
};
