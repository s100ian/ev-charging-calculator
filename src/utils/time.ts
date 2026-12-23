export const HOUR_MS = 60 * 60 * 1000;

export const formatClockTime = (timestampMs: number): string => {
  const date = new Date(timestampMs);

  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
};
