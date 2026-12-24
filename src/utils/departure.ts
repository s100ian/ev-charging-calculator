import { formatClockTime, formatDayAndTime, getDayLabel, HOUR_MS } from "./time";

export interface PlanMessage {
  text: string;
  isWarning: boolean;
}

/** Departure times are offered in steps of this many minutes. */
export const MINUTE_STEP = 5;

const MINUTE_STEP_MS = MINUTE_STEP * 60 * 1000;

/** Most recently used first, so 08:00 is the first to make room for a new time. */
export const DEFAULT_RECENT_DEPARTURE_TIMES = ["07:00", "06:00", "08:00"];

/** Snaps "HH:MM" down to the minute step; "" when it is not a valid time. */
export const normalizeDepartureTime = (value: string): string => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());

  if (!match) {
    return "";
  }

  const minutes = Math.floor(Number(match[2]) / MINUTE_STEP) * MINUTE_STEP;

  return `${match[1]}:${String(minutes).padStart(2, "0")}`;
};

/** Moves the time to the front of the list, dropping the one used longest ago. */
export const addRecentDepartureTime = (recentTimes: string[], time: string): string[] =>
  time === ""
    ? recentTimes
    : [time, ...recentTimes.filter((recentTime) => recentTime !== time)].slice(
        0,
        DEFAULT_RECENT_DEPARTURE_TIMES.length
      );

/** The next time the clock shows the departure time; null when it is not set. */
export const getDepartureMs = (departureTime: string, nowMs: number): number | null => {
  const time = normalizeDepartureTime(departureTime);

  if (time === "") {
    return null;
  }

  const [hours, minutes] = time.split(":").map(Number);
  const departure = new Date(nowMs);
  departure.setHours(hours, minutes, 0, 0);

  if (departure.getTime() <= nowMs) {
    departure.setDate(departure.getDate() + 1);
  }

  return departure.getTime();
};

const formatMoment = (timestampMs: number, nowMs: number): string => {
  const day = getDayLabel(timestampMs, nowMs);
  const moment = formatDayAndTime(day, formatClockTime(timestampMs));

  return day === null ? `today ${moment}` : moment;
};

/** Says in words what choosing this departure time means. */
export const describeDeparture = (
  departureTime: string,
  nowMs: number,
  timeToTargetHours: number,
  targetSoC: number
): PlanMessage => {
  const departureMs = getDepartureMs(departureTime, nowMs);
  const readyMs = nowMs + timeToTargetHours * HOUR_MS;
  const canCharge = Number.isFinite(timeToTargetHours);

  if (departureMs === null) {
    return {
      text:
        canCharge && timeToTargetHours > 0
          ? `Charging starts now, ready ${formatMoment(readyMs, nowMs)}.`
          : "",
      isWarning: false,
    };
  }

  if (!canCharge || readyMs <= departureMs) {
    return { text: `You leave ${formatMoment(departureMs, nowMs)}.`, isWarning: false };
  }

  const earliestMs = Math.ceil(readyMs / MINUTE_STEP_MS) * MINUTE_STEP_MS;
  const isEarliestSelectable =
    getDepartureMs(formatClockTime(earliestMs), nowMs) === earliestMs;

  return {
    text: `Too early to reach ${targetSoC.toFixed(0)}%. ${
      isEarliestSelectable
        ? `The earliest time that works is ${formatMoment(earliestMs, nowMs)}.`
        : "Charging takes too long for any time in the next 24 hours."
    }`,
    isWarning: true,
  };
};
