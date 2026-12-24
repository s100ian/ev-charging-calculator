import { useEffect, useMemo, useState } from "react";
import {
  calculateChargePlan,
  calculateSlowPhaseHours,
  calculateSocTimeline,
  calculateEnergyCost,
  type SocTimeline,
  parseFixedTariffPricing,
} from "../utils/calculations";
import { formatClockTime, getDayLabel, HOUR_MS } from "../utils/time";

interface UseChargePlanOptions {
  chargingPowerKw: number;
  consumption: number;
  currentSoC: number;
  departureTime: string;
  pricePerKwh: string;
  targetSoC: number;
  usableCapacity: number;
}

export interface PlanSummary {
  text: string;
  isWarning: boolean;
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

const formatDayAndTime = (day: string | null, time: string): string => {
  if (day === null) return `at ${time}`;
  if (day === "Tomorrow") return `tomorrow at ${time}`;

  return `on ${day} at ${time}`;
};

// The start and ready times and the summary all come from the same timeline, so
// they cannot contradict each other. A null timeline means nothing to charge.
const describePlan = (
  socTimeline: SocTimeline | null,
  hasDepartureTime: boolean,
  isTargetReachable: boolean,
  timeToTargetHours: number,
  targetSoC: number,
  nowMs: number
): {
  planningSummary: PlanSummary;
  readyAtDay: string | null;
  readyAtLabel: string | null;
  startChargingDay: string | null;
  startChargingLabel: string | null;
} => {
  const target = `${targetSoC.toFixed(0)}%`;

  if (!isTargetReachable) {
    return {
      planningSummary: {
        text: "Set a charging power above 0 to see when the car is ready.",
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
      planningSummary: { text: `Already at ${target}, no charging needed.`, isWarning: false },
      readyAtDay: null,
      readyAtLabel: "Now",
      startChargingDay: null,
      startChargingLabel: null,
    };
  }

  const startMs = nowMs + socTimeline.startDelayHours * HOUR_MS;
  const readyMs = startMs + timeToTargetHours * HOUR_MS;
  const times = {
    readyAtDay: getDayLabel(readyMs, nowMs),
    readyAtLabel: formatClockTime(readyMs),
    startChargingDay: getDayLabel(startMs, nowMs),
    startChargingLabel: socTimeline.isScheduled ? formatClockTime(startMs) : "Now",
  };

  if (hasDepartureTime && !socTimeline.isTargetReachedByDeparture) {
    const shortfall = targetSoC - socTimeline.socAtDeparture;

    return {
      planningSummary: {
        text: `At departure, you'll reach about ${socTimeline.socAtDeparture.toFixed(0)}% and remain ${shortfall.toFixed(0)}% short of your target.`,
        isWarning: true,
      },
      ...times,
    };
  }

  const start = socTimeline.isScheduled
    ? formatDayAndTime(times.startChargingDay, times.startChargingLabel)
    : "now";
  // Name the day only once when charging starts and ends on the same one
  const ready = formatDayAndTime(
    times.readyAtDay === times.startChargingDay ? null : times.readyAtDay,
    times.readyAtLabel
  );

  return {
    planningSummary: {
      text: `Charging starts ${start} and reaches ${target} ${ready}.`,
      isWarning: false,
    },
    ...times,
  };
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
    now
  );
  const fixedTariffPricing = useMemo(() => {
    return parseFixedTariffPricing(pricePerKwh);
  }, [pricePerKwh]);
  const targetCost = useMemo(() => {
    return fixedTariffPricing
      ? calculateEnergyCost(chargePlan.wallEnergyToTargetKwh, fixedTariffPricing)
      : null;
  }, [chargePlan.wallEnergyToTargetKwh, fixedTariffPricing]);
  return {
    ...plan,
    availableDurationHours,
    chargePlan,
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
