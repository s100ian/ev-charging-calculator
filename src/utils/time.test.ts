import { describe, expect, it } from "vitest";
import { bg } from "../i18n/bg";
import { en } from "../i18n/en";
import { formatDuration, getDay } from "./time";

const at = (value: string) => new Date(value).getTime();

describe("getDay", () => {
  it.each([
    ["2026-12-24T23:59:00", null, null],
    ["2026-12-25T00:00:00", "Tomorrow", "Утре"],
    ["2026-12-25T23:59:00", "Tomorrow", "Утре"],
    ["2026-12-26T00:00:00", "26 Dec", "26 дек"],
    ["2027-01-02T08:00:00", "2 Jan", "2 ян"],
  ])("labels %s as %s on 24 December", (value, label, bulgarianLabel) => {
    const day = getDay(at(value), at("2026-12-24T20:00:00"));

    expect(en.dayLabel(day)).toBe(label);
    expect(bg.dayLabel(day)).toBe(bulgarianLabel);
  });

  it("recognises tomorrow across a year end", () => {
    expect(getDay(at("2027-01-01T07:00:00"), at("2026-12-31T22:00:00"))).toBe("tomorrow");
  });

  it("gives the same day for two times on one date", () => {
    const now = at("2026-12-24T20:00:00");

    expect(getDay(at("2026-12-27T06:00:00"), now)).toBe(getDay(at("2026-12-27T22:00:00"), now));
  });
});

describe("formatDuration", () => {
  it.each([
    [9.39, "9h 23m", "9\u00a0ч 23\u00a0мин"],
    [2, "2h", "2\u00a0ч"],
    [0.5, "30m", "30\u00a0мин"],
  ])("writes %d hours in each language", (hours, english, bulgarian) => {
    expect(formatDuration(hours, en)).toBe(english);
    expect(formatDuration(hours, bg)).toBe(bulgarian);
  });

  it("is null when the duration is not finite", () => {
    expect(formatDuration(Infinity, en)).toBeNull();
  });
});
