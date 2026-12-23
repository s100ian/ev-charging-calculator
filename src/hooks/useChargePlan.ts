import { useEffect, useMemo, useState } from "react";
import {
  calculateChargePlan,
  calculateSlowPhaseHours,
  calculateSocTimeline,
  calculateEnergyCost,
  parseFixedTariffPricing,
} from "../utils/calculations";
import { formatClockTime, HOUR_MS } from "../utils/time";

interface UseChargePlanOptions {
  chargingPowerKw: number;
  consumption: number;
  currentSoC: number;
  departureTime: string;
  pricePerKwh: string;
  targetSoC: number;
  usableCapacity: number;
}

const CLOCK_REFRESH_MS = 60 * 1000;

// Re-renders once a minute so "now"-based results (ready at, start time, timeline) stay current.
const useCurrentTime = (): number => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNow(Date.now());
    }, CLOCK_REFRESH_MS);

    return () => clearInterval(intervalId);
  }, []);

  return now;
};

const getAvailableDurationHours = (
  departureTime: string,
  nowMs: number
): number | null => {
  const normalizedDepartureTime = departureTime.trim();

  if (normalizedDepartureTime === "") {
    return null;
  }

  const [hoursValue, minutesValue] = normalizedDepartureTime.split(":");
  const hours = Number(hoursValue);
  const minutes = Number(minutesValue);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  const now = new Date(nowMs);
  const departureDate = new Date(now);

  departureDate.setHours(hours, minutes, 0, 0);

  if (departureDate.getTime() <= now.getTime()) {
    departureDate.setDate(departureDate.getDate() + 1);
  }

  return (departureDate.getTime() - now.getTime()) / HOUR_MS;
};

const getReadyAtLabel = (
  timeToTargetHours: number,
  isTargetReachable: boolean,
  nowMs: number
) => {
  if (!isTargetReachable || !Number.isFinite(timeToTargetHours)) {
    return null;
  }

  return formatClockTime(nowMs + timeToTargetHours * HOUR_MS);
};

const calculateRangeAtSoC = (
  usableCapacity: number,
  consumption: number,
  soc: number
) => {
  if (consumption <= 0) {
    return null;
  }

  return ((usableCapacity * soc) / 100 / consumption) * 100;
};

const getPlanningSummary = (
  departureTime: string,
  startChargingLabel: string | null,
  targetSoC: number,
  isReachableByDeparture: boolean | null,
  socAtDeparturePercent: number | null,
  socShortfallPercent: number | null
) => {
  if (departureTime.trim() === "") {
    return null;
  }

  if (isReachableByDeparture === true) {
    if (startChargingLabel === null) {
      return "Target should be ready before departure.";
    }

    return `Charging starts at ${startChargingLabel} and reaches ${targetSoC.toFixed(0)}% right at departure, ${departureTime.trim()}.`;
  }

  if (
    isReachableByDeparture === false &&
    socAtDeparturePercent !== null &&
    socShortfallPercent !== null
  ) {
    return `At departure, you'll reach about ${socAtDeparturePercent.toFixed(0)}% and remain ${socShortfallPercent.toFixed(0)}% short of your target.`;
  }

  return null;
};

export const useChargePlan = ({
  chargingPowerKw,
  consumption,
  currentSoC,
  departureTime,
  pricePerKwh,
  targetSoC,
  usableCapacity,
}: UseChargePlanOptions) => {
  const now = useCurrentTime();
  const normalizedTargetSoC = Math.min(100, Math.max(currentSoC, targetSoC));
  const availableDurationHours = useMemo(() => {
    return getAvailableDurationHours(departureTime, now);
  }, [departureTime, now]);
  const chargePlan = useMemo(() => {
    return calculateChargePlan({
      chargingPowerKw,
      availableDurationHours,
      currentSoC,
      targetSoC: normalizedTargetSoC,
      usableCapacity,
    });
  }, [
    chargingPowerKw,
    availableDurationHours,
    currentSoC,
    normalizedTargetSoC,
    usableCapacity,
  ]);
  const slowPhaseHours = useMemo(() => {
    return calculateSlowPhaseHours(
      usableCapacity,
      currentSoC,
      chargePlan.targetSoC,
      chargingPowerKw
    );
  }, [chargePlan.targetSoC, chargingPowerKw, currentSoC, usableCapacity]);
  const rangeAtTargetKm = useMemo(() => {
    return calculateRangeAtSoC(usableCapacity, consumption, chargePlan.targetSoC);
  }, [chargePlan.targetSoC, consumption, usableCapacity]);
  const rangeAddedKm = useMemo(() => {
    return calculateRangeAtSoC(
      usableCapacity,
      consumption,
      chargePlan.targetSoC - currentSoC
    );
  }, [chargePlan.targetSoC, consumption, currentSoC, usableCapacity]);
  const readyAtLabel = useMemo(() => {
    return getReadyAtLabel(
      chargePlan.timeToTargetHours,
      chargePlan.isTargetReachable,
      now
    );
  }, [chargePlan.isTargetReachable, chargePlan.timeToTargetHours, now]);
  const socTimeline = useMemo(() => {
    if (availableDurationHours === null) {
      return null;
    }

    return calculateSocTimeline({
      availableDurationHours,
      chargingPowerKw,
      currentSoC,
      targetSoC: normalizedTargetSoC,
      usableCapacity,
    });
  }, [
    availableDurationHours,
    chargingPowerKw,
    currentSoC,
    normalizedTargetSoC,
    usableCapacity,
  ]);
  const startChargingLabel = useMemo(() => {
    if (socTimeline === null || !socTimeline.isTargetReachedByDeparture) {
      return null;
    }

    return formatClockTime(now + socTimeline.startDelayHours * HOUR_MS);
  }, [now, socTimeline]);
  const fixedTariffPricing = useMemo(() => {
    return parseFixedTariffPricing(pricePerKwh);
  }, [pricePerKwh]);
  const targetCost = useMemo(() => {
    return fixedTariffPricing
      ? calculateEnergyCost(chargePlan.wallEnergyToTargetKwh, fixedTariffPricing)
      : null;
  }, [chargePlan.wallEnergyToTargetKwh, fixedTariffPricing]);
  const planningSummary = useMemo(() => {
    return getPlanningSummary(
      departureTime,
      startChargingLabel,
      chargePlan.targetSoC,
      chargePlan.isReachableByDeparture,
      chargePlan.socAtDeparturePercent,
      chargePlan.socShortfallPercent
    );
  }, [
    departureTime,
    startChargingLabel,
    chargePlan.targetSoC,
    chargePlan.isReachableByDeparture,
    chargePlan.socAtDeparturePercent,
    chargePlan.socShortfallPercent,
  ]);

  return {
    availableDurationHours,
    chargePlan,
    normalizedTargetSoC,
    nowMs: now,
    planningSummary,
    rangeAddedKm,
    rangeAtTargetKm,
    readyAtLabel,
    slowPhaseHours,
    socTimeline,
    startChargingLabel,
    targetCost,
  };
};
