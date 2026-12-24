import { describe, expect, it } from "vitest";
import { bg } from "./bg";
import { en, type Messages } from "./en";

const DAY_27 = new Date("2026-12-27T00:00:00").getTime();

describe("Bulgarian messages", () => {
  it.each<[string, string]>([
    [bg.planStartsNow("80%", "today", "21:23"), "Зареждането започва сега и достига 80% в 21:23."],
    [
      bg.planStartsLater("today", "21:36", "80%", "tomorrow", "07:00"),
      "Зареждането започва в 21:36 и достига 80% утре в 07:00.",
    ],
    [
      bg.planStartsLater("tomorrow", "22:00", "100%", DAY_27, "06:00"),
      "Зареждането започва утре в 22:00 и достига 100% на 27 дек в 06:00.",
    ],
    [bg.planAlreadyThere("80%"), "Батерията вече е на 80%, няма нужда от зареждане."],
    [bg.planShort("92%", "8%"), "При тръгване ще имате около 92%, с 8% под целта."],
    [
      bg.slowPhase(bg.duration(0, 38)),
      "Последният 1% се зарежда бавно и отнема около 38\u00a0мин.",
    ],
    [
      bg.nightLength(bg.duration(8, 0)),
      "Нощната тарифа трае 8\u00a0ч, през останалото време е дневна.",
    ],
    [bg.nightLengthUntil(bg.duration(8, 0), "06:00"), "Нощната тарифа трае 8\u00a0ч, до 06:00."],
    [bg.nightLengthFrom(bg.duration(8, 0), "22:00"), "Нощната тарифа трае 8\u00a0ч, от 22:00."],
    [bg.dayNightSummary("0,25 €", "0,10 €"), "Дневна 0,25 € · Нощна 0,10 €"],
    [bg.averagePrice(bg.money("0.122", "€")), "ср. 0,122\u00a0€/kWh"],
    [bg.dayPrice("4,50 €"), "4,50 € дневна"],
    [bg.nightPrice("1,80 €"), "1,80 € нощна"],
    [bg.consumptionValue(18), "18 kWh/100 km"],
    [bg.fixedTariffLabel("€"), "Цена (€/kWh)"],
    [bg.priceLabel("€"), "Цена (€/kWh)"],
    [bg.timelineUntil("07:00"), "до 07:00"],
    [bg.timelineTarget("80%"), "Цел 80%"],
    [bg.timelineStart("21:36"), "Начало 21:36"],
    [bg.timelineDepart("07:00"), "Тръгване 07:00"],
    [bg.timelineReady("07:00"), "Готово 07:00"],
    [bg.timelineNightHours("22:00", "06:00"), "Нощна 22:00–06:00"],
    [bg.timelineRange("320"), "320 km обхват"],
    [bg.date(DAY_27), "27 дек"],
    [bg.number(21.6, 1), "21,6"],
  ])("reads %j", (text, expected) => {
    expect(text).toBe(expected);
  });

  it("leaves no text in English", () => {
    const collect = (value: unknown): string[] =>
      typeof value === "string"
        ? [value]
        : typeof value === "object" && value !== null
          ? Object.values(value).flatMap(collect)
          : [];
    const same = collect(bg).filter((text) => collect(en as Messages).includes(text));

    expect(same).toEqual([]);
  });
});
