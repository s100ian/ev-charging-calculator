import type { Messages } from "../i18n/en";

export const HOUR_MS = 60 * 60 * 1000;

/** A day after tomorrow is given as the timestamp of its midnight. */
export type Day = "today" | "tomorrow" | number;

export const formatClockTime = (timestampMs: number): string => {
  const date = new Date(timestampMs);

  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
};

/** Hours as "9h 23m"; null when they are not finite. */
export const formatDuration = (value: number, t: Messages): string | null => {
  if (!Number.isFinite(value)) {
    return null;
  }

  const totalMinutes = Math.max(0, Math.round(value * 60));

  return t.duration(Math.floor(totalMinutes / 60), totalMinutes % 60);
};

export const getDay = (timestampMs: number, nowMs: number): Day => {
  const day = new Date(timestampMs).setHours(0, 0, 0, 0);
  const tomorrow = new Date(nowMs);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (day === new Date(nowMs).setHours(0, 0, 0, 0)) return "today";
  if (day === tomorrow.setHours(0, 0, 0, 0)) return "tomorrow";

  return day;
};
