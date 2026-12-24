export const HOUR_MS = 60 * 60 * 1000;

export const formatClockTime = (timestampMs: number): string => {
  const date = new Date(timestampMs);

  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
};

export const formatDate = (timestampMs: number): string =>
  new Date(timestampMs).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Hours as "9h 23m"; null when they are not finite. */
export const formatDuration = (value: number): string | null => {
  if (!Number.isFinite(value)) {
    return null;
  }

  const totalMinutes = Math.max(0, Math.round(value * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }

  if (minutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${minutes}m`;
};

/** "Tomorrow" or a date such as "27 Dec"; null when it is still today. */
export const getDayLabel = (timestampMs: number, nowMs: number): string | null => {
  const day = new Date(timestampMs).toDateString();
  const tomorrow = new Date(nowMs);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (day === new Date(nowMs).toDateString()) return null;
  if (day === tomorrow.toDateString()) return "Tomorrow";

  return formatDate(timestampMs);
};

/** Reads on after a verb: "at 07:00", "tomorrow at 07:00" or "on 27 Dec at 07:00". */
export const formatDayAndTime = (day: string | null, time: string): string => {
  if (day === null) return `at ${time}`;
  if (day === "Tomorrow") return `tomorrow at ${time}`;

  return `on ${day} at ${time}`;
};
