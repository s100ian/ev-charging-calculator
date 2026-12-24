export const HOUR_MS = 60 * 60 * 1000;

export const formatClockTime = (timestampMs: number): string => {
  const date = new Date(timestampMs);

  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
};

export const formatDate = (timestampMs: number): string =>
  new Date(timestampMs).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** "Tomorrow" or a date such as "27 Dec"; null when it is still today. */
export const getDayLabel = (timestampMs: number, nowMs: number): string | null => {
  const day = new Date(timestampMs).toDateString();
  const tomorrow = new Date(nowMs);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (day === new Date(nowMs).toDateString()) return null;
  if (day === tomorrow.toDateString()) return "Tomorrow";

  return formatDate(timestampMs);
};
