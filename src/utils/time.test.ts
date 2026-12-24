import { describe, expect, it } from "vitest";
import { getDayLabel } from "./time";

const at = (value: string) => new Date(value).getTime();

describe("getDayLabel", () => {
  it.each([
    ["2026-12-24T23:59:00", null],
    ["2026-12-25T00:00:00", "Tomorrow"],
    ["2026-12-25T23:59:00", "Tomorrow"],
    ["2026-12-26T00:00:00", "26 Dec"],
    ["2027-01-02T08:00:00", "2 Jan"],
  ])("labels %s as %s on 24 December", (value, label) => {
    expect(getDayLabel(at(value), at("2026-12-24T20:00:00"))).toBe(label);
  });

  it("recognises tomorrow across a year end", () => {
    expect(getDayLabel(at("2027-01-01T07:00:00"), at("2026-12-31T22:00:00"))).toBe("Tomorrow");
  });
});
