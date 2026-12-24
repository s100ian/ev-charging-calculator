import { describe, expect, it } from "vitest";
import { bg } from "../i18n/bg";
import { en } from "../i18n/en";
import {
  addRecentDepartureTime,
  describeDeparture,
  getDepartureMs,
  normalizeDepartureTime,
} from "./departure";

const at = (value: string) => new Date(value).getTime();
const now = at("2026-12-24T20:10:00");

describe("normalizeDepartureTime", () => {
  it.each([
    ["07:30", "07:30"],
    [" 07:32 ", "07:30"],
    ["23:59", "23:55"],
    ["00:00", "00:00"],
    ["24:00", ""],
    ["12:60", ""],
    ["7:00", ""],
    ["soon", ""],
    ["", ""],
  ])("turns %j into %j", (value, expected) => {
    expect(normalizeDepartureTime(value)).toBe(expected);
  });
});

describe("addRecentDepartureTime", () => {
  const recent = ["07:00", "06:00", "08:00"];

  it("puts a new time first and drops the one used longest ago", () => {
    expect(addRecentDepartureTime(recent, "06:35")).toEqual(["06:35", "07:00", "06:00"]);
  });

  it("moves a known time to the front", () => {
    expect(addRecentDepartureTime(recent, "08:00")).toEqual(["08:00", "07:00", "06:00"]);
  });

  it("ignores an unset time", () => {
    expect(addRecentDepartureTime(recent, "")).toEqual(recent);
  });
});

describe("getDepartureMs", () => {
  it.each([
    ["21:00", "2026-12-24T21:00:00"],
    ["07:00", "2026-12-25T07:00:00"],
    ["20:10", "2026-12-25T20:10:00"],
  ])("finds the next %s", (time, expected) => {
    expect(getDepartureMs(time, now)).toBe(at(expected));
  });

  it("is null when the time is not set", () => {
    expect(getDepartureMs("", now)).toBeNull();
  });
});

describe("describeDeparture", () => {
  it.each([
    ["07:00", 9.39, "You leave tomorrow at 07:00.", false],
    ["23:00", 1, "You leave today at 23:00.", false],
    ["07:00", 0, "You leave tomorrow at 07:00.", false],
    ["07:00", Infinity, "You leave tomorrow at 07:00.", false],
    ["", 9.39, "Charging starts now, ready tomorrow at 05:33.", false],
    ["", 1, "Charging starts now, ready today at 21:10.", false],
    ["", 0, "", false],
    ["", Infinity, "", false],
    [
      "05:30",
      9.39,
      "Too early to reach 80%. The earliest time that works is tomorrow at 05:35.",
      true,
    ],
    [
      "21:00",
      1,
      "Too early to reach 80%. The earliest time that works is today at 21:10.",
      true,
    ],
    [
      "20:05",
      24,
      "Too early to reach 80%. The earliest time that works is tomorrow at 20:10.",
      true,
    ],
    [
      "07:00",
      28.5,
      "Too early to reach 80%. Charging takes too long for any time in the next 24 hours.",
      true,
    ],
  ])("describes %j when charging takes %d hours", (time, hours, text, isWarning) => {
    expect(describeDeparture(time, now, hours, 80, en)).toEqual({ text, isWarning });
  });

  it.each([
    ["07:00", 9.39, "Тръгвате утре в 07:00."],
    ["23:00", 1, "Тръгвате днес в 23:00."],
    ["", 9.39, "Зареждането започва сега, колата ще е готова утре в 05:33."],
    ["", 40, "Зареждането започва сега, колата ще е готова на 26 дек в 12:10."],
    ["21:00", 1, "Твърде рано за 80%. Най-ранният възможен час е днес в 21:10."],
    ["07:00", 28.5, "Твърде рано за 80%. Зареждането няма да приключи в следващите 24 часа."],
  ])("describes %j in Bulgarian when charging takes %d hours", (time, hours, text) => {
    expect(describeDeparture(time, now, hours, 80, bg).text).toBe(text);
  });
});
