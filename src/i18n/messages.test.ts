import { describe, expect, it } from "vitest";
import { bg } from "./bg";
import { en, type Messages } from "./en";

const DAY_27 = new Date("2026-12-27T00:00:00").getTime();

describe("messages", () => {
  it.each<[(t: Messages) => string, string, string]>([
    [
      (t) => t.planStartsNow("80%", "today", "21:23"),
      "Charging starts now and reaches 80% at 21:23.",
      "Зареждането започва сега и достига 80% в 21:23.",
    ],
    [
      (t) => t.planStartsLater("today", "21:36", "80%", "tomorrow", "07:00"),
      "Charging starts at 21:36 and reaches 80% tomorrow at 07:00.",
      "Зареждането започва в 21:36 и достига 80% утре в 07:00.",
    ],
    [
      (t) => t.planStartsLater("tomorrow", "22:00", "100%", DAY_27, "06:00"),
      "Charging starts tomorrow at 22:00 and reaches 100% on 27 Dec at 06:00.",
      "Зареждането започва утре в 22:00 и достига 100% на 27 дек в 06:00.",
    ],
    [
      (t) => t.planAlreadyThere("80%"),
      "Already at 80%, no charging needed.",
      "Батерията вече е на 80%, няма нужда от зареждане.",
    ],
    [
      (t) => t.planShort("92%", "8%"),
      "At departure, you'll reach about 92% and remain 8% short of your target.",
      "При тръгване ще имате около 92%, с 8% под целта.",
    ],
    [
      (t) => t.slowPhase(t.duration(0, 38)),
      "The last 1% charges slowly and takes about 38m.",
      "Последният 1% се зарежда бавно и отнема около 38\u00a0мин.",
    ],
    [
      (t) => t.nightLength(t.duration(8, 0)),
      "Night lasts 8h, the rest is day.",
      "Нощната тарифа трае 8\u00a0ч, през останалото време е дневна.",
    ],
    [
      (t) => t.nightLengthUntil(t.duration(6, 30), "06:00"),
      "Night lasts 6h 30m, until 06:00.",
      "Нощната тарифа трае 6\u00a0ч 30\u00a0мин, до 06:00.",
    ],
    [
      (t) => t.nightLengthFrom(t.duration(8, 0), "22:00"),
      "Night lasts 8h, from 22:00.",
      "Нощната тарифа трае 8\u00a0ч, от 22:00.",
    ],
    [
      (t) => t.dayNightSummary(t.money("0.25", "€"), t.money("0.10", "€")),
      "Day €0.25 · Night €0.10",
      "Дневна 0,25\u00a0€ · Нощна 0,10\u00a0€",
    ],
    [
      (t) => t.averagePrice(t.money("0.122", "€")),
      "avg €0.122/kWh",
      "ср. 0,122\u00a0€/kWh",
    ],
    [(t) => t.dayPrice(t.money("4.50", "€")), "€4.50 day", "4,50\u00a0€ дневна"],
    [(t) => t.nightPrice(t.money("1.80", "€")), "€1.80 night", "1,80\u00a0€ нощна"],
    [(t) => t.consumptionValue(18), "18 kWh/100km", "18 kWh/100 km"],
    [(t) => t.defaultCarName(2), "Car 2", "Автомобил 2"],
    [(t) => t.carPosition("Van", 2, 3), "Van, 2 of 3", "Van, 2 от 3"],
    [(t) => t.editCarNamed("Van"), "Edit Van", "Редактирай Van"],
    [
      (t) => t.carNameTaken("Van"),
      "“Van” is already in use.",
      "Името „Van“ вече се използва.",
    ],
    [(t) => t.deleteCarQuestion("Van"), "Delete “Van”?", "Изтриване на „Van“?"],
    [
      (t) => t.carLimit(10),
      "You've reached the limit of 10 cars. Delete one to add another.",
      "Достигнахте максимума от 10 автомобила. Изтрийте един, за да добавите друг.",
    ],
    [(t) => t.fixedTariffLabel("€"), "Fixed tariff (€/kWh)", "Цена (€/kWh)"],
    [(t) => t.priceLabel("€"), "Price (€/kWh)", "Цена (€/kWh)"],
    [(t) => t.timelineUntil("07:00"), "until 07:00", "до 07:00"],
    [(t) => t.timelineTarget("80%"), "Target 80%", "Цел 80%"],
    [(t) => t.timelineStart("21:36"), "Start 21:36", "Начало 21:36"],
    [(t) => t.timelineDepart("07:00"), "Depart 07:00", "Тръгване 07:00"],
    [(t) => t.timelineReady("07:00"), "Ready 07:00", "Готово 07:00"],
    [
      (t) => t.timelineNightHours("22:00", "06:00"),
      "Night 22:00–06:00",
      "Нощна 22:00–06:00",
    ],
    [(t) => t.timelineRange("320"), "320 km range", "320 km обхват"],
    [(t) => t.version("1.6.12"), "Version 1.6.12", "Версия 1.6.12"],
    [(t) => t.date(DAY_27), "27 Dec", "27 дек"],
    [(t) => t.number(21.6, 1), "21.6", "21,6"],
  ])("writes %# in both languages", (getText, english, bulgarian) => {
    expect(getText(en)).toBe(english);
    expect(getText(bg)).toBe(bulgarian);
  });

  it("has no Bulgarian text left in English", () => {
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
