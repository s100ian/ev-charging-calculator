import { useEffect, useMemo, useState } from "react";
import {
  calculateChargePlan,
  calculateSlowPhaseHours,
  calculateSocTimeline,
  calculateEnergyCost,
  type SocTimeline,
  parseFixedTariffPricing,
} from "../utils/calculations";
import { useLanguage } from "../context/LanguageContext";
import type { Messages } from "../i18n/en";
import {
  calculateCostBreakdown,
  type CostProblem,
  type DayNightTariff,
  getTariffProblem,
} from "../utils/tariff";
import { getDepartureMs, type PlanMessage } from "../utils/departure";
import { formatClockTime, getDay, HOUR_MS } from "../utils/time";

interface UseChargePlanOptions {
  chargingPowerKw: number;
  consumption: number;
  currentSoC: number;
  dayNight: DayNightTariff;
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
  const departureMs = getDepartureMs(departureTime, nowMs);

  return departureMs === null ? null : (departureMs - nowMs) / HOUR_MS;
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

// The start and ready times and the summary all come from the same timeline, so
// they cannot contradict each other. A null timeline means nothing to charge.
const describePlan = (
  socTimeline: SocTimeline | null,
  hasDepartureTime: boolean,
  isTargetReachable: boolean,
  timeToTargetHours: number,
  targetSoC: number,
  nowMs: number,
  t: Messages
): {
  planningSummary: PlanMessage;
  readyAtDay: string | null;
  readyAtLabel: string | null;
  startChargingDay: string | null;
  startChargingLabel: string | null;
} => {
  const target = `${targetSoC.toFixed(0)}%`;

  if (!isTargetReachable) {
    return {
      planningSummary: {
        text: t.planNoPower,
        isWarning: true,
      },
      readyAtDay: null,
      readyAtLabel: null,
      startChargingDay: null,
      startChargingLabel: null,
    };
  }

  if (socTimeline === null) {
    return {
      planningSummary: { text: t.planAlreadyThere(target), isWarning: false },
      readyAtDay: null,
      readyAtLabel: t.now,
      startChargingDay: null,
      startChargingLabel: null,
    };
  }

  const startMs = nowMs + socTimeline.startDelayHours * HOUR_MS;
  const readyMs = startMs + timeToTargetHours * HOUR_MS;
  const startDay = getDay(startMs, nowMs);
  const readyDay = getDay(readyMs, nowMs);
  const times = {
    readyAtDay: t.dayLabel(readyDay),
    readyAtLabel: formatClockTime(readyMs),
    startChargingDay: t.dayLabel(startDay),
    startChargingLabel: socTimeline.isScheduled ? formatClockTime(startMs) : t.now,
  };

  if (hasDepartureTime && !socTimeline.isTargetReachedByDeparture) {
    const shortfall = targetSoC - socTimeline.socAtDeparture;

    return {
      planningSummary: {
        text: t.planShort(
          `${socTimeline.socAtDeparture.toFixed(0)}%`,
          `${shortfall.toFixed(0)}%`
        ),
        isWarning: true,
      },
      ...times,
    };
  }

  // Name the day only once when charging starts and ends on the same one
  const ready = [readyDay === startDay ? "today" : readyDay, times.readyAtLabel] as const;

  return {
    planningSummary: {
      text: socTimeline.isScheduled
        ? t.planStartsLater(startDay, times.startChargingLabel, target, ...ready)
        : t.planStartsNow(target, ...ready),
      isWarning: false,
    },
    ...times,
  };
};

export const useChargePlan = ({
  chargingPowerKw,
  consumption,
  currentSoC,
  dayNight,
  departureTime,
  pricePerKwh,
  targetSoC,
  usableCapacity,
}: UseChargePlanOptions) => {
  const { t } = useLanguage();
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
  const socTimeline = useMemo(() => {
    if (!chargePlan.isTargetReachable || chargePlan.timeToTargetHours <= 0) {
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
    chargePlan.isTargetReachable,
    chargePlan.timeToTargetHours,
    chargingPowerKw,
    currentSoC,
    normalizedTargetSoC,
    usableCapacity,
  ]);
  const hasDepartureTime = availableDurationHours !== null;
  const plan = describePlan(
    socTimeline,
    hasDepartureTime,
    chargePlan.isTargetReachable,
    chargePlan.timeToTargetHours,
    chargePlan.targetSoC,
    now,
    t
  );
  const fixedTariffPricing = useMemo(() => {
    return parseFixedTariffPricing(pricePerKwh);
  }, [pricePerKwh]);
  // With two prices the cost depends on when the car charges, not only on how much
  const costBreakdown = useMemo(() => {
    return dayNight.isEnabled
      ? calculateCostBreakdown({
          startMs: now + (socTimeline?.startDelayHours ?? 0) * HOUR_MS,
          chargingHours: chargePlan.timeToTargetHours,
          slowPhaseHours,
          chargingPowerKw,
          energyKwh: chargePlan.wallEnergyToTargetKwh,
          pricePerKwh,
          dayNight,
        })
      : null;
  }, [
    chargePlan.timeToTargetHours,
    chargePlan.wallEnergyToTargetKwh,
    chargingPowerKw,
    dayNight,
    now,
    pricePerKwh,
    slowPhaseHours,
    socTimeline,
  ]);
  const tariffProblem = getTariffProblem(pricePerKwh, dayNight);
  // Nothing to charge costs nothing, whichever price applies
  const needsBreakdown = dayNight.isEnabled && chargePlan.wallEnergyToTargetKwh > 0;
  const singlePriceCost =
    tariffProblem === null && fixedTariffPricing
      ? calculateEnergyCost(chargePlan.wallEnergyToTargetKwh, fixedTariffPricing)
      : null;
  const costProblem: CostProblem = tariffProblem ?? "noPower";
  const targetCost = needsBreakdown ? costBreakdown?.totalCost ?? null : singlePriceCost;
  return {
    ...plan,
    availableDurationHours,
    chargePlan,
    costBreakdown,
    costProblem,
    hasDepartureTime,
    normalizedTargetSoC,
    nowMs: now,
    rangeAddedKm,
    rangeAtTargetKm,
    slowPhaseHours,
    socTimeline,
    targetCost,
  };
};
